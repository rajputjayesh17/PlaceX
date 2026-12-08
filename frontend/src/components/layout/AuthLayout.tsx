import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Moon, Sparkles, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandMark } from './BrandMark';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ title, subtitle, children }) => {
  const { resolvedTheme, toggleTheme } = useApp();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to PlacementIQ
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0f1623] dark:text-slate-300 cursor-pointer"
        >
          {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-5">
          <div className="flex justify-center">
            <BrandMark showTagline />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0f1623] sm:p-7">
            <div className="mb-5 space-y-1">
              <h1 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            </div>

            <div className="mb-5 flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-300">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>Demo frontend only — authentication flows run locally without a live backend server.</span>
            </div>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
