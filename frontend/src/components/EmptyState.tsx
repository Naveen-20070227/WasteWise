import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="glass-panel-subtle flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-800/60 bg-forest-900/60 text-lime-400">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[#edf2ee]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-emerald-100/65">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
