"""Centralised, environment-driven configuration.

Plain dataclass + ``os.environ`` (no extra dependency). Every setting has a safe
default so the server starts with zero configuration in development. See
``.env.example`` for the full list.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Mapping

from app.core.exceptions import ConfigError

# backend/ (the directory that contains app/ and ml_models/)
BACKEND_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MODEL_DIR = BACKEND_ROOT / "ml_models"

# Vite dev server (5173) and `vite preview` (4173), as used by the frontend.
DEFAULT_CORS_ORIGINS = (
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
)

_TRUE = {"1", "true", "yes", "on"}
_FALSE = {"0", "false", "no", "off"}


def _bool(env: Mapping[str, str], name: str, default: bool) -> bool:
    raw = env.get(name)
    if raw is None or raw.strip() == "":
        return default
    value = raw.strip().lower()
    if value in _TRUE:
        return True
    if value in _FALSE:
        return False
    raise ConfigError(f"{name} must be a boolean (true/false), got {raw!r}")


def _int(env: Mapping[str, str], name: str, default: int, *, minimum: int, maximum: int) -> int:
    raw = env.get(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        value = int(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} must be an integer, got {raw!r}") from exc
    if not minimum <= value <= maximum:
        raise ConfigError(f"{name} must be between {minimum} and {maximum}, got {value}")
    return value


def _float(env: Mapping[str, str], name: str, default: float, *, minimum: float, maximum: float) -> float:
    raw = env.get(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        value = float(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} must be a number, got {raw!r}") from exc
    if not minimum <= value <= maximum:
        raise ConfigError(f"{name} must be between {minimum} and {maximum}, got {value}")
    return value


def _choice(env: Mapping[str, str], name: str, default: str, choices: tuple[str, ...]) -> str:
    value = (env.get(name) or default).strip().lower()
    if value not in choices:
        raise ConfigError(f"{name} must be one of {choices}, got {value!r}")
    return value


@dataclass(frozen=True)
class Settings:
    environment: str = "development"
    log_level: str = "INFO"
    log_format: str = "text"  # "text" | "json"
    enable_docs: bool = True

    model_dir: Path = DEFAULT_MODEL_DIR
    require_models_on_startup: bool = False

    cors_origins: tuple[str, ...] = DEFAULT_CORS_ORIGINS

    max_message_chars: int = 10_000
    max_context_chars: int = 2_000
    max_request_bytes: int = 262_144
    inference_timeout_seconds: float = 10.0

    history_enabled: bool = True
    history_max_items: int = 200

    risk_threshold_high: float = 70.0
    risk_threshold_caution: float = 35.0

    auto_route_margin: float = 0.10
    reject_devanagari: bool = True

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> "Settings":
        env = os.environ if env is None else env

        environment = _choice(env, "ENVIRONMENT", "development", ("development", "production", "test"))

        raw_origins = env.get("CORS_ORIGINS")
        if raw_origins is None or raw_origins.strip() == "":
            origins = DEFAULT_CORS_ORIGINS
        else:
            origins = tuple(o.strip().rstrip("/") for o in raw_origins.split(",") if o.strip())
        if environment == "production" and "*" in origins:
            raise ConfigError("CORS_ORIGINS must list explicit origins in production; '*' is not allowed")

        model_dir_raw = env.get("MODEL_DIR")
        if model_dir_raw and model_dir_raw.strip():
            model_dir = Path(model_dir_raw).expanduser()
            if not model_dir.is_absolute():
                model_dir = (BACKEND_ROOT / model_dir).resolve()
        else:
            model_dir = DEFAULT_MODEL_DIR

        high = _float(env, "RISK_THRESHOLD_HIGH", 70.0, minimum=1.0, maximum=100.0)
        caution = _float(env, "RISK_THRESHOLD_CAUTION", 35.0, minimum=0.0, maximum=100.0)
        if caution >= high:
            raise ConfigError("RISK_THRESHOLD_CAUTION must be lower than RISK_THRESHOLD_HIGH")

        return cls(
            environment=environment,
            log_level=_choice(env, "LOG_LEVEL", "INFO", ("debug", "info", "warning", "error", "critical")).upper(),
            log_format=_choice(env, "LOG_FORMAT", "text", ("text", "json")),
            enable_docs=_bool(env, "ENABLE_DOCS", True),
            model_dir=model_dir,
            require_models_on_startup=_bool(env, "REQUIRE_MODELS_ON_STARTUP", False),
            cors_origins=origins,
            max_message_chars=_int(env, "MAX_MESSAGE_CHARS", 10_000, minimum=1, maximum=1_000_000),
            max_context_chars=_int(env, "MAX_CONTEXT_CHARS", 2_000, minimum=0, maximum=100_000),
            max_request_bytes=_int(env, "MAX_REQUEST_BYTES", 262_144, minimum=1_024, maximum=10_485_760),
            inference_timeout_seconds=_float(env, "INFERENCE_TIMEOUT_SECONDS", 10.0, minimum=0.1, maximum=300.0),
            history_enabled=_bool(env, "HISTORY_ENABLED", True),
            history_max_items=_int(env, "HISTORY_MAX_ITEMS", 200, minimum=1, maximum=100_000),
            risk_threshold_high=high,
            risk_threshold_caution=caution,
            auto_route_margin=_float(env, "AUTO_ROUTE_MARGIN", 0.10, minimum=0.0, maximum=1.0),
            reject_devanagari=_bool(env, "REJECT_DEVANAGARI", True),
        )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings.from_env()
