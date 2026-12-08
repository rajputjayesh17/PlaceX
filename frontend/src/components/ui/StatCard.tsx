import React from 'react';
import { Card } from './Card';

export interface StatCardProps {
  label: string;
  value: string | number;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  icon?: React.ReactNode;
  helper?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  delta,
  deltaTone = 'neutral',
  icon,
  helper,
}) => {
  const deltaClass =
    deltaTone === 'positive'
      ? 'text-emerald-600 dark:text-emerald-400'
      : deltaTone === 'negative'
      ? 'text-rose-600 dark:text-rose-400'
      : 'text-slate-500 dark:text-slate-400';

  return (
    <Card padding="md" className="flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
        {icon ? (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {icon}
          </span>
        ) : null}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="tabular-nums text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {value}
        </span>
        {delta ? <span className={`tabular-nums text-xs font-medium ${deltaClass}`}>{delta}</span> : null}
      </div>
      {helper ? <p className="text-[11px] text-slate-500 dark:text-slate-400">{helper}</p> : null}
    </Card>
  );
};
