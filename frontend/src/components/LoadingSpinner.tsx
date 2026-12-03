import { Loader2 } from 'lucide-react'

interface LoadingSpinnerProps {
  label?: string
  sublabel?: string
  compact?: boolean
}

export function LoadingSpinner({
  label = 'Loading...',
  sublabel,
  compact = false,
}: LoadingSpinnerProps) {
  if (compact) {
    return (
      <div className="inline-flex items-center gap-2 text-sm text-emerald-200/80" role="status">
        <Loader2 className="h-4 w-4 animate-spin text-lime-400" aria-hidden="true" />
        <span>{label}</span>
      </div>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-10 text-center"
    >
      <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-lime-400/25 bg-lime-400/10">
        <Loader2 className="h-6 w-6 animate-spin text-lime-400" aria-hidden="true" />
      </div>
      <div>
        <p className="text-sm font-medium text-[#edf2ee]">{label}</p>
        {sublabel && <p className="mt-1 text-xs text-emerald-200/60">{sublabel}</p>}
      </div>
    </div>
  )
}
