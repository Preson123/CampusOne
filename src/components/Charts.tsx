import React from 'react';

export interface BarDatum {
  label: string;
  value: number;
  sublabel?: string;
}

export const HorizontalBarChart: React.FC<{
  data: BarDatum[];
  max?: number;
  unit?: string;
  barColorClass?: string;
}> = ({ data, max, unit = '', barColorClass = 'bg-cyan-500' }) => {
  const computedMax =
    max ?? Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="space-y-3.5">
      {data.map((item) => {
        const pct = Math.min(100, Math.round((item.value / computedMax) * 100));
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">{item.label}</span>
              <span className="font-bold text-[#0B1E3B]">
                {item.value}
                {unit}
                {item.sublabel && (
                  <span className="ml-1.5 font-normal text-slate-400">
                    ({item.sublabel})
                  </span>
                )}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${barColorClass}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const VerticalBarChart: React.FC<{
  data: BarDatum[];
  height?: number;
  unit?: string;
}> = ({ data, height = 160, unit = '%' }) => {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="flex items-end justify-between gap-2 pt-4" style={{ height }}>
      {data.map((item) => {
        const pct = Math.max(8, Math.round((item.value / maxVal) * 100));
        return (
          <div
            key={item.label}
            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
          >
            <span className="text-[11px] font-bold text-[#0B1E3B]">
              {item.value}
              {unit}
            </span>
            <div className="flex w-full max-w-[38px] flex-1 items-end rounded-lg bg-slate-100 p-1">
              <div
                className="w-full rounded-md bg-gradient-to-t from-[#0B1E3B] via-[#133B6E] to-cyan-400 transition-all duration-500"
                style={{ height: `${pct}%` }}
              />
            </div>
            <span className="truncate text-[11px] font-medium text-slate-500">
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const AttendanceRing: React.FC<{ percentage: number; size?: number }> = ({
  percentage,
  size = 112,
}) => {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  const strokeColor =
    percentage >= 80
      ? '#06b6d4'
      : percentage >= 75
        ? '#0ea5e9'
        : '#f43f5e';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-extrabold text-[#0B1E3B]">
          {percentage}%
        </span>
        <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
          Overall
        </span>
      </div>
    </div>
  );
};
