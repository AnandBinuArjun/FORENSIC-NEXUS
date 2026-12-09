"""Cryptographic primitives: RFC 8785 JCS canonicalization, SHA-256, and Ed25519 signing."""

from __future__ import annotations

import base64
import hashlib
import json
import math
from dataclasses import dataclass
from typing import Any

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey


def _jcs_serialize_value(value: Any) -> str:
    """Serialize a JSON value according to RFC 8785 (JCS)."""
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            raise ValueError("NaN and Infinity are not valid in RFC 8785 JSON")
        if value == 0.0:
            return "0"
        # Python's repr/json.dumps uses shortest round-trip ES6-compatible representation
        s = json.dumps(value)
        if s.endswith(".0"):
            s = s[:-2]
        return s
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, (list, tuple)):
        return "[" + ",".join(_jcs_serialize_value(item) for item in value) + "]"
    if isinstance(value, dict):
        # RFC 8785 sorts object keys by UTF-16 code units
        sorted_items = sorted(value.items(), key=lambda kv: kv[0].encode("utf-16-be"))
        parts = [f"{json.dumps(k, ensure_ascii=False)}:{_jcs_serialize_value(v)}" for k, v in sorted_items]
        return "{" + ",".join(parts) + "}"
    raise TypeError(f"Unsupported type for RFC 8785 JCS: {type(value)!r}")


def jcs_canonicalize(data: Any) -> bytes:
    """Return UTF-8 encoded RFC 8785 canonical JSON bytes."""
    return _jcs_serialize_value(data).encode("utf-8")


def sha256_hex(data: bytes) -> str:
    """Return lowercase hex SHA-256 digest."""
    return hashlib.sha256(data).hexdigest()


@dataclass(frozen=True)
class SigningKey:
    """Ed25519 signing key pair with managed key ID."""

    key_id: str
    private_key: Ed25519PrivateKey
    public_key: Ed25519PublicKey

    def sign(self, digest_hex: str) -> bytes:
        """Sign a SHA-256 hex digest (ASCII bytes) using Ed25519."""
        return self.private_key.sign(digest_hex.encode("ascii"))

    def public_key_b64(self) -> str:
        """Return raw 32-byte Ed25519 public key encoded as base64."""
        raw = self.public_key.public_bytes(
            encoding=serialization.Encoding.Raw,
            format=serialization.PublicFormat.Raw,
        )
        return base64.b64encode(raw).decode("ascii")


def verify_ed25519_signature(public_key_b64: str, digest_hex: str, signature: bytes) -> bool:
    """Verify an Ed25519 signature over a hex digest."""
    try:
        raw_pub = base64.b64decode(public_key_b64.encode("ascii"))
        pub = Ed25519PublicKey.from_public_bytes(raw_pub)
        pub.verify(signature, digest_hex.encode("ascii"))
        return True
    except (ValueError, InvalidSignature):
        return False


class KeyManager:
    """Manages Ed25519 custody signing keys and historical verification keys."""

    def __init__(self, active_key_id: str, private_key_b64: str = "") -> None:
        if private_key_b64:
            raw_priv = base64.b64decode(private_key_b64.encode("ascii"))
            priv = Ed25519PrivateKey.from_private_bytes(raw_priv)
        else:
            # Deterministic dev-only fallback if no key configured (never used in prod per Settings validator)
            seed = hashlib.sha256(f"forensicnexus-dev-key:{active_key_id}".encode("utf-8")).digest()
            priv = Ed25519PrivateKey.from_private_bytes(seed)
        self._active = SigningKey(
            key_id=active_key_id,
            private_key=priv,
            public_key=priv.public_key(),
        )
        self._public_keys: dict[str, str] = {active_key_id: self._active.public_key_b64()}

    @property
    def active_key(self) -> SigningKey:
        """Return the active signing key."""
        return self._active

    def get_public_keys(self) -> dict[str, str]:
        """Return map of key_id -> base64 raw Ed25519 public key."""
        return dict(self._public_keys)
