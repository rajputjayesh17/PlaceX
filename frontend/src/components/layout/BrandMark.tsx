import React from 'react';
import { Compass } from 'lucide-react';

export interface BrandMarkProps {
  compact?: boolean;
  showTagline?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ compact = false, showTagline = false }) => (
  <div className="flex items-center gap-2.5">
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-blue-600">
      <Compass className="h-4 w-4" />
    </div>
    {!compact ? (
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">PlacementIQ</span>
          <span className="rounded border border-slate-200 bg-slate-100 px-1 py-0.2 font-mono text-[9px] font-medium uppercase tracking-wider text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Beta
          </span>
        </div>
        {showTagline ? (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">From Learning to Earning</p>
        ) : null}
      </div>
    ) : null}
  </div>
);
