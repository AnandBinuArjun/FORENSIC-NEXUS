"""
Immutable Evidence Vault Gateway.

Provides two backends:
1. S3ObjectLockVault: Production S3-compatible Object Lock backend using bounded-memory streaming
   and S3 Multipart Uploads (supports evidence larger than system RAM), bucket versioning,
   COMPLIANCE-mode retention, legal holds, SSE-AES256, SigV4 signing, and storage config verification.
   Note: Pure-Python SigV4 + httpx is used to avoid heavy transitive SDK dependencies while remaining
   compatible with AWS S3 and MinIO Object Lock; organisations may swap in boto3 behind VaultBackend.
2. LocalDevVault: Local filesystem backend for development and restricted offline labs.
   - Linux/POSIX: Uses atomic O_CREAT | O_EXCL | O_NOFOLLOW file descriptors and Path.is_relative_to().
   - Windows: Uses Path.is_relative_to(), pre-open symlink checks, and atomic O_CREAT | O_EXCL (O_NOFOLLOW
     is unavailable on Win32).
   IMPORTANT: Local filesystem 0444 permissions are NOT genuine immutable WORM storage against privileged
   host administrators; production deployments MUST use S3ObjectLockVault.
"""

from __future__ import annotations

import hashlib
import hmac
import os
import re
import stat
import uuid
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import AsyncIterator, BinaryIO, Protocol
from urllib.parse import parse_qsl, quote, urlparse

import httpx

CHUNK_SIZE = 64 * 1024  # 64 KiB streaming read/hash chunk
DEFAULT_MULTIPART_SIZE = 8 * 1024 * 1024  # 8 MiB bounded S3 multipart buffer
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


def _open_exclusive_nofollow(path: Path) -> BinaryIO:
    """Atomically create a new file without following symlinks (O_CREAT|O_EXCL|O_NOFOLLOW on POSIX)."""
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL
    if hasattr(os, "O_NOFOLLOW"):
        flags |= os.O_NOFOLLOW
    if hasattr(os, "O_BINARY"):
        flags |= os.O_BINARY
    fd = os.open(str(path), flags, 0o600)
    return os.fdopen(fd, "wb")


