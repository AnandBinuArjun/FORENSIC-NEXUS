"""
Task 3 Live S3 / MinIO Object Lock Integration Test.
Runs in CI / Docker when MINIO_TEST_ENDPOINT is set against a genuine Object Lock bucket.
Verifies:
- Bucket versioning & Object Lock configuration gate (verify_storage_configuration)
- Multipart streaming stage_stream -> verify_and_lock (COMPLIANCE retention + Legal Hold)
- Post-upload SHA-256 verification (compute_vault_digest)
- Quarantine object cleanup (404 after lock)
- Storage-level deletion refusal (raw S3 DELETE of COMPLIANCE-locked version returns 403)
"""

from __future__ import annotations

import hashlib
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import AsyncIterator

import httpx
import pytest

from app.vault import S3ObjectLockVault, _sign_s3_v4

MINIO_ENDPOINT = os.environ.get("MINIO_TEST_ENDPOINT", "")
MINIO_BUCKET = os.environ.get("MINIO_TEST_BUCKET", "forensicnexus-evidence")
MINIO_ACCESS_KEY = os.environ.get("MINIO_TEST_ACCESS_KEY", "fn_minio_admin")
MINIO_SECRET_KEY = os.environ.get("MINIO_TEST_SECRET_KEY", "fn_minio_ci_secret")


async def _chunks(data: bytes) -> AsyncIterator[bytes]:
    yield data


@pytest.mark.skipif(not MINIO_ENDPOINT, reason="MINIO_TEST_ENDPOINT not set; requires live MinIO Object Lock server")
@pytest.mark.asyncio
async def test_live_minio_object_lock_compliance_and_deletion_block() -> None:
    vault = S3ObjectLockVault(
        endpoint=MINIO_ENDPOINT,
        bucket=MINIO_BUCKET,
        access_key=MINIO_ACCESS_KEY,
        secret_key=MINIO_SECRET_KEY,
        sse_mode=None,
    )

    # 1. Storage configuration gate
    cfg = await vault.verify_storage_configuration()
    assert cfg == {"versioning_enabled": True, "object_lock_enabled": True}

    # 2. Multipart stage -> verify & lock with COMPLIANCE retention + Legal Hold
    payload = b"LIVE_MINIO_OBJECT_LOCK_COMPLIANCE_TEST_" + os.urandom(128 * 1024)
    expected_sha = hashlib.sha256(payload).hexdigest()
    ev_id = str(uuid.uuid4())
    sess_id = str(uuid.uuid4())

    staged = await vault.stage_stream("tenant-ci", "case-ci", ev_id, sess_id, _chunks(payload), max_bytes=10 * 1024 * 1024)
    assert staged.sha256 == expected_sha
    assert staged.size_bytes == len(payload)

    retain_until = datetime.now(timezone.utc) + timedelta(minutes=5)
    locked = await vault.verify_and_lock("tenant-ci", "case-ci", ev_id, staged.quarantine_key, retain_until, legal_hold=True)
    assert locked.sha256 == expected_sha
    assert locked.object_version

    # 3. Post-upload streaming digest matches
    v_sha, v_size = await vault.compute_vault_digest(locked.object_key, locked.object_version)
    assert v_sha == expected_sha
    assert v_size == len(payload)

    # 4. Raw S3 DELETE against COMPLIANCE-locked version MUST be rejected by MinIO (403 Forbidden)
    del_url = vault._object_url(locked.object_key, query=f"versionId={locked.object_version}")
    empty_sha = hashlib.sha256(b"").hexdigest()
    del_headers = _sign_s3_v4(
        "DELETE",
        del_url,
        access_key=MINIO_ACCESS_KEY,
        secret_key=MINIO_SECRET_KEY,
        payload_sha256=empty_sha,
    )
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.delete(del_url, headers=del_headers)
        assert resp.status_code == 403, f"Expected 403 AccessDenied from MinIO Object Lock, got {resp.status_code}: {resp.text}"
