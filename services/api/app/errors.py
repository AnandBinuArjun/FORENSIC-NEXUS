"""RFC 9457 Problem Details error handling, request ID middleware, and security headers."""

from __future__ import annotations

import uuid
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response


class ProblemException(Exception):
    """Structured RFC 9457 error exception."""

    def __init__(
        self,
        status: int,
        title: str,
        detail: str,
        error_type: str = "about:blank",
        headers: dict[str, str] | None = None,
    ) -> None:
        self.status = status
        self.title = title
        self.detail = detail
        self.error_type = error_type
        self.headers = headers or {}
        super().__init__(detail)


class RequestContextMiddleware(BaseHTTPMiddleware):
    """Attach X-Request-ID and baseline security headers to every response."""

    async def dispatch(self, request: Request, call_next: Any) -> Response:
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Cache-Control"] = "no-store"
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
        return response


def get_request_id(request: Request) -> str:
    """Return the request ID attached by middleware."""
    return getattr(request.state, "request_id", str(uuid.uuid4()))


def register_exception_handlers(app: FastAPI) -> None:
    """Register RFC 9457 Problem Details handlers."""

    @app.exception_handler(ProblemException)
    async def problem_exception_handler(request: Request, exc: ProblemException) -> JSONResponse:
        req_id = get_request_id(request)
        body = {
            "type": exc.error_type,
            "title": exc.title,
            "status": exc.status,
            "detail": exc.detail,
            "instance": str(request.url.path),
            "request_id": req_id,
        }
        return JSONResponse(
            status_code=exc.status,
            content=body,
            media_type="application/problem+json",
            headers={**exc.headers, "X-Request-ID": req_id},
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        req_id = get_request_id(request)
        body = {
            "type": "https://forensicnexus.org/errors/validation",
            "title": "Unprocessable Entity",
            "status": 422,
            "detail": str(exc.errors()),
            "instance": str(request.url.path),
            "request_id": req_id,
        }
        return JSONResponse(
            status_code=422,
            content=body,
            media_type="application/problem+json",
            headers={"X-Request-ID": req_id},
        )
