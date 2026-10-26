import React from 'react';
import { Cpu, GitBranch, Sparkles, CheckCircle2 } from 'lucide-react';

export default function RoutingCard({ routing, models, modelUsed, detectedLanguage }) {
  if (!routing && (!models || models.length === 0)) return null;

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <GitBranch className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-200">ML Model Routing Decision</h4>
            <p className="text-xs text-slate-400">
              Strategy: <span className="font-mono text-indigo-400">{routing?.strategy || 'automatic'}</span>
              {detectedLanguage && ` • Detected: ${detectedLanguage}`}
            </p>
          </div>
        </div>
        <span className="text-xs bg-slate-800 text-slate-300 px-2.5 py-1 rounded-md font-mono border border-slate-700">
          Winner: <strong className="text-emerald-400">{modelUsed}</strong>
        </span>
      </div>

      {routing?.reason && (
        <div className="text-xs text-slate-300 bg-slate-950/60 p-3 rounded-lg border border-slate-800/60 mb-4 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{routing.reason}</p>
        </div>
      )}

      {/* Candidate models evaluation table */}
      {models && models.length > 0 && (
        <div>
          <div className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
            Evaluated Classifiers & Vocabulary Coverage
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {models.map((m) => {
              const isWinner = m.dataset === modelUsed;
              const coveragePct = Math.round((m.vocabulary_coverage || 0) * 100);

              return (
                <div
                  key={m.dataset}
                  className={`p-3 rounded-lg border text-xs transition-all ${
                    isWinner
                      ? 'bg-slate-800/90 border-emerald-500/40 ring-1 ring-emerald-500/20'
                      : 'bg-slate-950/50 border-slate-800/80 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono font-semibold text-slate-200 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-slate-400" />
                      {m.dataset}
                      {isWinner && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 inline" />
                      )}
                    </span>
                    <span
                      className={`font-semibold font-mono ${
                        m.prediction === 1 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {m.label.toUpperCase()} ({m.risk_score}%)
                    </span>
                  </div>

                  <div className="space-y-1 mt-2">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Vocabulary Overlap</span>
                      <span className="font-mono">{coveragePct}%</span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          coveragePct > 50
                            ? 'bg-indigo-400'
                            : coveragePct > 20
                            ? 'bg-amber-400'
                            : 'bg-rose-400'
                        }`}
                        style={{ width: `${coveragePct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
