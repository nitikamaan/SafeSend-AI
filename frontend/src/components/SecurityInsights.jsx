import React from 'react';
import {
  AlertTriangle,
  KeyRound,
  ShieldAlert,
  HelpCircle,
  CheckCircle,
  ExternalLink,
  Info
} from 'lucide-react';

export default function SecurityInsights({
  entities = [],
  signals = [],
  warnings = [],
  saferAlternative,
  saferAlternativeReasoning,
  explanation
}) {
  const hasEntities = entities && entities.length > 0;
  const hasSignals = signals && signals.length > 0;
  const hasWarnings = warnings && warnings.length > 0;

  const sensitivityColors = {
    CRITICAL: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    HIGH: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    MEDIUM: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  };

  return (
    <div className="space-y-4">
      {/* Warnings Banner */}
      {hasWarnings && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">
          <div className="flex items-center gap-2 font-semibold mb-1 text-amber-400">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Model & Vocabulary Caveats
          </div>
          <ul className="list-disc list-inside space-y-1 text-xs text-amber-200/90 pl-1">
            {warnings.map((warn, i) => (
              <li key={i}>{warn}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Model Technical Explanation */}
      {explanation && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 text-xs text-slate-300">
          <div className="flex items-center gap-2 font-semibold text-slate-200 mb-1.5">
            <Info className="w-4 h-4 text-indigo-400" />
            ML Inference Explanation
          </div>
          <p className="leading-relaxed text-slate-400">{explanation}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sensitive Entities Section */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <KeyRound className="w-4 h-4 text-rose-400" />
            <h4 className="text-sm font-semibold text-slate-200">
              Sensitive Entities Detected ({entities.length})
            </h4>
          </div>

          {!hasEntities ? (
            <p className="text-xs text-slate-400 italic py-2">
              No sensitive authentication factors or credentials explicitly detected in message text.
            </p>
          ) : (
            <div className="space-y-2">
              {entities.map((ent, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-300">{ent.type}</span>
                    <span className="block font-mono text-slate-400 text-[11px] truncate max-w-[200px]">
                      "{ent.value}"
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${
                      sensitivityColors[ent.sensitivity] || 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {ent.sensitivity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Manipulation Signals / Psychological Tactics */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <h4 className="text-sm font-semibold text-slate-200">
              Social Engineering Signals ({signals.length})
            </h4>
          </div>

          {!hasSignals ? (
            <p className="text-xs text-slate-400 italic py-2">
              No standard phishing manipulation tactics or psychological pressure detected.
            </p>
          ) : (
            <div className="space-y-2">
              {signals.map((sig, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-amber-400 font-mono text-[11px]">
                      {sig.type}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-semibold uppercase">
                      {sig.severity}
                    </span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    {sig.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Safer Alternative Recommendation */}
      {saferAlternative && (
        <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-xl p-4 text-xs text-emerald-200">
          <div className="flex items-center gap-2 font-semibold text-emerald-400 mb-2">
            <CheckCircle className="w-4 h-4" />
            Recommended Defensive Action
          </div>
          <p className="text-emerald-100/90 leading-relaxed mb-2 font-medium">
            {saferAlternative}
          </p>
          {saferAlternativeReasoning && (
            <p className="text-emerald-400/80 text-[11px] border-t border-emerald-500/20 pt-2 italic">
              <strong>Rationale:</strong> {saferAlternativeReasoning}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
