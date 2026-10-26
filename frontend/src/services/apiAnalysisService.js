/**
 * Live API Client for the SafeSend AI Backend (FastAPI).
 * Implements endpoints defined in the backend OpenAPI specification.
 */

const getApiBaseUrl = () => {
  const custom = localStorage.getItem('safesend_api_url');
  if (custom) return custom;
  if (typeof window !== 'undefined' && window.location.port === '8000') {
    return `${window.location.origin}/api/v1`;
  }
  return import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
};

class ApiServiceError extends Error {
  constructor(message, status, code, data) {
    super(message);
    this.name = 'ApiServiceError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

async function request(endpoint, options = {}) {
  const baseUrl = getApiBaseUrl().replace(/\/$/, '');
  const url = `${baseUrl}${endpoint}`;
  
  const headers = {
    'Accept': 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const isJson = response.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
      const errorMessage = data?.message || data?.error || `HTTP ${response.status}: ${response.statusText}`;
      const errorCode = data?.error || 'unknown_error';
      throw new ApiServiceError(errorMessage, response.status, errorCode, data);
    }

    return data;
  } catch (err) {
    if (err instanceof ApiServiceError) {
      throw err;
    }
    // Network errors (backend not running, CORS issue, connection refused)
    throw new ApiServiceError(
      `Network error connecting to ${baseUrl}: ${err.message}. Is the backend running?`,
      0,
      'network_error',
      null
    );
  }
}

export const apiAnalysisService = {
  /**
   * Health check - liveness
   * @returns {Promise<{status: string, service: string, version: string, models_loaded: number, models_expected: number}>}
   */
  async getHealth() {
    return request('/health');
  },

  /**
   * System status - loaded models, uptime, scikit-learn version, thresholds
   */
  async getStatus() {
    return request('/status');
  },

  /**
   * Run ML inference on a message
   * @param {Object} params
   * @param {string} params.message - The text to score
   * @param {string} [params.language="auto"] - "auto" | "en" | "hi" | "hinglish"
   * @param {string} [params.context=""] - Context note
   * @param {string} [params.dataset] - Optional forced dataset: "sms" | "hinglish_scam" | "phishing_email"
   */
  async analyzeMessage({ message, language = 'auto', context = '', dataset = null }) {
    const payload = {
      message,
      language: language || 'auto',
      context: context || '',
    };
    if (dataset) {
      payload.dataset = dataset;
    }

    return request('/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Get recent analysis history
   * @param {number} [limit=100]
   */
  async getHistory(limit = 100) {
    const query = limit ? `?limit=${encodeURIComponent(limit)}` : '';
    return request(`/history${query}`);
  },

  /**
   * Get single analysis record by ID
   * @param {string} id
   */
  async getAnalysisById(id) {
    return request(`/analyses/${encodeURIComponent(id)}`);
  },

  /**
   * Get aggregated dashboard statistics
   */
  async getStats() {
    return request('/stats');
  },

  /**
   * Test current connection latency and status
   */
  async ping() {
    const start = performance.now();
    const health = await this.getHealth();
    const latency = Math.round(performance.now() - start);
    return {
      connected: health?.status === 'ok' || health?.status === 'degraded',
      status: health?.status,
      latency,
      details: health,
    };
  }
};
