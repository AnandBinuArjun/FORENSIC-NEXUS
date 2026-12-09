"""Async database engine, session management, and PostgreSQL RLS session context."""

from __future__ import annotations

from collections.abc import AsyncIterator
from typing import Any

from sqlalchemy import create_engine as create_sync_engine
from sqlalchemy import text
from sqlalchemy.engine import Engine
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import Session, sessionmaker

from .models import Base


class _SyncSessionCompat:
    """Async-compatible wrapper around SQLAlchemy sync Session for SQLite dev/test mode."""

    def __init__(self, sync_session: Session) -> None:
        self._s = sync_session
        self.bind = sync_session.bind

    def add(self, instance: Any) -> None:
        self._s.add(instance)

    async def execute(self, statement: Any, params: Any = None) -> Any:
        if params is not None:
            return self._s.execute(statement, params)
        return self._s.execute(statement)

    async def flush(self) -> None:
        self._s.flush()

    async def commit(self) -> None:
        self._s.commit()

    async def rollback(self) -> None:
        self._s.rollback()

    async def __aenter__(self) -> "_SyncSessionCompat":
        return self

    async def __aexit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        if exc_type is not None:
            self._s.rollback()
        self._s.close()


class _SyncSessionFactoryCompat:
    """Callable async context-manager factory wrapping sync sessionmaker."""

    def __init__(self, sync_maker: sessionmaker[Session]) -> None:
        self._maker = sync_maker

    def __call__(self) -> _SyncSessionCompat:
        return _SyncSessionCompat(self._maker())


class _SyncEngineCompat:
    """Minimal async-dispose wrapper around sync SQLite Engine."""

    def __init__(self, sync_engine: Engine) -> None:
        self._engine = sync_engine

    @property
    def dialect(self) -> Any:
        return self._engine.dialect

    async def dispose(self) -> None:
        self._engine.dispose()


def create_engine(database_url: str) -> AsyncEngine | _SyncEngineCompat:
    """Create an async engine for PostgreSQL, or sync-compat SQLite engine for dev/test."""
    if database_url.startswith("sqlite"):
        sync_url = database_url.replace("sqlite+aiosqlite://", "sqlite://", 1)
        eng = create_sync_engine(sync_url, connect_args={"check_same_thread": False}, future=True)
        return _SyncEngineCompat(eng)
    return create_async_engine(database_url, echo=False, future=True)


def create_session_factory(
    engine: AsyncEngine | _SyncEngineCompat,
) -> async_sessionmaker[AsyncSession] | _SyncSessionFactoryCompat:
    """Create a session factory compatible with async with session_factory()."""
    if isinstance(engine, _SyncEngineCompat):
        maker = sessionmaker(engine._engine, expire_on_commit=False, class_=Session)
        return _SyncSessionFactoryCompat(maker)
    return async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def init_dev_tables(engine: AsyncEngine | _SyncEngineCompat) -> None:
    """Create tables in SQLite dev/test mode (PostgreSQL uses SQL migrations)."""
    if isinstance(engine, _SyncEngineCompat):
        Base.metadata.create_all(engine._engine)
    elif engine.dialect.name == "sqlite":
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)


async def set_rls_context(
    session: Any,
    *,
    subject: str | None = None,
    tenant_id: str | None = None,
    service_role: str | None = None,
) -> None:
    """Set transaction-local PostgreSQL RLS context variables."""
    if session.bind is not None and session.bind.dialect.name == "postgresql":
        if subject is not None:
            await session.execute(text("SELECT set_config('app.current_subject', :v, true)"), {"v": subject})
        if tenant_id is not None:
            await session.execute(text("SELECT set_config('app.current_tenant_id', :v, true)"), {"v": tenant_id})
        if service_role is not None:
            await session.execute(text("SELECT set_config('app.service_role', :v, true)"), {"v": service_role})


async def get_db_session(session_factory: Any) -> AsyncIterator[Any]:
    """Yield an async-compatible DB session."""
    async with session_factory() as session:
        yield session
