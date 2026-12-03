import { useEffect } from 'react'
import { X } from 'lucide-react'
import type { PredictionRecord } from '../types/waste'
import { PredictionResultCard } from './PredictionResultCard'

interface HistoryDetailModalProps {
  record: PredictionRecord | null
  onClose: () => void
}

export function HistoryDetailModal({ record, onClose }: HistoryDetailModalProps) {
  useEffect(() => {
    if (!record) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [record, onClose])

  if (!record) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Prediction details for ${record.predicted_category}`}
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close prediction details"
          className="absolute right-4 top-4 z-10 rounded-xl border border-emerald-900/60 bg-charcoal-950/90 p-2 text-emerald-100 transition hover:border-lime-400/50 hover:text-lime-200"
        >
          <X className="h-4 w-4" />
        </button>

        <PredictionResultCard prediction={record} showHistoryLink={false} />
      </div>
    </div>
  )
}
