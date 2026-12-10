"""
Immutable Evidence Vault Gateway.

Provides two backends:
1. S3ObjectLockVault: Genuine S3-compatible Object Lock (COMPLIANCE retention, bucket versioning,
   legal holds, SSE-AES256, SigV4 signing, version-pinned reads) for production deployments.
2. LocalDevVault: Local filesystem backend for development and restricted offline labs.
   IMPORTANT: Local POSIX/NTFS 0444 read-only permissions are NOT genuine immutable WORM storage
   against privileged host administrators; production requires S3ObjectLockVault.
"""

from __future__ import annotations

import hashlib
import hmac
import os
import re
import stat
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import AsyncIterator, Protocol
from urllib.parse import quote, urlparse

import httpx

CHUNK_SIZE = 64 * 1024  # 64 KiB streaming buffer
SAFE_SEGMENT_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$")


@dataclass(frozen=True)
class StagedObject:
    quarantine_key: str
    size_bytes: int
    sha256: str


@dataclass(frozen=True)
class LockedObject:
    object_key: str
    object_version: str
    size_bytes: int
    sha256: str
    retain_until: datetime


class VaultBackend(Protocol):
    """Protocol for immutable evidence object storage."""

    async def stage_stream(
        self,
        tenant_id: str,
        case_id: str,
        evidence_id: str,
        session_id: str,
        chunks: AsyncIterator[bytes],
        max_bytes: int,
    ) -> StagedObject: ...

    async def verify_and_lock(
        self,
        tenant_id: str,
        case_id: str,
        evidence_id: str,
        quarantine_key: str,
        retain_until: datetime,
        legal_hold: bool = False,
    ) -> LockedObject: ...

    async def compute_vault_digest(self, object_key: str, object_version: str) -> tuple[str, int]: ...

    async def read_slice(self, object_key: str, object_version: str, offset: int, length: int) -> tuple[bytes, int]: ...

    async def delete_quarantine(self, quarantine_key: str) -> None: ...

    async def dispose_vault_object(
        self, object_key: str, object_version: str, retain_until: datetime | None, legal_hold: bool
    ) -> str: ...


def _safe_segment(value: str) -> str:
    """Strictly validate an evidence/tenant/case/session identifier segment."""
    if (
        not value
        or "\x00" in value
        or "/" in value
        or "\\" in value
        or ":" in value
        or ".." in value
        or not SAFE_SEGMENT_RE.match(value)
    ):
        raise ValueError(f"Unsafe or malformed identifier segment: {value!r}")
    return value


def _validate_version_matches_key(object_key: str, object_version: str) -> None:
    """Prevent storage version substitution when reading or disposing local versioned objects."""
    _safe_segment(object_version)
    expected_suffix = f"/{object_version}.bin"
    if not object_key.endswith(expected_suffix):
        raise ValueError(f"Object version {object_version!r} does not match object_key {object_key!r}")


