"""HTTP contract tests. Skipped automatically when fastapi/httpx are not installed."""

import pytest

from tests.conftest import FRONTEND_ORIGIN
from tests.helpers import EN_PHISH, EN_SAFE, HINDI_DEVANAGARI, HINGLISH_SCAM

API = "/api/v1"


# --- payload exactly as built by src/services/apiAnalysisService.js ---------------------------------
def frontend_payload(message, language="auto", context=""):
    return {"message": message, "language": language, "context": context}


class TestSystemEndpoints:
    def test_health_matches_frontend_check(self, client):
        r = client.get(f"{API}/health", headers={"Accept": "application/json"})
        assert r.status_code == 200  # the frontend only checks response.ok
        body = r.json()
        assert body["status"] == "ok"
        assert (body["models_loaded"], body["models_expected"]) == (3, 3)

    def test_status_exposes_no_paths_or_secrets(self, client):
        r = client.get(f"{API}/status")
        assert r.status_code == 200
        text = r.text
        assert "/home" not in text and ".joblib" not in text and "ml_models" not in text
        assert {m["dataset"] for m in r.json()["models"]} == {"sms", "hinglish_scam", "phishing_email"}

    def test_root(self, client):
        assert client.get("/").json()["api"] == API

    def test_swagger_available(self, client):
        assert client.get("/docs").status_code == 200
        assert client.get("/openapi.json").status_code == 200


class TestAnalyze:
    def test_success_with_real_model(self, fresh_client):
        r = fresh_client.post(f"{API}/analyze", json=frontend_payload(EN_PHISH, "en", "Received as SMS"))
        assert r.status_code == 200
        b = r.json()
        for field in ("id", "timestamp", "detected_language", "message", "risk_score", "risk_level",
                      "entities", "signals", "explanation", "safer_alternative"):
            assert field in b
        assert isinstance(b["risk_score"], (int, float)) and 0 <= b["risk_score"] <= 100
        assert b["risk_level"] in {"SAFE", "CAUTION", "HIGH_RISK"}
        assert b["model_used"] == "sms"
        assert b["context"] == "Received as SMS"
        assert r.headers["x-request-id"]

    def test_phishing_scores_above_benign(self, client):
        hi = client.post(f"{API}/analyze", json=frontend_payload(EN_PHISH, "en")).json()["risk_score"]
        lo = client.post(f"{API}/analyze", json=frontend_payload(EN_SAFE, "en")).json()["risk_score"]
        assert hi > lo

    def test_defaults_when_only_message_sent(self, client):
        r = client.post(f"{API}/analyze", json={"message": EN_SAFE})
        assert r.status_code == 200 and r.json()["language"] == "auto"

    def test_null_language_and_context_accepted(self, client):
        assert client.post(f"{API}/analyze", json={"message": EN_SAFE, "language": None, "context": None}).status_code == 200

    def test_hinglish_auto(self, client):
        assert client.post(f"{API}/analyze", json=frontend_payload(HINGLISH_SCAM)).status_code == 200

    def test_explicit_dataset(self, client):
        r = client.post(f"{API}/analyze", json={"message": EN_PHISH, "dataset": "phishing_email"})
        assert r.status_code == 200 and r.json()["model_used"] == "phishing_email"

    @pytest.mark.parametrize(
        "payload, needle",
        [
            ({}, "message"),
            ({"message": ""}, "empty"),
            ({"message": "   "}, "empty"),
            ({"message": 123}, "message"),
            ({"message": None}, "message"),
            ({"message": ["a"]}, "message"),
            ({"message": "hello there", "language": "fr"}, "language"),
            ({"message": "hello there", "dataset": "nope"}, "dataset"),
            ({"message": "hello there", "context": 5}, "context"),
        ],
    )
    def test_invalid_payloads_return_422_with_message(self, client, payload, needle):
        r = client.post(f"{API}/analyze", json=payload)
        assert r.status_code == 422
        body = r.json()
        assert body["error"] == "validation_error"
        assert needle in body["message"].lower()  # frontend displays errorBody.message

    def test_malformed_json(self, client):
        r = client.post(f"{API}/analyze", content=b'{"message": ', headers={"Content-Type": "application/json"})
        assert r.status_code == 422 and r.json()["error"] == "malformed_json"

    def test_devanagari_is_rejected_clearly(self, client):
        r = client.post(f"{API}/analyze", json=frontend_payload(HINDI_DEVANAGARI, "hi"))
        assert r.status_code == 422
        assert r.json()["error"] == "unsupported_script" and "Roman script" in r.json()["message"]

    def test_message_too_long(self, small_limits_client):
        r = small_limits_client.post(f"{API}/analyze", json={"message": "word " * 20})
        assert r.status_code == 422 and r.json()["error"] == "message_too_long"

    def test_body_too_large_returns_413_with_cors(self, small_limits_client):
        r = small_limits_client.post(
            f"{API}/analyze", json={"message": "a" * 5000}, headers={"Origin": FRONTEND_ORIGIN}
        )
        assert r.status_code == 413 and r.json()["error"] == "payload_too_large"
        assert r.headers["access-control-allow-origin"] == FRONTEND_ORIGIN

    def test_wrong_method_and_unknown_route(self, client):
        assert client.get(f"{API}/analyze").status_code == 405
        r = client.get(f"{API}/nope")
        assert r.status_code == 404 and "message" in r.json()

    def test_model_unavailable_returns_503(self, no_model_client):
        h = no_model_client.get(f"{API}/health")
        assert h.status_code == 200 and h.json()["status"] == "degraded"
        r = no_model_client.post(f"{API}/analyze", json={"message": EN_SAFE, "language": "en"})
        assert r.status_code == 503 and r.json()["error"] == "model_unavailable"
        assert "/tmp" not in r.json()["message"]


