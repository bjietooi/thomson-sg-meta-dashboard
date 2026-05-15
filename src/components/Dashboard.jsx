import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, Database, BarChart3 } from 'lucide-react'

import { KPICards }  from './KPICards'
import { Filters }   from './Filters'
import { WeeklyModal } from './WeeklyModal'
import { CampaignTable } from './CampaignTable'
import {
  SpendTrendChart, CTRTrendChart,
  SpendByCampaignChart, LeadsByCampaignChart, WeeklyHeatmap,
} from './Charts'

import {
  flattenPerformance, getKPIs, getSpendTrend, getCTRTrend,
  getLeadsByCampaign, getSpendByCampaign,
  getUniqueMonths, getUniqueFocusTypes, getUniqueCreativeDirections,
} from '../utils/csvParser'

export function Dashboard({ campaigns, loading, error, lastRefreshed, onRefresh }) {
  const [filters, setFilters]         = useState({ month: '', campaign: '', platform: '', focus: '', creative: '' })
  const [selectedCampaign, setSelected] = useState(null)

  // ── Filtered performance rows ──────────────────────────────────────────────
  const allRows = useMemo(() => flattenPerformance(campaigns), [campaigns])

  const filteredRows = useMemo(() => {
    return allRows.filter(r => {
      if (filters.month    && r.month            !== filters.month)    return false
      if (filters.campaign && r.campaign_name    !== filters.campaign) return false
      if (filters.platform && r.platform         !== filters.platform) return false
      if (filters.focus    && r.focus            !== filters.focus)    return false
      if (filters.creative && r.creative_direction !== filters.creative) return false
      return true
    })
  }, [allRows, filters])

  const filteredCampaigns = useMemo(() => {
    if (!filters.campaign && !filters.platform && !filters.focus && !filters.creative && !filters.month) {
      return campaigns
    }
    return campaigns.map(c => ({
      ...c,
      performance: c.performance.filter(p => {
        if (filters.month    && p.month              !== filters.month)    return false
        if (filters.platform && c.platform           !== filters.platform) return false
        if (filters.focus    && p.focus              !== filters.focus)    return false
        if (filters.creative && p.creative_direction !== filters.creative) return false
        return true
      }),
    })).filter(c => !filters.campaign || c.campaign_name === filters.campaign)
  }, [campaigns, filters])

  // ── Derived analytics ──────────────────────────────────────────────────────
  const kpis          = useMemo(() => getKPIs(filteredRows), [filteredRows])
  const spendTrend    = useMemo(() => getSpendTrend(filteredRows), [filteredRows])
  const ctrTrend      = useMemo(() => getCTRTrend(filteredRows), [filteredRows])
  const leadsByC      = useMemo(() => getLeadsByCampaign(filteredRows), [filteredRows])
  const spendByC      = useMemo(() => getSpendByCampaign(filteredRows), [filteredRows])
  const trendCampaigns = useMemo(() => [...new Set(filteredRows.map(r => r.campaign_name))], [filteredRows])

  // ── Filter options ─────────────────────────────────────────────────────────
  const filterOptions = useMemo(() => ({
    months:    getUniqueMonths(allRows),
    campaigns: campaigns.map(c => c.campaign_name),
    platforms: [...new Set(campaigns.map(c => c.platform).filter(Boolean))],
    focuses:   getUniqueFocusTypes(allRows),
    creatives: getUniqueCreativeDirections(allRows),
  }), [campaigns, allRows])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="gradient-border rounded-2xl p-8 max-w-md w-full text-center" style={{ background: '#111118' }}>
          <AlertCircle size={40} className="text-red-400 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-text-primary mb-2">Failed to load data</h2>
          <p className="text-sm text-text-secondary mb-6">{error}</p>
          <button
            onClick={onRefresh}
            className="px-5 py-2.5 bg-accent text-white text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors"
          >
            Retry
          </button>
          <p className="text-xs text-text-muted mt-4">
            Make sure <code className="bg-surface px-1 rounded">npm run dev</code> is running so the Vite proxy can reach Google Sheets.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg">
      {/* Top glow */}
      <div className="fixed inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
      <div className="fixed inset-x-0 top-0 h-64 pointer-events-none" style={{ background: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(99,102,241,0.12) 0%, transparent 80%)' }} />

      <div className="relative max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6">

        {/* ── Header ── */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start justify-between gap-4 flex-wrap"
        >
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <BarChart3 size={20} className="text-accent" />
              <h1 className="text-xl font-bold text-text-primary tracking-tight">
                Meta Campaign Dashboard
              </h1>
            </div>
            <p className="text-sm text-text-muted">Thomson SG · Live analytics from Google Sheets</p>
          </div>

          <div className="flex items-center gap-3">
            {loading && (
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                Loading…
              </div>
            )}
            {!loading && campaigns.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <Database size={12} />
                {campaigns.length} campaigns · {allRows.length} performance entries
              </div>
            )}
          </div>
        </motion.header>

        {/* ── Filters ── */}
        {!loading && campaigns.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
            <Filters
              filters={filters}
              setFilters={setFilters}
              options={filterOptions}
              lastRefreshed={lastRefreshed}
              onRefresh={onRefresh}
              loading={loading}
            />
          </motion.div>
        )}

        {/* ── Loading skeleton ── */}
        {loading && (
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-xl p-4 h-20 animate-pulse" style={{ background: '#111118' }} />
            ))}
          </div>
        )}

        {/* ── KPI Cards ── */}
        {!loading && <KPICards kpis={kpis} />}

        {/* ── Charts row 1: Spend + CTR ── */}
        {!loading && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SpendTrendChart data={spendTrend} campaigns={trendCampaigns} />
            <CTRTrendChart   data={ctrTrend}   campaigns={trendCampaigns} />
          </div>
        )}

        {/* ── Charts row 2: Spend share + Leads ── */}
        {!loading && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SpendByCampaignChart  data={spendByC} />
            <LeadsByCampaignChart  data={leadsByC} />
          </div>
        )}

        {/* ── Heatmap ── */}
        {!loading && <WeeklyHeatmap rawRows={filteredRows} />}

        {/* ── Campaign Table ── */}
        {!loading && (
          <CampaignTable
            campaigns={filteredCampaigns}
            onSelectCampaign={setSelected}
          />
        )}

        <p className="text-center text-[11px] text-text-muted pb-4">
          Auto-refreshes every 5 minutes · Data sourced from Google Sheets CSV
        </p>
      </div>

      {/* ── Weekly detail modal ── */}
      {selectedCampaign && (
        <WeeklyModal campaign={selectedCampaign} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
