import shutil
import tempfile
import unittest
from pathlib import Path

from app.core.exceptions import InferenceError, ModelUnavailableError
from app.ml.registry import MODEL_FILES, ModelRegistry
from tests.helpers import EN_PHISH, EN_SAFE, ORIGINAL_ML_DIR, default_settings, real_registry


class RealModelTests(unittest.TestCase):
    def test_all_three_real_artifacts_load(self):
        reg = real_registry()
        self.assertEqual((reg.loaded_count, reg.expected_count), (3, 3))
        self.assertEqual({i.status for i in reg.info()}, {"loaded"})

    def test_real_inference_output_contract(self):
        reg = real_registry()
        for dataset in MODEL_FILES:
            with self.subTest(dataset=dataset):
                p = reg.predict(dataset, EN_PHISH)
                self.assertIn(p.prediction, (0, 1))
                self.assertGreaterEqual(p.risk_score, 0.0)
                self.assertLessEqual(p.risk_score, 1.0)
                self.assertEqual(p.label, "suspicious" if p.prediction == 1 else "legitimate")
                self.assertEqual(p.risk_score, round(p.risk_score, 4))

    def test_real_models_discriminate(self):
        reg = real_registry()
        self.assertGreater(reg.predict("sms", EN_PHISH).risk_score, reg.predict("sms", EN_SAFE).risk_score)

    def test_input_is_stripped_like_original(self):
        reg = real_registry()
        self.assertEqual(reg.predict("sms", EN_SAFE), reg.predict("sms", f"  \n{EN_SAFE}\t "))

    def test_unknown_dataset(self):
        with self.assertRaises(ValueError):
            real_registry().predict("nope", "x")

    @unittest.skipUnless(ORIGINAL_ML_DIR, "set ORIGINAL_ML_PROJECT_DIR to the original ML project to run parity checks")
    def test_parity_with_original_predict_text(self):
        """Backend output must equal ml/predict.py::predict_text from the uploaded ML project."""
        import importlib.util

        spec = importlib.util.spec_from_file_location("orig_predict", Path(ORIGINAL_ML_DIR) / "ml" / "predict.py")
        orig = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(orig)
        samples = [EN_PHISH, EN_SAFE, "Bhai OTP share kar do jaldi", "FREE entry! Win a prize, call now", "x", "नमस्ते"]
        for dataset in MODEL_FILES:
            for text in samples:
                with self.subTest(dataset=dataset, text=text[:30]):
                    expected = orig.predict_text(dataset, text)
                    got = real_registry().predict(dataset, text)
                    self.assertEqual(got.prediction, expected["prediction"])
                    self.assertEqual(got.label, expected["label"])
                    self.assertEqual(got.risk_score, expected["risk_score"])


class FailureModeTests(unittest.TestCase):
    def test_missing_artifacts_are_reported_not_fatal(self):
        with tempfile.TemporaryDirectory() as d:
            reg = ModelRegistry(Path(d))
            reg.load_all()
            self.assertEqual(reg.loaded_count, 0)
            self.assertEqual({i.status for i in reg.info()}, {"missing"})
            with self.assertRaises(ModelUnavailableError):
                reg.predict("sms", "hello")

    def test_partially_available_models(self):
        with tempfile.TemporaryDirectory() as d:
            src = default_settings().model_dir
            shutil.copy(src / MODEL_FILES["sms"], d)
            reg = ModelRegistry(Path(d))
            reg.load_all()
            self.assertTrue(reg.is_loaded("sms"))
            self.assertFalse(reg.is_loaded("hinglish_scam"))
            reg.predict("sms", "hello there")
            with self.assertRaises(ModelUnavailableError):
                reg.predict("hinglish_scam", "hello")

    def test_corrupt_artifact_is_recorded_as_error(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / MODEL_FILES["sms"]).write_bytes(b"this is not a joblib file")
            reg = ModelRegistry(Path(d))
            reg.load_all()
            info = {i.dataset: i for i in reg.info()}["sms"]
            self.assertEqual(info.status, "error")
            self.assertFalse(reg.is_loaded("sms"))

    def test_inference_exception_becomes_inference_error_without_leaking(self):
        class Boom:
            classes_ = [0, 1]

            def predict(self, X):
                raise RuntimeError("secret internal /srv/path detail")

            def predict_proba(self, X):
                raise RuntimeError("secret")

        reg = ModelRegistry(Path("."))
        reg._models["sms"] = Boom()
        with self.assertRaises(InferenceError) as ctx:
            reg.predict("sms", "hello")
        self.assertNotIn("secret", ctx.exception.message)
        self.assertNotIn("/srv", ctx.exception.message)


if __name__ == "__main__":
    unittest.main()
