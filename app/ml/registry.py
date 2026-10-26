"""Model loading and inference.

Mirrors ``ml/predict.py`` from the original ML project exactly:

* the same three artifacts (``sms``, ``hinglish_scam``, ``phishing_email``),
* input is ``text.strip()`` and nothing else (no extra preprocessing; each
  artifact is a scikit-learn ``Pipeline`` of ``TfidfVectorizer`` ->
  ``LogisticRegression`` that does its own vectorising),
* ``prediction = model.predict(...)``, ``risk_score = P(class 1)``
  rounded to 4 decimals, label ``suspicious`` / ``legitimate``.

Differences from the original are purely operational: the model directory is
configurable and independent of the working directory, models are loaded once
at startup, and failures are reported as typed errors instead of raised raw.

SECURITY: ``joblib.load`` unpickles arbitrary code. Only point ``MODEL_DIR`` at
artifacts you trust.
"""

from __future__ import annotations

import logging
import re
import threading
import warnings
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import joblib

from app.core.exceptions import InferenceError, ModelUnavailableError

logger = logging.getLogger("safesend.ml")

# Same mapping as MODEL_NAMES in the original ml/predict.py
MODEL_FILES: dict[str, str] = {
    "sms": "sms_model.joblib",
    "hinglish_scam": "hinglish_scam_model.joblib",
    "phishing_email": "phishing_email_model.joblib",
}

LABEL_SUSPICIOUS = "suspicious"
LABEL_LEGITIMATE = "legitimate"


@dataclass(frozen=True)
class ModelPrediction:
    dataset: str
    prediction: int
    label: str
    risk_score: float  # P(class 1) in [0, 1], rounded to 4 decimals (as in the original)


@dataclass
class ModelInfo:
    dataset: str
    filename: str
    status: str = "not_loaded"  # "loaded" | "missing" | "error" | "not_loaded"
    error: str | None = None
    version_warnings: list[str] = field(default_factory=list)


_VERSION_RE = re.compile(r"from version (\S+) when using version (\S+)")


def _summarise_version_warnings(caught: list) -> list[str]:
    """Collapse scikit-learn's per-estimator warnings into one note per version pair."""
    pairs = set()
    for w in caught:
        m = _VERSION_RE.search(str(w.message))
        if m:
            pairs.add(m.groups())
    return [f"saved with scikit-learn {saved}, running {current}" for saved, current in sorted(pairs)]


class ModelRegistry:
    def __init__(self, model_dir: Path) -> None:
        self._model_dir = Path(model_dir)
        self._models: dict[str, Any] = {}
        self._info: dict[str, ModelInfo] = {
            name: ModelInfo(dataset=name, filename=fname) for name, fname in MODEL_FILES.items()
        }
        self._lock = threading.Lock()

    # ------------------------------------------------------------------ loading
    def load_all(self) -> None:
        """Load every artifact once. Never raises; failures are recorded per model."""
        for name in MODEL_FILES:
            self._load_one(name)

    def _load_one(self, name: str) -> None:
        info = self._info[name]
        path = self._model_dir / info.filename
        if not path.is_file():
            info.status, info.error = "missing", "model file not found"
            logger.error("model file missing", extra={"dataset": name, "file": info.filename})
            return
        try:
            with warnings.catch_warnings(record=True) as caught:
                warnings.simplefilter("always")
                model = joblib.load(path)
            self._validate(model)
        except Exception as exc:  # corrupt pickle, incompatible sklearn, bad structure...
            info.status, info.error = "error", f"{type(exc).__name__}: {exc}"[:300]
            logger.error("model failed to load", extra={"dataset": name, "error": info.error})
            return

        info.version_warnings = _summarise_version_warnings(caught)
        with self._lock:
            self._models[name] = model
        info.status, info.error = "loaded", None
        if info.version_warnings:
            logger.warning(
                "model was saved with a different scikit-learn version; predictions are unverified for this combination",
                extra={"dataset": name},
            )
        logger.info("model loaded", extra={"dataset": name})

    @staticmethod
    def _validate(model: Any) -> None:
        for attr in ("predict", "predict_proba", "classes_"):
            if not hasattr(model, attr):
                raise TypeError(f"loaded object has no '{attr}'")
        if 1 not in list(model.classes_):
            raise ValueError("model has no class 1 (suspicious)")

    # ----------------------------------------------------------------- queries
    def is_loaded(self, dataset: str) -> bool:
        return dataset in self._models

    @property
    def loaded_count(self) -> int:
        return len(self._models)

    @property
    def expected_count(self) -> int:
        return len(MODEL_FILES)

    def info(self) -> list[ModelInfo]:
        return list(self._info.values())

    def _get(self, dataset: str) -> Any:
        if dataset not in MODEL_FILES:
            raise ValueError(f"Unknown dataset '{dataset}'. Choose from: {list(MODEL_FILES)}")
        model = self._models.get(dataset)
        if model is None:
            info = self._info[dataset]
            raise ModelUnavailableError(
                f"The '{dataset}' model is not available ({info.status}). "
                f"Expected file: {info.filename} in the configured model directory."
            )
        return model

    # --------------------------------------------------------------- inference
    def predict(self, dataset: str, text: str) -> ModelPrediction:
        """Equivalent of ``ml.predict.predict_text`` for an already-validated string."""
        model = self._get(dataset)
        stripped = text.strip()
        try:
            prediction = int(model.predict([stripped])[0])
            probabilities = model.predict_proba([stripped])[0]
            risk_score = float(probabilities[list(model.classes_).index(1)])
        except ModelUnavailableError:
            raise
        except Exception as exc:
            logger.exception("inference failed", extra={"dataset": dataset})
            raise InferenceError("The model failed to process this message.") from exc

        return ModelPrediction(
            dataset=dataset,
            prediction=prediction,
            label=LABEL_SUSPICIOUS if prediction == 1 else LABEL_LEGITIMATE,
            risk_score=round(risk_score, 4),
        )

    def vocabulary_coverage(self, dataset: str, text: str) -> float:
        """Fraction of the text's tokens present in the model's TF-IDF vocabulary.

        Uses the fitted vectorizer's own preprocessor/tokenizer, so it reflects
        exactly what the model can "see". Returns 0.0 if there are no tokens.
        """
        model = self._get(dataset)
        try:
            vectorizer = model.steps[0][1]
            vocabulary = vectorizer.vocabulary_
            tokens = vectorizer.build_tokenizer()(vectorizer.build_preprocessor()(text))
        except Exception:
            logger.exception("coverage computation failed", extra={"dataset": dataset})
            return 0.0
        if not tokens:
            return 0.0
        return sum(1 for t in tokens if t in vocabulary) / len(tokens)

    def vocabulary_coverage_safe(self, dataset: str, text: str) -> float:
        """Like :meth:`vocabulary_coverage` but returns 0.0 for a model that is not loaded."""
        if not self.is_loaded(dataset):
            return 0.0
        return self.vocabulary_coverage(dataset, text)
