import unittest

from app.ml.routing import devanagari_ratio, select_models
from tests.helpers import (EN_PHISH, EN_SAFE, HINDI_DEVANAGARI, HINGLISH_SAFE, HINGLISH_SCAM, ORIGINAL_ML_DIR,
                           real_registry)


def route(text, language="auto", dataset=None):
    reg = real_registry()
    return select_models(language=language, dataset=dataset, text=text,
                         coverage=reg.vocabulary_coverage_safe, margin=0.10)


class DevanagariTests(unittest.TestCase):
    def test_ratio(self):
        self.assertGreater(devanagari_ratio(HINDI_DEVANAGARI), 0.9)
        self.assertEqual(devanagari_ratio(EN_SAFE), 0.0)
        self.assertEqual(devanagari_ratio("1234 !!!"), 0.0)
        mixed = devanagari_ratio("Please send OTP ओटीपी")
        self.assertTrue(0.0 < mixed < 0.5)


class RoutingTests(unittest.TestCase):
    def test_explicit_dataset_wins(self):
        d = route(EN_SAFE, language="hinglish", dataset="phishing_email")
        self.assertEqual((d.models, d.strategy), (("phishing_email",), "explicit_dataset"))

    def test_language_hints(self):
        self.assertEqual(route(EN_SAFE, "en").models, ("sms",))
        self.assertEqual(route(EN_SAFE, "hinglish").models, ("hinglish_scam",))
        self.assertEqual(route(EN_SAFE, "hi").models, ("hinglish_scam",))

    def test_auto_picks_sms_for_english(self):
        for text in (EN_PHISH, EN_SAFE):
            self.assertEqual(route(text).models, ("sms",), text[:30])

    def test_auto_close_call_runs_both_models(self):
        d = route(HINGLISH_SCAM)
        self.assertEqual(d.strategy, "auto_ambiguous")
        self.assertEqual(set(d.models), {"sms", "hinglish_scam"})

    def test_auto_hinglish_always_includes_the_hinglish_model(self):
        # coverage is 0.57 vs 0.48 -> inside the 0.10 margin -> both models run
        d = route(HINGLISH_SAFE)
        self.assertIn("hinglish_scam", d.models)

    def test_auto_clear_hinglish_text_uses_only_the_hinglish_model(self):
        d = route("Ji namaskar Aapka KYC pending hai. Account 2 ghante mein block ho jayega. OTP share kijiye.")
        self.assertEqual(d.models, ("hinglish_scam",))

    def test_auto_no_overlap_defaults_to_sms_with_warning(self):
        d = route("qwertyuiop asdfghjkl")
        self.assertEqual((d.models, d.strategy), (("sms",), "auto_no_overlap"))
        self.assertTrue(d.warnings)

    @unittest.skipUnless(ORIGINAL_ML_DIR, "needs the original project's held-out test splits")
    def test_auto_routing_accuracy_on_heldout_splits(self):
        import csv
        from pathlib import Path

        for dataset, expected in (("sms", "sms"), ("hinglish_scam", "hinglish_scam")):
            path = Path(ORIGINAL_ML_DIR) / "ml" / "generated_data" / dataset / "test.csv"
            with open(path, encoding="utf-8", newline="") as fh:
                rows = [r["text"] for r in csv.DictReader(fh) if r["text"].strip()]
            hits = sum(1 for t in rows if route(t).models == (expected,))
            self.assertGreaterEqual(hits / len(rows), 0.95, f"{dataset}: {hits}/{len(rows)}")


if __name__ == "__main__":
    unittest.main()
