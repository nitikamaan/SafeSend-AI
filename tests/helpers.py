"""Shared test helpers (no pytest/fastapi imports so unittest can use them)."""

from __future__ import annotations

import functools
import os
import warnings
from pathlib import Path

from app.core.config import Settings
from app.ml.registry import ModelRegistry
from app.services.analysis_service import AnalysisService
from app.services.history_store import HistoryStore

# Real messages taken from the frontend's own demo data (src/services/mockAnalysisService.js)
EN_PHISH = (
    "Urgent: Your SBI account has been temporarily suspended due to KYC non-compliance. Verify "
    "immediately by sharing your 16-digit debit card number and CVV at https://bit.ly/sbi-kyc-verify "
    "within 15 minutes."
)
HINGLISH_SCAM = (
    "Bhai mera phone recharge khatam ho gaya hai, jaldi se apna Google Pay UPI PIN ya OTP share kar do, "
    "main turant 500 rupaye bhej raha hu."
)
HINGLISH_SAFE = (
    "Kal college mein SafeSend project demonstration 10:00 AM par hai. Main presentation slides update "
    "kar raha hu, team sync sham ko karein?"
)
EN_SAFE = "Hey, are we still on for lunch tomorrow at 1pm?"
HINDI_DEVANAGARI = "प्रिय ग्राहक, आपका आधार कार्ड बैंक खाते से अनलिंक हो गया है। तुरंत अपना ओटीपी यहां भेजें।"

ORIGINAL_ML_DIR = os.environ.get("ORIGINAL_ML_PROJECT_DIR")  # path to the unzipped safesend_finalend project


def default_settings(**overrides) -> Settings:
    base = Settings.from_env({"ENVIRONMENT": "test"})
    from dataclasses import replace

    return replace(base, **overrides)


@functools.lru_cache(maxsize=1)
def real_registry() -> ModelRegistry:
    """The real artifacts, loaded once for the whole test run."""
    registry = ModelRegistry(default_settings().model_dir)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        registry.load_all()
    return registry


def make_service(registry: ModelRegistry | None = None, **setting_overrides) -> AnalysisService:
    settings = default_settings(**setting_overrides)
    return AnalysisService(settings, registry or real_registry(), HistoryStore(settings.history_max_items))
