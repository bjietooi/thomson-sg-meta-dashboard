import { useState, useMemo, Fragment } from 'react'
import { motion } from 'framer-motion'
import { Search, ChevronDown, ChevronUp, ArrowUpDown, ExternalLink } from 'lucide-react'
import { fmt, getCampaignColor } from '../utils/formatters'

function sortRows(rows, key, dir) {
  return [...rows].sort((a, b) => {
    const av = a[key] ?? (typeof a[key] === 'number' ? -Infinity : '')
    const bv = b[key] ?? (typeof b[key] === 'number' ? -Infinity : '')
    if (av < bv) return dir === 'asc' ? -1 : 1
    if (av > bv) return dir === 'asc' ? 1 : -1
    return 0
  })
}

function SortIcon({ active, dir }) {
  if (!active) return <ArrowUpDown size={11} className="text-text-muted ml-1" />
  return dir === 'asc'
    ? <ChevronUp   size={11} className="text-accent ml-1" />
    : <ChevronDown size={11} className="text-accent ml-1" />
}

const COLS = [
  { key: 'campaign_name', label: 'Campaign',     sortable: true },
  { key: 'totalSpend',    label: 'Total Spend',  sortable: true, format: v => fmt.currency(v) },
  { key: 'avgCTR',        label: 'Avg CTR',      sortable: true, format: v => fmt.pct(v) },
  { key: 'avgCPC',        label: 'Avg CPC',      sortable: true, format: v => fmt.currency(v) },
  { key: 'totalClicks',   label: 'Clicks',       sortable: true, format: v => fmt.compact(v) },
  { key: 'totalLeads',    label: 'Leads',        sortable: true, format: v => fmt.number(v) },
  { key: 'weeks',         label: 'Weeks',        sortable: true },
  { key: 'focus',         label: 'Focus',        sortable: false },
  { key: 'creative',      label: 'Creative',     sortable: false },
]

function buildSummaryRows(campaigns) {
  return campaigns.map(c => {
    const p = c.performance
    const withSpend  = p.filter(r => r.spend != null)
    const withCTR    = p.filter(r => r.ctr   != null)
    const withCPC    = p.filter(r => r.cpc   != null)

    const totalSpend  = withSpend.reduce((s, r) => s + r.spend, 0)
    const avgCTR      = withCTR.length  ? withCTR.reduce((s, r) => s + r.ctr, 0) / withCTR.length : null
    const avgCPC      = withCPC.length  ? withCPC.reduce((s, r) => s + r.cpc, 0) / withCPC.length : null
    const totalClicks = p.reduce((s, r) => s + (r.clicks ?? 0), 0)
    const totalLeads  = p.reduce((s, r) => s + (r.leads  ?? 0), 0)
    const weeks       = [...new Set(p.map(r => r.week).filter(Boolean))].length

    // Collect creative directions
    const creatives = [...new Set(p.map(r => r.creative_direction).filter(Boolean))]
    const focuses   = [...new Set(p.map(r => r.focus).filter(Boolean))]

    return {
      id: c.id,
      campaign_name: c.campaign_name,
      platform: c.platform,
      focus: focuses.join(', ') || c.focus || '—',
      creative: creatives.join(', ') || c.creative_direction || '—',
      budget: c.budget,
      creative_links: c.creative_links,
      performance: c.performance,
      totalSpend,
      avgCTR,
      avgCPC,
      totalClicks,
      totalLeads,
      weeks,
    }
  })
}

