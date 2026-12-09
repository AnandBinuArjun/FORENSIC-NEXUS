"""ForensicNexus FastAPI application entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import Settings, get_settings
from .crypto import KeyManager
from .db import create_engine, create_session_factory, init_dev_tables
from .errors import RequestContextMiddleware, register_exception_handlers
from .routes import ai, analysis, cases, custody, evidence, graph, health
from .vault import LocalWormVault


def create_app(settings_override: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application."""
    settings = settings_override or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        engine = create_engine(settings.database_url)
        await init_dev_tables(engine)
        app.state.engine = engine
        app.state.session_factory = create_session_factory(engine)
        app.state.vault = LocalWormVault(settings.local_vault_dir)
        app.state.key_manager = KeyManager(
            active_key_id=settings.kms_key_id,
            private_key_b64=settings.custody_signing_private_key_b64,
        )
        app.state.settings = settings
        try:
            yield
        finally:
            await engine.dispose()

    app = FastAPI(
        title="ForensicNexus API",
        version="1.0.0",
        lifespan=lifespan,
    )
    app.add_middleware(RequestContextMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Idempotency-Key", "X-Request-ID"],
    )
    register_exception_handlers(app)

    app.include_router(health.router)
    app.include_router(cases.router)
    app.include_router(evidence.router)
    app.include_router(custody.router)
    app.include_router(analysis.router)
    app.include_router(graph.router)
    app.include_router(ai.router)
    return app


app = create_app()
