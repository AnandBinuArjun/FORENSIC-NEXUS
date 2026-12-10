#!/usr/bin/env python3
"""Provision an S3 / MinIO bucket with Object Lock and Versioning enabled via SigV4."""

from __future__ import annotations

import hashlib
import os
import sys
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "services" / "api"))

from app.vault import _sign_s3_v4  # noqa: E402


def main() -> int:
    endpoint = os.environ.get("MINIO_TEST_ENDPOINT", "http://127.0.0.1:9000").rstrip("/")
    bucket = os.environ.get("MINIO_TEST_BUCKET", "forensicnexus-evidence")
    access_key = os.environ.get("MINIO_TEST_ACCESS_KEY", "fn_minio_admin")
    secret_key = os.environ.get("MINIO_TEST_SECRET_KEY", "fn_minio_ci_secret")

    url = f"{endpoint}/{bucket}"
    empty_sha = hashlib.sha256(b"").hexdigest()
    headers = _sign_s3_v4(
        "PUT",
        url,
        access_key=access_key,
        secret_key=secret_key,
        payload_sha256=empty_sha,
        extra_headers={"x-amz-bucket-object-lock-enabled": "true"},
    )
    resp = httpx.put(url, headers=headers, timeout=15.0)
    print(f"PUT {url} -> {resp.status_code} {resp.text}")
    if resp.status_code not in (200, 204, 409):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
