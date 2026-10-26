# SafeSend AI — Backend

FastAPI inference service for the SafeSend AI React frontend. It serves the **real, unmodified scikit-learn models** from the ML project (`ml_models/*.joblib`) and implements exactly the endpoints the frontend's `src/services/apiAnalysisService.js` calls.

## What it does — and does not — do

The ML project produces **one thing per model: a binary label and P(suspicious)**. It has no entity extraction, manipulation-signal detection or message rewriting. The frontend's response format has fields for those, so this backend returns them honestly as **`entities: []`, `signals: []`, `safer_alternative: null`** and a templated `explanation` that states which model produced the score. Nothing is simulated or hard-coded.

## Architecture

```
backend/
├── app/
│   ├── main.py                  # app factory, lifespan (loads models once), CORS, middleware
│   ├── api/routes/              # system.py (health, status) · analysis.py (analyze, history, stats)
│   ├── schemas/                 # Pydantic request/response models
│   ├── services/                # analysis_service.py (validate→route→infer→respond) · history_store.py
│   ├── ml/                      # registry.py (load + predict, mirrors ml/predict.py) · routing.py (model selection)
│   └── core/                    # config.py · logging.py · exceptions.py · error_handlers.py · middleware.py
├── ml_models/                   # the 3 .joblib artifacts (+ README with provenance)
├── tests/
├── requirements.txt · requirements-dev.txt · .env.example · pytest.ini
```

`services/`, `ml/` and `core/config.py` have **no FastAPI/Pydantic dependency**, so the logic can be tested with real inference on its own.

### How a message is scored

1. Validate (non-empty, length limits, language ∈ `auto|en|hi|hinglish`).
2. Reject Devanagari-dominant text (422 `unsupported_script`) — no model was trained on it, so a score would be meaningless. Set `REJECT_DEVANAGARI=false` to score anyway with a warning.
3. **Choose model(s)** — the ML project defines three models but no rule for choosing, so this policy was added (`app/ml/routing.py`):
   * `dataset` given → that model (the only way to reach `phishing_email`).
   * `en` → `sms`; `hinglish` or `hi` → `hinglish_scam`.
   * `auto` → compare how many of the message's words each model's own TF-IDF vocabulary recognises. A clear winner runs alone; if the gap is `< AUTO_ROUTE_MARGIN` (0.10) both run and the **higher** risk is reported. On the models' held-out test splits this chose the right model for 776/776 SMS and 111/111 Hinglish rows.
4. Inference = `model.predict([text.strip()])` and `predict_proba` — identical to `ml/predict.py::predict_text` (verified by a parity test). Runs in a worker thread with a timeout.
5. `risk_score` = P(suspicious) × 100. `risk_level`: `≥70 HIGH_RISK`, `≥35 CAUTION`, else `SAFE` — **the frontend's own thresholds**, not calibrated to the models (a message the model labels *suspicious* at 59% shows as CAUTION). Adjust via env vars.

## Requirements

* Python **3.11+** (artifacts were created on 3.11; core logic was tested on 3.12).
* No system packages. Everything is pip-installable.

## Install

```bash
cd backend
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt      # add requirements-dev.txt for tests
```

## Run

```bash
# development (auto-reload)
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# production-style: ONE worker (history is in-memory and per-process)
ENVIRONMENT=production CORS_ORIGINS=https://your-frontend.example \
  uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1
```

Swagger UI: <http://localhost:8000/docs> · ReDoc: `/redoc` · OpenAPI: `/openapi.json`.

## Frontend (SafeSend AI UI)

The full React + Vite frontend is located in `frontend/`. It provides:
* **Interactive Message Analyzer**: Live scoring with real-time risk meter, language selection (`auto`, `en`, `hinglish`, `hi`), model override (`sms`, `hinglish_scam`, `phishing_email`), sensitive entity extraction, and manipulation signal detection.
* **Dashboard**: Aggregate stats, risk distribution visualization, and recent evaluations.
* **History Log**: Searchable in-memory audit trail with JSON export and detail inspector.
* **Model Hub**: Inspection of the 3 scikit-learn models (`sms`, `hinglish_scam`, `phishing_email`) with metrics and TF-IDF pipeline details.
* **Settings**: Backend connection manager, latency ping test, and demo mode toggle.

### Running the Frontend

**Option 1: Vite Dev Server (Recommended for Development)**
```bash
cd frontend
npm install
npm run dev
```
Open <http://localhost:5173>. It connects to `http://localhost:8000/api/v1` automatically.

**Option 2: Direct via FastAPI**
The production build is already compiled into `frontend/dist`. When uvicorn is running, open:
<http://localhost:8000/ui>

## API (base path `/api/v1`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness; `status` is `ok` (3/3 models) or `degraded`. Always HTTP 200 so the frontend shows "connected". |
| GET | `/status` | Models' load status, versions, limits, history size. No secrets, no file paths. |
| POST | `/analyze` | Analyse a message. |
| GET | `/history?limit=N` | Recent analyses, newest first (array). |
| GET | `/analyses/{id}` | One analysis, or 404. |
| GET | `/stats` | Dashboard counters + `riskDistribution` + `recentAnalyses`. |

### `POST /analyze`

```json
{ "message": "Urgent: share your OTP to avoid account block", "language": "auto", "context": "SMS from unknown number" }
```
`language`: `auto` (default) · `en` · `hi` · `hinglish`. `context` is echoed back but **not used by any model**. Optional `dataset`: `sms` · `hinglish_scam` · `phishing_email`.

