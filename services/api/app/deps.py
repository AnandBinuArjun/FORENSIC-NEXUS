"""Shared FastAPI dependencies for DB sessions, Vault, and KeyManager."""

from __future__ import annotations

from collections.abc import AsyncIterator

from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession

from .crypto import KeyManager
from .vault import LocalWormVault


async def get_session(request: Request) -> AsyncIterator[AsyncSession]:
    """Yield an async DB session from app state."""
    session_factory = request.app.state.session_factory
    async with session_factory() as session:
        yield session


def get_vault(request: Request) -> LocalWormVault:
    """Return configured immutable vault backend."""
    return request.app.state.vault


def get_key_manager(request: Request) -> KeyManager:
    """Return configured Ed25519 custody key manager."""
    return request.app.state.key_manager
