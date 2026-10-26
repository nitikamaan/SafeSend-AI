import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Server,
  Wifi,
  ExternalLink,
  Shield,
  Save,
  RotateCcw,
  Check,
  AlertCircle,
  Activity
} from 'lucide-react';
import { analysisService, isDemoMode, setDemoMode } from '../services/analysisService';

export default function Settings() {
  const [apiUrl, setApiUrl] = useState(
    localStorage.getItem('safesend_api_url') || import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'
  );
  const [demo, setDemo] = useState(isDemoMode());
  const [pingResult, setPingResult] = useState(null);
  const [pinging, setPinging] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    localStorage.setItem('safesend_api_url', apiUrl.trim());
    setDemoMode(demo);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleReset = () => {
    const defaultUrl = 'http://localhost:8000/api/v1';
    setApiUrl(defaultUrl);
    localStorage.removeItem('safesend_api_url');
    setDemo(false);
    setDemoMode(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handlePing = async () => {
    setPinging(true);
    setPingResult(null);
    try {
      const res = await analysisService.ping();
      setPingResult({ success: true, ...res });
    } catch (err) {
      setPingResult({ success: false, error: err.message });
    } finally {
      setPinging(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
          <SettingsIcon className="w-6 h-6 text-emerald-400" />
          <span>System Settings & API Gateway Configuration</span>
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Configure backend API endpoints, toggle demo mode, and review inference threshold policies.
        </p>
      </div>

      {/* Main Configuration Card */}
      <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-6">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-200 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Server className="w-4 h-4 text-emerald-400" />
                <span>FastAPI Backend Base URL</span>
              </span>
              <span className="text-xs font-mono text-slate-500">Prefix: /api/v1</span>
            </label>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="http://localhost:8000/api/v1"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
            <p className="text-xs text-slate-400">
              Points to your running uvicorn instance (default: <code className="text-emerald-400">http://localhost:8000/api/v1</code>).
            </p>
          </div>

          {/* Demo mode toggle */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-slate-200 block">Offline Demo Mode</span>
              <p className="text-xs text-slate-400">
                When enabled, the frontend uses local simulated inferences and mock history without requiring the FastAPI backend server.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={demo}
                onChange={(e) => setDemo(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePing}
                disabled={pinging}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Activity className={`w-3.5 h-3.5 text-emerald-400 ${pinging ? 'animate-spin' : ''}`} />
                <span>{pinging ? 'Pinging Endpoint...' : 'Ping Test Backend'}</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2.5 rounded-xl text-slate-400 hover:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 flex items-center gap-1.5 transition-all"
            >
              {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>{saved ? 'Saved Successfully!' : 'Save Configuration'}</span>
            </button>
          </div>
        </form>

        {/* Ping result status */}
        {pingResult && (
          <div
            className={`p-4 rounded-xl text-xs flex items-start gap-2.5 border ${
              pingResult.success
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {pingResult.success ? (
              <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div>
              <span className="font-bold block">
                {pingResult.success ? 'Backend Reachable & Healthy' : 'Connection Failed'}
              </span>
              <p className="mt-0.5">
                {pingResult.success
                  ? `Response latency: ${pingResult.latency}ms • Status: ${pingResult.status}`
                  : pingResult.error}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Safety Policy & Threshold Card */}
      <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
        <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-400" />
          <span>Active Classification Policy & Threshold Guardrails</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-slate-950/70 rounded-xl border border-slate-800/80 space-y-1">
            <span className="text-slate-400 font-semibold block">HIGH_RISK Threshold</span>
            <div className="font-mono text-rose-400 font-bold text-lg">≥ 70.0%</div>
            <p className="text-slate-500 text-[11px]">
              Messages with score ≥ 70 are flagged with high-severity defensive warnings.
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl border border-slate-800/80 space-y-1">
            <span className="text-slate-400 font-semibold block">CAUTION Threshold</span>
            <div className="font-mono text-amber-400 font-bold text-lg">≥ 35.0%</div>
            <p className="text-slate-500 text-[11px]">
              Scores between 35.0% and 69.9% are marked as CAUTION. Scores &lt; 35% are SAFE.
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl border border-slate-800/80 space-y-1">
            <span className="text-slate-400 font-semibold block">Devanagari Hindi Guardrail</span>
            <div className="font-mono text-indigo-400 font-bold text-lg">HTTP 422 Protected</div>
            <p className="text-slate-500 text-[11px]">
              Devanagari text is cleanly rejected with a helpful message, preventing unreliable scores on unseen scripts.
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl border border-slate-800/80 space-y-1">
            <span className="text-slate-400 font-semibold block">Auto-Route Margin</span>
            <div className="font-mono text-emerald-400 font-bold text-lg">0.10 (10%)</div>
            <p className="text-slate-500 text-[11px]">
              If SMS and Hinglish model vocabulary coverage differ by &lt; 0.10, both evaluate and the higher risk wins.
            </p>
          </div>
        </div>
      </div>

      {/* API Documentation Quick Links */}
      <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
        <h3 className="font-bold text-slate-100 text-sm">Interactive API Documentation</h3>
        <p className="text-xs text-slate-400">
          When the FastAPI backend is running, you can explore the interactive API schemas and OpenAPI specs directly:
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href="http://localhost:8000/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
          >
            <span>Swagger UI (/docs)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href="http://localhost:8000/redoc"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-400 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
          >
            <span>ReDoc (/redoc)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href="http://localhost:8000/openapi.json"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors font-mono"
          >
            <span>/openapi.json</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
