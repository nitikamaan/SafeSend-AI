import React, { useState } from 'react';
import { X, Copy, Check, Code, Shield, Clock, Cpu } from 'lucide-react';
import RiskBadge from './RiskBadge';
import RiskMeter from './RiskMeter';
import RoutingCard from './RoutingCard';
import SecurityInsights from './SecurityInsights';

export default function AnalysisDetailModal({ analysis, onClose }) {
  const [copied, setCopied] = useState(false);
  const [showJson, setShowJson] = useState(false);

  if (!analysis) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(analysis, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-100 text-base">Threat Analysis Report</h3>
                <span className="text-xs font-mono text-slate-400">#{analysis.id}</span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                <Clock className="w-3 h-3" />
                {new Date(analysis.timestamp).toLocaleString()}
                <span>•</span>
                <Cpu className="w-3 h-3" />
                Model: <span className="font-mono text-indigo-400">{analysis.model_used}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowJson(!showJson)}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1.5 transition-colors border border-slate-700"
              title="Toggle JSON View"
            >
              <Code className="w-4 h-4" />
              <span>{showJson ? 'Visual' : 'Raw JSON'}</span>
            </button>
            <button
              onClick={handleCopy}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1.5 transition-colors border border-slate-700"
              title="Copy to Clipboard"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {showJson ? (
            <pre className="p-4 rounded-xl bg-slate-950 font-mono text-xs text-emerald-400/90 overflow-x-auto border border-slate-800">
              {JSON.stringify(analysis, null, 2)}
            </pre>
          ) : (
            <>
              {/* Top Banner with Meter & Message */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center bg-slate-950/60 p-5 rounded-xl border border-slate-800/80">
                <div className="flex flex-col items-center justify-center">
                  <RiskMeter score={analysis.risk_score} level={analysis.risk_level} size={150} />
                  <div className="mt-2">
                    <RiskBadge level={analysis.risk_level} size="md" />
                  </div>
                </div>

                <div className="md:col-span-2 space-y-3">
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                      Analyzed Message Content
                    </span>
                    <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 font-mono text-xs text-slate-200 leading-relaxed max-h-36 overflow-y-auto">
                      "{analysis.message}"
                    </div>
                  </div>

                  {analysis.context && (
                    <div className="text-xs text-slate-400">
                      <strong className="text-slate-300">Context:</strong> {analysis.context}
                    </div>
                  )}
                </div>
              </div>

              {/* Routing Card */}
              <RoutingCard
                routing={analysis.routing}
                models={analysis.models}
                modelUsed={analysis.model_used}
                detectedLanguage={analysis.detected_language}
              />

              {/* Security Insights */}
              <SecurityInsights
                entities={analysis.enrichedEntities || analysis.entities}
                signals={analysis.enrichedSignals || analysis.signals}
                warnings={analysis.warnings}
                saferAlternative={analysis.suggestedAlternative || analysis.safer_alternative}
                saferAlternativeReasoning={analysis.suggestedReasoning || analysis.safer_alternative_reasoning}
                explanation={analysis.explanation}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
