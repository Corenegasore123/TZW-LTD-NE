/**
 * Normalizes report API payloads into recharts-friendly rows.
 */

export function mapMonthlySeries(payload, valueKey = 'count') {
  const rows = payload?.data ?? payload?.series ?? [];
  if (!Array.isArray(rows)) return [];
  return rows.map((item) => ({
    month: item.month,
    [valueKey]: item.value ?? item.count ?? 0,
  }));
}

export function mapDashboardAnalytics(dashRes, monthlyRes, renewalRes) {
  const d = dashRes?.data?.data ?? {};
  return {
    totals: d.totals ?? {},
    health: d.extinguisherHealth ?? {},
    monthlyRegistrations: mapMonthlySeries(monthlyRes?.data?.data, 'count'),
    renewalTrends: mapMonthlySeries(renewalRes?.data?.data, 'renewals'),
  };
}
