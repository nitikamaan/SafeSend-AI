from __future__ import annotations

from fastapi import Request

from app.services.analysis_service import AnalysisService
from app.services.history_store import HistoryStore


def get_analysis_service(request: Request) -> AnalysisService:
    return request.app.state.analysis_service


def get_history_store(request: Request) -> HistoryStore:
    return request.app.state.history_store
