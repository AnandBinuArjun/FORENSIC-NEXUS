"""Immutable Object Vault Gateway with streaming SHA-256 and WORM retention enforcement."""

from __future__ import annotations

import hashlib
import os
import stat
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import AsyncIterator, Protocol


CHUNK_SIZE = 64 * 1024  # 64 KiB streaming buffer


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
    ) -> LockedObject: ...

    async def compute_vault_digest(self, object_key: str, object_version: str) -> tuple[str, int]: ...

    async def read_slice(self, object_key: str, object_version: str, offset: int, length: int) -> tuple[bytes, int]: ...

    async def delete_quarantine(self, quarantine_key: str) -> None: ...

    async def dispose_vault_object(
        self, object_key: str, object_version: str, retain_until: datetime | None, legal_hold: bool
    ) -> str: ...


def _safe_segment(value: str) -> str:
    """Reject any path traversal characters in object key segments."""
    if not value or "/" in value or "\\" in value or ".." in value or value in (".", ".."):
        raise ValueError(f"Unsafe path segment: {value!r}")
    return value


class LocalWormVault:
    """
    Local filesystem WORM-enforced vault backend for development, air-gap, and testing.
    Enforces read-only permissions (0444) on finalized vault objects and checks retention/hold before disposal.
    """

    def __init__(self, root_dir: Path) -> None:
        self.root_dir = root_dir.resolve()
        self.quarantine_dir = self.root_dir / "quarantine"
        self.vault_dir = self.root_dir / "vault"
        self.quarantine_dir.mkdir(parents=True, exist_ok=True)
        self.vault_dir.mkdir(parents=True, exist_ok=True)

    def _resolve_under(self, base: Path, rel_key: str) -> Path:
        target = (base / rel_key).resolve()
        if not str(target).startswith(str(base)):
            raise ValueError("Path traversal detected")
        if os.name == "nt":
            s = str(target)
            if not s.startswith("\\\\?\\"):
                return Path("\\\\?\\" + s)
        return target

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
        with open(dest, "wb") as f:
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

        return StagedObject(quarantine_key=rel_key, size_bytes=total, sha256=hasher.hexdigest())

    async def verify_and_lock(
        self,
        tenant_id: str,
        case_id: str,
        evidence_id: str,
        quarantine_key: str,
        retain_until: datetime,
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
        with open(src, "rb") as rf, open(dest, "wb") as wf:
            while True:
                buf = rf.read(CHUNK_SIZE)
                if not buf:
                    break
                hasher.update(buf)
                wf.write(buf)
                total += len(buf)
            wf.flush()
            os.fsync(wf.fileno())

        # Enforce read-only WORM permission at filesystem level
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
        return f"local-worm-disposed:{object_key}@{object_version}:{now.isoformat()}"
