'use client';

import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  change: string;
  isPositive: boolean;
  caption: string;
  icon: LucideIcon;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'purple';
  sparklineData?: number[];
}

export function StatCard({
  title,
  value,
  change,
  isPositive,
  caption,
  icon: Icon,
  variant = 'primary',
  sparklineData = [25, 45, 30, 60, 40, 75, 65, 90],
}: StatCardProps) {
  const variantStyles = {
    primary: {
      iconBg: 'bg-blue-500/10 text-blue-500',
      stroke: '#4d7cfe',
      fill: 'rgba(77, 124, 254, 0.15)',
    },
    success: {
      iconBg: 'bg-emerald-500/10 text-emerald-500',
      stroke: '#22c55e',
      fill: 'rgba(34, 197, 94, 0.15)',
    },
    warning: {
      iconBg: 'bg-amber-500/10 text-amber-500',
      stroke: '#f59e0b',
      fill: 'rgba(245, 158, 11, 0.15)',
    },
    danger: {
      iconBg: 'bg-rose-500/10 text-rose-500',
      stroke: '#ef4444',
      fill: 'rgba(239, 68, 68, 0.15)',
    },
    purple: {
      iconBg: 'bg-purple-500/10 text-purple-500',
      stroke: '#8b5cf6',
      fill: 'rgba(139, 92, 246, 0.15)',
    },
  };

  const style = variantStyles[variant];

  // Generar path SVG para el sparkline
  const min = Math.min(...sparklineData);
  const max = Math.max(...sparklineData);
  const range = max - min || 1;
  const width = 120;
  const height = 34;

  const points = sparklineData.map((val, i) => {
    const x = (i / (sparklineData.length - 1)) * width;
    const y = height - ((val - min) / range) * (height - 6) - 3;
    return `${x},${y}`;
  });

  const pathD = `M ${points.join(' L ')}`;
  const areaD = `M 0,${height} L ${points.join(' L ')} L ${width},${height} Z`;

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-color)',
      }}
      className="p-5 rounded-2xl border shadow-sm hover:shadow-md transition-all relative overflow-hidden flex flex-col justify-between"
    >
      {/* Top Header */}
      <div className="flex items-start justify-between mb-2">
        <span
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: 'var(--text-muted)' }}
        >
          {title}
        </span>
        <div className={`p-2 rounded-xl ${style.iconBg}`}>
          <Icon size={18} />
        </div>
      </div>

      {/* Main Value */}
      <div className="flex items-baseline justify-between mb-3">
        <span
          className="text-2xl font-bold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          {value}
        </span>

        {/* Sparkline Visual */}
        <div className="w-[110px] h-[34px] opacity-90">
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
            <path d={areaD} fill={style.fill} />
            <path
              d={pathD}
              fill="none"
              stroke={style.stroke}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Footer Trend */}
      <div className="flex items-center gap-2 pt-2 border-t text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
        <span
          className={`inline-flex items-center font-bold px-1.5 py-0.5 rounded text-[11px] ${
            isPositive
              ? 'bg-emerald-500/10 text-emerald-500'
              : 'bg-rose-500/10 text-rose-500'
          }`}
        >
          {isPositive ? <TrendingUp size={12} className="mr-1" /> : <TrendingDown size={12} className="mr-1" />}
          {change}
        </span>
        <span className="truncate" style={{ color: 'var(--text-muted)' }}>
          {caption}
        </span>
      </div>
    </div>
  );
}
