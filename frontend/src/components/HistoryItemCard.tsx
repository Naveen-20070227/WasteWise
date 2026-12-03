import { useState } from 'react'
import { Calendar, Eye, Trash2 } from 'lucide-react'
import { resolveAssetUrl } from '../services/api'
import type { PredictionRecord } from '../types/waste'
import { formatLocalDateShort, getCategoryMeta } from '../utils/wasteMeta'
import { RecyclingStatusBadge } from './RecyclingStatusBadge'

interface HistoryItemCardProps {
  item: PredictionRecord
  onSelect: (item: PredictionRecord) => void
  onDelete: (id: number) => Promise<void> | void
  deleting?: boolean
}

export function HistoryItemCard({
  item,
  onSelect,
  onDelete,
  deleting = false,
}: HistoryItemCardProps) {
  const [confirming, setConfirming] = useState(false)
  const meta = getCategoryMeta(item.predicted_category)
  const Icon = meta.icon
  const thumbUrl = resolveAssetUrl(item.image_url)

  const handleDeleteClick = async () => {
    if (!confirming) {
      setConfirming(true)
      return
    }
    await onDelete(item.id)
    setConfirming(false)
  }

  return (
    <article className="glass-panel-subtle group flex flex-col overflow-hidden transition hover:border-emerald-700/60">
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="relative aspect-[16/10] w-full overflow-hidden bg-[#080c0a] text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-lime-400/60"
        aria-label={`View details for ${item.predicted_category} prediction`}
      >
        <img
          src={thumbUrl}
          alt={`Uploaded ${item.predicted_category} item`}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute right-2.5 top-2.5 rounded-lg border border-black/40 bg-charcoal-950/80 px-2 py-0.5 font-mono text-xs font-semibold text-lime-300 backdrop-blur-sm">
          {item.confidence.toFixed(1)}%
        </div>
      </button>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${meta.bgTint} ${meta.borderTint}`}
              >
                <Icon className="h-4 w-4" style={{ color: meta.accentColor }} aria-hidden="true" />
              </div>
              <h3 className="truncate text-sm font-semibold text-[#edf2ee]">
                {item.predicted_category}
              </h3>
            </div>
          </div>

          <RecyclingStatusBadge status={item.recycling_status} size="sm" />

          <p className="line-clamp-2 text-xs text-emerald-100/70">{item.disposal_guidance}</p>
        </div>

        <div className="space-y-3 border-t border-emerald-900/35 pt-3">
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-200/60">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-emerald-400/80" aria-hidden="true" />
            <span className="truncate">{formatLocalDateShort(item.created_at)}</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-800/60 bg-forest-900/40 px-3 py-1.5 text-xs font-medium text-emerald-100 transition hover:border-lime-400/50 hover:text-lime-200"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              View Details
            </button>

            {confirming ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteClick}
                  className="rounded-lg bg-rose-500 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50"
                >
                  {deleting ? '...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirming(false)}
                  className="rounded-lg border border-emerald-900/50 px-2 py-1.5 text-xs text-emerald-200/75 hover:bg-charcoal-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirming(true)}
                aria-label={`Delete prediction ${item.id}`}
                className="inline-flex items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
