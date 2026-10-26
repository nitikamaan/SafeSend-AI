from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.api.deps import get_analysis_service, get_history_store
from app.core.exceptions import NotFoundError
from app.schemas.analysis import AnalysisResponse, AnalyzeRequest, StatsResponse
from app.schemas.system import ErrorResponse
from app.services.analysis_service import AnalysisService
from app.services.history_store import HistoryStore

router = APIRouter(tags=["analysis"])

_ERRORS = {
    413: {"model": ErrorResponse, "description": "Request body too large"},
    422: {"model": ErrorResponse, "description": "Invalid request or unsupported input"},
    503: {"model": ErrorResponse, "description": "Model not available"},
    504: {"model": ErrorResponse, "description": "Inference timed out"},
}


@router.post(
    "/analyze",
    response_model=AnalysisResponse,
    responses=_ERRORS,
    summary="Analyse a message with the trained ML model(s)",
)
async def analyze(body: AnalyzeRequest, service: AnalysisService = Depends(get_analysis_service)) -> dict:
    return await service.analyze_async(
        message=body.message, language=body.language, context=body.context, dataset=body.dataset
    )


@router.get("/history", response_model=list[AnalysisResponse], summary="Recent analyses (newest first)")
async def history(
    limit: Optional[int] = Query(None, ge=1, le=1000, description="Maximum number of items"),
    store: HistoryStore = Depends(get_history_store),
) -> list[dict]:
    return store.list(limit)


@router.get(
    "/analyses/{analysis_id}",
    response_model=AnalysisResponse,
    responses={404: {"model": ErrorResponse}},
    summary="Fetch one analysis by id",
)
async def get_analysis(analysis_id: str, store: HistoryStore = Depends(get_history_store)) -> dict:
    record = store.get(analysis_id)
    if record is None:
        raise NotFoundError(f'Analysis with ID "{analysis_id}" was not found.', code="analysis_not_found")
    return record


@router.get("/stats", response_model=StatsResponse, summary="Dashboard statistics")
async def stats(store: HistoryStore = Depends(get_history_store)) -> dict:
    return store.stats()
