"""pytest fixtures for the HTTP-level tests (require fastapi + httpx)."""

import tempfile
from dataclasses import replace

import pytest

pytest.importorskip("fastapi")
pytest.importorskip("httpx")

from fastapi.testclient import TestClient  # noqa: E402

from app.core.config import Settings  # noqa: E402
from app.main import create_app  # noqa: E402

FRONTEND_ORIGIN = "http://localhost:5173"


def _settings(**overrides) -> Settings:
    return replace(Settings.from_env({"ENVIRONMENT": "test"}), **overrides)


@pytest.fixture(scope="session")
def client():
    # `with` is required: it runs the lifespan that loads the models.
    with TestClient(create_app(_settings())) as c:
        yield c


@pytest.fixture()
def fresh_client():
    """Client with an empty history (use for history/stats assertions)."""
    with TestClient(create_app(_settings())) as c:
        yield c


@pytest.fixture()
def no_model_client():
    with tempfile.TemporaryDirectory() as empty_dir:
        from pathlib import Path

        with TestClient(create_app(_settings(model_dir=Path(empty_dir)))) as c:
            yield c


@pytest.fixture()
def small_limits_client():
    with TestClient(create_app(_settings(max_request_bytes=1024, max_message_chars=50))) as c:
        yield c
