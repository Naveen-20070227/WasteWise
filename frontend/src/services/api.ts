import type {
  DeleteHistoryResponse,
  HealthResponse,
  HistoryListResponse,
  HistoryQueryParams,
  PredictionRecord,
  StatsResponse,
} from '../types/waste'

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? ''
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '')

export function resolveAssetUrl(path: string): string {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath
}

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')
  const payload = isJson ? await res.json().catch(() => null) : null

  if (!res.ok) {
    const message =
      (payload && typeof payload.detail === 'string' && payload.detail) ||
      (payload && typeof payload.message === 'string' && payload.message) ||
      `Request failed with status ${res.status}`
    const code = payload && typeof payload.code === 'string' ? payload.code : undefined
    throw new ApiError(message, res.status, code)
  }

  return payload as T
}

export async function getHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/health`)
  return parseResponse<HealthResponse>(res)
}

export async function predictWaste(file: File): Promise<PredictionRecord> {
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch(`${API_BASE_URL}/api/predict`, {
    method: 'POST',
    body: formData,
  })
  return parseResponse<PredictionRecord>(res)
}

export async function getHistory(params: HistoryQueryParams = {}): Promise<HistoryListResponse> {
  const searchParams = new URLSearchParams()
  if (params.page !== undefined) searchParams.set('page', String(params.page))
  if (params.page_size !== undefined) searchParams.set('page_size', String(params.page_size))
  if (params.search) searchParams.set('search', params.search)
  if (params.recycling_status) searchParams.set('recycling_status', params.recycling_status)
  if (params.sort) searchParams.set('sort', params.sort)

  const qs = searchParams.toString()
  const res = await fetch(`${API_BASE_URL}/api/history${qs ? `?${qs}` : ''}`)
  return parseResponse<HistoryListResponse>(res)
}

export async function getHistoryItem(id: number): Promise<PredictionRecord> {
  const res = await fetch(`${API_BASE_URL}/api/history/${id}`)
  return parseResponse<PredictionRecord>(res)
}

export async function deleteHistoryItem(id: number): Promise<DeleteHistoryResponse> {
  const res = await fetch(`${API_BASE_URL}/api/history/${id}`, {
    method: 'DELETE',
  })
  return parseResponse<DeleteHistoryResponse>(res)
}

export async function getStats(): Promise<StatsResponse> {
  const res = await fetch(`${API_BASE_URL}/api/stats`)
  return parseResponse<StatsResponse>(res)
}
