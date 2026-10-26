import React, { useEffect, useState } from 'react';
import {
  History as HistoryIcon,
  Search,
  Filter,
  RefreshCw,
  Download,
  Trash2,
  Cpu,
  Clock,
  ChevronRight
} from 'lucide-react';
import { analysisService } from '../services/analysisService';
import RiskBadge from '../components/RiskBadge';

export default function History({ onSelectAnalysis }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [modelFilter, setModelFilter] = useState('ALL');
  const [limit, setLimit] = useState(50);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await analysisService.getHistory(limit);
      setHistory(data || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch history logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [limit]);

  const filteredHistory = history.filter((item) => {
    if (riskFilter !== 'ALL' && item.risk_level !== riskFilter) return false;
    if (modelFilter !== 'ALL' && item.model_used !== modelFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const inMsg = item.message?.toLowerCase().includes(q);
      const inId = item.id?.toLowerCase().includes(q);
      const inCtx = item.context?.toLowerCase().includes(q);
      if (!inMsg && !inId && !inCtx) return false;
    }
    return true;
  });

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `safesend-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <HistoryIcon className="w-6 h-6 text-emerald-400" />
            <span>Analysis History & Audit Log</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Search, filter, and review all previous threat evaluations saved in memory.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportJson}
            disabled={history.length === 0}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            onClick={fetchHistory}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search keywords or ID..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />
        </div>

        {/* Risk Filter */}
        <div>
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="HIGH_RISK">High Risk (≥ 70%)</option>
            <option value="CAUTION">Caution (35 - 69.9%)</option>
            <option value="SAFE">Safe (&lt; 35%)</option>
          </select>
        </div>

        {/* Model Filter */}
        <div>
          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          >
            <option value="ALL">All Models</option>
            <option value="sms">SMS Classifier (English)</option>
            <option value="hinglish_scam">Hinglish Scam Classifier</option>
            <option value="phishing_email">Phishing Email Classifier</option>
          </select>
        </div>

        {/* Limit */}
        <div>
          <select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 font-mono"
          >
            <option value={10}>Show 10 records</option>
            <option value={25}>Show 25 records</option>
            <option value={50}>Show 50 records</option>
            <option value={100}>Show 100 records</option>
          </select>
        </div>
      </div>

      {/* History Table or Empty State */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
            <span>Loading history log entries...</span>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-slate-400 text-sm font-medium">No analyses match your criteria.</p>
            <p className="text-slate-500 text-xs">
              {history.length === 0
                ? 'The in-memory history is currently empty. Run an analysis in the Message Analyzer to start logging.'
                : 'Try adjusting your search query or risk filters.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/70 text-slate-400 uppercase tracking-wider font-mono text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Risk Level</th>
                  <th className="py-3 px-3">Score</th>
                  <th className="py-3 px-4">Message Snippet</th>
                  <th className="py-3 px-3">Model</th>
                  <th className="py-3 px-3">Language</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredHistory.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => onSelectAnalysis(item)}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <RiskBadge level={item.risk_level} size="sm" />
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap font-mono font-bold text-slate-200">
                      {item.risk_score}%
                    </td>
                    <td className="py-3.5 px-4 max-w-sm truncate text-slate-300 font-mono">
                      "{item.message}"
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap font-mono text-indigo-400">
                      {item.model_used}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-slate-400">
                      {item.detected_language}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-400 text-[11px]">
                      {new Date(item.timestamp).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <span className="text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1">
                        View <ChevronRight className="w-3.5 h-3.5" />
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
