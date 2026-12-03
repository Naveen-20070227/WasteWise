import { ArrowRight, Clock, History, Info, RotateCcw, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { resolveAssetUrl } from '../services/api'
import type { PredictionRecord } from '../types/waste'
import { formatLocalDateTime, getCategoryMeta } from '../utils/wasteMeta'
import { ConfidenceBar } from './ConfidenceBar'
import { RecyclingStatusBadge } from './RecyclingStatusBadge'

interface PredictionResultCardProps {
  prediction: PredictionRecord
  onClassifyAnother?: () => void
  showHistoryLink?: boolean
  compact?: boolean
}

export function PredictionResultCard({
  prediction,
  onClassifyAnother,
  showHistoryLink = true,
  compact = false,
}: PredictionResultCardProps) {
  const meta = getCategoryMeta(prediction.predicted_category)
  const CategoryIcon = meta.icon
  const imageSrc = resolveAssetUrl(prediction.image_url)

  return (
    <article className="glass-panel overflow-hidden p-5 sm:p-6">
      <div className={`grid gap-6 ${compact ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
        {/* Uploaded Image */}
        <div className={compact ? '' : 'lg:col-span-5'}>
          <div className="overflow-hidden rounded-xl border border-emerald-900/50 bg-[#090d0b]">
            <img
              src={imageSrc}
              alt={`Classified waste item: ${prediction.predicted_category}`}
              className="h-60 w-full object-contain sm:h-72"
            />
          </div>

          <div className="mt-3 flex items-center gap-2 text-xs text-emerald-200/65">
            <Clock className="h-3.5 w-3.5 text-lime-400/80" aria-hidden="true" />
            <span>Predicted on {formatLocalDateTime(prediction.created_at)}</span>
          </div>
        </div>

        {/* Classification Details */}
        <div className={`flex flex-col justify-between gap-4 ${compact ? '' : 'lg:col-span-7'}`}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${meta.bgTint} ${meta.borderTint}`}
                >
                  <CategoryIcon
                    className="h-6 w-6"
                    style={{ color: meta.accentColor }}
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/60">
                    Predicted Category
                  </p>
                  <h3 className="text-xl font-bold text-[#edf2ee] sm:text-2xl">
                    {prediction.predicted_category}
                  </h3>
                </div>
              </div>

              <RecyclingStatusBadge status={prediction.recycling_status} />
            </div>

            <ConfidenceBar confidence={prediction.confidence} />

            {/* Recommended disposal method */}
            <div className="rounded-xl border border-emerald-800/50 bg-forest-950/45 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-lime-300">
                Recommended Disposal Method
              </p>
              <p className="mt-1 text-sm font-medium text-[#edf2ee]">
                {prediction.disposal_guidance}
              </p>
            </div>

            {/* Explanation */}
            <div className="space-y-2 text-sm text-emerald-100/80">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <p>{prediction.explanation}</p>
              </div>
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-100/80">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                <p>{prediction.local_variability_note}</p>
              </div>
            </div>

            {/* Top candidate probabilities if returned from inference */}
            {prediction.top_probabilities && prediction.top_probabilities.length > 1 && (
              <div className="border-t border-emerald-900/40 pt-3">
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-emerald-200/60">
                  Top Model Candidates
                </p>
                <div className="grid gap-1.5 sm:grid-cols-3">
                  {prediction.top_probabilities.slice(0, 3).map((item) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between rounded-lg border border-emerald-900/40 bg-charcoal-950/60 px-2.5 py-1.5 text-xs"
                    >
                      <span className="truncate text-emerald-100/85">{item.category}</span>
                      <span className="ml-2 font-mono text-lime-300">
                        {item.confidence.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          {(onClassifyAnother || showHistoryLink) && (
            <div className="flex flex-wrap items-center gap-3 border-t border-emerald-900/40 pt-4">
              {onClassifyAnother && (
                <button
                  type="button"
                  onClick={onClassifyAnother}
                  className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-4 py-2.5 text-sm font-semibold text-charcoal-950 transition hover:bg-lime-300 focus:outline-none focus:ring-2 focus:ring-lime-300"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Classify Another Image
                </button>
              )}

              {showHistoryLink && (
                <Link
                  to={`/history?selected=${prediction.id}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-800/60 bg-forest-900/40 px-4 py-2.5 text-sm font-medium text-emerald-100 transition hover:border-lime-400/50 hover:text-lime-200"
                >
                  <History className="h-4 w-4" aria-hidden="true" />
                  View in History
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
