import React from 'react';
import { ShieldCheck, AlertTriangle, ShieldAlert } from 'lucide-react';

export default function RiskBadge({ level, size = 'md' }) {
  const norm = (level || '').toUpperCase();

  const configs = {
    SAFE: {
      label: 'Safe',
      icon: ShieldCheck,
      classes: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
      dot: 'bg-emerald-400',
    },
    CAUTION: {
      label: 'Caution',
      icon: AlertTriangle,
      classes: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      dot: 'bg-amber-400',
    },
    HIGH_RISK: {
      label: 'High Risk',
      icon: ShieldAlert,
      classes: 'bg-rose-500/10 text-rose-400 border-rose-500/30 animate-pulse-subtle',
      dot: 'bg-rose-400',
    },
  };

  const config = configs[norm] || {
    label: level || 'Unknown',
    icon: AlertTriangle,
    classes: 'bg-slate-800 text-slate-300 border-slate-700',
    dot: 'bg-slate-400',
  };

  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1.5',
    md: 'text-sm px-2.5 py-1 gap-2',
    lg: 'text-base px-3.5 py-1.5 gap-2.5 font-semibold',
  }[size] || 'text-sm px-2.5 py-1 gap-2';

  return (
    <span className={`inline-flex items-center font-medium rounded-full border ${config.classes} ${sizeClasses}`}>
      <Icon className={size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} />
      <span>{config.label}</span>
    </span>
  );
}
