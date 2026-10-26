from __future__ import annotations

from fastapi import APIRouter

from app.api.routes import analysis, system

api_router = APIRouter()
api_router.include_router(system.router)
api_router.include_router(analysis.router)
