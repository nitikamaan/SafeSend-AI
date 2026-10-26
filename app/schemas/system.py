from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict


class ErrorResponse(BaseModel):
    """Every error uses this shape; the frontend reads ``message``."""

    error: str
    message: str
    request_id: Optional[str] = None


class HealthResponse(BaseModel):
    status: str  # "ok" | "degraded"
    service: str
    version: str
    models_loaded: int
    models_expected: int


class ModelStatus(BaseModel):
    dataset: str
    status: str
    error: Optional[str] = None
    version_notes: list[str] = []


class HistoryStatus(BaseModel):
    enabled: bool
    size: int
    max_items: int


class StatusResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    service: str
    version: str
    environment: str
    uptime_seconds: float
    python_version: str
    scikit_learn_version: str
    models: list[ModelStatus]
    history: HistoryStatus
    risk_threshold_high: float
    risk_threshold_caution: float
    max_message_chars: int
    inference_timeout_seconds: float