class LocalDevVault:
    """
    Development and restricted offline local filesystem vault backend.

    Security controls:
    - Path-aware containment using Path.is_relative_to() (immune to sibling-prefix bypasses).
    - Symlink rejection on target and all ancestor directories under the vault root.
    - Atomic exclusive creation ('xb') preventing concurrent upload overwrite or replacement.
    - Version-to-key binding preventing storage version substitution.

    Limitation: Local filesystem 0444 permissions are NOT genuine immutable WORM storage
    against root/Administrator host access. Production deployments MUST use S3ObjectLockVault.
    """

    def __init__(self, root_dir: Path) -> None:
        self.root_dir = root_dir.resolve()
        self.quarantine_dir = (self.root_dir / "quarantine").resolve()
        self.vault_dir = (self.root_dir / "vault").resolve()
        self.quarantine_dir.mkdir(parents=True, exist_ok=True)
        self.vault_dir.mkdir(parents=True, exist_ok=True)

    def _to_os_path(self, p: Path) -> Path:
        if os.name == "nt":
            s = str(p)
            if not s.startswith("\\\\?\\"):
                return Path("\\\\?\\" + s)
        return p

    def _resolve_under(self, base: Path, rel_key: str) -> Path:
        """Resolve rel_key strictly inside base using Path.is_relative_to and reject symlinks."""
        if not rel_key or "\x00" in rel_key or rel_key.startswith(("/", "\\")):
            raise ValueError(f"Unsafe relative key: {rel_key!r}")
        parts = [p for p in rel_key.replace("\\", "/").split("/") if p]
        if not parts or any(p in (".", "..") or ":" in p for p in parts):
            raise ValueError(f"Path traversal segment rejected: {rel_key!r}")

        base_resolved = base.resolve()
        # Walk each component checking for symlinks before resolving
        cursor = base_resolved
        for part in parts:
            cursor = cursor / part
            if cursor.is_symlink():
                raise ValueError(f"Symlink component rejected: {part!r}")

        target = cursor.resolve()
        if not target.is_relative_to(base_resolved) or target == base_resolved:
            raise ValueError(f"Path escapes containment root: {rel_key!r}")
        return self._to_os_path(target)

    async def stage_stream(
        self,
        tenant_id: str,
        case_id: str,
        evidence_id: str,
        session_id: str,
        chunks: AsyncIterator[bytes],
        max_bytes: int,
    ) -> StagedObject:
        rel_key = "/".join(
            [
                _safe_segment(tenant_id),
                _safe_segment(case_id),
                _safe_segment(evidence_id),
                f"{_safe_segment(session_id)}.part",
            ]
        )
        dest = self._resolve_under(self.quarantine_dir, rel_key)
        dest.parent.mkdir(parents=True, exist_ok=True)

        hasher = hashlib.sha256()
        total = 0
        try:
            # Atomic exclusive creation prevents concurrent upload overwrite race conditions
            with open(dest, "xb") as f:
                async for chunk in chunks:
                    if not chunk:
                        continue
                    total += len(chunk)
                    if total > max_bytes:
                        f.close()
                        dest.unlink(missing_ok=True)
                        raise ValueError(f"Upload exceeds maximum allowed bytes ({max_bytes})")
                    hasher.update(chunk)
                    f.write(chunk)
                f.flush()
                os.fsync(f.fileno())
        except FileExistsError as exc:
            raise ValueError(f"Concurrent or duplicate upload rejected for session {session_id}") from exc

        return StagedObject(quarantine_key=rel_key, size_bytes=total, sha256=hasher.hexdigest())

    async def verify_and_lock(
        self,
        tenant_id: str,
        case_id: str,
        evidence_id: str,
        quarantine_key: str,
        retain_until: datetime,
        legal_hold: bool = False,
    ) -> LockedObject:
        src = self._resolve_under(self.quarantine_dir, quarantine_key)
        if not src.exists():
            raise FileNotFoundError(f"Quarantined object not found: {quarantine_key}")

        version_id = str(uuid.uuid4())
        obj_key = "/".join(
            [
                _safe_segment(tenant_id),
                _safe_segment(case_id),
                _safe_segment(evidence_id),
                f"{version_id}.bin",
            ]
        )
        dest = self._resolve_under(self.vault_dir, obj_key)
        dest.parent.mkdir(parents=True, exist_ok=True)

        hasher = hashlib.sha256()
        total = 0
        with open(src, "rb") as rf, open(dest, "xb") as wf:
            while True:
                buf = rf.read(CHUNK_SIZE)
                if not buf:
                    break
                hasher.update(buf)
                wf.write(buf)
                total += len(buf)
            wf.flush()
            os.fsync(wf.fileno())

        os.chmod(dest, stat.S_IRUSR | stat.S_IRGRP | stat.S_IROTH)
        src.unlink(missing_ok=True)

        return LockedObject(
            object_key=obj_key,
            object_version=version_id,
            size_bytes=total,
            sha256=hasher.hexdigest(),
            retain_until=retain_until,
        )

    async def compute_vault_digest(self, object_key: str, object_version: str) -> tuple[str, int]:
        _validate_version_matches_key(object_key, object_version)
        path = self._resolve_under(self.vault_dir, object_key)
        if not path.exists():
            raise FileNotFoundError(f"Vault object not found: {object_key}")
        hasher = hashlib.sha256()
        total = 0
        with open(path, "rb") as f:
            while True:
                buf = f.read(CHUNK_SIZE)
                if not buf:
                    break
                hasher.update(buf)
                total += len(buf)
        return hasher.hexdigest(), total

    async def read_slice(self, object_key: str, object_version: str, offset: int, length: int) -> tuple[bytes, int]:
        _validate_version_matches_key(object_key, object_version)
        path = self._resolve_under(self.vault_dir, object_key)
        if not path.exists():
            raise FileNotFoundError(f"Vault object not found: {object_key}")
        total_size = path.stat().st_size
        with open(path, "rb") as f:
            f.seek(offset)
            data = f.read(length)
        return data, total_size

    async def delete_quarantine(self, quarantine_key: str) -> None:
        src = self._resolve_under(self.quarantine_dir, quarantine_key)
        src.unlink(missing_ok=True)

    async def dispose_vault_object(
        self, object_key: str, object_version: str, retain_until: datetime | None, legal_hold: bool
    ) -> str:
        _validate_version_matches_key(object_key, object_version)
        if legal_hold:
            raise PermissionError("Cannot dispose object under active legal hold")
        now = datetime.now(timezone.utc)
        if retain_until is not None:
            ru = retain_until if retain_until.tzinfo else retain_until.replace(tzinfo=timezone.utc)
            if ru > now:
                raise PermissionError(f"Retention lock active until {ru.isoformat()}")
        path = self._resolve_under(self.vault_dir, object_key)
        if path.exists():
            os.chmod(path, stat.S_IWUSR | stat.S_IRUSR)
            path.unlink()
        return f"local-dev-disposed:{object_key}@{object_version}:{now.isoformat()}"


