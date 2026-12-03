import { useCallback, useEffect, useState } from 'react'
import { History, PlusCircle } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { ErrorBanner } from '../components/ErrorBanner'
import { HistoryDetailModal } from '../components/HistoryDetailModal'
import { HistoryItemCard } from '../components/HistoryItemCard'
import { LoadingSpinner } from '../components/LoadingSpinner'
import { SearchFilterBar } from '../components/SearchFilterBar'
import { ApiError, deleteHistoryItem, getHistory, getHistoryItem } from '../services/api'
import type { PredictionRecord } from '../types/waste'

const PAGE_SIZE = 12

export function HistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [items, setItems] = useState<PredictionRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest')

  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [selectedRecord, setSelectedRecord] = useState<PredictionRecord | null>(null)

  const fetchHistory = useCallback(
    async (targetPage: number, append: boolean) => {
      try {
        if (append) {
          setLoadingMore(true)
        } else {
          setLoading(true)
        }
        setError(null)

        const data = await getHistory({
          page: targetPage,
          page_size: PAGE_SIZE,
          search: search.trim() || undefined,
          recycling_status: statusFilter || undefined,
          sort: sortOrder,
        })

        setItems((prev) => (append ? [...prev, ...data.items] : data.items))
        setTotal(data.total)
        setPage(data.page)
        setHasMore(data.has_more)
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load prediction history from the backend.',
        )
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [search, statusFilter, sortOrder],
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchHistory(1, false)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [fetchHistory])

  // Open detail modal automatically when navigated with ?selected=<id>
  useEffect(() => {
    const selectedParam = searchParams.get('selected')
    if (!selectedParam) return
    const id = Number(selectedParam)
    if (!Number.isInteger(id) || id <= 0) return

    getHistoryItem(id)
      .then((record) => setSelectedRecord(record))
      .catch(() => {
        // Ignore if record was already deleted
      })
  }, [searchParams])

  const handleCloseModal = () => {
    setSelectedRecord(null)
    if (searchParams.has('selected')) {
      searchParams.delete('selected')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const handleDelete = async (id: number) => {
    try {
      setDeletingId(id)
      await deleteHistoryItem(id)
      setItems((prev) => prev.filter((item) => item.id !== id))
      setTotal((prev) => Math.max(0, prev - 1))
      if (selectedRecord?.id === id) {
        handleCloseModal()
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete prediction record.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleResetFilters = () => {
    setSearch('')
    setStatusFilter('')
    setSortOrder('newest')
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#edf2ee] sm:text-3xl">Prediction History</h1>
          <p className="mt-1 text-sm text-emerald-100/70">
            Browse, filter, inspect, or remove previously classified waste items ({total} total).
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-4 py-2.5 text-sm font-semibold text-charcoal-950 transition hover:bg-lime-300"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Classify New Item
        </Link>
      </header>

      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        sortOrder={sortOrder}
        onSortOrderChange={setSortOrder}
        onReset={handleResetFilters}
      />

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {loading ? (
        <div className="glass-panel">
          <LoadingSpinner label="Loading prediction history..." />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={History}
          title={search || statusFilter ? 'No matching predictions' : 'No prediction history yet'}
          description={
            search || statusFilter
              ? 'Try clearing or adjusting your category search and recycling status filter.'
              : 'Classify a waste image on the Dashboard to start building your persistent history.'
          }
          action={
            search || statusFilter ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-xl border border-emerald-800/60 bg-forest-900/40 px-4 py-2 text-sm font-medium text-emerald-100 hover:border-lime-400/50"
              >
                Clear Filters
              </button>
            ) : (
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-4 py-2 text-sm font-semibold text-charcoal-950 hover:bg-lime-300"
              >
                Go to Segregation Upload
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <HistoryItemCard
                key={item.id}
                item={item}
                onSelect={setSelectedRecord}
                onDelete={handleDelete}
                deleting={deletingId === item.id}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => fetchHistory(page + 1, true)}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-800/60 bg-forest-900/40 px-6 py-2.5 text-sm font-medium text-emerald-100 transition hover:border-lime-400/50 hover:text-lime-200 disabled:opacity-50"
              >
                {loadingMore ? 'Loading more...' : 'Load More Predictions'}
              </button>
            </div>
          )}
        </>
      )}

      <HistoryDetailModal record={selectedRecord} onClose={handleCloseModal} />
    </div>
  )
}
