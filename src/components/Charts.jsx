import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell, PieChart, Pie,
} from 'recharts'
import { getCampaignColor, fmt } from '../utils/formatters'

// ─── Shared tooltip style ────────────────────────────────────────────────────
const TooltipStyle = {
  contentStyle: {
    background: 'rgba(17,17,24,0.97)',
    border: '1px solid #1E1E2A',
    borderRadius: 10,
    fontSize: 12,
    color: '#F4F4F5',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
  },
  labelStyle: { color: '#A1A1AA', marginBottom: 4 },
  itemStyle:  { color: '#F4F4F5' },
}

const AXIS_STYLE = { fill: '#52525B', fontSize: 11 }
const GRID_STYLE = { stroke: '#1E1E2A', strokeDasharray: '3 3' }

// ─── Spend Trend ─────────────────────────────────────────────────────────────
export function SpendTrendChart({ data, campaigns }) {
  if (!data?.length) return <EmptyChart />
  return (
    <ChartCard title="Spend Trend by Week">
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...GRID_STYLE} />
          <XAxis dataKey="week" tick={AXIS_STYLE} />
          <YAxis tick={AXIS_STYLE} tickFormatter={v => `$${v}`} width={50} />
          <Tooltip
            {...TooltipStyle}
            formatter={(v, name) => [fmt.currency(v), name]}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: '#A1A1AA' }} />
          {campaigns.map(c => (
            <Line
              key={c}
              type="monotone"
              dataKey={c}
              stroke={getCampaignColor(c)}
              strokeWidth={2}
              dot={{ r: 3, fill: getCampaignColor(c) }}
              activeDot={{ r: 5 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

// ─── CTR Trend ───────────────────────────────────────────────────────────────
export function CTRTrendChart({ data, campaigns }) {
  if (!data?.length) return <EmptyChart />
  return (
    <ChartCard title="CTR Trend by Week">
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...GRID_STYLE} />
          <XAxis dataKey="week" tick={AXIS_STYLE} />
          <YAxis tick={AXIS_STYLE} tickFormatter={v => `${v}%`} width={44} />
          <Tooltip
            {...TooltipStyle}
            formatter={(v, name) => [`${v}%`, name]}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: '#A1A1AA' }} />
          {campaigns.map(c => (
            <Line
              key={c}
              type="monotone"
              dataKey={c}
              stroke={getCampaignColor(c)}
              strokeWidth={2}
              dot={{ r: 3, fill: getCampaignColor(c) }}
              activeDot={{ r: 5 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

// ─── Spend by Campaign (donut) ────────────────────────────────────────────────
export function SpendByCampaignChart({ data }) {
  if (!data?.length) return <EmptyChart />
  const total = data.reduce((s, d) => s + d.spend, 0)

  const CustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    if (percent < 0.07) return null
    const RADIAN = Math.PI / 180
    const r = innerRadius + (outerRadius - innerRadius) * 0.6
    const x = cx + r * Math.cos(-midAngle * RADIAN)
    const y = cy + r * Math.sin(-midAngle * RADIAN)
    return (
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={11} fill="#fff">
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  return (
    <ChartCard title="Spend Share by Campaign">
      <div className="flex items-center gap-4">
        <ResponsiveContainer width="60%" height={220}>
          <PieChart>
            <Pie
              data={data}
              dataKey="spend"
              nameKey="campaign"
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={90}
              labelLine={false}
              label={CustomLabel}
            >
              {data.map(d => (
                <Cell key={d.campaign} fill={getCampaignColor(d.campaign)} />
              ))}
            </Pie>
            <Tooltip
              {...TooltipStyle}
              formatter={(v, name) => [fmt.currency(v), name]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex flex-col gap-2 flex-1">
          <div className="text-center mb-1">
            <div className="text-[10px] text-text-muted uppercase tracking-wider">Total</div>
            <div className="text-lg font-bold text-text-primary">{fmt.currency(total)}</div>
          </div>
          {data.map(d => (
            <div key={d.campaign} className="flex items-center gap-2 text-xs">
              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: getCampaignColor(d.campaign) }} />
              <span className="text-text-secondary truncate flex-1">{d.campaign}</span>
              <span className="text-text-primary font-medium">{fmt.currency(d.spend)}</span>
            </div>
          ))}
        </div>
      </div>
    </ChartCard>
  )
}

// ─── Leads / Clicks bar chart ─────────────────────────────────────────────────
export function LeadsByCampaignChart({ data }) {
  if (!data?.length) return <EmptyChart />
  return (
    <ChartCard title="Leads & Clicks by Campaign">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 40 }}>
          <CartesianGrid {...GRID_STYLE} />
          <XAxis
            dataKey="campaign"
            tick={{ ...AXIS_STYLE, fontSize: 10 }}
            angle={-30}
            textAnchor="end"
            interval={0}
          />
          <YAxis tick={AXIS_STYLE} width={44} />
          <Tooltip {...TooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 11, color: '#A1A1AA' }} />
          <Bar dataKey="clicks" name="Clicks" fill="#6366F1" radius={[4, 4, 0, 0]} />
          <Bar dataKey="leads"  name="Leads"  fill="#EC4899" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

// ─── Weekly Performance Heatmap ───────────────────────────────────────────────
export function WeeklyHeatmap({ rawRows }) {
  if (!rawRows?.length) return <EmptyChart />

  const campaigns = [...new Set(rawRows.map(r => r.campaign_name))]
  const weeks = [...new Set(rawRows.map(r => r.week))]
    .filter(w => /^W\d+/i.test(w))
    .sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)))

  // Build lookup: campaign → week → { ctr, spend }
  const lookup = {}
  for (const r of rawRows) {
    if (!lookup[r.campaign_name]) lookup[r.campaign_name] = {}
    const existing = lookup[r.campaign_name][r.week]
    if (!existing) {
      lookup[r.campaign_name][r.week] = { ctr: r.ctr, spend: r.spend }
    } else {
      // Average multiple ad-sets per week
      if (r.ctr != null) {
        existing.ctr = existing.ctr != null ? (existing.ctr + r.ctr) / 2 : r.ctr
      }
      if (r.spend != null) {
        existing.spend = (existing.spend ?? 0) + r.spend
      }
    }
  }

  const maxCTR   = Math.max(...rawRows.map(r => r.ctr   ?? 0), 0.001)
  const maxSpend = Math.max(...rawRows.map(r => r.spend ?? 0), 0.001)

  const cell = (campaign, week) => {
    const d = lookup[campaign]?.[week]
    if (!d) return null
    return d
  }

  return (
    <ChartCard title="Weekly Performance Heatmap  ·  top = CTR  ·  bottom = Spend">
      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full text-xs border-collapse" style={{ minWidth: weeks.length * 64 }}>
          <thead>
            <tr>
              <th className="text-left text-text-muted font-medium pr-3 pb-2 whitespace-nowrap" style={{ minWidth: 130 }}>Campaign</th>
              {weeks.map(w => (
                <th key={w} className="text-center text-text-muted font-medium pb-2 px-1">{w}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {campaigns.map(camp => (
              <tr key={camp}>
                <td className="pr-3 py-1 text-text-secondary whitespace-nowrap font-medium" style={{ maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: getCampaignColor(camp) }} />
                    <span className="truncate">{camp}</span>
                  </div>
                </td>
                {weeks.map(w => {
                  const d = cell(camp, w)
                  if (!d) return (
                    <td key={w} className="px-1 py-1 text-center">
                      <div className="w-12 h-10 rounded-md mx-auto" style={{ background: '#1A1A26' }} />
                    </td>
                  )

                  const ctrAlpha  = d.ctr   != null ? (d.ctr   / maxCTR)   * 0.85 + 0.1 : 0
                  const spendAlpha = d.spend != null ? (d.spend / maxSpend) * 0.85 + 0.1 : 0

                  return (
                    <td key={w} className="px-1 py-1 text-center">
                      <div className="w-12 h-10 rounded-md mx-auto flex flex-col items-center justify-center gap-0.5"
                        style={{ background: `rgba(99,102,241,${ctrAlpha.toFixed(2)})` }}
                        title={`${camp} ${w}\nCTR: ${d.ctr != null ? d.ctr.toFixed(2) + '%' : '—'}\nSpend: ${d.spend != null ? '$' + d.spend.toFixed(0) : '—'}`}
                      >
                        {d.ctr   != null && <span className="text-[10px] font-semibold text-white leading-tight">{d.ctr.toFixed(1)}%</span>}
                        {d.spend != null && <span className="text-[9px] text-white/60 leading-tight">${d.spend.toFixed(0)}</span>}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartCard>
  )
}

// ─── Shared wrappers ──────────────────────────────────────────────────────────
function ChartCard({ title, children }) {
  return (
    <div className="gradient-border rounded-xl p-4 flex flex-col gap-3" style={{ background: '#111118' }}>
      <h3 className="text-sm font-semibold text-text-secondary">{title}</h3>
      {children}
    </div>
  )
}

function EmptyChart() {
  return (
    <div className="gradient-border rounded-xl p-4" style={{ background: '#111118' }}>
      <div className="h-40 flex items-center justify-center text-text-muted text-sm">
        No data available for selected filters
      </div>
    </div>
  )
}
