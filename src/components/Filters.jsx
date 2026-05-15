import { X, SlidersHorizontal, RefreshCw } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

function Select({ label, value, options, onChange }) {
  return (
    <div className="flex flex-col gap-1 min-w-[120px]">
      <label className="text-[11px] font-medium text-text-muted uppercase tracking-wider">{label}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="bg-surface border border-border text-text-primary text-sm rounded-lg px-3 py-2
                   focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent
                   appearance-none cursor-pointer"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%2352525B'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
      >
        <option value="">All</option>
        {options.map(o => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  )
}

export function Filters({ filters, setFilters, options, lastRefreshed, onRefresh, loading }) {
  const active = Object.values(filters).filter(Boolean).length

  const clear = () =>
    setFilters({ month: '', campaign: '', platform: '', focus: '', creative: '' })

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex items-center gap-2 mr-2">
        <SlidersHorizontal size={15} className="text-text-muted" />
        <span className="text-sm font-medium text-text-secondary">Filters</span>
        {active > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-5 h-5 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center"
          >
            {active}
          </motion.span>
        )}
      </div>

      <Select label="Month"    value={filters.month}    options={options.months}    onChange={v => setFilters(f => ({ ...f, month: v }))} />
      <Select label="Campaign" value={filters.campaign} options={options.campaigns} onChange={v => setFilters(f => ({ ...f, campaign: v }))} />
      <Select label="Platform" value={filters.platform} options={options.platforms} onChange={v => setFilters(f => ({ ...f, platform: v }))} />
      <Select label="Focus"    value={filters.focus}    options={options.focuses}   onChange={v => setFilters(f => ({ ...f, focus: v }))} />
      <Select label="Creative" value={filters.creative} options={options.creatives} onChange={v => setFilters(f => ({ ...f, creative: v }))} />

      <AnimatePresence>
        {active > 0 && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            onClick={clear}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border text-text-secondary
                       text-sm hover:border-accent hover:text-accent transition-colors self-end"
          >
            <X size={13} /> Clear
          </motion.button>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2 ml-auto self-end">
        {lastRefreshed && (
          <span className="text-[11px] text-text-muted hidden sm:block">
            Updated {lastRefreshed.toLocaleTimeString()}
          </span>
        )}
        <button
          onClick={onRefresh}
          disabled={loading}
          className="w-8 h-8 rounded-lg border border-border flex items-center justify-center
                     text-text-muted hover:text-accent hover:border-accent transition-colors disabled:opacity-40"
          title="Refresh data"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>
    </div>
  )
}