class LocalDevVault:
    """
    Development and restricted offline local filesystem vault backend.
    NOT genuine immutable WORM storage; production requires S3ObjectLockVault.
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
            if len(s) >= 240 and not s.startswith("\\\\?\\"):
                return Path("\\\\?\\" + s)
        return p

    def _resolve_under(self, base: Path, rel_key: str) -> Path:
        """Resolve rel_key strictly inside base using canonical prefix checks, Path.is_relative_to, and symlink rejection."""
        if not rel_key or "\x00" in rel_key or rel_key.startswith(("/", "\\")):
            raise ValueError(f"Unsafe relative key: {rel_key!r}")
        parts = [p for p in rel_key.replace("\\", "/").split("/") if p]
        if not parts:
            raise ValueError(f"Empty relative key: {rel_key!r}")
        safe_parts = [_safe_segment(p) for p in parts]

        base_str = os.path.realpath(str(base))
        base_prefix = base_str + os.sep

        # Canonical containment check before any filesystem inspection (CodeQL py/path-injection barrier)
        candidate = os.path.normpath(os.path.join(base_str, *safe_parts))
        if not candidate.startswith(base_prefix):
            raise ValueError(f"Path escapes containment root: {rel_key!r}")

        # Reject symlinks at every intermediate and leaf segment
        for idx in range(1, len(safe_parts) + 1):
            step = os.path.normpath(os.path.join(base_str, *safe_parts[:idx]))
            if not step.startswith(base_prefix):
                raise ValueError(f"Path escapes containment root: {rel_key!r}")
            if os.path.islink(step):
                raise ValueError(f"Symlink component rejected: {safe_parts[idx - 1]!r}")

        resolved = os.path.realpath(candidate)
        if not resolved.startswith(base_prefix):
            raise ValueError(f"Path escapes containment root: {rel_key!r}")
        target = Path(resolved)
        if not target.is_relative_to(Path(base_str)) or target == Path(base_str):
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
            with _open_exclusive_nofollow(dest) as f:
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
        with open(src, "rb") as rf, _open_exclusive_nofollow(dest) as wf:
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
    # Decode & canonically encode query parameters once per AWS SigV4 (prevents double-encoding)
    query_parts = [
        f"{quote(qk, safe='-_.~')}={quote(qv, safe='-_.~')}"
        for qk, qv in sorted(parse_qsl(parsed.query, keep_blank_values=True))
    ]
    canonical_query = "&".join(query_parts)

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
    Production S3-compatible Object Lock vault backend using bounded-memory multipart streaming.
    Supports evidence larger than available system RAM without whole-file buffering.
    """

    def __init__(
        self,
        *,
        endpoint: str,
        bucket: str,
        access_key: str,
        secret_key: str,
        region: str = "us-east-1",
        part_size_bytes: int = DEFAULT_MULTIPART_SIZE,
        sse_mode: str | None = "AES256",
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.endpoint = endpoint.rstrip("/")
        self.bucket = _safe_segment(bucket)
        self.access_key = access_key
        self.secret_key = secret_key
        self.region = region
        self.part_size_bytes = part_size_bytes
        self.sse_mode = sse_mode
        self._transport = transport

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(timeout=120.0, transport=self._transport)

    def _bucket_url(self, query: str = "") -> str:
        base = f"{self.endpoint}/{self.bucket}"
        return f"{base}?{query}" if query else base

    def _object_url(self, key: str, query: str = "") -> str:
        base = f"{self.endpoint}/{self.bucket}/{key}"
        return f"{base}?{query}" if query else base

    async def verify_storage_configuration(self) -> dict[str, bool]:
        """Fail closed unless bucket versioning AND S3 Object Lock are enabled."""
        empty_sha = hashlib.sha256(b"").hexdigest()
        async with self._client() as client:
            v_url = self._bucket_url("versioning")
            v_resp = await client.get(
                v_url,
                headers=_sign_s3_v4("GET", v_url, access_key=self.access_key, secret_key=self.secret_key, region=self.region, payload_sha256=empty_sha),
            )
            v_resp.raise_for_status()
            versioning_ok = "<Status>Enabled</Status>" in v_resp.text

            l_url = self._bucket_url("object-lock")
            l_resp = await client.get(
                l_url,
                headers=_sign_s3_v4("GET", l_url, access_key=self.access_key, secret_key=self.secret_key, region=self.region, payload_sha256=empty_sha),
            )
            l_resp.raise_for_status()
            lock_ok = "<ObjectLockEnabled>Enabled</ObjectLockEnabled>" in l_resp.text

        if not (versioning_ok and lock_ok):
            raise RuntimeError(
                f"S3 bucket '{self.bucket}' fails security gate: versioning={versioning_ok}, object_lock={lock_ok}"
            )
        return {"versioning_enabled": True, "object_lock_enabled": True}

    async def _multipart_upload_stream(
        self,
        key: str,
        chunks: AsyncIterator[bytes],
        *,
        max_bytes: int,
        extra_init_headers: dict[str, str],
    ) -> tuple[str, int, str]:
        """Stream chunks via S3 Multipart Upload keeping RAM bounded to ~part_size_bytes. Returns (sha256, size, version_id)."""
        empty_sha = hashlib.sha256(b"").hexdigest()
        init_url = self._object_url(key, "uploads")
        async with self._client() as client:
            init_resp = await client.post(
                init_url,
                headers=_sign_s3_v4(
                    "POST",
                    init_url,
                    access_key=self.access_key,
                    secret_key=self.secret_key,
                    region=self.region,
                    payload_sha256=empty_sha,
                    extra_headers=extra_init_headers,
                ),
            )
            init_resp.raise_for_status()
            root = ET.fromstring(init_resp.text)
            upload_id = next((e.text for e in root.iter() if e.tag.endswith("UploadId") and e.text), None)
            if not upload_id:
                raise RuntimeError("S3 CreateMultipartUpload did not return UploadId")

            full_hasher = hashlib.sha256()
            total_bytes = 0
            part_buf = bytearray()
            part_num = 1
            etags: list[tuple[int, str]] = []

            async def _flush_part(data: bytes) -> None:
                nonlocal part_num
                p_url = self._object_url(key, f"partNumber={part_num}&uploadId={quote(upload_id, safe='')}")
                p_sha = hashlib.sha256(data).hexdigest()
                p_resp = await client.put(
                    p_url,
                    content=data,
                    headers=_sign_s3_v4(
                        "PUT",
                        p_url,
                        access_key=self.access_key,
                        secret_key=self.secret_key,
                        region=self.region,
                        payload_sha256=p_sha,
                    ),
                )
                p_resp.raise_for_status()
                etags.append((part_num, p_resp.headers.get("etag", f'"part-{part_num}"')))
                part_num += 1

            try:
                async for chunk in chunks:
                    if not chunk:
                        continue
                    total_bytes += len(chunk)
                    if total_bytes > max_bytes:
                        raise ValueError(f"Upload exceeds maximum allowed bytes ({max_bytes})")
                    full_hasher.update(chunk)
                    part_buf.extend(chunk)
                    while len(part_buf) >= self.part_size_bytes:
                        await _flush_part(bytes(part_buf[: self.part_size_bytes]))
                        del part_buf[: self.part_size_bytes]
                if part_buf or part_num == 1:
                    await _flush_part(bytes(part_buf))

                xml_parts = "".join(f"<Part><PartNumber>{n}</PartNumber><ETag>{et}</ETag></Part>" for n, et in etags)
                complete_body = f"<CompleteMultipartUpload>{xml_parts}</CompleteMultipartUpload>".encode("utf-8")
                c_url = self._object_url(key, f"uploadId={quote(upload_id, safe='')}")
                c_resp = await client.post(
                    c_url,
                    content=complete_body,
                    headers=_sign_s3_v4(
                        "POST",
                        c_url,
                        access_key=self.access_key,
                        secret_key=self.secret_key,
                        region=self.region,
                        payload_sha256=hashlib.sha256(complete_body).hexdigest(),
                        extra_headers={"content-type": "application/xml"},
                    ),
                )
                c_resp.raise_for_status()
                version_id = c_resp.headers.get("x-amz-version-id", "")
                return full_hasher.hexdigest(), total_bytes, version_id
            except Exception:
                # Abort incomplete multipart upload so orphaned parts never linger
                abort_url = self._object_url(key, f"uploadId={quote(upload_id, safe='')}")
                await client.delete(
                    abort_url,
                    headers=_sign_s3_v4(
                        "DELETE",
                        abort_url,
                        access_key=self.access_key,
                        secret_key=self.secret_key,
                        region=self.region,
                        payload_sha256=empty_sha,
                    ),
                )
                raise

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
        init_hdrs: dict[str, str] = {}
        if self.sse_mode:
            init_hdrs["x-amz-server-side-encryption"] = self.sse_mode
        digest, total, _ = await self._multipart_upload_stream(
            key,
            chunks,
            max_bytes=max_bytes,
            extra_init_headers=init_hdrs,
        )
        return StagedObject(quarantine_key=key, size_bytes=total, sha256=digest)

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

        async def _stream_quarantine() -> AsyncIterator[bytes]:
            async with self._client() as client:
                async with client.stream(
                    "GET",
                    q_url,
                    headers=_sign_s3_v4(
                        "GET", q_url, access_key=self.access_key, secret_key=self.secret_key, region=self.region, payload_sha256=empty_sha
                    ),
                ) as resp:
                    if resp.status_code == 404:
                        raise FileNotFoundError(f"Quarantined S3 object not found: {quarantine_key}")
                    resp.raise_for_status()
                    async for chunk in resp.aiter_bytes(CHUNK_SIZE):
                        yield chunk

        extra = {
            "x-amz-object-lock-mode": "COMPLIANCE",
            "x-amz-object-lock-retain-until-date": ru.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "x-amz-object-lock-legal-hold": "ON" if legal_hold else "OFF",
        }
        if self.sse_mode:
            extra["x-amz-server-side-encryption"] = self.sse_mode
        sha, total, version_id = await self._multipart_upload_stream(
            obj_key,
            _stream_quarantine(),
            max_bytes=100 * 1024 * 1024 * 1024,  # 100 GiB safety ceiling
            extra_init_headers=extra,
        )
        if not version_id:
            raise RuntimeError("S3 bucket did not return x-amz-version-id; bucket versioning/Object Lock required")

        await self.delete_quarantine(quarantine_key)
        return LockedObject(
            object_key=obj_key,
            object_version=version_id,
            size_bytes=total,
            sha256=sha,
            retain_until=ru,
        )

    async def compute_vault_digest(self, object_key: str, object_version: str) -> tuple[str, int]:
        """Stream versioned S3 object in 64 KiB chunks to compute SHA-256 without buffering in RAM."""
        url = self._object_url(object_key, query=f"versionId={quote(object_version, safe='')}")
        empty_sha = hashlib.sha256(b"").hexdigest()
        headers = _sign_s3_v4(
            "GET", url, access_key=self.access_key, secret_key=self.secret_key, region=self.region, payload_sha256=empty_sha
        )
        hasher = hashlib.sha256()
        total = 0
        async with self._client() as client:
            async with client.stream("GET", url, headers=headers) as resp:
                resp.raise_for_status()
                async for chunk in resp.aiter_bytes(CHUNK_SIZE):
                    hasher.update(chunk)
                    total += len(chunk)
        return hasher.hexdigest(), total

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

    async def set_legal_hold(self, object_key: str, object_version: str, enabled: bool) -> None:
        url = self._object_url(object_key, query=f"legal-hold&versionId={quote(object_version, safe='')}")
        body = f'<LegalHold xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Status>{"ON" if enabled else "OFF"}</Status></LegalHold>'.encode("utf-8")
        headers = _sign_s3_v4(
            "PUT",
            url,
            access_key=self.access_key,
            secret_key=self.secret_key,
            region=self.region,
            payload_sha256=hashlib.sha256(body).hexdigest(),
            extra_headers={"content-type": "application/xml"},
        )
        async with self._client() as client:
            resp = await client.put(url, content=body, headers=headers)
            resp.raise_for_status()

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
