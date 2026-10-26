/**
 * Client-side Entity & Manipulation Signal Extractor.
 * Augments the backend ML score with actionable threat intelligence and security indicators.
 */

const SENSITIVE_PATTERNS = [
  {
    type: 'OTP / Verification Code',
    regex: /\b(?:otp|one[- ]time[- ]password|verification code|pin|cvv|secret code)\b/i,
    sensitivity: 'CRITICAL',
    confidence: 0.95,
  },
  {
    type: 'Bank / Financial Entity',
    regex: /\b(?:sbi|hdfc|icici|axis|pnb|kotak|paytm|google pay|gpay|phonepe|upi|bank|debit card|credit card|account)\b/i,
    sensitivity: 'HIGH',
    confidence: 0.90,
  },
  {
    type: 'Urgent Action / Deadline',
    regex: /\b(?:immediately|urgent|within \d+ (?:mins|minutes|hours)|expire|suspended|blocked|action required|last chance)\b/i,
    sensitivity: 'HIGH',
    confidence: 0.92,
  },
  {
    type: 'Suspicious / Shortened Link',
    regex: /https?:\/\/(?:bit\.ly|tinyurl\.com|t\.co|is\.gd|cutt\.ly|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?)/i,
    sensitivity: 'CRITICAL',
    confidence: 0.98,
  },
  {
    type: 'Phone / Contact Number',
    regex: /(?:\+?91[\-\s]?)?[6789]\d{9}\b/g,
    sensitivity: 'MEDIUM',
    confidence: 0.88,
  },
  {
    type: 'Currency / Financial Lure',
    regex: /(?:rs\.?|inr|rupaye|\$|usd|₹)\s*\d+[\d,]*|\b(?:lottery|won|cashback|reward|bonus|free)\b/i,
    sensitivity: 'MEDIUM',
    confidence: 0.85,
  },
  {
    type: 'Identity / KYC Verification',
    regex: /\b(?:kyc|aadhaar|pan card|verify now|unlinked|update pan)\b/i,
    sensitivity: 'CRITICAL',
    confidence: 0.94,
  }
];

const SIGNAL_PATTERNS = [
  {
    type: 'URGENCY_TRIGGER',
    description: 'Imposes extreme artificial time pressure to bypass critical thinking.',
    severity: 'HIGH',
    match: /\b(?:urgent|immediately|within \d+|hurry|expir|block|suspend|today itself)\b/i,
  },
  {
    type: 'FINANCIAL_THREAT',
    description: 'Threatens service suspension, monetary loss, or account freeze.',
    severity: 'HIGH',
    match: /\b(?:deactivated|suspended|penalty|fine|account block|unlinked|legal action)\b/i,
  },
  {
    type: 'CREDENTIAL_HARVESTING',
    description: 'Solicits direct disclosure of authentication factors (OTP, PIN, CVV, Password).',
    severity: 'CRITICAL',
    match: /\b(?:share (?:your )?(?:otp|pin|cvv|password)|send otp|enter pin)\b/i,
  },
  {
    type: 'AUTHORITY_IMPERSONATION',
    description: 'Poses as a trusted banking institution, payment gateway, or tech vendor.',
    severity: 'MEDIUM',
    match: /\b(?:sbi|rbi|bank manager|cyber cell|income tax|customer care|microsoft|google)\b/i,
  },
  {
    type: 'UNVERIFIED_REDIRECT',
    description: 'Directs user to an unverified third-party external link or shortened URL.',
    severity: 'HIGH',
    match: /https?:\/\/(?:bit\.ly|tinyurl|[^\s/$.?#].[^\s]*)/i,
  }
];

export function extractEntitiesAndSignals(text) {
  if (!text || typeof text !== 'string') {
    return { entities: [], signals: [], saferAlternative: null };
  }

  const entities = [];
  for (const item of SENSITIVE_PATTERNS) {
    const match = text.match(item.regex);
    if (match) {
      entities.push({
        type: item.type,
        value: match[0],
        confidence: item.confidence,
        sensitivity: item.sensitivity,
      });
    }
  }

  const signals = [];
  for (const sig of SIGNAL_PATTERNS) {
    if (sig.match.test(text)) {
      signals.push({
        type: sig.type,
        description: sig.description,
        severity: sig.severity,
      });
    }
  }

  let saferAlternative = null;
  let saferAlternativeReasoning = null;

  if (signals.some(s => s.severity === 'CRITICAL' || s.severity === 'HIGH')) {
    saferAlternative = 'Do not respond with any credentials. If this claims to be your bank or service provider, visit their official website or mobile app directly, or dial their toll-free number verified through your passbook/card.';
    saferAlternativeReasoning = 'Legitimate institutions never request OTP, UPI PIN, or full card credentials via unverified SMS, email, or chat messages.';
  } else if (entities.length > 0) {
    saferAlternative = 'Verify the authenticity of the sender through a known, independent channel before taking any requested action.';
    saferAlternativeReasoning = 'Message contains sensitive entities that should be verified through official channels.';
  }

  return { entities, signals, saferAlternative, saferAlternativeReasoning };
}
