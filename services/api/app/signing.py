"""
Dedicated Cryptographic Signing Boundary with Key Rotation, Revocation & Remote KMS Support (Task 5).
Preserves historical public keys so previously signed evidence manifests remain independently verifiable.
"""

from __future__ import annotations

import base64
import hashlib
from dataclasses import dataclass
from typing import Protocol

import httpx
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

from .crypto import KeyManager, SigningKey


@dataclass(frozen=True)
class SignatureResult:
    key_id: str
    signature: bytes
    algorithm: str = "Ed25519"
    signer_backend: str = "local_ed25519"


class SigningProvider(Protocol):
    def sign_digest(self, digest_hex: str) -> SignatureResult: ...
    def get_public_keys(self) -> dict[str, str]: ...
    def get_revoked_keys(self) -> set[str]: ...


class RotatableLocalSigner(KeyManager):
    """
    Extends KeyManager with key rotation and revocation while preserving historical
    verification public keys so exported manifests never break on rotation.
    """

    def __init__(self, active_key_id: str, private_key_b64: str = "") -> None:
        super().__init__(active_key_id, private_key_b64)
        self._revoked_keys: set[str] = set()

    def rotate_key(self, new_key_id: str, private_key_b64: str = "") -> str:
        """Rotate to a new Ed25519 signing key while retaining all historical public keys."""
        if new_key_id in self._revoked_keys:
            raise ValueError(f"Cannot rotate to revoked key_id: {new_key_id!r}")
        if private_key_b64:
            priv = Ed25519PrivateKey.from_private_bytes(base64.b64decode(private_key_b64.encode("ascii")))
        else:
            priv = Ed25519PrivateKey.generate()
        self._active = SigningKey(key_id=new_key_id, private_key=priv, public_key=priv.public_key())
        self._public_keys[new_key_id] = self._active.public_key_b64()
        return self._active.public_key_b64()

    def revoke_key(self, key_id: str) -> None:
        """Mark a key_id as revoked (cannot sign new events; historical public key kept for audit)."""
        if key_id == self._active.key_id:
            raise ValueError("Rotate to a new active key before revoking the current active key")
        self._revoked_keys.add(key_id)

    def sign_digest(self, digest_hex: str) -> SignatureResult:
        if self._active.key_id in self._revoked_keys:
            raise PermissionError(f"Active key {self._active.key_id!r} is revoked")
        return SignatureResult(
            key_id=self._active.key_id,
            signature=self._active.sign(digest_hex),
            algorithm="Ed25519",
            signer_backend="local_ed25519",
        )

    def get_revoked_keys(self) -> set[str]:
        return set(self._revoked_keys)


class HttpKmsSigner:
    """
    Remote KMS / Dedicated Signing Service boundary.
    API/Worker never holds raw Ed25519 private key bytes; sends only SHA-256 hex digests
    to the authenticated signing endpoint.
    """

    def __init__(
        self,
        *,
        endpoint: str,
        key_id: str,
        bearer_token: str,
        public_keys: dict[str, str],
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.endpoint = endpoint.rstrip("/")
        self.key_id = key_id
        self.bearer_token = bearer_token
        self._public_keys = dict(public_keys)
        self._transport = transport

    def sign_digest(self, digest_hex: str) -> SignatureResult:
        with httpx.Client(timeout=10.0, transport=self._transport) as client:
            resp = client.post(
                f"{self.endpoint}/v1/keys/{self.key_id}/sign",
                json={"digest_sha256": digest_hex, "algorithm": "Ed25519"},
                headers={"Authorization": f"Bearer {self.bearer_token}"},
            )
            resp.raise_for_status()
            sig_b64 = resp.json()["signature_b64"]
            return SignatureResult(
                key_id=self.key_id,
                signature=base64.b64decode(sig_b64.encode("ascii")),
                algorithm="Ed25519",
                signer_backend="remote_kms",
            )

    def get_public_keys(self) -> dict[str, str]:
        return dict(self._public_keys)

    def get_revoked_keys(self) -> set[str]:
        return set()
