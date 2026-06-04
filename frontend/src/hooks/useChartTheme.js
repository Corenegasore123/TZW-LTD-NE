import { useMemo } from 'react';
import { useTheme } from '../contexts/ThemeContext';

/** Recharts colors/tooltip that follow light/dark theme */
export function useChartTheme() {
  const { isDark } = useTheme();

  return useMemo(
    () => ({
      colors: {
        primary: '#d62839',
        grid: isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(148, 163, 184, 0.35)',
        text: isDark ? '#94a3b8' : '#64748b',
      },
      tooltipStyle: {
        contentStyle: {
          borderRadius: '12px',
          border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
          background: isDark ? '#1e293b' : '#ffffff',
          color: isDark ? '#f1f5f9' : '#0f172a',
          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.08)',
          fontSize: '13px',
        },
      },
      axisProps: {
        tick: { fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 },
        axisLine: false,
        tickLine: false,
      },
    }),
    [isDark],
  );
}
