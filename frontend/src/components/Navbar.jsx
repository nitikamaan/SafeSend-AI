import React, { useEffect, useState } from 'react';
import {
  Shield,
  Activity,
  Layers,
  History,
  Settings,
  Cpu,
  Wifi,
  WifiOff,
  Radio,
  ExternalLink
} from 'lucide-react';
import { analysisService, isDemoMode, setDemoMode } from '../services/analysisService';

export default function Navbar({ activeTab, setActiveTab }) {
  const [health, setHealth] = useState({ status: 'checking', latency: null });
  const [demo, setDemo] = useState(isDemoMode());

  const checkConnection = async () => {
    try {
      const start = performance.now();
      const res = await analysisService.getHealth();
      const lat = Math.round(performance.now() - start);
      setHealth({
        status: res?.status || 'ok',
        models: res?.models_loaded || 3,
        expected: res?.models_expected || 3,
        latency: lat,
      });
    } catch (e) {
      setHealth({ status: 'offline', latency: null });
    }
  };

  useEffect(() => {
    checkConnection();
    const interval = setInterval(checkConnection, 15000);
    return () => clearInterval(interval);
  }, [demo]);

  const toggleDemo = () => {
    const next = !demo;
    setDemo(next);
    setDemoMode(next);
    window.location.reload();
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Activity },
    { id: 'analyzer', label: 'Message Analyzer', icon: Shield, badge: 'Live ML' },
    { id: 'history', label: 'History Logs', icon: History },
    { id: 'models', label: 'Model Hub', icon: Cpu },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-400/30">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                  SafeSend <span className="text-emerald-400">AI</span>
                </span>
                <span className="text-[10px] uppercase font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  v0.1.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Multi-Model Cyber Scam & Phishing Detection
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-slate-800 text-emerald-400 shadow-sm border border-slate-700/80'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Backend Status & Mode Toggle */}
          <div className="flex items-center gap-3">
            {/* Live Health Status Pill */}
            <div
              className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono border transition-all ${
                health.status === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : health.status === 'degraded'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}
              title={
                health.status === 'ok'
                  ? `Backend connected! ${health.models}/${health.expected} models loaded (${health.latency}ms)`
                  : 'Backend health status'
              }
            >
              <span className="relative flex h-2 w-2">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    health.status === 'ok' ? 'bg-emerald-400' : 'bg-rose-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    health.status === 'ok' ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
              </span>
              <span>
                {health.status === 'ok'
                  ? `${health.models}/${health.expected} Models Ready`
                  : health.status === 'degraded'
                  ? 'Degraded'
                  : 'API Offline'}
              </span>
              {health.latency !== null && (
                <span className="text-[10px] text-slate-500 border-l border-slate-700 pl-1.5">
                  {health.latency}ms
                </span>
              )}
            </div>

            {/* Mode switch (Live / Demo) */}
            <button
              onClick={toggleDemo}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                demo
                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
              }`}
              title="Toggle between Live Backend inference and local Demo Mock fallback"
            >
              {demo ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              <span>{demo ? 'Demo Mode' : 'Live API'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="flex md:hidden items-center justify-around py-2 border-t border-slate-800">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`p-2 rounded-lg flex flex-col items-center gap-1 text-[10px] ${
                  isActive ? 'text-emerald-400 font-bold' : 'text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
