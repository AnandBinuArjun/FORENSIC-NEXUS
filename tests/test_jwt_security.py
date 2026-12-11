"""JWT verification security regression tests (PyJWT migration; algorithm-confusion hardening)."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time

import jwt
import pytest
from cryptography.hazmat.primitives import serialization

from app.auth import get_dev_idp, verify_bearer_token
from app.config import Settings
from app.errors import ProblemException
from tests.conftest import mint_token


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _settings() -> Settings:
    return Settings(environment="test", auth_mode="dev_local_jwks")


@pytest.mark.asyncio
async def test_valid_rs256_token_accepted() -> None:
    user = await verify_bearer_token(mint_token("alice"), _settings())
    assert user.subject == "alice"


@pytest.mark.asyncio
async def test_alg_none_rejected() -> None:
    header = _b64(json.dumps({"alg": "none", "typ": "JWT", "kid": "dev-local-rs256-1"}).encode())
    payload = _b64(json.dumps({"sub": "mallory", "exp": int(time.time()) + 600}).encode())
    with pytest.raises(ProblemException) as exc:
        await verify_bearer_token(f"{header}.{payload}.", _settings())
    assert exc.value.status == 401


@pytest.mark.asyncio
async def test_hs256_public_key_confusion_rejected() -> None:
    """Classic algorithm confusion: HS256 token signed using the RSA public key bytes as the HMAC secret."""
    idp = get_dev_idp()
    pub_pem = (
        idp._private_key.public_key()  # noqa: SLF001 - test-only access to dev IdP key
        .public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo)
    )
    s = _settings()
    header = _b64(json.dumps({"alg": "HS256", "typ": "JWT", "kid": "dev-local-rs256-1"}).encode())
    now = int(time.time())
    payload = _b64(
        json.dumps(
            {"sub": "mallory", "iss": s.oidc_issuer, "aud": s.oidc_audience, "exp": now + 600, "nbf": now - 5}
        ).encode()
    )
    sig = _b64(hmac.new(pub_pem, f"{header}.{payload}".encode(), hashlib.sha256).digest())
    with pytest.raises(ProblemException) as exc:
        await verify_bearer_token(f"{header}.{payload}.{sig}", s)
    assert exc.value.status == 401


@pytest.mark.asyncio
async def test_wrong_audience_issuer_and_expired_rejected() -> None:
    s = _settings()
    for bad in (
        mint_token("alice", audience="other-api"),
        mint_token("alice", issuer="https://evil.example/realms/x"),
        mint_token("alice", expires_in=-120),
    ):
        with pytest.raises(ProblemException) as exc:
            await verify_bearer_token(bad, s)
        assert exc.value.status == 401


@pytest.mark.asyncio
async def test_tampered_signature_rejected() -> None:
    tok = mint_token("alice")
    h, p, sig = tok.split(".")
    flipped = ("A" if sig[0] != "A" else "B") + sig[1:]
    with pytest.raises(ProblemException) as exc:
        await verify_bearer_token(f"{h}.{p}.{flipped}", _settings())
    assert exc.value.status == 401
    assert jwt.__name__ == "jwt"
