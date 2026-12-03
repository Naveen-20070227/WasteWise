import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react'

interface RecyclingStatusBadgeProps {
  status: string
  size?: 'sm' | 'md'
}

export function RecyclingStatusBadge({ status, size = 'md' }: RecyclingStatusBadgeProps) {
  const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 text-xs gap-1.5' : 'px-3 py-1 text-xs sm:text-sm gap-1.5'

  if (status === 'Recyclable') {
    return (
      <span
        className={`inline-flex items-center rounded-full border border-lime-400/35 bg-lime-400/15 font-medium text-lime-300 ${sizeClasses}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Recyclable</span>
      </span>
    )
  }

  if (status === 'Conditionally Recyclable') {
    return (
      <span
        className={`inline-flex items-center rounded-full border border-amber-400/35 bg-amber-400/15 font-medium text-amber-200 ${sizeClasses}`}
      >
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Conditionally Recyclable</span>
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border border-rose-400/35 bg-rose-500/15 font-medium text-rose-200 ${sizeClasses}`}
    >
      <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status || 'Generally Not Recyclable'}</span>
    </span>
  )
}
