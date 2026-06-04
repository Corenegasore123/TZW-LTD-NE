export const chartColors = {
  primary: '#dc2626',
  grid: 'rgba(148, 163, 184, 0.2)',
  text: '#64748b',
};

export const chartTooltipStyle = {
  contentStyle: {
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.08)',
    fontSize: '13px',
  },
};

export const chartAxisProps = {
  tick: { fill: chartColors.text, fontSize: 12 },
  axisLine: false,
  tickLine: false,
};
