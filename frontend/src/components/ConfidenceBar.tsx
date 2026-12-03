interface ConfidenceBarProps {
  confidence: number
  label?: string
}

export function ConfidenceBar({ confidence, label = 'Model Confidence' }: ConfidenceBarProps) {
  const clamped = Math.max(0, Math.min(100, confidence))
  const barColor =
    clamped >= 75
      ? 'from-emerald-500 to-lime-400'
      : clamped >= 50
        ? 'from-amber-500 to-lime-400'
        : 'from-rose-500 to-amber-400'

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-emerald-100/75">{label}</span>
        <span className="font-mono font-semibold text-lime-300">{clamped.toFixed(2)}%</span>
      </div>
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-charcoal-950/80 ring-1 ring-emerald-900/50"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label}: ${clamped.toFixed(2)}%`}
      >
        <div
          className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-500`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}
