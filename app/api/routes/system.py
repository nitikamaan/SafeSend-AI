from __future__ import annotations

import platform
import time

import sklearn
from fastapi import APIRouter, Request

from app import SERVICE_NAME, __version__
from app.schemas.system import HealthResponse, StatusResponse

router = APIRouter(tags=["system"])


@router.get("/health", response_model=HealthResponse, summary="Liveness / health check")
async def health(request: Request) -> dict:
    registry = request.app.state.registry
    ok = registry.loaded_count == registry.expected_count
    return {
        "status": "ok" if ok else "degraded",
        "service": SERVICE_NAME,
        "version": __version__,
        "models_loaded": registry.loaded_count,
        "models_expected": registry.expected_count,
    }


@router.get("/status", response_model=StatusResponse, summary="Operational status (no secrets or paths)")
async def status(request: Request) -> dict:
    state = request.app.state
    settings, registry, history = state.settings, state.registry, state.history_store
    return {
        "service": SERVICE_NAME,
        "version": __version__,
        "environment": settings.environment,
        "uptime_seconds": round(time.time() - state.started_at, 1),
        "python_version": platform.python_version(),
        "scikit_learn_version": sklearn.__version__,
        "models": [
            {"dataset": i.dataset, "status": i.status, "error": i.error, "version_notes": i.version_warnings}
            for i in registry.info()
        ],
        "history": {"enabled": history.enabled, "size": len(history), "max_items": history.max_items},
        "risk_threshold_high": settings.risk_threshold_high,
        "risk_threshold_caution": settings.risk_threshold_caution,
        "max_message_chars": settings.max_message_chars,
        "inference_timeout_seconds": settings.inference_timeout_seconds,
    }
