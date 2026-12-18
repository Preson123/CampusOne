import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface DashboardCardProps {
  title?: string;
  subtitle?: string;
  icon?: LucideIcon;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  variant?: 'default' | 'navy';
}

export const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  subtitle,
  icon: Icon,
  headerRight,
  children,
  className = '',
  bodyClassName = '',
  variant = 'default',
}) => {
  const isNavy = variant === 'navy';

  return (
    <section
      className={`rounded-2xl border p-5 shadow-xs sm:p-6 ${
        isNavy
          ? 'border-[#163663] bg-gradient-to-br from-[#0B1E3B] to-[#133463] text-white'
          : 'border-slate-200/80 bg-white text-slate-900'
      } ${className}`}
    >
      {(title || subtitle || headerRight) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {Icon && (
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  isNavy
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'bg-cyan-50 text-cyan-600'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
            )}
            <div>
              {title && (
                <h2
                  className={`text-base font-bold ${
                    isNavy ? 'text-white' : 'text-[#0B1E3B]'
                  }`}
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p
                  className={`text-xs ${
                    isNavy ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
      )}

      <div className={`${title || subtitle || headerRight ? 'mt-4' : ''} ${bodyClassName}`}>
        {children}
      </div>
    </section>
  );
};
