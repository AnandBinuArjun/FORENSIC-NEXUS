"""End-to-end automated test for tools/restore_drill.py (FN-10)."""

from __future__ import annotations

import hashlib
import json
import os
import stat
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

from app.config import Settings
from app.crypto import KeyManager
from restore_drill import run_restore_drill
from tests.conftest import mint_token
from worker import process_outbox_batch


@pytest.mark.asyncio
async def test_restore_drill_verifies_clean_and_catches_tampered_vault(
    test_app, test_settings: Settings, tmp_path: Path
) -> None:
    """FN-10: Export signed manifest, run restore_drill (PASS), tamper 1 byte in restored vault, re-run (FAIL)."""
    owner_tok = mint_token("alice")
    raw_bytes = b"RESTORE_DRILL_EVIDENCE_BYTES_001"
    sha = hashlib.sha256(raw_bytes).hexdigest()

    async with test_app.router.lifespan_context(test_app):
        async with AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as client:
            c_id = (
                await client.post(
                    "/api/v1/cases",
                    json={"title": "Restore Case", "authority": "DR-01", "scope": "Lab"},
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-dr-case"},
                )
            ).json()["id"]

            ev = (
                await client.post(
                    f"/api/v1/cases/{c_id}/evidence",
                    json={
                        "filename": "dr.bin",
                        "expected_sha256": sha,
                        "expected_size_bytes": len(raw_bytes),
                        "source": {
                            "source_type": "binary",
                            "source_identifier": "lab-dr",
                            "acquisition_tool": "dd",
                            "acquisition_tool_version": "1.0",
                            "acquisition_authority": "DR-01",
                        },
                    },
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-dr-res"},
                )
            ).json()

            await client.put(ev["upload_url"], content=raw_bytes, headers={"Authorization": f"Bearer {owner_tok}"})
            fin = (
                await client.post(
                    f"/api/v1/cases/{c_id}/evidence/{ev['id']}/finalize",
                    json={"upload_session_id": ev["upload_session_id"]},
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-dr-fin"},
                )
            ).json()

            km = KeyManager(test_settings.kms_key_id)
            await process_outbox_batch(
                test_app.state.session_factory,
                test_app.state.vault,
                km,
                test_settings.checkpoint_dir,
            )

            manifest = (
                await client.post(
                    f"/api/v1/cases/{c_id}/evidence/{ev['id']}/export-manifest",
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-dr-exp"},
                )
            ).json()

    manifest_dir = tmp_path / "manifests"
    manifest_dir.mkdir()
    (manifest_dir / f"{ev['id']}.json").write_text(json.dumps(manifest), encoding="utf-8")

    # 1. Clean restore passes
    passed, failed = run_restore_drill(manifest_dir, test_settings.local_vault_dir)
    assert passed == 1
    assert failed == 0

    # 2. Tamper 1 byte in restored vault file -> restore drill MUST fail
    vault_file = test_settings.local_vault_dir / "vault" / fin["object_key"]
    os.chmod(vault_file, stat.S_IWUSR | stat.S_IRUSR)
    vault_file.write_bytes(b"RESTORE_DRILL_EVIDENCE_BYTES_002")

    passed2, failed2 = run_restore_drill(manifest_dir, test_settings.local_vault_dir)
    assert passed2 == 0
    assert failed2 == 1
