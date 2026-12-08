import { useApp } from '../context/AppContext';

export function useChartTheme() {
  const { resolvedTheme } = useApp();
  const isDark = resolvedTheme === 'dark';

  return {
    isDark,
    gridColor: isDark ? '#1e293b' : '#e2e8f0',
    textColor: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#0f1623' : '#ffffff',
    tooltipBorder: isDark ? '#334155' : '#e2e8f0',
    tooltipText: isDark ? '#f8fafc' : '#0f172a',
    primary: isDark ? '#3b82f6' : '#2563eb',
    emerald: isDark ? '#10b981' : '#059669',
    amber: isDark ? '#f59e0b' : '#d97706',
    slate: isDark ? '#64748b' : '#94a3b8',
    rose: isDark ? '#f43f5e' : '#e11d48',
  };
}
