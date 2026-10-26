"""Decide which trained model(s) should score a message.

The original ML project provides three independent models but no rule for
choosing between them, so this policy is defined here and is deliberately
simple and grounded in the artifacts themselves:

* explicit ``dataset``            -> that model.
* language ``en``                 -> ``sms``
* language ``hinglish`` / ``hi``  -> ``hinglish_scam`` (``hi`` here means
  Roman-script Hindi; Devanagari is rejected before routing, because no
  training dataset contains Devanagari).
* language ``auto``               -> compare how much of the text each model's
  own TF-IDF vocabulary recognises. A clear winner is used alone. If the two
  are within ``margin`` of each other, both run and the higher risk is
  reported (the safer choice for a pre-send warning tool).

Measured on the models' held-out test splits this selected the correct model
for 776/776 SMS rows and 111/111 Hinglish rows.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Callable

DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")
_LETTER_RE = re.compile(r"[^\W\d_]|[\u0900-\u097F]")

AUTO_CANDIDATES = ("sms", "hinglish_scam")
LOW_COVERAGE_THRESHOLD = 0.30


def devanagari_ratio(text: str) -> float:
    """Share of letters that are Devanagari (combining marks included)."""
    letters = _LETTER_RE.findall(text)
    if not letters:
        return 0.0
    return sum(1 for ch in letters if DEVANAGARI_RE.match(ch)) / len(letters)


@dataclass(frozen=True)
class RoutingDecision:
    models: tuple[str, ...]
    strategy: str  # "explicit_dataset" | "language" | "auto_coverage" | "auto_ambiguous" | "auto_no_overlap"
    reason: str
    detected_language: str
    warnings: list[str] = field(default_factory=list)


def select_models(
    *,
    language: str,
    dataset: str | None,
    text: str,
    coverage: Callable[[str, str], float],
    margin: float,
) -> RoutingDecision:
    if dataset:
        return RoutingDecision(
            models=(dataset,),
            strategy="explicit_dataset",
            reason=f"Model '{dataset}' was requested explicitly.",
            detected_language=_language_label(language, dataset),
        )

    if language == "en":
        return RoutingDecision(("sms",), "language", "Language 'en' maps to the 'sms' model.", "English")
    if language in ("hinglish", "hi"):
        label = "Hinglish" if language == "hinglish" else "Hindi (Roman script)"
        return RoutingDecision(
            ("hinglish_scam",), "language", f"Language '{language}' maps to the 'hinglish_scam' model.", label
        )

    # language == "auto"
    scores = {name: coverage(name, text) for name in AUTO_CANDIDATES}
    sms_cov, hin_cov = scores["sms"], scores["hinglish_scam"]

    if max(scores.values()) == 0.0:
        return RoutingDecision(
            ("sms",),
            "auto_no_overlap",
            "No words were recognised by either model's vocabulary; defaulted to 'sms'.",
            "Unknown (auto)",
            warnings=["No recognised vocabulary in this message; the score is unreliable."],
        )
    if abs(sms_cov - hin_cov) >= margin:
        winner = "sms" if sms_cov > hin_cov else "hinglish_scam"
        return RoutingDecision(
            (winner,),
            "auto_coverage",
            f"Auto-routed by vocabulary coverage (sms={sms_cov:.2f}, hinglish_scam={hin_cov:.2f}).",
            "English / general text (auto)" if winner == "sms" else "Hinglish (auto)",
        )
    return RoutingDecision(
        AUTO_CANDIDATES,
        "auto_ambiguous",
        f"Vocabulary coverage was too close to call (sms={sms_cov:.2f}, hinglish_scam={hin_cov:.2f}); "
        "both models ran and the higher risk is reported.",
        "Mixed / uncertain (auto)",
    )


def low_coverage_warnings(models: tuple[str, ...], text: str, coverage: Callable[[str, str], float]) -> list[str]:
    out = []
    for name in models:
        cov = coverage(name, text)
        if cov < LOW_COVERAGE_THRESHOLD:
            out.append(
                f"Only {cov:.0%} of the words in this message are known to the '{name}' model; "
                "treat its score with caution."
            )
    return out


def _language_label(language: str, dataset: str) -> str:
    return {"en": "English", "hinglish": "Hinglish", "hi": "Hindi (Roman script)"}.get(
        language, f"Unspecified (model '{dataset}' requested)"
    )
