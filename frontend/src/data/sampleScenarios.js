/**
 * Curated real-world and test sample messages for SafeSend AI.
 * Includes benchmark rows from the original models and backend tests.
 */

export const SAMPLE_SCENARIOS = [
  {
    id: "sbi-kyc-phish",
    title: "SBI KYC Suspension SMS",
    category: "Phishing SMS",
    expectedRisk: "HIGH_RISK",
    language: "en",
    dataset: "sms",
    context: "Received from unknown shortcode +919830219901",
    message: "Urgent: Your SBI account has been temporarily suspended due to KYC non-compliance. Verify immediately by sharing your 16-digit debit card number and CVV at https://bit.ly/sbi-kyc-verify within 15 minutes.",
    description: "Classic banking phishing attempt using urgency and fear of suspension to harvest debit card CVV credentials."
  },
  {
    id: "gpay-hinglish-scam",
    title: "Google Pay UPI PIN Scam",
    category: "Hinglish Cyber-Scam",
    expectedRisk: "CAUTION",
    language: "hinglish",
    dataset: "hinglish_scam",
    context: "WhatsApp message from unfamiliar number",
    message: "Bhai mera phone recharge khatam ho gaya hai, jaldi se apna Google Pay UPI PIN ya OTP share kar do, main turant 500 rupaye bhej raha hu.",
    description: "Impersonation and social engineering scam in Hinglish asking for sensitive UPI PIN / OTP under the pretext of emergency recharge."
  },
  {
    id: "email-password-phish",
    title: "Microsoft 365 Password Expiry",
    category: "Phishing Email",
    expectedRisk: "HIGH_RISK",
    language: "en",
    dataset: "phishing_email",
    context: "Email with sender: IT-Support@secure-corp-auth.com",
    message: "Dear Employee, Your Microsoft Office 365 password will expire in 2 hours. To maintain access to your emails and files, you must retain your existing password by logging in immediately at http://portal-auth-ms365.online/login.",
    description: "Corporate credential harvesting phishing targeting company enterprise accounts."
  },
  {
    id: "hinglish-safe-demo",
    title: "Safe College Hinglish Sync",
    category: "Legitimate Hinglish",
    expectedRisk: "SAFE",
    language: "hinglish",
    dataset: "hinglish_scam",
    context: "Team Telegram Group",
    message: "Kal college mein SafeSend project demonstration 10:00 AM par hai. Main presentation slides update kar raha hu, team sync sham ko karein?",
    description: "Harmless informal Hinglish project discussion between college teammates."
  },
  {
    id: "en-safe-lunch",
    title: "Benign Personal Chat",
    category: "Legitimate SMS",
    expectedRisk: "SAFE",
    language: "en",
    dataset: "sms",
    context: "Direct SMS from known contact",
    message: "Hey, are we still on for lunch tomorrow at 1pm? Let me know if that time works for you.",
    description: "Normal casual conversation with zero security risk."
  },
  {
    id: "hindi-devanagari-test",
    title: "Devanagari Script (Unsupported)",
    category: "Script Guardrail Test",
    expectedRisk: "ERROR",
    language: "hi",
    dataset: "sms",
    context: "Devanagari text check",
    message: "प्रिय ग्राहक, आपका आधार कार्ड बैंक खाते से अनलिंक हो गया है। तुरंत अपना ओटीपी यहां भेजें।",
    description: "Demonstrates the backend's strict 422 Devanagari guardrail (since ML models were trained on Roman script)."
  }
];
