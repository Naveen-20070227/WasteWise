import { ArrowUpDown, Filter, Search, X } from 'lucide-react'
import { RECYCLING_STATUSES } from '../utils/wasteMeta'

interface SearchFilterBarProps {
  search: string
  onSearchChange: (value: string) => void
  statusFilter: string
  onStatusFilterChange: (value: string) => void
  sortOrder: 'newest' | 'oldest'
  onSortOrderChange: (value: 'newest' | 'oldest') => void
  onReset: () => void
}

export function SearchFilterBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  sortOrder,
  onSortOrderChange,
  onReset,
}: SearchFilterBarProps) {
  const hasFilters = Boolean(search || statusFilter || sortOrder !== 'newest')

  return (
    <div className="glass-panel-subtle flex flex-col gap-3 p-4 md:flex-row md:items-center">
      {/* Category search */}
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300/60"
          aria-hidden="true"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by waste category (e.g., Plastic, Cardboard, Glass)..."
          aria-label="Search predictions by waste category"
          className="w-full rounded-xl border border-emerald-900/60 bg-charcoal-950/80 py-2.5 pl-9 pr-9 text-sm text-[#edf2ee] placeholder:text-emerald-200/40 focus:border-lime-400/60 focus:outline-none focus:ring-1 focus:ring-lime-400/40"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-emerald-200/60 hover:text-lime-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Status filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:flex-none">
          <Filter
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300/60"
            aria-hidden="true"
          />
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            aria-label="Filter by recycling status"
            className="w-full appearance-none rounded-xl border border-emerald-900/60 bg-charcoal-950/80 py-2.5 pl-9 pr-8 text-sm text-[#edf2ee] focus:border-lime-400/60 focus:outline-none focus:ring-1 focus:ring-lime-400/40 sm:w-56"
          >
            <option value="">All Recycling Statuses</option>
            {RECYCLING_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        {/* Sort order */}
        <div className="relative flex-1 sm:flex-none">
          <ArrowUpDown
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300/60"
            aria-hidden="true"
          />
          <select
            value={sortOrder}
            onChange={(e) => onSortOrderChange(e.target.value as 'newest' | 'oldest')}
            aria-label="Sort predictions"
            className="w-full appearance-none rounded-xl border border-emerald-900/60 bg-charcoal-950/80 py-2.5 pl-9 pr-8 text-sm text-[#edf2ee] focus:border-lime-400/60 focus:outline-none focus:ring-1 focus:ring-lime-400/40 sm:w-44"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={onReset}
            className="rounded-xl border border-emerald-800/60 px-3 py-2.5 text-xs font-medium text-emerald-200/80 transition hover:border-lime-400/50 hover:text-lime-200"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  )
}
