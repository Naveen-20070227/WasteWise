import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, History, Sparkles, Wand2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { ErrorBanner } from '../components/ErrorBanner'
import { HeroFallback } from '../components/HeroFallback'
import { HistoryDetailModal } from '../components/HistoryDetailModal'
import { HistoryItemCard } from '../components/HistoryItemCard'
import { ImagePreview } from '../components/ImagePreview'
import { LoadingSpinner } from '../components/LoadingSpinner'
import { PredictionResultCard } from '../components/PredictionResultCard'
import { StatsCards } from '../components/StatsCards'
import { UploadDropzone } from '../components/UploadDropzone'
import {
  ApiError,
  deleteHistoryItem,
  getHistory,
  getStats,
  predictWaste,
} from '../services/api'
import type { HealthResponse, PredictionRecord, StatsResponse } from '../types/waste'

const HeroScene = lazy(() => import('../components/HeroScene'))

interface HomePageProps {
  health: HealthResponse | null
}

export function HomePage({ health }: HomePageProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [predicting, setPredicting] = useState(false)
  const [prediction, setPrediction] = useState<PredictionRecord | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [recentHistory, setRecentHistory] = useState<PredictionRecord[]>([])
  const [loadingDashboard, setLoadingDashboard] = useState(true)
  const [selectedRecord, setSelectedRecord] = useState<PredictionRecord | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const hiddenReplaceInputRef = useRef<HTMLInputElement>(null)

  const loadDashboardData = useCallback(async () => {
    try {
      setLoadingDashboard(true)
      const [statsData, historyData] = await Promise.all([
        getStats(),
        getHistory({ page: 1, page_size: 4, sort: 'newest' }),
      ])
      setStats(statsData)
      setRecentHistory(historyData.items)
    } catch (err) {
      // Non-fatal if backend is still starting up; health banner covers connectivity
      console.error('Failed to load dashboard data:', err)
    } finally {
      setLoadingDashboard(false)
    }
  }, [])

  useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleFileSelected = (file: File) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setPrediction(null)
    setError(null)
  }

  const handleClearSelection = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setSelectedFile(null)
    setPreviewUrl(null)
    setPrediction(null)
    setError(null)
  }

  const handleSegregate = async () => {
    if (!selectedFile) return

    setPredicting(true)
    setError(null)

    try {
      const result = await predictWaste(selectedFile)
      setPrediction(result)
      await loadDashboardData()
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Unable to reach the prediction service. Make sure the FastAPI backend is running.')
      }
    } finally {
      setPredicting(false)
    }
  }

  const handleDeleteRecent = async (id: number) => {
    try {
      setDeletingId(id)
      await deleteHistoryItem(id)
      if (prediction?.id === id) {
        setPrediction(null)
      }
      await loadDashboardData()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete prediction record.')
    } finally {
      setDeletingId(null)
    }
  }

  const modelUnavailable = health !== null && !health.model_loaded

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="glass-panel overflow-hidden p-6 sm:p-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/30 bg-lime-400/10 px-3 py-1 text-xs font-medium text-lime-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>MobileNetV3-Large · 9 Waste Categories · ~89.13% Test Accuracy</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#edf2ee] sm:text-4xl">
              Intelligent Waste Segregation &amp; Recycling Guidance
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-emerald-100/75 sm:text-base">
              Upload a photo of a waste item to classify its material category with PyTorch
              computer vision and receive clear, configurable disposal recommendations—backed by
              persistent history and real-time analytics.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-emerald-200/70">
              <span className="rounded-lg border border-emerald-900/50 bg-charcoal-950/60 px-3 py-1.5">
                Recyclable
              </span>
              <span className="rounded-lg border border-emerald-900/50 bg-charcoal-950/60 px-3 py-1.5">
                Conditionally Recyclable
              </span>
              <span className="rounded-lg border border-emerald-900/50 bg-charcoal-950/60 px-3 py-1.5">
                Generally Not Recyclable
              </span>
            </div>
          </div>

          <div className="h-56 w-full sm:h-64 lg:col-span-5">
            <Suspense fallback={<HeroFallback />}>
              <HeroScene />
            </Suspense>
          </div>
        </div>
      </section>

      {modelUnavailable && (
        <ErrorBanner
          title="AI Model Unavailable"
          message={
            health?.error ||
            'The MobileNetV3-Large model weights could not be loaded on the backend. Ensure model/best_mobilenetv3_waste.pth and model/waste_classes.json exist.'
          }
        />
      )}

      {/* Upload & Segregation Workspace */}
      <section className="glass-panel p-5 sm:p-7" aria-labelledby="upload-section-heading">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="upload-section-heading" className="text-lg font-semibold text-[#edf2ee]">
              Classify a Waste Item
            </h2>
            <p className="text-xs text-emerald-200/60">
              Upload a clear photo (JPG, JPEG, PNG, or WEBP up to 10 MB) and run inference.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5">
            <ErrorBanner message={error} onDismiss={() => setError(null)} />
          </div>
        )}

        <input
          ref={hiddenReplaceInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFileSelected(file)
            e.target.value = ''
          }}
        />

        {!selectedFile || !previewUrl ? (
          <UploadDropzone
            onFileSelected={handleFileSelected}
            onValidationError={(msg) => setError(msg)}
            disabled={predicting}
          />
        ) : (
          <div className="space-y-5">
            <ImagePreview
              previewUrl={previewUrl}
              file={selectedFile}
              onReplace={() => hiddenReplaceInputRef.current?.click()}
              onRemove={handleClearSelection}
              disabled={predicting}
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-emerald-200/65">
                AI identifies the likely visual category; always verify local recycling rules for
                material composition and contamination.
              </p>

              <button
                type="button"
                onClick={handleSegregate}
                disabled={predicting || modelUnavailable}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-lime-400 px-6 py-3 text-sm font-semibold text-charcoal-950 shadow-sm transition hover:bg-lime-300 focus:outline-none focus:ring-2 focus:ring-lime-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                {predicting ? 'Analyzing Image...' : 'Segregate Waste'}
              </button>
            </div>
          </div>
        )}

        {predicting && (
          <div className="mt-6 rounded-2xl border border-emerald-900/40 bg-charcoal-950/60">
            <LoadingSpinner
              label="Running MobileNetV3-Large inference..."
              sublabel="Preprocessing image and evaluating recycling disposal rules"
            />
          </div>
        )}
      </section>

      {/* Prediction Result */}
      {prediction && !predicting && (
        <section aria-labelledby="prediction-result-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="prediction-result-heading" className="text-lg font-semibold text-[#edf2ee]">
              Segregation Result
            </h2>
          </div>
          <PredictionResultCard
            prediction={prediction}
            onClassifyAnother={handleClearSelection}
            showHistoryLink
          />
        </section>
      )}

      {/* Quick Dashboard Statistics */}
      <section aria-labelledby="quick-stats-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="quick-stats-heading" className="text-lg font-semibold text-[#edf2ee]">
            Live Segregation Overview
          </h2>
          <Link
            to="/statistics"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-lime-300 transition hover:text-lime-200"
          >
            Full Analytics
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <StatsCards stats={stats} loading={loadingDashboard} />
      </section>

      {/* Recent Prediction History Preview */}
      <section aria-labelledby="recent-history-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="recent-history-heading" className="text-lg font-semibold text-[#edf2ee]">
              Recent Classifications
            </h2>
            <p className="text-xs text-emerald-200/60">
              Latest predictions persisted in SQLite
            </p>
          </div>

          <Link
            to="/history"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-800/60 bg-forest-900/40 px-4 py-2 text-xs font-medium text-emerald-100 transition hover:border-lime-400/50 hover:text-lime-200"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            View All History
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {loadingDashboard ? (
          <div className="glass-panel-subtle">
            <LoadingSpinner label="Loading recent predictions..." />
          </div>
        ) : recentHistory.length === 0 ? (
          <EmptyState
            icon={History}
            title="No predictions yet"
            description="Upload and segregate your first waste image above. Every prediction is saved automatically to your local history."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentHistory.map((item) => (
              <HistoryItemCard
                key={item.id}
                item={item}
                onSelect={setSelectedRecord}
                onDelete={handleDeleteRecent}
                deleting={deletingId === item.id}
              />
            ))}
          </div>
        )}
      </section>

      <HistoryDetailModal
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
      />
    </div>
  )
}
