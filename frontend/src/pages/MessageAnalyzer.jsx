import React, { useState } from 'react';
import {
  ShieldAlert,
  Send,
  Sparkles,
  Clipboard,
  Trash2,
  AlertCircle,
  HelpCircle,
  Cpu,
  Globe,
  FileText,
  Clock,
  CheckCircle2,
  Layers,
  ChevronDown
} from 'lucide-react';
import { analysisService } from '../services/analysisService';
import { SAMPLE_SCENARIOS } from '../data/sampleScenarios';
import RiskBadge from '../components/RiskBadge';
import RiskMeter from '../components/RiskMeter';
import RoutingCard from '../components/RoutingCard';
import SecurityInsights from '../components/SecurityInsights';

export default function MessageAnalyzer({ onSelectAnalysis }) {
  const [message, setMessage] = useState('');
  const [language, setLanguage] = useState('auto');
  const [context, setContext] = useState('');
  const [dataset, setDataset] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleAnalyze = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim()) {
      setError('Please enter or paste a message to analyze.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        message: message.trim(),
        language,
        context: context.trim(),
      };
      if (dataset) {
        payload.dataset = dataset;
      }

      const res = await analysisService.analyzeMessage(payload);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Analysis request failed.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setMessage(text);
    } catch {
      // Clipboard access denied or unsupported
    }
  };

  const handleClear = () => {
    setMessage('');
    setContext('');
    setResult(null);
    setError(null);
  };

  const handleLoadScenario = (scen) => {
    setMessage(scen.message);
    setLanguage(scen.language || 'auto');
    setContext(scen.context || '');
    if (scen.dataset) setDataset(scen.dataset);
    setError(null);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
          <ShieldAlert className="w-6 h-6 text-emerald-400" />
          <span>Real-time Message Threat Analyzer</span>
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Evaluate SMS, WhatsApp messages, Hinglish chats, or emails against trained scikit-learn classifiers for phishing and cyber-scam signals.
        </p>
      </div>

      {/* Quick Test Scenarios Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Curated Sample Scenarios & Benchmark Rows:</span>
          </span>
          <span className="text-[11px] text-slate-500">Click any preset to test</span>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {SAMPLE_SCENARIOS.map((scen) => (
            <button
              key={scen.id}
              onClick={() => handleLoadScenario(scen)}
              type="button"
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors flex items-center gap-1.5"
            >
              <span>{scen.title}</span>
              <span className="text-[10px] text-slate-500 font-mono">({scen.category})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Analyzer Form */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <form onSubmit={handleAnalyze} className="space-y-5">
          {/* Text input area */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Message Text to Analyze</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePaste}
                  className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-800 transition-colors"
                >
                  <Clipboard className="w-3 h-3" />
                  <span>Paste</span>
                </button>
                {message && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-800 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
                <span className="text-xs font-mono text-slate-500">
                  {message.length}/10000 chars
                </span>
              </div>
            </div>

            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Paste or type suspicious message text here (e.g. SMS, WhatsApp message, email, or Roman-script Hinglish)..."
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 font-mono transition-all resize-y"
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  handleAnalyze();
                }
              }}
            />
          </div>

          {/* Configuration controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Language Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-indigo-400" />
                <span>Language Hint</span>
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              >
                <option value="auto">Auto Detect (Vocabulary Coverage Routing)</option>
                <option value="en">English (Maps to 'sms' classifier)</option>
                <option value="hinglish">Hinglish (Maps to 'hinglish_scam' classifier)</option>
                <option value="hi">Hindi - Roman script (Maps to 'hinglish_scam')</option>
              </select>
            </div>

            {/* Context input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Context / Source (Optional)</span>
              </label>
              <input
                type="text"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="e.g. Received as SMS from +919830219901, or WhatsApp chat"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>

          {/* Advanced Model Override Accordion */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5 font-medium transition-colors"
            >
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              <span>Advanced Classifier Overrides</span>
            </button>

            {showAdvanced && (
              <div className="mt-3 p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Force Specific ML Model (Bypasses Language Routing)</span>
                  </label>
                  <select
                    value={dataset}
                    onChange={(e) => setDataset(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 font-mono"
                  >
                    <option value="">Default (Automatic Routing Policy)</option>
                    <option value="sms">sms — SMS spam & phishing (English)</option>
                    <option value="hinglish_scam">hinglish_scam — India Cyber Scam (Hinglish/Roman script)</option>
                    <option value="phishing_email">phishing_email — Phishing Email Classifier</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-rose-200 block">Analysis Error</span>
                <p className="leading-relaxed">{error}</p>
              </div>
            </div>
          )}

          {/* Action button */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] text-slate-500 hidden sm:block">
              Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono text-[10px] text-slate-300">Ctrl+Enter</kbd> to analyze
            </span>
            <button
              type="submit"
              disabled={loading || !message.trim()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed ml-auto"
            >
              <Send className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Evaluating Model Inference...' : 'Analyze Threat Score'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Analysis Result Presentation */}
      {result && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">
                ✓
              </div>
              <div>
                <h3 className="font-extrabold text-white text-lg">Inference Result</h3>
                <span className="text-xs font-mono text-slate-400">ID: {result.id}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <RiskBadge level={result.risk_level} size="lg" />
            </div>
          </div>

          {/* Dial and Core Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center bg-slate-950/60 p-6 rounded-xl border border-slate-800/80">
            <div className="flex flex-col items-center justify-center">
              <RiskMeter score={result.risk_score} level={result.risk_level} size={170} />
              <div className="mt-2 text-center">
                <span className="text-xs text-slate-400 block">Classification:</span>
                <span className={`font-mono font-bold uppercase text-sm ${result.prediction === 1 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {result.label} (Class {result.prediction})
                </span>
              </div>
            </div>

            <div className="md:col-span-2 space-y-3">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Scored Message Excerpt
                </span>
                <p className="font-mono text-xs text-slate-200 leading-relaxed max-h-32 overflow-y-auto">
                  "{result.message}"
                </p>
                {result.context && (
                  <p className="text-xs text-slate-400 pt-1 border-t border-slate-800">
                    <strong className="text-slate-300">Context:</strong> {result.context}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Model: </span>
                  <strong className="text-emerald-400 font-mono">{result.model_used}</strong>
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Language: </span>
                  <strong className="text-slate-200">{result.detected_language}</strong>
                </div>
                {result.is_mock && (
                  <span className="px-2 py-1 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px] font-mono">
                    Demo Mode
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Model Routing and Candidate Evaluation */}
          <RoutingCard
            routing={result.routing}
            models={result.models}
            modelUsed={result.model_used}
            detectedLanguage={result.detected_language}
          />

          {/* Entities, Signals, and Defensive Recommendations */}
          <SecurityInsights
            entities={result.enrichedEntities || result.entities}
            signals={result.enrichedSignals || result.signals}
            warnings={result.warnings}
            saferAlternative={result.suggestedAlternative || result.safer_alternative}
            saferAlternativeReasoning={result.suggestedReasoning || result.safer_alternative_reasoning}
            explanation={result.explanation}
          />
        </div>
      )}
    </div>
  );
}
