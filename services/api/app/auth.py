"""OIDC JWT authentication, deny-by-default case membership, and RBAC."""

from __future__ import annotations

import json
import time
from dataclasses import dataclass
from typing import Any

import httpx
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from jwt import PyJWK, PyJWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .config import Settings, get_settings
from .db import set_rls_context
from .errors import ProblemException
from .models import Membership

bearer_scheme = HTTPBearer(auto_error=False)
DEFAULT_TENANT_ID = "00000000-0000-0000-0000-000000000001"


@dataclass(frozen=True)
class CurrentUser:
    """Authenticated OIDC principal."""

    subject: str
    tenant_id: str
    email: str | None = None


class DevLocalIdP:
    """Deterministic local RSA OIDC keypair for development and automated tests only."""

    def __init__(self) -> None:
        self._private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        self._kid = "dev-local-rs256-1"
        self.private_pem = self._private_key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption(),
        ).decode("ascii")
        pub_numbers = self._private_key.public_key().public_numbers()
        self.jwk = {
            "kty": "RSA",
            "kid": self._kid,
            "use": "sig",
            "alg": "RS256",
            "n": _int_to_b64url(pub_numbers.n),
            "e": _int_to_b64url(pub_numbers.e),
        }

    def issue_token(
        self,
        subject: str,
        *,
        tenant_id: str = DEFAULT_TENANT_ID,
        issuer: str,
        audience: str,
        expires_in: int = 3600,
    ) -> str:
        """Mint a signed RS256 JWT for local dev/tests."""
        now = int(time.time())
        claims = {
            "sub": subject,
            "tenant_id": tenant_id,
            "iss": issuer,
            "aud": audience,
            "iat": now,
            "nbf": now - 5,
            "exp": now + expires_in,
        }
        return jwt.encode(claims, self.private_pem, algorithm="RS256", headers={"kid": self._kid})


def _int_to_b64url(val: int) -> str:
    import base64

    byte_len = (val.bit_length() + 7) // 8
    raw = val.to_bytes(byte_len, "big")
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


_KTY_TO_ALG = {"RSA": "RS256", "EC": "ES256", "OKP": "EdDSA"}

_DEV_IDP = DevLocalIdP()
_JWKS_CACHE: dict[str, tuple[float, list[dict[str, Any]]]] = {}


def get_dev_idp() -> DevLocalIdP:
    """Return the process-wide dev/test OIDC provider."""
    return _DEV_IDP


async def _fetch_jwks(jwks_url: str) -> list[dict[str, Any]]:
    now = time.time()
    cached = _JWKS_CACHE.get(jwks_url)
    if cached and (now - cached[0]) < 300:
        return cached[1]
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(jwks_url)
        resp.raise_for_status()
        keys = resp.json().get("keys", [])
        _JWKS_CACHE[jwks_url] = (now, keys)
        return keys


async def verify_bearer_token(token: str, settings: Settings) -> CurrentUser:
    """Validate OIDC JWT signature, issuer, audience, and expiry."""
    try:
        unverified_header = jwt.get_unverified_header(token)
    except PyJWTError as exc:
        raise ProblemException(401, "Unauthorized", "Malformed JWT header") from exc

    alg = unverified_header.get("alg")
    if alg not in ("RS256", "ES256", "EdDSA"):
        raise ProblemException(401, "Unauthorized", "Unsupported or disallowed JWT algorithm")

    if settings.auth_mode == "dev_local_jwks":
        keys = [_DEV_IDP.jwk]
    else:
        keys = await _fetch_jwks(settings.oidc_jwks_url)

    kid = unverified_header.get("kid")
    key_dict = next((k for k in keys if not kid or k.get("kid") == kid), None)
    if key_dict is None:
        raise ProblemException(401, "Unauthorized", "Signing key not found in JWKS")

    # Pin the verification algorithm to the JWK key type (prevents algorithm-confusion attacks):
    # the token header 'alg' must equal the algorithm implied by the trusted key's 'kty'.
    expected_alg = _KTY_TO_ALG.get(str(key_dict.get("kty", "")))
    if expected_alg is None or alg != expected_alg:
        raise ProblemException(401, "Unauthorized", "JWT algorithm does not match trusted signing key type")

    try:
        verification_key = PyJWK.from_dict(key_dict).key
        claims = jwt.decode(
            token,
            verification_key,
            algorithms=[expected_alg],
            audience=settings.oidc_audience,
            issuer=settings.oidc_issuer,
            options={"require": ["exp", "sub", "iss", "aud"]},
        )
    except PyJWTError as exc:
        raise ProblemException(401, "Unauthorized", f"Invalid token: {exc}") from exc

    subject = str(claims["sub"])
    tenant_id = str(claims.get("tenant_id") or DEFAULT_TENANT_ID)
    email = claims.get("email")
    return CurrentUser(subject=subject, tenant_id=tenant_id, email=email)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> CurrentUser:
    """FastAPI dependency extracting and validating the authenticated user."""
    if credentials is None or not credentials.credentials:
        raise ProblemException(401, "Unauthorized", "Missing Bearer token")
    return await verify_bearer_token(credentials.credentials, settings)


async def check_case_membership(
    session: AsyncSession,
    user: CurrentUser,
    case_id: str,
    allowed_roles: set[str] | None = None,
) -> list[str]:
    """
    Verify case membership and optional role requirement.
    Returns 404 if user is not a member (prevents UUID enumeration).
    Returns 403 if user is a member but lacks an allowed role.
    """
    await set_rls_context(session, subject=user.subject, tenant_id=user.tenant_id)
    stmt = select(Membership.role).where(
        Membership.tenant_id == user.tenant_id,
        Membership.case_id == case_id,
        Membership.subject == user.subject,
    )
    roles = list((await session.execute(stmt)).scalars().all())
    if not roles:
        raise ProblemException(404, "Not Found", f"Case {case_id} not found")
    if allowed_roles is not None and not (set(roles) & allowed_roles):
        raise ProblemException(
            403,
            "Forbidden",
            f"Requires one of roles {sorted(allowed_roles)}; caller has {sorted(roles)}",
        )
    return roles


def parse_dev_jwks_json() -> str:
    """Return JWKS JSON string for dev mode."""
    return json.dumps({"keys": [_DEV_IDP.jwk]})
