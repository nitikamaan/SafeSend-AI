# Model artifacts

Copied unchanged from the uploaded ML project (`ml/models/`). They are **not retrained or modified**.

| File | Dataset / task | Training rows | Test F1 (from the ML project's own report) |
|---|---|---|---|
| `sms_model.joblib` | SMS spam (English) | 3,618 | 0.944 (acc 0.986) |
| `hinglish_scam_model.joblib` | India cyber-scam, Hinglish (Roman script) | 521 | 1.000 (111 test rows) |
| `phishing_email_model.joblib` | Phishing e-mail text | 65,657 | 0.989 (acc 0.989) |

Each is a scikit-learn `Pipeline`: `TfidfVectorizer(ngram_range=(1,2), sublinear_tf=True, max_features=100000)` → `LogisticRegression(class_weight="balanced")`. Class `1` = suspicious/scam/spam, class `0` = legitimate.

* Saved with **scikit-learn 1.9.0** (hence the pin in `requirements.txt`).
* The Hinglish metrics are perfect because that dataset is small and highly templated (743 unique texts in 10,000 rows) — do not read it as real-world accuracy.
* No dataset contains Devanagari script.
* Files are loaded with `joblib` (pickle). Only load artifacts you trust.

To use other files, set `MODEL_DIR` and keep the same file names (`sms_model.joblib`, `hinglish_scam_model.joblib`, `phishing_email_model.joblib`).
