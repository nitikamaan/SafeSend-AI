"""Application factory and ASGI entry point (``uvicorn app.main:app``)."""

from __future__ import annotations

import logging
import time
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import SERVICE_NAME, __version__
from app.api.router import api_router
from app.core.config import BACKEND_ROOT, Settings, get_settings
from app.core.error_handlers import register_error_handlers
from app.core.logging import setup_logging
from app.core.middleware import RequestContextMiddleware
from app.ml.registry import ModelRegistry
from app.services.analysis_service import AnalysisService
from app.services.history_store import HistoryStore

API_PREFIX = "/api/v1"  # must match VITE_API_BASE_URL in the frontend
logger = logging.getLogger("safesend.app")


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    setup_logging(settings)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        registry = ModelRegistry(settings.model_dir)
        registry.load_all()  # once, at startup; never per request
        if registry.loaded_count == 0 and settings.require_models_on_startup:
            raise RuntimeError("REQUIRE_MODELS_ON_STARTUP is set but no model could be loaded")
        history = HistoryStore(settings.history_max_items, settings.history_enabled)

        app.state.settings = settings
        app.state.registry = registry
        app.state.history_store = history
        app.state.analysis_service = AnalysisService(settings, registry, history)
        app.state.started_at = time.time()
        logger.info(
            "startup complete",
            extra={"models_loaded": registry.loaded_count, "models_expected": registry.expected_count},
        )
        yield
        logger.info("shutdown")

    app = FastAPI(
        title="SafeSend AI Backend",
        version=__version__,
        description="Inference API for the SafeSend AI frontend, backed by the trained scikit-learn text classifiers.",
        lifespan=lifespan,
        docs_url="/docs" if settings.enable_docs else None,
        redoc_url="/redoc" if settings.enable_docs else None,
        openapi_url="/openapi.json" if settings.enable_docs else None,
    )

    # add_middleware: last added = outermost. CORS must be outermost so that even
    # 413 responses from the request-context middleware carry CORS headers.
    app.add_middleware(RequestContextMiddleware, max_body_bytes=settings.max_request_bytes)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "X-Request-ID"],
        expose_headers=["X-Request-ID"],
    )

    register_error_handlers(app)
    app.include_router(api_router, prefix=API_PREFIX)

    frontend_dist = BACKEND_ROOT / "frontend" / "dist"
    if frontend_dist.is_dir():
        from starlette.staticfiles import StaticFiles
        app.mount("/ui", StaticFiles(directory=str(frontend_dist), html=True), name="ui")

    @app.get("/", include_in_schema=False)
    async def root() -> dict:
        info = {"service": SERVICE_NAME, "version": __version__, "api": API_PREFIX, "docs": "/docs"}
        if frontend_dist.is_dir():
            info["ui"] = "/ui"
        return info

    return app


app = create_app()