export function CampaignTable({ campaigns, onSelectCampaign }) {
  const [search, setSearch]     = useState('')
  const [sortKey, setSortKey]   = useState('totalSpend')
  const [sortDir, setSortDir]   = useState('desc')
  const [expanded, setExpanded] = useState(null)

  const summary = useMemo(() => buildSummaryRows(campaigns), [campaigns])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return sortRows(
      summary.filter(r =>
        !q || r.campaign_name.toLowerCase().includes(q) || r.focus.toLowerCase().includes(q)
      ),
      sortKey,
      sortDir,
    )
  }, [summary, search, sortKey, sortDir])

  const handleSort = key => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const toggleExpand = id => setExpanded(v => v === id ? null : id)

  return (
    <div className="gradient-border rounded-xl overflow-hidden" style={{ background: '#111118' }}>
      {/* Table toolbar */}
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-text-secondary flex-1">Campaign Performance</h3>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search campaigns…"
            className="bg-surface border border-border text-text-primary text-sm rounded-lg pl-8 pr-3 py-1.5
                       focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent w-48"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border">
              {COLS.map(col => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-left font-medium text-text-muted whitespace-nowrap select-none
                              ${col.sortable ? 'cursor-pointer hover:text-text-secondary' : ''}`}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <div className="flex items-center">
                    {col.label}
                    {col.sortable && <SortIcon active={sortKey === col.key} dir={sortDir} />}
                  </div>
                </th>
              ))}
              <th className="px-4 py-3 text-left font-medium text-text-muted">Details</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => {
              const color = getCampaignColor(row.campaign_name)
              const isExp = expanded === row.id

              return (
                <Fragment key={row.id}>
                  <motion.tr
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-b border-border hover:bg-white/[0.02] transition-colors cursor-pointer"
                    onClick={() => toggleExpand(row.id)}
                  >
                    {/* Campaign name */}
                    <td className="px-4 py-3 font-medium text-text-primary whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
                        {row.campaign_name}
                      </div>
                    </td>

                    {/* Numeric cols */}
                    {COLS.slice(1, 7).map(col => (
                      <td key={col.key} className="px-4 py-3 tabular-nums text-text-secondary whitespace-nowrap">
                        {col.format ? col.format(row[col.key]) : (row[col.key] || '—')}
                      </td>
                    ))}

                    {/* Focus */}
                    <td className="px-4 py-3 text-text-muted max-w-[140px]">
                      <span className="truncate block">{row.focus}</span>
                    </td>
                    {/* Creative */}
                    <td className="px-4 py-3 text-text-muted">
                      <span className="truncate block max-w-[120px]">{row.creative}</span>
                    </td>

                    {/* View details */}
                    <td className="px-4 py-3">
                      <button
                        onClick={e => { e.stopPropagation(); onSelectCampaign?.(campaigns.find(c => c.id === row.id)) }}
                        className="text-accent hover:text-accent-soft flex items-center gap-1 text-xs transition-colors"
                      >
                        <ExternalLink size={11} /> View
                      </button>
                    </td>
                  </motion.tr>

                  {/* Expandable weekly rows */}
                  {isExp && row.performance.length > 0 && (
                    <tr className="border-b border-border">
                      <td colSpan={COLS.length + 1} className="bg-black/20 px-4 py-3">
                        <div className="overflow-x-auto no-scrollbar">
                          <table className="w-full text-xs">
                            <thead>
                              <tr>
                                {['Week','Ad Set','Date','Spend','CTR','CPC','Clicks/Leads','Creative','Notes'].map(h => (
                                  <th key={h} className="text-left font-medium text-text-muted pb-2 pr-4 whitespace-nowrap">{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {row.performance.map((p, pi) => (
                                <tr key={pi} className="border-t border-border/50">
                                  <td className="pr-4 py-1.5 text-accent font-semibold">{p.week}</td>
                                  <td className="pr-4 py-1.5 text-text-secondary max-w-[120px] truncate">{p.adSet || '—'}</td>
                                  <td className="pr-4 py-1.5 text-text-muted whitespace-nowrap">{p.date || '—'}</td>
                                  <td className="pr-4 py-1.5 text-text-primary tabular-nums">{fmt.currency(p.spend)}</td>
                                  <td className="pr-4 py-1.5 text-text-secondary tabular-nums">{fmt.pct(p.ctr)}</td>
                                  <td className="pr-4 py-1.5 text-text-secondary tabular-nums">{fmt.currency(p.cpc)}</td>
                                  <td className="pr-4 py-1.5 text-text-secondary tabular-nums">
                                    {p.clicks != null ? fmt.number(p.clicks) + ' clicks' : p.leads != null ? fmt.number(p.leads) + ' leads' : '—'}
                                  </td>
                                  <td className="pr-4 py-1.5 text-text-muted">{p.creative_direction || '—'}</td>
                                  <td className="py-1.5 text-text-muted max-w-[200px]">
                                    <span className="line-clamp-2">{p.notes || '—'}</span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={COLS.length + 1} className="px-4 py-10 text-center text-text-muted">
                  No campaigns match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
