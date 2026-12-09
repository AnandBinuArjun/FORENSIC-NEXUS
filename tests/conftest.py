"""Shared pytest fixtures for ForensicNexus Phase 1 tests."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

ROOT_DIR = Path(__file__).resolve().parents[1]
API_DIR = ROOT_DIR / "services" / "api"
WORKER_DIR = ROOT_DIR / "services" / "worker"
TOOLS_DIR = ROOT_DIR / "tools"

for p in (API_DIR, WORKER_DIR, TOOLS_DIR):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from app.auth import get_dev_idp  # noqa: E402
from app.config import Settings  # noqa: E402
from app.main import create_app  # noqa: E402


@pytest.fixture()
def test_settings(tmp_path: Path) -> Settings:
    """Create isolated test settings with temporary SQLite DB, vault, and checkpoint dirs."""
    db_path = tmp_path / "test_forensicnexus.db"
    return Settings(
        environment="test",
        database_url=f"sqlite+aiosqlite:///{db_path}",
        auth_mode="dev_local_jwks",
        local_vault_dir=tmp_path / "vault",
        checkpoint_dir=tmp_path / "checkpoints",
        kms_key_id="test-ed25519-k1",
        upload_session_ttl_seconds=60,
    )


@pytest.fixture()
def test_app(test_settings: Settings):
    """Create a FastAPI app instance configured for isolated testing."""
    return create_app(test_settings)


def mint_token(subject: str, *, issuer: str = "https://auth.forensicnexus.local/realms/forensicnexus", audience: str = "forensicnexus-api", expires_in: int = 3600) -> str:
    """Mint a valid dev RS256 OIDC token."""
    return get_dev_idp().issue_token(subject, issuer=issuer, audience=audience, expires_in=expires_in)
