import { CheckCircle2, HelpCircle, Layers, Sparkles } from 'lucide-react'
import type { StatsResponse } from '../types/waste'

interface StatsCardsProps {
  stats: StatsResponse | null
  loading?: boolean
}

export function StatsCards({ stats, loading = false }: StatsCardsProps) {
  const cards = [
    {
      label: 'Total Classifications',
      value: stats?.total_predictions ?? 0,
      hint: stats?.most_frequent_category
        ? `Top: ${stats.most_frequent_category}`
        : 'No predictions recorded yet',
      icon: Layers,
      accent: 'text-emerald-300 border-emerald-700/50 bg-forest-900/50',
    },
    {
      label: 'Recyclable Items',
      value: stats?.recyclable_count ?? 0,
      hint: 'Cardboard, Glass, Metal, Paper',
      icon: CheckCircle2,
      accent: 'text-lime-300 border-lime-400/35 bg-lime-400/10',
    },
    {
      label: 'Conditionally Recyclable',
      value: stats?.conditionally_recyclable_count ?? 0,
      hint: 'Plastic, Organics, Textiles, Vegetation',
      icon: HelpCircle,
      accent: 'text-amber-300 border-amber-400/35 bg-amber-400/10',
    },
    {
      label: 'Avg. Model Confidence',
      value: stats && stats.total_predictions > 0 ? `${stats.average_confidence.toFixed(1)}%` : '—',
      hint: 'MobileNetV3-Large (~89.13% test acc.)',
      icon: Sparkles,
      accent: 'text-teal-300 border-teal-400/30 bg-teal-400/10',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <div
            key={card.label}
            className="glass-panel-subtle flex flex-col justify-between p-4 sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/60">
                  {card.label}
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-[#edf2ee] sm:text-3xl">
                  {loading ? '...' : card.value}
                </p>
              </div>
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${card.accent}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 truncate text-xs text-emerald-100/60">{card.hint}</p>
          </div>
        )
      })}
    </div>
  )
}
