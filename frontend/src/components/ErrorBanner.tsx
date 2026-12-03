import { AlertTriangle, X } from 'lucide-react'

interface ErrorBannerProps {
  title?: string
  message: string
  onDismiss?: () => void
}

export function ErrorBanner({ title = 'Action failed', message, onDismiss }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-100 backdrop-blur-sm"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
        <div>
          <p className="font-semibold text-rose-200">{title}</p>
          <p className="mt-0.5 text-rose-200/85">{message}</p>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="rounded-lg p-1 text-rose-300 transition hover:bg-rose-500/20 hover:text-rose-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