# Backwards-compatible alias for existing imports
LocalWormVault = LocalDevVault


def _sign_s3_v4(
    method: str,
    url: str,
    *,
    access_key: str,
    secret_key: str,
    region: str = "us-east-1",
    payload_sha256: str,
    extra_headers: dict[str, str] | None = None,
) -> dict[str, str]:
    """Compute AWS Signature Version 4 headers for S3-compatible Object Lock requests."""
    parsed = urlparse(url)
    now = datetime.now(timezone.utc)
    amz_date = now.strftime("%Y%m%dT%H%M%SZ")
    date_stamp = now.strftime("%Y%m%d")

    headers = {
        "host": parsed.netloc,
        "x-amz-content-sha256": payload_sha256,
        "x-amz-date": amz_date,
    }
    if extra_headers:
        for k, v in extra_headers.items():
            headers[k.lower()] = v.strip()

    signed_header_names = sorted(headers.keys())
    canonical_headers = "".join(f"{k}:{headers[k]}\n" for k in signed_header_names)
    signed_headers_str = ";".join(signed_header_names)
    canonical_uri = quote(parsed.path or "/", safe="/~")
    canonical_query = parsed.query

    canonical_request = "\n".join(
        [method.upper(), canonical_uri, canonical_query, canonical_headers, signed_headers_str, payload_sha256]
    )
    credential_scope = f"{date_stamp}/{region}/s3/aws4_request"
    string_to_sign = "\n".join(
        [
            "AWS4-HMAC-SHA256",
            amz_date,
            credential_scope,
            hashlib.sha256(canonical_request.encode("utf-8")).hexdigest(),
        ]
    )

    def _hmac(key: bytes, msg: str) -> bytes:
        return hmac.new(key, msg.encode("utf-8"), hashlib.sha256).digest()

    k_date = _hmac(f"AWS4{secret_key}".encode("utf-8"), date_stamp)
    k_region = _hmac(k_date, region)
    k_service = _hmac(k_region, "s3")
    k_signing = _hmac(k_service, "aws4_request")
    signature = hmac.new(k_signing, string_to_sign.encode("utf-8"), hashlib.sha256).hexdigest()

    headers["authorization"] = (
        f"AWS4-HMAC-SHA256 Credential={access_key}/{credential_scope}, "
        f"SignedHeaders={signed_headers_str}, Signature={signature}"
    )
    return headers


