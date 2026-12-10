"""Phase 1 security regression tests for vault.py (path containment, symlinks, races, version substitution, S3 Object Lock)."""

from __future__ import annotations

import hashlib
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import AsyncIterator

import httpx
import pytest

from app.vault import LocalDevVault, S3ObjectLockVault


async def _chunks(data: bytes) -> AsyncIterator[bytes]:
    yield data


@pytest.mark.asyncio
async def test_sibling_prefix_traversal_blocked(tmp_path: Path) -> None:
    """SEC-01: Reject sibling directory prefix confusion (e.g., vault_evil matching str(base) prefix)."""
    vault_root = tmp_path / "vault_root"
    vault = LocalDevVault(vault_root)
    sibling = vault_root / "vault_evil"
    sibling.mkdir(parents=True, exist_ok=True)
    (sibling / "secret.bin").write_bytes(b"SECRET")

    with pytest.raises(ValueError):
        vault._resolve_under(vault.vault_dir, "../vault_evil/secret.bin")

    with pytest.raises(ValueError):
        vault._resolve_under(vault.vault_dir, "/etc/passwd")

    with pytest.raises(ValueError):
        vault._resolve_under(vault.vault_dir, "t1/c1/e1/v1.bin\x00.txt")


@pytest.mark.asyncio
async def test_concurrent_duplicate_upload_overwrite_rejected(tmp_path: Path) -> None:
    """SEC-02: Atomic exclusive creation ('xb') rejects overwriting an active quarantine upload."""
    vault = LocalDevVault(tmp_path / "v")
    await vault.stage_stream("t1", "c1", "e1", "sess1", _chunks(b"FIRST"), max_bytes=1024)
    with pytest.raises(ValueError, match="Concurrent or duplicate upload rejected"):
        await vault.stage_stream("t1", "c1", "e1", "sess1", _chunks(b"SECOND"), max_bytes=1024)


@pytest.mark.asyncio
async def test_version_substitution_rejected(tmp_path: Path) -> None:
    """SEC-02: Reading or disposing with a mismatched object_version is rejected."""
    vault = LocalDevVault(tmp_path / "v")
    staged = await vault.stage_stream("t1", "c1", "e1", "sess1", _chunks(b"DATA"), max_bytes=1024)
    locked = await vault.verify_and_lock(
        "t1", "c1", "e1", staged.quarantine_key, datetime.now(timezone.utc) + timedelta(days=1)
    )

    with pytest.raises(ValueError, match="does not match object_key"):
        await vault.compute_vault_digest(locked.object_key, "wrong-version-id")

    with pytest.raises(ValueError, match="does not match object_key"):
        await vault.read_slice(locked.object_key, "wrong-version-id", 0, 4)


@pytest.mark.asyncio
async def test_s3_object_lock_vault_headers_versioning_and_hold_enforcement() -> None:
    """SEC-03: Verify S3ObjectLockVault sends COMPLIANCE retention, SSE-AES256, Legal Hold, and SigV4."""
    store: dict[str, tuple[bytes, str, dict[str, str]]] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers.get("authorization", "").startswith("AWS4-HMAC-SHA256 ")
        path = request.url.path
        if request.method == "PUT":
            assert request.headers.get("x-amz-server-side-encryption") == "AES256"
            ver = "s3-ver-001"
            store[path] = (request.content, ver, dict(request.headers))
            return httpx.Response(200, headers={"x-amz-version-id": ver})
        if request.method == "GET":
            if path not in store:
                return httpx.Response(404)
            data, _, _ = store[path]
            return httpx.Response(200, content=data)
        if request.method == "DELETE":
            store.pop(path, None)
            return httpx.Response(204)
        return httpx.Response(405)

    vault = S3ObjectLockVault(
        endpoint="https://s3.lab.local",
        bucket="fn-evidence",
        access_key="AKIA_LAB_TEST",
        secret_key="secret_lab_test",
        transport=httpx.MockTransport(handler),
    )

    payload = b"S3_OBJECT_LOCK_EVIDENCE_BYTES"
    staged = await vault.stage_stream("t1", "c1", "e1", "s1", _chunks(payload), max_bytes=4096)
    retain_until = datetime.now(timezone.utc) + timedelta(days=30)
    locked = await vault.verify_and_lock("t1", "c1", "e1", staged.quarantine_key, retain_until, legal_hold=True)

    assert locked.object_version == "s3-ver-001"
    assert locked.sha256 == hashlib.sha256(payload).hexdigest()

    # Verify COMPLIANCE retention & Legal Hold headers were sent to S3
    vault_path = f"/fn-evidence/{locked.object_key}"
    _, _, hdrs = store[vault_path]
    assert hdrs["x-amz-object-lock-mode"] == "COMPLIANCE"
    assert hdrs["x-amz-object-lock-legal-hold"] == "ON"
    assert "x-amz-object-lock-retain-until-date" in hdrs

    # Verify legal hold & retention block disposal
    with pytest.raises(PermissionError, match="legal hold"):
        await vault.dispose_vault_object(locked.object_key, locked.object_version, retain_until, legal_hold=True)
    with pytest.raises(PermissionError, match="COMPLIANCE retention"):
        await vault.dispose_vault_object(locked.object_key, locked.object_version, retain_until, legal_hold=False)
