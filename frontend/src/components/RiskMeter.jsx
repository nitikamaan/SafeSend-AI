import React from 'react';

export default function RiskMeter({ score = 0, level = 'SAFE', size = 180 }) {
  const clampedScore = Math.max(0, Math.min(100, Number(score) || 0));
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Use a 260-degree arc for a sleek dial appearance
  const arcLength = circumference * 0.75;
  const strokeDashoffset = arcLength - (arcLength * clampedScore) / 100;
  
  const getColor = () => {
    if (clampedScore >= 70) return { stroke: '#f43f5e', text: 'text-rose-400', glow: 'rgba(244, 63, 94, 0.35)' };
    if (clampedScore >= 35) return { stroke: '#f59e0b', text: 'text-amber-400', glow: 'rgba(245, 158, 11, 0.35)' };
    return { stroke: '#10b981', text: 'text-emerald-400', glow: 'rgba(16, 185, 129, 0.35)' };
  };

  const colorConfig = getColor();

  return (
    <div className="relative flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-135">
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#1e293b"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
        />
        {/* Progress fill */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colorConfig.stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{
            transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1), stroke 0.5s ease',
            filter: `drop-shadow(0 0 8px ${colorConfig.glow})`
          }}
        />
      </svg>
      {/* Centered text display */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-4xl font-extrabold tracking-tight font-mono ${colorConfig.text}`}>
          {clampedScore.toFixed(1)}
        </span>
        <span className="text-xs uppercase font-semibold text-slate-400 tracking-wider mt-0.5">
          Risk Index / 100
        </span>
      </div>
    </div>
  );
}