Response `200` (real output; values will differ per message):
```json
{
  "id": "analysis-eb85f676d9bd",
  "timestamp": "2026-10-25T06:42:41.479815Z",
  "language": "en",
  "detected_language": "English",
  "message": "Urgent: Your SBI account has been temporarily suspended ...",
  "context": "Received as SMS",
  "risk_score": 59.74,
  "risk_level": "CAUTION",
  "prediction": 1,
  "label": "suspicious",
  "model_used": "sms",
  "models": [{"dataset": "sms", "prediction": 1, "label": "suspicious", "risk_score": 59.74, "vocabulary_coverage": 0.6571}],
  "routing": {"strategy": "language", "reason": "Language 'en' maps to the 'sms' model."},
  "entities": [],
  "signals": [],
  "explanation": "The 'sms' model classified this message as suspicious with a risk score of 59.7/100 (CAUTION). This comes from a TF-IDF + logistic-regression text classifier ...",
  "safer_alternative": null,
  "safer_alternative_reasoning": null,
  "warnings": [],
  "is_mock": false
}
```
`warnings` carries caveats such as "only N% of the words are known to the model".

### Errors

Every error is `{"error": "<code>", "message": "<human text>", "request_id": "..."}` (the frontend displays `message`). Stack traces and paths are never returned (they go to the server log).

| Status | `error` | When |
|---|---|---|
| 422 | `validation_error` | missing/wrong-typed field, unknown `language`/`dataset`, bad `limit` |
| 422 | `malformed_json` | body is not valid JSON |
| 422 | `empty_message` · `message_too_long` · `context_too_long` · `unsupported_language` | content checks |
| 422 | `unsupported_script` | Devanagari text |
| 404 | `analysis_not_found` · `not_found` | unknown id / route |
| 405 | `method_not_allowed` | wrong HTTP method |
| 413 | `payload_too_large` | `Content-Length` > `MAX_REQUEST_BYTES` |
| 503 | `model_unavailable` | needed model file missing/corrupt |
| 504 | `inference_timeout` | exceeded `INFERENCE_TIMEOUT_SECONDS` |
| 500 | `inference_failed` · `internal_error` | model raised / unexpected error |

## Configuration

All via environment variables with safe defaults — see [`.env.example`](.env.example) (environment, logging, `MODEL_DIR`, `CORS_ORIGINS`, size/time limits, history, risk thresholds, routing margin, Devanagari policy). Invalid values stop start-up with a clear message; `*` for CORS is refused in production.

## Tests

```bash
pip install -r requirements-dev.txt
pytest                                   # everything
# optional extra checks against the ORIGINAL ML project (parity with ml/predict.py, held-out routing accuracy):
ORIGINAL_ML_PROJECT_DIR=/path/to/safesend_finalend pytest
```
* `test_config`, `test_history_store`, `test_registry`, `test_routing`, `test_analysis_service` — real model inference, no web framework needed (also runnable with `python -m unittest discover -s tests -t .`).
* `test_api` — HTTP contract: health/status, success, validation, malformed JSON, 404/405/413/503, CORS preflight, history/stats flow. Needs `fastapi` + `httpx`; skipped otherwise.

## Troubleshooting

* **`InconsistentVersionWarning` / "different scikit-learn version"** — install the pinned `scikit-learn==1.9.0`. `/api/v1/status` lists any version notes per model.
* **`/health` says `degraded`, `/analyze` returns 503** — a `.joblib` is missing or unreadable; check `/status` and `MODEL_DIR`.
* **Browser shows a CORS/network error** — the frontend's origin is not in `CORS_ORIGINS`, or the frontend is still in demo mode / pointing at another port.
* **Hindi (Devanagari) message rejected** — expected; use Roman-script Hinglish or English.
* **History is empty after restart** — it is in-memory by design.

## Deployment notes

* Run **one worker** (history is per-process) or replace `HistoryStore` with a database if you need persistence or scaling.
* History keeps submitted message text in memory for the UI; set `HISTORY_ENABLED=false` if that is not acceptable. Message text is never written to logs.
* Put it behind a reverse proxy that enforces a body-size limit (the built-in limit relies on `Content-Length` and cannot see chunked uploads) and terminates TLS. There is no authentication or rate limiting — add them at the proxy/gateway if the API is public.
* Unhandled 500s raised outside the route layer are returned by Starlette's outermost handler and may lack CORS headers, so browsers show them as network errors; server logs have the detail.
* Treat `ml_models/` as trusted code (pickle).

## Known limitations

* **Model behaviour is the models' own.** Real examples from the frontend's demo data: the SBI phishing text scores 59.7 (CAUTION) on the `sms` model, and a harmless Hinglish message scores ~39 (CAUTION). The Hinglish model was trained on 743 unique templated texts and outputs ~65 for unfamiliar text. Backend code does not adjust scores.
* No Hindi (Devanagari) support; no entity/signal/rewrite features (see above).
* Original training normalised text to Unicode NFC; the original `predict_text` (and so this backend) does not. Identical for typical Latin text.
* Language routing for `auto` is a heuristic added by this backend, not part of the ML project.
* **Verification status:** see the test report delivered with this project — the HTTP layer (`test_api.py`, FastAPI/Pydantic code) could not be executed in the build environment.