class TestHistoryAndStats:
    def test_history_stats_and_lookup_flow(self, fresh_client):
        assert fresh_client.get(f"{API}/history").json() == []
        assert fresh_client.get(f"{API}/stats").json()["totalAnalyses"] == 0

        first = fresh_client.post(f"{API}/analyze", json=frontend_payload(EN_SAFE, "en")).json()
        second = fresh_client.post(f"{API}/analyze", json=frontend_payload(EN_PHISH, "en")).json()

        history = fresh_client.get(f"{API}/history").json()
        assert [h["id"] for h in history] == [second["id"], first["id"]]  # newest first
        assert len(fresh_client.get(f"{API}/history", params={"limit": 1}).json()) == 1

        stats = fresh_client.get(f"{API}/stats").json()
        assert stats["totalAnalyses"] == 2
        assert stats["safeCount"] + stats["cautionCount"] + stats["highRiskCount"] == 2
        assert [b["name"] for b in stats["riskDistribution"]] == ["Safe", "Caution", "High Risk"]
        assert len(stats["recentAnalyses"]) == 2

        one = fresh_client.get(f"{API}/analyses/{first['id']}")
        assert one.status_code == 200 and one.json()["message"] == EN_SAFE

    def test_unknown_analysis_id_404(self, client):
        r = client.get(f"{API}/analyses/does-not-exist")
        assert r.status_code == 404 and "does-not-exist" in r.json()["message"]

    def test_history_limit_validation(self, client):
        assert client.get(f"{API}/history", params={"limit": 0}).status_code == 422


class TestCors:
    def test_preflight_for_frontend_origin(self, client):
        r = client.options(
            f"{API}/analyze",
            headers={
                "Origin": FRONTEND_ORIGIN,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type,accept",
            },
        )
        assert r.status_code == 200
        assert r.headers["access-control-allow-origin"] == FRONTEND_ORIGIN
        assert "POST" in r.headers["access-control-allow-methods"]

    def test_actual_response_has_cors_header(self, client):
        r = client.get(f"{API}/health", headers={"Origin": FRONTEND_ORIGIN})
        assert r.headers["access-control-allow-origin"] == FRONTEND_ORIGIN

    def test_foreign_origin_not_allowed(self, client):
        r = client.get(f"{API}/health", headers={"Origin": "https://evil.example"})
        assert "access-control-allow-origin" not in r.headers
