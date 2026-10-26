"""Request/response schemas (Pydantic v2). Field names match the frontend contract
in ``src/services/apiAnalysisService.js``."""

from __future__ import annotations

from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

Language = Literal["auto", "en", "hi", "hinglish"]
Dataset = Literal["sms", "hinglish_scam", "phishing_email"]
RiskLevel = Literal["SAFE", "CAUTION", "HIGH_RISK"]


class AnalyzeRequest(BaseModel):
    """Body of ``POST /api/v1/analyze``. The frontend sends message, language, context."""

    message: str = Field(..., description="Text to analyse.", examples=["Share your OTP to avoid account block"])
    language: Optional[Language] = Field("auto", description="Language hint. Defaults to 'auto'.")
    context: Optional[str] = Field(
        "", description="Free-text context from the UI. Accepted and echoed back; NOT used by the models."
    )
    dataset: Optional[Dataset] = Field(
        None, description="Optional: force a specific model (overrides language routing)."
    )

    @field_validator("language", mode="before")
    @classmethod
    def _normalise_language(cls, value: Any) -> Any:
        if value is None:
            return "auto"
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("message")
    @classmethod
    def _message_not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Message content cannot be empty.")
        return value


class Entity(BaseModel):
    type: str
    value: str
    confidence: float
    sensitivity: str


class Signal(BaseModel):
    type: str
    description: str
    severity: str


class ModelResult(BaseModel):
    dataset: Dataset
    prediction: int
    label: str
    risk_score: float = Field(..., description="Percent (0-100): model P(suspicious) x 100.")
    vocabulary_coverage: float


class RoutingInfo(BaseModel):
    strategy: str
    reason: str


class AnalysisResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    id: str
    timestamp: str
    language: str
    detected_language: str
    message: str
    context: str
    risk_score: float = Field(..., description="0-100")
    risk_level: RiskLevel
    prediction: int
    label: str
    model_used: str
    models: list[ModelResult]
    routing: RoutingInfo
    entities: list[Entity]
    signals: list[Signal]
    explanation: str
    safer_alternative: Optional[str] = None
    safer_alternative_reasoning: Optional[str] = None
    warnings: list[str]
    is_mock: bool = False


class RiskBucket(BaseModel):
    name: str
    count: int
    fill: str


class StatsResponse(BaseModel):
    totalAnalyses: int
    highRiskCount: int
    cautionCount: int
    safeCount: int
    riskDistribution: list[RiskBucket]
    recentAnalyses: list[AnalysisResponse]
