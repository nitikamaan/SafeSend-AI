import asyncio
import time
import unittest
from pathlib import Path
import tempfile

from app.core.exceptions import (InferenceTimeoutError, InvalidInputError, ModelUnavailableError,
                                 UnsupportedScriptError)
from app.ml.registry import ModelRegistry
from tests.helpers import (EN_PHISH, EN_SAFE, HINDI_DEVANAGARI, HINGLISH_SAFE, HINGLISH_SCAM, make_service,
                           real_registry)

# Fields the frontend reads in apiAnalysisService.analyzeMessage / list views
FRONTEND_FIELDS = {"id", "timestamp", "detected_language", "message", "risk_score", "risk_level",
                   "entities", "signals", "explanation", "safer_alternative", "safer_alternative_reasoning"}


class AnalyzeTests(unittest.TestCase):
    def test_response_has_everything_the_frontend_reads(self):
        r = make_service().analyze(EN_PHISH, "auto", "Received as SMS")
        self.assertTrue(FRONTEND_FIELDS <= set(r))
        self.assertIsInstance(r["risk_score"], float)
        self.assertTrue(0 <= r["risk_score"] <= 100)
        self.assertIn(r["risk_level"], ("SAFE", "CAUTION", "HIGH_RISK"))
        self.assertIsInstance(r["entities"], list)
        self.assertIsInstance(r["signals"], list)
        self.assertEqual(r["context"], "Received as SMS")
        self.assertFalse(r["is_mock"])

    def test_score_is_the_real_model_probability(self):
        r = make_service().analyze(EN_PHISH, "en")
        direct = real_registry().predict("sms", EN_PHISH)
        self.assertEqual(r["risk_score"], round(direct.risk_score * 100, 2))
        self.assertEqual((r["prediction"], r["label"], r["model_used"]), (direct.prediction, direct.label, "sms"))

    def test_no_fabricated_analysis(self):
        r = make_service().analyze(EN_PHISH)
        self.assertEqual((r["entities"], r["signals"]), ([], []))
        self.assertIsNone(r["safer_alternative"])
        self.assertIn("does not identify", r["explanation"])

    def test_phishing_scores_higher_than_benign(self):
        svc = make_service()
        self.assertGreater(svc.analyze(EN_PHISH, "en")["risk_score"], svc.analyze(EN_SAFE, "en")["risk_score"])

    def test_ambiguous_auto_reports_max_of_both_models(self):
        r = make_service().analyze(HINGLISH_SCAM, "auto")
        self.assertEqual(len(r["models"]), 2)
        self.assertEqual(r["risk_score"], max(m["risk_score"] for m in r["models"]))

    def test_explicit_dataset_phishing_email(self):
        r = make_service().analyze(EN_PHISH, "auto", "", "phishing_email")
        self.assertEqual(r["model_used"], "phishing_email")

    def test_thresholds(self):
        svc = make_service()
        self.assertEqual([svc.risk_level(s) for s in (0, 34.99, 35, 69.99, 70, 100)],
                         ["SAFE", "SAFE", "CAUTION", "CAUTION", "HIGH_RISK", "HIGH_RISK"])
        custom = make_service(risk_threshold_high=90.0, risk_threshold_caution=50.0)
        self.assertEqual(custom.risk_level(60), "CAUTION")

    def test_history_recorded_and_retrievable(self):
        svc = make_service()
        a = svc.analyze(EN_SAFE)
        b = svc.analyze(HINGLISH_SAFE)
        history = svc._history
        self.assertEqual([x["id"] for x in history.list()], [b["id"], a["id"]])
        self.assertEqual(history.get(a["id"])["message"], EN_SAFE)
        self.assertEqual(history.stats()["totalAnalyses"], 2)
        self.assertNotEqual(a["id"], b["id"])


class ValidationTests(unittest.TestCase):
    def setUp(self):
        self.svc = make_service(max_message_chars=100, max_context_chars=10)

    def assertCode(self, code, *args, **kwargs):
        with self.assertRaises(InvalidInputError) as ctx:
            self.svc.analyze(*args, **kwargs)
        self.assertEqual(ctx.exception.code, code)
        self.assertEqual(ctx.exception.status_code, 422)

    def test_empty_and_blank(self):
        self.assertCode("empty_message", "")
        self.assertCode("empty_message", "   \n\t")

    def test_non_string(self):
        self.assertCode("empty_message", 123)
        self.assertCode("empty_message", None)

    def test_too_long(self):
        self.assertCode("message_too_long", "a" * 101)
        self.svc.analyze("a " * 40)  # within limit

    def test_context_too_long(self):
        self.assertCode("context_too_long", "hello there", "auto", "x" * 11)

    def test_bad_language(self):
        self.assertCode("unsupported_language", "hello there", "fr")

    def test_none_language_defaults_to_auto(self):
        self.assertEqual(self.svc.analyze("hello there", None)["language"], "auto")

    def test_devanagari_rejected_with_clear_error(self):
        with self.assertRaises(UnsupportedScriptError) as ctx:
            self.svc.analyze(HINDI_DEVANAGARI, "hi")
        self.assertEqual(ctx.exception.code, "unsupported_script")
        self.assertEqual(ctx.exception.status_code, 422)
        self.assertEqual(len(self.svc._history), 0)  # rejected input is not recorded

    def test_devanagari_allowed_with_warning_when_configured(self):
        r = make_service(reject_devanagari=False).analyze(HINDI_DEVANAGARI, "hi")
        self.assertTrue(any("Devanagari" in w for w in r["warnings"]))

    def test_small_devanagari_fragment_only_warns(self):
        r = self.svc.analyze("please share your otp ओटीपी now ok thanks")
        self.assertTrue(any("Devanagari" in w for w in r["warnings"]))


class FailureTests(unittest.TestCase):
    def test_model_unavailable_maps_to_503_error(self):
        with tempfile.TemporaryDirectory() as d:
            reg = ModelRegistry(Path(d))
            reg.load_all()
            svc = make_service(reg)
            with self.assertRaises(ModelUnavailableError) as ctx:
                svc.analyze(EN_SAFE, "en")
            self.assertEqual(ctx.exception.status_code, 503)
            self.assertNotIn(d, ctx.exception.message)  # no filesystem paths leaked
            self.assertEqual(len(svc._history), 0)

    def test_timeout(self):
        class Slow:
            classes_ = [0, 1]
            def predict(self, X): time.sleep(1.0); return [0]
            def predict_proba(self, X): return [[0.9, 0.1]]

        reg = ModelRegistry(Path("."))
        reg._models["sms"] = Slow()
        svc = make_service(reg, inference_timeout_seconds=0.1)
        with self.assertRaises(InferenceTimeoutError):
            asyncio.run(svc.analyze_async("hello there", "en"))

    def test_async_path_returns_same_shape(self):
        r = asyncio.run(make_service().analyze_async(EN_SAFE, "en"))
        self.assertIn("risk_score", r)


if __name__ == "__main__":
    unittest.main()
