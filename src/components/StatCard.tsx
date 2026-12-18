import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'cyan' | 'navy' | 'emerald' | 'amber' | 'rose';
  trend?: string;
}

const ACCENT_MAP = {
  cyan: {
    iconBg: 'bg-cyan-50 text-cyan-600 border-cyan-100',
    trend: 'bg-cyan-50 text-cyan-700',
  },
  navy: {
    iconBg: 'bg-[#0B1E3B]/10 text-[#0B1E3B] border-[#0B1E3B]/15',
    trend: 'bg-slate-100 text-[#0B1E3B]',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    trend: 'bg-emerald-50 text-emerald-700',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-600 border-amber-100',
    trend: 'bg-amber-50 text-amber-700',
  },
  rose: {
    iconBg: 'bg-rose-50 text-rose-600 border-rose-100',
    trend: 'bg-rose-50 text-rose-700',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'cyan',
  trend,
}) => {
  const styles = ACCENT_MAP[accent];

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-cyan-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#0B1E3B] sm:text-3xl">
            {value}
          </p>
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${styles.iconBg}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {(subtitle || trend) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          {trend && (
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles.trend}`}
            >
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
