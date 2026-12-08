import React from 'react';

export interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: 'blue' | 'emerald' | 'amber' | 'rose';
  size?: 'sm' | 'md';
  showValue?: boolean;
  label?: string;
}

const FILL: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  blue: 'bg-blue-600 dark:bg-blue-500',
  emerald: 'bg-emerald-600 dark:bg-emerald-500',
  amber: 'bg-amber-500 dark:bg-amber-400',
  rose: 'bg-rose-600 dark:bg-rose-500',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  tone = 'blue',
  size = 'md',
  showValue = false,
  label,
}) => {
  const pct = Math.max(0, Math.min(100, Math.round((value / Math.max(1, max)) * 100)));
  return (
    <div className="w-full space-y-1.5">
      {label || showValue ? (
        <div className="flex items-center justify-between text-xs">
          {label ? <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span> : <span />}
          {showValue ? <span className="tabular-nums font-medium text-slate-500 dark:text-slate-400">{pct}%</span> : null}
        </div>
      ) : null}
      <div
        className={`w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${
          size === 'sm' ? 'h-1.5' : 'h-2'
        }`}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${FILL[tone]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
