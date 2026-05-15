export const fmt = {
  currency: (v, decimals = 2) =>
    v == null ? '—' : `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`,

  pct: (v, decimals = 2) =>
    v == null ? '—' : `${Number(v).toFixed(decimals)}%`,

  number: (v) =>
    v == null ? '—' : Number(v).toLocaleString('en-US'),

  compact: (v) => {
    if (v == null) return '—'
    if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`
    if (v >= 1000) return `${(v / 1000).toFixed(1)}K`
    return String(v)
  },

  week: (w) => (w ? String(w).toUpperCase() : '—'),
}

export const CHART_COLORS = [
  '#6366F1', // indigo
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#14B8A6', // teal
  '#F59E0B', // amber
  '#10B981', // emerald
  '#F97316', // orange
  '#3B82F6', // blue
]

export const CAMPAIGN_COLORS = {}
let colorIdx = 0
export function getCampaignColor(name) {
  if (!CAMPAIGN_COLORS[name]) {
    CAMPAIGN_COLORS[name] = CHART_COLORS[colorIdx % CHART_COLORS.length]
    colorIdx++
  }
  return CAMPAIGN_COLORS[name]
}

export function truncate(str, len = 24) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '…' : str
}
