import React, { useEffect, useState } from 'react';
import {
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Info,
  Server,
  Layers,
  FileCode,
  Gauge,
  Sparkles,
  GitBranch
} from 'lucide-react';
import { analysisService } from '../services/analysisService';

export default function ModelsHub() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analysisService.getStatus()
      .then(setStatus)
      .catch(() => setStatus(null))
      .finally(() => setLoading(false));
  }, []);

  const modelsCatalog = [
    {
      dataset: 'sms',
      name: 'English SMS Spam & Phishing Model',
      filename: 'sms_model.joblib',
      trainingRows: '3,618 rows',
      metrics: { f1: '0.944', accuracy: '0.986' },
      description: 'Trained on labelled SMS spam messages in English. Handles banking verification alerts, urgent OTP solicitations, prize notices, and deceptive links.',
      pipeline: 'TfidfVectorizer(ngram_range=(1,2), sublinear_tf=True, max_features=100000) → LogisticRegression(class_weight="balanced")',
      routingNote: 'Automatically invoked when language is set to English ("en") or when Auto Routing scores higher English TF-IDF vocabulary coverage.'
    },
    {
      dataset: 'hinglish_scam',
      name: 'India Cyber-Scam Hinglish Model',
      filename: 'hinglish_scam_model.joblib',
      trainingRows: '521 rows (743 unique templates)',
      metrics: { f1: '1.000', testSplit: '111 test rows' },
      description: 'Specialized classifier for Indian colloquial Hinglish cyber-scams in Roman script (e.g. Google Pay / PhonePe recharge scams, fake loan approvals, electricity bill cuts).',
      pipeline: 'TfidfVectorizer(ngram_range=(1,2), sublinear_tf=True, max_features=100000) → LogisticRegression(class_weight="balanced")',
      routingNote: 'Invoked for "hinglish" or "hi" (Roman script). Note: Devanagari Hindi text is guarded with HTTP 422 because the model was trained exclusively on Roman script.'
    },
    {
      dataset: 'phishing_email',
      name: 'Phishing Email Detection Model',
      filename: 'phishing_email_model.joblib',
      trainingRows: '65,657 rows',
      metrics: { f1: '0.989', accuracy: '0.989' },
      description: 'Large-scale classifier trained on over 65,000 corporate and consumer email phishing bodies. Detects password reset spoofs, fake invoices, and vendor impersonation.',
      pipeline: 'TfidfVectorizer(ngram_range=(1,2), sublinear_tf=True, max_features=100000) → LogisticRegression(class_weight="balanced")',
      routingNote: 'Invoked explicitly when dataset is chosen as "phishing_email" or forced in Advanced Analyzer options.'
    }
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
          <Cpu className="w-6 h-6 text-emerald-400" />
          <span>Machine Learning Models & Architecture</span>
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Detailed transparency into the 3 unmodified scikit-learn pipeline artifacts served by the FastAPI inference backend.
        </p>
      </div>

      {/* Runtime Environment Metrics */}
      <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
        <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
          <Server className="w-4 h-4 text-indigo-400" />
          <span>Inference Engine Runtime Specifications</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800/80">
            <span className="text-slate-500 block uppercase font-mono text-[10px]">Framework</span>
            <span className="font-bold text-slate-200 mt-1 block">FastAPI + Uvicorn</span>
          </div>

          <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800/80">
            <span className="text-slate-500 block uppercase font-mono text-[10px]">scikit-learn</span>
            <span className="font-bold text-emerald-400 font-mono mt-1 block">
              {status?.scikit_learn_version || '1.9.0'}
            </span>
          </div>

          <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800/80">
            <span className="text-slate-500 block uppercase font-mono text-[10px]">Python Runtime</span>
            <span className="font-bold text-indigo-400 font-mono mt-1 block">
              {status?.python_version || '3.13.7'}
            </span>
          </div>

          <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800/80">
            <span className="text-slate-500 block uppercase font-mono text-[10px]">Inference Timeout</span>
            <span className="font-bold text-amber-400 font-mono mt-1 block">
              {status?.inference_timeout_seconds || 10.0}s
            </span>
          </div>
        </div>
      </div>

      {/* 3 Model Cards */}
      <div className="space-y-6">
        <h3 className="font-bold text-slate-200 text-base">Deployed Classifiers</h3>

        <div className="grid grid-cols-1 gap-6">
          {modelsCatalog.map((model) => {
            const runtimeInfo = status?.models?.find((m) => m.dataset === model.dataset);
            const isLoaded = runtimeInfo?.status === 'loaded' || !status;

            return (
              <div
                key={model.dataset}
                className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 hover:border-slate-700 transition-all shadow-md"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                      <Cpu className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-base">{model.name}</h4>
                      <p className="font-mono text-xs text-slate-400">
                        Artifact: <span className="text-emerald-400">{model.filename}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{runtimeInfo?.status || 'Active & Loaded'}</span>
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-800 text-slate-300 border border-slate-700">
                      dataset: {model.dataset}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{model.description}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block uppercase text-[10px] font-mono">Training Data</span>
                    <span className="font-bold text-slate-200 mt-0.5 block">{model.trainingRows}</span>
                  </div>
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block uppercase text-[10px] font-mono">Test F1 Score</span>
                    <span className="font-mono font-bold text-emerald-400 mt-0.5 block">
                      {model.metrics.f1}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block uppercase text-[10px] font-mono">Accuracy / Split</span>
                    <span className="font-mono font-bold text-indigo-400 mt-0.5 block">
                      {model.metrics.accuracy || model.metrics.testSplit}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs pt-1">
                  <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/60 font-mono text-slate-400 text-[11px] overflow-x-auto">
                    <span className="text-slate-500 select-none">Pipeline: </span>
                    {model.pipeline}
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/60 text-slate-300 text-[11px] flex items-start gap-2">
                    <GitBranch className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{model.routingNote}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
