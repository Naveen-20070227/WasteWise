import { useEffect, useState } from 'react'
import { Award, PlusCircle, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ErrorBanner } from '../components/ErrorBanner'
import { LoadingSpinner } from '../components/LoadingSpinner'
import { StatisticsCharts } from '../components/StatisticsCharts'
import { StatsCards } from '../components/StatsCards'
import { ApiError, getStats } from '../services/api'
import type { StatsResponse } from '../types/waste'
import { getCategoryMeta } from '../utils/wasteMeta'

export function StatisticsPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadStats = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getStats()
      setStats(data)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load analytics from the backend.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  const topMeta = stats?.most_frequent_category
    ? getCategoryMeta(stats.most_frequent_category)
    : null
  const TopIcon = topMeta?.icon

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#edf2ee] sm:text-3xl">
            Segregation Statistics
          </h1>
          <p className="mt-1 text-sm text-emerald-100/70">
            Analytics computed directly from persisted SQLite prediction records.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadStats}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-800/60 bg-forest-900/40 px-3.5 py-2 text-xs font-medium text-emerald-100 transition hover:border-lime-400/50 hover:text-lime-200 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-4 py-2 text-xs font-semibold text-charcoal-950 transition hover:bg-lime-300 sm:text-sm"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            New Classification
          </Link>
        </div>
      </header>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <StatsCards stats={stats} loading={loading} />

      {stats && stats.most_frequent_category && (
        <section className="glass-panel-subtle flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl border ${topMeta?.bgTint} ${topMeta?.borderTint}`}
            >
              {TopIcon ? (
                <TopIcon
                  className="h-6 w-6"
                  style={{ color: topMeta?.accentColor }}
                  aria-hidden="true"
                />
              ) : (
                <Award className="h-6 w-6 text-lime-300" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/60">
                Most Frequently Identified Waste Category
              </p>
              <p className="mt-0.5 text-lg font-bold text-[#edf2ee]">
                {stats.most_frequent_category}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-lime-400/30 bg-lime-400/10 px-4 py-2 text-right">
            <p className="font-mono text-lg font-bold text-lime-300">
              {stats.most_frequent_count}
            </p>
            <p className="text-[11px] text-emerald-200/70">saved items</p>
          </div>
        </section>
      )}

      {loading ? (
        <div className="glass-panel">
          <LoadingSpinner label="Computing analytics charts..." />
        </div>
      ) : (
        stats && <StatisticsCharts stats={stats} />
      )}
    </div>
  )
}
