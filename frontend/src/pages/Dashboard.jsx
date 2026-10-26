import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  ShieldCheck,
  Activity,
  ArrowRight,
  RefreshCw,
  Cpu,
  Layers,
  Sparkles,
  Zap,
  Clock
} from 'lucide-react';
import { analysisService } from '../services/analysisService';
import RiskBadge from '../components/RiskBadge';

export default function Dashboard({ setActiveTab, onSelectAnalysis }) {
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, statusRes] = await Promise.all([
        analysisService.getStats(),
        analysisService.getStatus().catch(() => null),
      ]);
      setStats(statsRes);
      setStatus(statusRes);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const total = stats?.totalAnalyses || 0;
  const highRisk = stats?.highRiskCount || 0;
  const caution = stats?.cautionCount || 0;
  const safe = stats?.safeCount || 0;

  const highPct = total > 0 ? Math.round((highRisk / total) * 100) : 0;
  const cautionPct = total > 0 ? Math.round((caution / total) * 100) : 0;
  const safePct = total > 0 ? Math.round((safe / total) * 100) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Hero Welcome & Quick Action */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 p-6 sm:p-8">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <Zap className="w-3.5 h-3.5" />
            <span>FastAPI + Real Scikit-Learn Classifiers</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Threat & Scam Prevention Intelligence
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Real-time binary classification and risk scoring powered by 3 dedicated models: SMS spam/phishing (English), India cyber-scam (Hinglish/Roman script), and phishing emails.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveTab('analyzer')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/25 transition-all"
            >
              <span>Scan Message Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-medium text-sm border border-slate-700 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Stats</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Analyses */}
        <div className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Total Messages Scanned</span>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-extrabold text-white font-mono">
            {loading ? '...' : total}
          </div>
          <p className="text-xs text-slate-400">Retained in in-memory analysis buffer</p>
        </div>

        {/* High Risk Threats */}
        <div className="p-5 rounded-xl bg-slate-900/90 border border-rose-500/30 space-y-2">
          <div className="flex items-center justify-between text-rose-400 text-xs font-semibold uppercase tracking-wider">
            <span>High Risk Threats</span>
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="text-3xl font-extrabold text-rose-400 font-mono">
            {loading ? '...' : highRisk}
          </div>
          <p className="text-xs text-rose-300/70">
            {highPct}% of all processed messages (≥ 70 score)
          </p>
        </div>

        {/* Caution */}
        <div className="p-5 rounded-xl bg-slate-900/90 border border-amber-500/30 space-y-2">
          <div className="flex items-center justify-between text-amber-400 text-xs font-semibold uppercase tracking-wider">
            <span>Caution / Suspicious</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="text-3xl font-extrabold text-amber-400 font-mono">
            {loading ? '...' : caution}
          </div>
          <p className="text-xs text-amber-300/70">
            {cautionPct}% of messages (35 - 69.9 score)
          </p>
        </div>

        {/* Verified Safe */}
        <div className="p-5 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-2">
          <div className="flex items-center justify-between text-emerald-400 text-xs font-semibold uppercase tracking-wider">
            <span>Verified Safe</span>
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-400 font-mono">
            {loading ? '...' : safe}
          </div>
          <p className="text-xs text-emerald-300/70">
            {safePct}% legitimate messages (&lt; 35 score)
          </p>
        </div>
      </div>

      {/* Threat Distribution & Active Models */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Distribution Chart */}
        <div className="lg:col-span-2 p-6 rounded-xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-100 text-base">Risk Classification Distribution</h3>
              <p className="text-xs text-slate-400">Proportional threat posture across evaluated communications</p>
            </div>
            <span className="text-xs font-mono text-slate-500">{total} Total Events</span>
          </div>

          {total === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs italic">
              No analyses logged yet. Run your first message analysis to populate the distribution chart.
            </div>
          ) : (
            <div className="space-y-4 pt-2">
              {/* Stacked bar */}
              <div className="w-full h-4 bg-slate-950 rounded-full overflow-hidden flex shadow-inner">
                {safePct > 0 && (
                  <div
                    style={{ width: `${safePct}%` }}
                    className="bg-emerald-500 transition-all duration-700"
                    title={`Safe: ${safe} (${safePct}%)`}
                  />
                )}
                {cautionPct > 0 && (
                  <div
                    style={{ width: `${cautionPct}%` }}
                    className="bg-amber-500 transition-all duration-700"
                    title={`Caution: ${caution} (${cautionPct}%)`}
                  />
                )}
                {highPct > 0 && (
                  <div
                    style={{ width: `${highPct}%` }}
                    className="bg-rose-500 transition-all duration-700"
                    title={`High Risk: ${highRisk} (${highPct}%)`}
                  />
                )}
              </div>

              {/* Legend breakdown */}
              <div className="grid grid-cols-3 gap-4 pt-2">
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="text-xs text-slate-300">Safe</span>
                  </div>
                  <span className="font-mono font-bold text-emerald-400 text-xs">
                    {safe} ({safePct}%)
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-amber-500" />
                    <span className="text-xs text-slate-300">Caution</span>
                  </div>
                  <span className="font-mono font-bold text-amber-400 text-xs">
                    {caution} ({cautionPct}%)
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-rose-500" />
                    <span className="text-xs text-slate-300">High Risk</span>
                  </div>
                  <span className="font-mono font-bold text-rose-400 text-xs">
                    {highRisk} ({highPct}%)
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Model Engine Status Card */}
        <div className="p-6 rounded-xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="font-bold text-slate-100 text-sm">Active ML Models</h3>
              <p className="text-xs text-slate-400">Scikit-learn 1.9.0 Pipelines</p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="font-mono font-bold text-slate-200 block">sms</span>
                <span className="text-[11px] text-slate-400">SMS Spam & Phishing (English)</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Ready
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="font-mono font-bold text-slate-200 block">hinglish_scam</span>
                <span className="text-[11px] text-slate-400">India Cyber Scam (Roman Script)</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Ready
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="font-mono font-bold text-slate-200 block">phishing_email</span>
                <span className="text-[11px] text-slate-400">Phishing Email Classifier</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Ready
              </span>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('models')}
            className="w-full text-center text-xs text-emerald-400 hover:text-emerald-300 font-semibold pt-1 block transition-colors"
          >
            View Model Metrics & Architecture →
          </button>
        </div>
      </div>

      {/* Recent Analyses Table */}
      <div className="p-6 rounded-xl bg-slate-900/90 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-100 text-base">Recent Threat Evaluations</h3>
            <p className="text-xs text-slate-400">Newest processed messages and risk predictions</p>
          </div>
          <button
            onClick={() => setActiveTab('history')}
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            View Full Log ({total}) →
          </button>
        </div>

        {(!stats?.recentAnalyses || stats.recentAnalyses.length === 0) ? (
          <div className="py-8 text-center text-slate-500 text-xs italic">
            No recent analyses to show. Click "Scan Message Now" to analyze your first text!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider font-mono text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-3">Risk Level</th>
                  <th className="py-3 px-3">Score</th>
                  <th className="py-3 px-3">Message Snippet</th>
                  <th className="py-3 px-3">Model</th>
                  <th className="py-3 px-3">Time</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {stats.recentAnalyses.map((rec) => (
                  <tr
                    key={rec.id}
                    onClick={() => onSelectAnalysis(rec)}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3 whitespace-nowrap">
                      <RiskBadge level={rec.risk_level} size="sm" />
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-slate-200">
                      {rec.risk_score}%
                    </td>
                    <td className="py-3 px-3 max-w-xs truncate text-slate-300 font-mono">
                      "{rec.message}"
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono text-slate-400">
                      {rec.model_used}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-400">
                      {new Date(rec.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-right">
                      <span className="text-emerald-400 hover:text-emerald-300 font-semibold">
                        Details →
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
