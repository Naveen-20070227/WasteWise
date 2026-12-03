import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  History,
  LayoutDashboard,
  Menu,
  Recycle,
  X,
} from 'lucide-react'
import type { HealthResponse } from '../types/waste'

interface LayoutProps {
  children: ReactNode
  health: HealthResponse | null
}

const NAV_ITEMS = [
  { to: '/', label: 'Segregate', icon: LayoutDashboard },
  { to: '/history', label: 'History', icon: History },
  { to: '/statistics', label: 'Statistics', icon: BarChart3 },
]

export function Layout({ children, health }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const modelReady = Boolean(health?.model_loaded)

  const statusIndicator = (
    <div className="rounded-xl border border-emerald-900/50 bg-charcoal-950/75 p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-medium text-emerald-100/85">
          <Activity className="h-3.5 w-3.5 text-lime-400" aria-hidden="true" />
          Model Status
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
            health === null
              ? 'bg-zinc-800 text-zinc-300'
              : modelReady
                ? 'bg-lime-400/15 text-lime-300'
                : 'bg-rose-500/15 text-rose-300'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              health === null
                ? 'bg-zinc-400'
                : modelReady
                  ? 'bg-lime-400'
                  : 'bg-rose-400'
            }`}
          />
          {health === null ? 'Connecting' : modelReady ? 'Ready' : 'Unavailable'}
        </span>
      </div>
      <p className="mt-1.5 text-[11px] text-emerald-200/55">
        {health?.model_architecture || 'MobileNetV3-Large'} · {health?.model_accuracy_note || '~89.13%'}
      </p>
    </div>
  )

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-emerald-900/40 lg:bg-[#0b110e]/95 lg:p-5">
        <div className="space-y-8">
          <NavLink to="/" className="flex items-center gap-3 focus:outline-none">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-lime-400/35 bg-forest-900/80 text-lime-300 shadow-sm">
              <Recycle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-[#edf2ee]">
                WasteWise
              </span>
              <span className="block text-[11px] text-emerald-300/65">
                Environmental AI
              </span>
            </div>
          </NavLink>

          <nav aria-label="Primary navigation" className="space-y-1.5">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'border border-lime-400/30 bg-forest-900/70 text-lime-300'
                      : 'border border-transparent text-emerald-100/75 hover:bg-forest-950/50 hover:text-[#edf2ee]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {statusIndicator}
      </aside>

      {/* Mobile & Tablet Header */}
      <div className="sticky top-0 z-40 border-b border-emerald-900/40 bg-[#0b110e]/90 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-lime-400/35 bg-forest-900/80 text-lime-300">
              <Recycle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-sm font-bold text-[#edf2ee]">WasteWise</span>
              <span className="block text-[10px] text-emerald-300/65">AI Waste Segregation</span>
            </div>
          </NavLink>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                health === null
                  ? 'bg-zinc-800 text-zinc-300'
                  : modelReady
                    ? 'bg-lime-400/15 text-lime-300'
                    : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  health === null
                    ? 'bg-zinc-400'
                    : modelReady
                      ? 'bg-lime-400'
                      : 'bg-rose-400'
                }`}
              />
              {health === null ? 'Connecting' : modelReady ? 'Model Ready' : 'Offline'}
            </span>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="rounded-xl border border-emerald-900/60 bg-charcoal-900 p-2 text-emerald-100"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="space-y-1 border-t border-emerald-900/40 px-4 py-3"
          >
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'border border-lime-400/30 bg-forest-900/70 text-lime-300'
                      : 'text-emerald-100/80 hover:bg-forest-950/50'
                  }`
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        )}
      </div>

      {/* Main Content */}
      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  )
}
