"""Phase 1 & 2 security regression tests for vault.py: path containment, races, multipart streaming S3 Object Lock, abort on failure, and storage config verification."""

from __future__ import annotations

import hashlib
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import AsyncIterator

import httpx
import pytest

from app.vault import LocalDevVault, S3ObjectLockVault


async def _chunks(data: bytes, chunk_size: int = 8) -> AsyncIterator[bytes]:
    for i in range(0, len(data), chunk_size):
        yield data[i : i + chunk_size]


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
    """SEC-02: Atomic exclusive creation (O_CREAT|O_EXCL) rejects overwriting an active quarantine upload."""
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
async def test_s3_object_lock_multipart_streaming_abort_and_config_check() -> None:
    """Task 2: Verify S3ObjectLockVault multipart streaming, abort on overflow, COMPLIANCE headers, and bucket config check."""
    objects: dict[str, tuple[bytes, str, dict[str, str]]] = {}
    multipart_parts: dict[str, list[bytes]] = {}
    multipart_init_headers: dict[str, dict[str, str]] = {}
    aborted_uploads: list[str] = []
    lock_enabled = True

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers.get("authorization", "").startswith("AWS4-HMAC-SHA256 ")
        path = request.url.path
        q = request.url.query.decode("ascii")

        if path == "/fn-evidence" and q == "versioning":
            return httpx.Response(200, text="<VersioningConfiguration><Status>Enabled</Status></VersioningConfiguration>")
        if path == "/fn-evidence" and q == "object-lock":
            val = "Enabled" if lock_enabled else "Disabled"
            return httpx.Response(200, text=f"<ObjectLockConfiguration><ObjectLockEnabled>{val}</ObjectLockEnabled></ObjectLockConfiguration>")

        if request.method == "POST" and q == "uploads":
            uid = f"up-{len(multipart_parts) + 1}"
            multipart_parts[uid] = []
            multipart_init_headers[uid] = dict(request.headers)
            return httpx.Response(200, text=f"<InitiateMultipartUploadResult><UploadId>{uid}</UploadId></InitiateMultipartUploadResult>")

        if request.method == "PUT" and "partNumber=" in q:
            uid = dict(kv.split("=") for kv in q.split("&"))["uploadId"]
            multipart_parts[uid].append(request.content)
            return httpx.Response(200, headers={"etag": f'"etag-{len(multipart_parts[uid])}"'})

        if request.method == "POST" and "uploadId=" in q:
            uid = dict(kv.split("=") for kv in q.split("&"))["uploadId"]
            joined = b"".join(multipart_parts.pop(uid))
            ver = "s3-mp-ver-001"
            objects[path] = (joined, ver, multipart_init_headers[uid])
            return httpx.Response(200, headers={"x-amz-version-id": ver})

        if request.method == "DELETE" and "uploadId=" in q:
            uid = dict(kv.split("=") for kv in q.split("&"))["uploadId"]
            multipart_parts.pop(uid, None)
            aborted_uploads.append(uid)
            return httpx.Response(204)

        if request.method == "GET":
            if path not in objects:
                return httpx.Response(404)
            data, _, _ = objects[path]
            return httpx.Response(200, content=data)

        if request.method == "DELETE":
            objects.pop(path, None)
            return httpx.Response(204)

        return httpx.Response(405)

    # Use tiny 16-byte part size to force multi-part upload across 3 parts
    vault = S3ObjectLockVault(
        endpoint="https://s3.lab.local",
        bucket="fn-evidence",
        access_key="AKIA_LAB_TEST",
        secret_key="secret_lab_test",
        part_size_bytes=16,
        transport=httpx.MockTransport(handler),
    )

    # 1. Verify storage configuration gate
    cfg = await vault.verify_storage_configuration()
    assert cfg == {"versioning_enabled": True, "object_lock_enabled": True}

    lock_enabled = False
    with pytest.raises(RuntimeError, match="fails security gate"):
        await vault.verify_storage_configuration()
    lock_enabled = True

    # 2. Multipart streaming upload & promotion with COMPLIANCE retention + Legal Hold
    payload = b"S3_MULTIPART_OBJECT_LOCK_EVIDENCE_BYTES_48_LEN!!"
    staged = await vault.stage_stream("t1", "c1", "e1", "s1", _chunks(payload, chunk_size=10), max_bytes=4096)
    retain_until = datetime.now(timezone.utc) + timedelta(days=30)
    locked = await vault.verify_and_lock("t1", "c1", "e1", staged.quarantine_key, retain_until, legal_hold=True)

    assert locked.object_version == "s3-mp-ver-001"
    assert locked.sha256 == hashlib.sha256(payload).hexdigest()
    assert locked.size_bytes == len(payload)

    # Streaming digest verification
    d_sha, d_size = await vault.compute_vault_digest(locked.object_key, locked.object_version)
    assert d_sha == locked.sha256
    assert d_size == len(payload)

    # Verify COMPLIANCE retention & Legal Hold headers were applied on init
    _, _, hdrs = objects[f"/fn-evidence/{locked.object_key}"]
    assert hdrs["x-amz-object-lock-mode"] == "COMPLIANCE"
    assert hdrs["x-amz-object-lock-legal-hold"] == "ON"

    # 3. Interrupted / oversized upload MUST trigger AbortMultipartUpload
    with pytest.raises(ValueError, match="exceeds maximum allowed bytes"):
        await vault.stage_stream("t1", "c1", "e2", "s2", _chunks(b"A" * 100, chunk_size=10), max_bytes=32)
    assert len(aborted_uploads) == 1
