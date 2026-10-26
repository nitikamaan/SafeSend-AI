import unittest

from app.core.config import Settings
from app.core.exceptions import ConfigError


class SettingsTests(unittest.TestCase):
    def test_defaults_start_with_zero_configuration(self):
        s = Settings.from_env({})
        self.assertEqual(s.environment, "development")
        self.assertIn("http://localhost:5173", s.cors_origins)
        self.assertTrue(s.model_dir.name == "ml_models")
        self.assertEqual((s.risk_threshold_high, s.risk_threshold_caution), (70.0, 35.0))

    def test_env_overrides(self):
        s = Settings.from_env(
            {"CORS_ORIGINS": "https://a.example/, https://b.example", "MAX_MESSAGE_CHARS": "50", "HISTORY_ENABLED": "false"}
        )
        self.assertEqual(s.cors_origins, ("https://a.example", "https://b.example"))
        self.assertEqual(s.max_message_chars, 50)
        self.assertFalse(s.history_enabled)

    def test_invalid_values_rejected(self):
        for env in (
            {"MAX_MESSAGE_CHARS": "abc"},
            {"MAX_MESSAGE_CHARS": "0"},
            {"HISTORY_ENABLED": "maybe"},
            {"ENVIRONMENT": "staging"},
            {"RISK_THRESHOLD_CAUTION": "80", "RISK_THRESHOLD_HIGH": "70"},
        ):
            with self.subTest(env=env), self.assertRaises(ConfigError):
                Settings.from_env(env)

    def test_wildcard_cors_forbidden_in_production_only(self):
        with self.assertRaises(ConfigError):
            Settings.from_env({"ENVIRONMENT": "production", "CORS_ORIGINS": "*"})
        self.assertEqual(Settings.from_env({"CORS_ORIGINS": "*"}).cors_origins, ("*",))

    def test_relative_model_dir_is_independent_of_cwd(self):
        s = Settings.from_env({"MODEL_DIR": "ml_models"})
        self.assertTrue(s.model_dir.is_absolute())


if __name__ == "__main__":
    unittest.main()
