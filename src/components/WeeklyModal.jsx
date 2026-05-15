import { motion, AnimatePresence } from 'framer-motion'
import { X, ExternalLink, Calendar, DollarSign, TrendingUp, Users, MousePointerClick } from 'lucide-react'
import { fmt, getCampaignColor } from '../utils/formatters'

function MetaRow({ label, value }) {
  if (!value) return null
  return (
    <div className="flex gap-3">
      <span className="text-text-muted text-xs w-28 flex-shrink-0 pt-0.5">{label}</span>
      <span className="text-text-secondary text-xs leading-relaxed">{value}</span>
    </div>
  )
}

function PerfRow({ perf }) {
  const hasData = perf.spend != null || perf.ctr != null || perf.clicks != null || perf.leads != null
  return (
    <div className="rounded-lg border border-border p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-accent">{perf.week}</span>
          {perf.creative_direction && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface border border-border text-text-muted">
              {perf.creative_direction}
            </span>
          )}
          {perf.adSet && (
            <span className="text-xs text-text-muted truncate max-w-[180px]">{perf.adSet}</span>
          )}
        </div>
        <div className="flex items-center gap-1 text-[11px] text-text-muted">
          <Calendar size={10} />
          <span>{perf.date || '—'}</span>
        </div>
      </div>

      {hasData && (
        <div className="grid grid-cols-4 gap-2">
          {[
            { icon: DollarSign,      label: 'Spend',  value: fmt.currency(perf.spend),  color: '#6366F1' },
            { icon: TrendingUp,      label: 'CTR',    value: fmt.pct(perf.ctr),         color: '#8B5CF6' },
            { icon: MousePointerClick, label: 'CPC',  value: fmt.currency(perf.cpc),    color: '#14B8A6' },
            { icon: Users,           label: perf.clicks ? 'Clicks' : 'Leads',
                                     value: perf.clicks ? fmt.number(perf.clicks) : fmt.number(perf.leads),
                                     color: '#EC4899' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="flex flex-col gap-0.5">
              <span className="text-[10px] text-text-muted">{label}</span>
              <span className="text-xs font-semibold" style={{ color: value === '—' ? '#52525B' : color }}>
                {value}
              </span>
            </div>
          ))}
        </div>
      )}

      {perf.notes && (
        <p className="text-[11px] text-text-muted leading-relaxed border-t border-border pt-2">
          {perf.notes}
        </p>
      )}
      {perf.verdict && (
        <div className="flex items-center gap-1.5 text-[11px]">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-emerald-400 font-medium">{perf.verdict}</span>
        </div>
      )}
      {perf.comments && (
        <p className="text-[11px] text-violet-400 leading-relaxed">
          💬 {perf.comments}
        </p>
      )}
    </div>
  )
}

export function WeeklyModal({ campaign, onClose }) {
  if (!campaign) return null

  const color = getCampaignColor(campaign.campaign_name)

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="gradient-border rounded-2xl w-full max-w-2xl max-h-[88vh] overflow-hidden flex flex-col"
          style={{ background: '#111118' }}
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between p-5 border-b border-border">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ background: color }} />
                <h2 className="text-base font-semibold text-text-primary">{campaign.campaign_name}</h2>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {campaign.platform && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface border border-border text-accent">
                    {campaign.platform}
                  </span>
                )}
                {campaign.focus && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface border border-border text-text-muted">
                    {campaign.focus}
                  </span>
                )}
                {campaign.budget && (
                  <span className="text-[10px] text-text-muted">Budget: {campaign.budget}</span>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg border border-border flex items-center justify-center
                         text-text-muted hover:text-text-primary hover:border-accent transition-colors"
            >
              <X size={14} />
            </button>
          </div>

          <div className="overflow-y-auto flex-1 p-5 flex flex-col gap-4">
            {/* Campaign metadata */}
            <div className="rounded-xl border border-border p-3 flex flex-col gap-1.5">
              <MetaRow label="Audience"     value={campaign.audience_targeting} />
              <MetaRow label="CTA"          value={campaign.cta} />
              <MetaRow label="Strategy"     value={campaign.strategy} />
              <MetaRow label="Opt. Goal"    value={campaign.optimization_goal} />
              <MetaRow label="Metrics"      value={campaign.goal_measurements} />
              <MetaRow label="Duration"     value={campaign.duration} />
              <MetaRow label="Creative"     value={campaign.creative_direction} />
            </div>

            {/* Creative links */}
            {campaign.creative_links?.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-text-muted uppercase tracking-wider font-medium">Creative Links</span>
                {campaign.creative_links.map((link, i) => (
                  <a
                    key={i}
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-accent hover:text-accent-soft transition-colors"
                  >
                    <ExternalLink size={11} />
                    <span className="truncate">{link}</span>
                  </a>
                ))}
              </div>
            )}

            {/* Weekly performance */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] text-text-muted uppercase tracking-wider font-medium">
                Weekly Performance ({campaign.performance?.length ?? 0} entries)
              </span>
              {campaign.performance?.length > 0
                ? campaign.performance.map((p, i) => <PerfRow key={i} perf={p} />)
                : <p className="text-sm text-text-muted">No performance data yet.</p>
              }
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
