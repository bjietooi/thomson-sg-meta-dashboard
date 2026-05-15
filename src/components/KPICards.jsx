import { motion } from 'framer-motion'
import {
  DollarSign, MousePointerClick, Users, TrendingUp,
  TrendingDown, Award, Target, Activity,
} from 'lucide-react'
import { fmt } from '../utils/formatters'

const CARDS = [
  {
    key: 'totalSpend',
    label: 'Total Spend',
    icon: DollarSign,
    format: v => fmt.currency(v),
    color: '#6366F1',
    bg: 'rgba(99,102,241,0.1)',
  },
  {
    key: 'avgCTR',
    label: 'Avg CTR',
    icon: Activity,
    format: v => fmt.pct(v),
    color: '#8B5CF6',
    bg: 'rgba(139,92,246,0.1)',
  },
  {
    key: 'avgCPC',
    label: 'Avg CPC',
    icon: MousePointerClick,
    format: v => fmt.currency(v),
    color: '#14B8A6',
    bg: 'rgba(20,184,166,0.1)',
  },
  {
    key: 'totalLeads',
    label: 'Total Leads',
    icon: Users,
    format: v => fmt.number(v),
    color: '#EC4899',
    bg: 'rgba(236,72,153,0.1)',
  },
  {
    key: 'totalClicks',
    label: 'Total Clicks',
    icon: Target,
    format: v => fmt.compact(v),
    color: '#F59E0B',
    bg: 'rgba(245,158,11,0.1)',
  },
  {
    key: 'best',
    label: 'Best Campaign',
    icon: TrendingUp,
    format: v => v ?? '—',
    color: '#10B981',
    bg: 'rgba(16,185,129,0.1)',
    isText: true,
  },
  {
    key: 'worst',
    label: 'Needs Attention',
    icon: TrendingDown,
    format: v => v ?? '—',
    color: '#F97316',
    bg: 'rgba(249,115,22,0.1)',
    isText: true,
  },
  {
    key: 'convRate',
    label: 'Conv. Rate',
    icon: Award,
    format: v => fmt.pct(v),
    color: '#3B82F6',
    bg: 'rgba(59,130,246,0.1)',
  },
]

export function KPICards({ kpis }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
      {CARDS.map((card, i) => {
        const Icon = card.icon
        const value = kpis[card.key]
        const display = card.format(value)

        return (
          <motion.div
            key={card.key}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.4, ease: 'easeOut' }}
            className="gradient-border rounded-xl p-4 flex flex-col gap-3"
            style={{ background: '#111118' }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-secondary tracking-wide uppercase">
                {card.label}
              </span>
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: card.bg }}
              >
                <Icon size={14} style={{ color: card.color }} />
              </div>
            </div>
            <div
              className={`font-bold leading-tight ${card.isText ? 'text-sm break-words' : 'text-xl'}`}
              style={{ color: value != null && value !== '—' ? card.color : '#52525B' }}
            >
              {display}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}
