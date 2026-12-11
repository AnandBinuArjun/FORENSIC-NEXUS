"""Configuration settings with fail-fast production security validation."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    environment: Literal["development", "test", "production"] = "development"
    database_url: str = "sqlite+aiosqlite:///./.forensicnexus_dev.db"

    # Auth / OIDC
    auth_mode: Literal["oidc", "dev_local_jwks"] = "dev_local_jwks"
    oidc_issuer: str = "https://auth.forensicnexus.local/realms/forensicnexus"
    oidc_audience: str = "forensicnexus-api"
    oidc_jwks_url: str = ""
    dev_jwks_private_key_pem: str = ""

    # Vault / Storage
    vault_backend: Literal["local_worm", "s3"] = "local_worm"
    local_vault_dir: Path = Path("./.evidence_vault")
    checkpoint_dir: Path = Path("./.custody_checkpoints")
    s3_endpoint: str = ""
    s3_access_key: str = ""
    s3_secret_key: str = ""
    evidence_bucket: str = "forensicnexus-evidence"
    derived_bucket: str = "forensicnexus-derived"
    max_upload_bytes: int = 10 * 1024 * 1024 * 1024  # 10 GiB
    upload_session_ttl_seconds: int = 3600

    # Custody Signing
    kms_key_id: str = "local-ed25519-v1"
    custody_signing_private_key_b64: str = ""
    checkpoint_interval_events: int = 5

    # Outbox / Queue
    amqp_url: str = ""

    # AI Governance (disabled by default)
    ai_mode: Literal["local", "hybrid"] = "local"
    cloud_ai_enabled: bool = False
    ai_enabled_in_production: bool = False
    ollama_base_url: str = ""
    ollama_model: str = "llama3.2:3b"
    ollama_timeout_seconds: float = 15.0

    # Forensic Adapter Governance (unvalidated methods disabled in production by default)
    allow_unvalidated_methods_in_production: bool = False

    # CORS
    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    @model_validator(mode="after")
    def validate_production_security(self) -> "Settings":
        """Fail fast if required production security settings are missing or insecure."""
        if self.environment == "production":
            if self.auth_mode != "oidc":
                raise ValueError("Production requires auth_mode='oidc'")
            if not self.oidc_issuer or not self.oidc_audience or not self.oidc_jwks_url:
                raise ValueError("Production requires OIDC_ISSUER, OIDC_AUDIENCE, and OIDC_JWKS_URL")
            if not self.oidc_issuer.startswith("https://") or not self.oidc_jwks_url.startswith("https://"):
                raise ValueError("Production requires HTTPS OIDC_ISSUER and OIDC_JWKS_URL")
            if self.database_url.startswith("sqlite"):
                raise ValueError("Production requires PostgreSQL DATABASE_URL (not SQLite)")
            if self.vault_backend != "s3" or not self.s3_endpoint:
                raise ValueError("Production requires S3 Object Lock vault backend")
            if not self.s3_access_key or not self.s3_secret_key:
                raise ValueError("Production requires S3_ACCESS_KEY and S3_SECRET_KEY")
            if not self.kms_key_id or not self.custody_signing_private_key_b64:
                raise ValueError("Production requires KMS_KEY_ID and CUSTODY_SIGNING_PRIVATE_KEY_B64")
            if self.kms_key_id == "local-ed25519-v1":
                raise ValueError("Production cannot use the default development KMS_KEY_ID ('local-ed25519-v1')")
            if "*" in self.cors_origins:
                raise ValueError("Production forbids wildcard '*' in CORS_ORIGINS")
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