class S3ObjectLockVault:
    """
    Production S3-compatible Object Lock vault backend (AWS S3 / MinIO Object Lock).
    Enforces:
    - Bucket versioning & authoritative x-amz-version-id tracking
    - Object Lock COMPLIANCE retention (x-amz-object-lock-mode / retain-until-date)
    - Object Lock Legal Hold (x-amz-object-lock-legal-hold)
    - Server-side encryption (x-amz-server-side-encryption: AES256)
    - Version-pinned reads and auditable disposition
    """

    def __init__(
        self,
        *,
        endpoint: str,
        bucket: str,
        access_key: str,
        secret_key: str,
        region: str = "us-east-1",
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.endpoint = endpoint.rstrip("/")
        self.bucket = _safe_segment(bucket)
        self.access_key = access_key
        self.secret_key = secret_key
        self.region = region
        self._transport = transport

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(timeout=60.0, transport=self._transport)

    def _object_url(self, key: str, query: str = "") -> str:
        base = f"{self.endpoint}/{self.bucket}/{key}"
        return f"{base}?{query}" if query else base

    async def stage_stream(
        self,
        tenant_id: str,
        case_id: str,
        evidence_id: str,
        session_id: str,
        chunks: AsyncIterator[bytes],
        max_bytes: int,
    ) -> StagedObject:
        key = "/".join(
            [
                "quarantine",
                _safe_segment(tenant_id),
                _safe_segment(case_id),
                _safe_segment(evidence_id),
                f"{_safe_segment(session_id)}.part",
            ]
        )
        buf = bytearray()
        hasher = hashlib.sha256()
        async for chunk in chunks:
            if not chunk:
                continue
            if len(buf) + len(chunk) > max_bytes:
                raise ValueError(f"Upload exceeds maximum allowed bytes ({max_bytes})")
            buf.extend(chunk)
            hasher.update(chunk)

        digest = hasher.hexdigest()
        url = self._object_url(key)
        headers = _sign_s3_v4(
            "PUT",
            url,
            access_key=self.access_key,
            secret_key=self.secret_key,
            region=self.region,
            payload_sha256=digest,
            extra_headers={"x-amz-server-side-encryption": "AES256"},
        )
        async with self._client() as client:
            resp = await client.put(url, content=bytes(buf), headers=headers)
            resp.raise_for_status()
        return StagedObject(quarantine_key=key, size_bytes=len(buf), sha256=digest)

    async def verify_and_lock(
        self,
        tenant_id: str,
        case_id: str,
        evidence_id: str,
        quarantine_key: str,
        retain_until: datetime,
        legal_hold: bool = False,
    ) -> LockedObject:
        q_url = self._object_url(quarantine_key)
        empty_sha = hashlib.sha256(b"").hexdigest()
        get_headers = _sign_s3_v4(
            "GET", q_url, access_key=self.access_key, secret_key=self.secret_key, region=self.region, payload_sha256=empty_sha
        )
        async with self._client() as client:
            q_resp = await client.get(q_url, headers=get_headers)
            if q_resp.status_code == 404:
                raise FileNotFoundError(f"Quarantined S3 object not found: {quarantine_key}")
            q_resp.raise_for_status()
            data = q_resp.content

        sha = hashlib.sha256(data).hexdigest()
        ru = retain_until if retain_until.tzinfo else retain_until.replace(tzinfo=timezone.utc)
        obj_key = "/".join(
            [
                "vault",
                _safe_segment(tenant_id),
                _safe_segment(case_id),
                _safe_segment(evidence_id),
                f"{uuid.uuid4()}.bin",
            ]
        )
        v_url = self._object_url(obj_key)
        extra = {
            "x-amz-server-side-encryption": "AES256",
            "x-amz-object-lock-mode": "COMPLIANCE",
            "x-amz-object-lock-retain-until-date": ru.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "x-amz-object-lock-legal-hold": "ON" if legal_hold else "OFF",
        }
        put_headers = _sign_s3_v4(
            "PUT", v_url, access_key=self.access_key, secret_key=self.secret_key, region=self.region, payload_sha256=sha, extra_headers=extra
        )
        async with self._client() as client:
            put_resp = await client.put(v_url, content=data, headers=put_headers)
            put_resp.raise_for_status()
            version_id = put_resp.headers.get("x-amz-version-id")
            if not version_id:
                raise RuntimeError("S3 bucket did not return x-amz-version-id; bucket versioning/Object Lock required")

        await self.delete_quarantine(quarantine_key)
        return LockedObject(
            object_key=obj_key,
            object_version=version_id,
            size_bytes=len(data),
            sha256=sha,
            retain_until=ru,
        )

    async def compute_vault_digest(self, object_key: str, object_version: str) -> tuple[str, int]:
        url = self._object_url(object_key, query=f"versionId={quote(object_version, safe='')}")
        empty_sha = hashlib.sha256(b"").hexdigest()
        headers = _sign_s3_v4(
            "GET", url, access_key=self.access_key, secret_key=self.secret_key, region=self.region, payload_sha256=empty_sha
        )
        async with self._client() as client:
            resp = await client.get(url, headers=headers)
            resp.raise_for_status()
            return hashlib.sha256(resp.content).hexdigest(), len(resp.content)

    async def read_slice(self, object_key: str, object_version: str, offset: int, length: int) -> tuple[bytes, int]:
        url = self._object_url(object_key, query=f"versionId={quote(object_version, safe='')}")
        empty_sha = hashlib.sha256(b"").hexdigest()
        headers = _sign_s3_v4(
            "GET",
            url,
            access_key=self.access_key,
            secret_key=self.secret_key,
            region=self.region,
            payload_sha256=empty_sha,
            extra_headers={"range": f"bytes={offset}-{offset + length - 1}"},
        )
        async with self._client() as client:
            resp = await client.get(url, headers=headers)
            resp.raise_for_status()
            content_range = resp.headers.get("content-range", "")
            total = int(content_range.split("/")[-1]) if "/" in content_range else len(resp.content)
            return resp.content, total

    async def delete_quarantine(self, quarantine_key: str) -> None:
        url = self._object_url(quarantine_key)
        empty_sha = hashlib.sha256(b"").hexdigest()
        headers = _sign_s3_v4(
            "DELETE", url, access_key=self.access_key, secret_key=self.secret_key, region=self.region, payload_sha256=empty_sha
        )
        async with self._client() as client:
            await client.delete(url, headers=headers)

    async def dispose_vault_object(
        self, object_key: str, object_version: str, retain_until: datetime | None, legal_hold: bool
    ) -> str:
        if legal_hold:
            raise PermissionError("Cannot dispose S3 Object Lock object under active legal hold")
        now = datetime.now(timezone.utc)
        if retain_until is not None:
            ru = retain_until if retain_until.tzinfo else retain_until.replace(tzinfo=timezone.utc)
            if ru > now:
                raise PermissionError(f"S3 COMPLIANCE retention active until {ru.isoformat()}")
        url = self._object_url(object_key, query=f"versionId={quote(object_version, safe='')}")
        empty_sha = hashlib.sha256(b"").hexdigest()
        headers = _sign_s3_v4(
            "DELETE", url, access_key=self.access_key, secret_key=self.secret_key, region=self.region, payload_sha256=empty_sha
        )
        async with self._client() as client:
            resp = await client.delete(url, headers=headers)
            resp.raise_for_status()
        return f"s3-object-lock-disposed:{self.bucket}/{object_key}@{object_version}:{now.isoformat()}"


def create_vault(settings: object) -> VaultBackend:
    """Instantiate configured vault backend (S3ObjectLockVault for s3, LocalDevVault for local_worm)."""
    backend = getattr(settings, "vault_backend", "local_worm")
    if backend == "s3":
        return S3ObjectLockVault(
            endpoint=getattr(settings, "s3_endpoint"),
            bucket=getattr(settings, "evidence_bucket"),
            access_key=getattr(settings, "s3_access_key"),
            secret_key=getattr(settings, "s3_secret_key"),
        )
    return LocalDevVault(getattr(settings, "local_vault_dir"))
