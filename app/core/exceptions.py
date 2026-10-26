"""Application exceptions.

Framework-independent: these carry an HTTP status and a stable machine-readable
``code`` so the API layer can translate them into the JSON error format the
frontend expects (``{"error": ..., "message": ...}``).
"""

from __future__ import annotations


class AppError(Exception):
    """Base class for errors that are safe to show to API clients."""

    status_code: int = 500
    code: str = "internal_error"

    def __init__(self, message: str, *, code: str | None = None) -> None:
        super().__init__(message)
        self.message = message
        if code is not None:
            self.code = code


class InvalidInputError(AppError):
    """The request is well-formed JSON but its content cannot be analysed."""

    status_code = 422
    code = "invalid_input"


class UnsupportedScriptError(InvalidInputError):
    """Text is written in a script no trained model has seen."""

    code = "unsupported_script"


class NotFoundError(AppError):
    status_code = 404
    code = "not_found"


class ModelUnavailableError(AppError):
    """A required model artifact is missing or failed to load."""

    status_code = 503
    code = "model_unavailable"


class InferenceError(AppError):
    """The model raised while predicting."""

    status_code = 500
    code = "inference_failed"


class InferenceTimeoutError(AppError):
    status_code = 504
    code = "inference_timeout"


class ConfigError(Exception):
    """Invalid configuration detected at startup."""
