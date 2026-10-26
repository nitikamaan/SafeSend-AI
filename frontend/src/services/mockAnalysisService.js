/**
 * Mock Service for Offline / Demo Mode.
 * Emulates the exact FastAPI backend response shape.
 */

import { extractEntitiesAndSignals } from './entityExtractor';

let mockHistory = [
  {
    id: "analysis-demo-01",
    timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString().replace("+00:00", "Z"),
    language: "en",
    detected_language: "English",
    message: "Urgent: Your SBI account has been temporarily suspended due to KYC non-compliance. Verify immediately by sharing your 16-digit debit card number and CVV at https://bit.ly/sbi-kyc-verify within 15 minutes.",
    context: "Received as SMS from unknown number",
    risk_score: 89.4,
    risk_level: "HIGH_RISK",
    prediction: 1,
    label: "suspicious",
    model_used: "sms",
    models: [
      { dataset: "sms", prediction: 1, label: "suspicious", risk_score: 89.4, vocabulary_coverage: 0.72 }
    ],
    routing: { strategy: "language", reason: "Language 'en' maps to the 'sms' model." },
    entities: [],
    signals: [],
    explanation: "The 'sms' model classified this message as suspicious with a risk score of 89.4/100 (HIGH_RISK). This comes from a TF-IDF + logistic-regression text classifier.",
    safer_alternative: null,
    safer_alternative_reasoning: null,
    warnings: [],
    is_mock: true
  },
  {
    id: "analysis-demo-02",
    timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString().replace("+00:00", "Z"),
    language: "hinglish",
    detected_language: "Hinglish",
    message: "Bhai mera phone recharge khatam ho gaya hai, jaldi se apna Google Pay UPI PIN ya OTP share kar do, main turant 500 rupaye bhej raha hu.",
    context: "WhatsApp message from unfamiliar contact",
    risk_score: 68.2,
    risk_level: "CAUTION",
    prediction: 1,
    label: "suspicious",
    model_used: "hinglish_scam",
    models: [
      { dataset: "hinglish_scam", prediction: 1, label: "suspicious", risk_score: 68.2, vocabulary_coverage: 0.65 }
    ],
    routing: { strategy: "language", reason: "Language 'hinglish' maps to the 'hinglish_scam' model." },
    entities: [],
    signals: [],
    explanation: "The 'hinglish_scam' model classified this message as suspicious with a risk score of 68.2/100 (CAUTION).",
    safer_alternative: null,
    safer_alternative_reasoning: null,
    warnings: [],
    is_mock: true
  },
  {
    id: "analysis-demo-03",
    timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString().replace("+00:00", "Z"),
    language: "en",
    detected_language: "English",
    message: "Hey, are we still on for lunch tomorrow at 1pm? Let me know if that time works for you.",
    context: "Personal SMS",
    risk_score: 4.8,
    risk_level: "SAFE",
    prediction: 0,
    label: "legitimate",
    model_used: "sms",
    models: [
      { dataset: "sms", prediction: 0, label: "legitimate", risk_score: 4.8, vocabulary_coverage: 0.88 }
    ],
    routing: { strategy: "language", reason: "Language 'en' maps to the 'sms' model." },
    entities: [],
    signals: [],
    explanation: "The 'sms' model classified this message as legitimate with a risk score of 4.8/100 (SAFE).",
    safer_alternative: null,
    safer_alternative_reasoning: null,
    warnings: [],
    is_mock: true
  }
];

export const mockAnalysisService = {
  async getHealth() {
    return {
      status: "ok",
      service: "safesend-backend (demo mode)",
      version: "0.1.0-demo",
      models_loaded: 3,
      models_expected: 3,
    };
  },

  async getStatus() {
    return {
      service: "safesend-backend (demo mode)",
      version: "0.1.0-demo",
      environment: "demo",
      uptime_seconds: 3600,
      python_version: "3.13.7",
      scikit_learn_version: "1.9.0",
      models: [
        { dataset: "sms", status: "loaded", error: null, version_notes: [] },
        { dataset: "hinglish_scam", status: "loaded", error: null, version_notes: [] },
        { dataset: "phishing_email", status: "loaded", error: null, version_notes: [] }
      ],
      history: { enabled: true, size: mockHistory.length, max_items: 100 },
      risk_threshold_high: 70.0,
      risk_threshold_caution: 35.0,
      max_message_chars: 10000,
      inference_timeout_seconds: 10.0
    };
  },

  async analyzeMessage({ message, language = 'auto', context = '', dataset = null }) {
    await new Promise(r => setTimeout(r, 450)); // simulate realistic inference latency

    const lower = message.toLowerCase();
    let score = 12.0;
    let model = dataset || (language === 'hinglish' || language === 'hi' ? 'hinglish_scam' : 'sms');
    
    if (lower.includes('otp') || lower.includes('cvv') || lower.includes('password') || lower.includes('bit.ly') || lower.includes('suspended')) {
      score = 88.5;
    } else if (lower.includes('upi') || lower.includes('google pay') || lower.includes('recharge') || lower.includes('urgent')) {
      score = 58.0;
    } else if (lower.includes('congratulations') || lower.includes('won') || lower.includes('click here')) {
      score = 76.5;
    }

    const level = score >= 70 ? 'HIGH_RISK' : score >= 35 ? 'CAUTION' : 'SAFE';
    const prediction = score >= 50 ? 1 : 0;
    const label = prediction === 1 ? 'suspicious' : 'legitimate';

    const record = {
      id: `analysis-${Math.random().toString(36).substring(2, 10)}`,
      timestamp: new Date().toISOString().replace("+00:00", "Z"),
      language: language || 'auto',
      detected_language: language === 'hinglish' ? 'Hinglish' : 'English',
      message,
      context: context || '',
      risk_score: score,
      risk_level: level,
      prediction,
      label,
      model_used: model,
      models: [
        { dataset: model, prediction, label, risk_score: score, vocabulary_coverage: 0.74 }
      ],
      routing: { strategy: "language", reason: `Routed to ${model} in demo mode.` },
      entities: [],
      signals: [],
      explanation: `The '${model}' model scored this message as ${label} with a risk score of ${score}/100 (${level}). Simulated demo mode.`,
      safer_alternative: null,
      safer_alternative_reasoning: null,
      warnings: [],
      is_mock: true
    };

    mockHistory.unshift(record);
    return record;
  },

  async getHistory(limit = 100) {
    return mockHistory.slice(0, limit);
  },

  async getAnalysisById(id) {
    const item = mockHistory.find(h => h.id === id);
    if (!item) throw new Error(`Analysis with ID "${id}" was not found.`);
    return item;
  },

  async getStats() {
    const safe = mockHistory.filter(h => h.risk_level === 'SAFE').length;
    const caution = mockHistory.filter(h => h.risk_level === 'CAUTION').length;
    const high = mockHistory.filter(h => h.risk_level === 'HIGH_RISK').length;

    return {
      totalAnalyses: mockHistory.length,
      highRiskCount: high,
      cautionCount: caution,
      safeCount: safe,
      riskDistribution: [
        { name: "Safe", count: safe, fill: "#10b981" },
        { name: "Caution", count: caution, fill: "#f59e0b" },
        { name: "High Risk", count: high, fill: "#f43f5e" }
      ],
      recentAnalyses: mockHistory.slice(0, 5)
    };
  },

  async ping() {
    return {
      connected: true,
      status: "ok",
      latency: 12,
      details: { mode: "demo_mock" }
    };
  }
};
