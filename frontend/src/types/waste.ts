export type RecyclingStatus =
  | 'Recyclable'
  | 'Conditionally Recyclable'
  | 'Generally Not Recyclable'

export interface ClassProbability {
  category: string
  confidence: number
}

export interface PredictionRecord {
  id: number
  image_url: string
  predicted_category: string
  confidence: number
  recycling_status: RecyclingStatus | string
  disposal_guidance: string
  explanation: string
  local_variability_note: string
  created_at: string
  top_probabilities?: ClassProbability[] | null
}

export interface HistoryListResponse {
  items: PredictionRecord[]
  total: number
  page: number
  page_size: number
  total_pages: number
  has_more: boolean
}

export interface DeleteHistoryResponse {
  deleted: boolean
  id: number
  message: string
}

export interface CategoryCount {
  category: string
  count: number
}

export interface StatusCount {
  status: string
  count: number
}

export interface DailyActivity {
  date: string
  count: number
}

export interface StatsResponse {
  total_predictions: number
  recyclable_count: intOrNumber
  conditionally_recyclable_count: number
  not_recyclable_count: number
  most_frequent_category: string | null
  most_frequent_count: number
  category_distribution: CategoryCount[]
  status_distribution: StatusCount[]
  recent_activity: DailyActivity[]
  average_confidence: number
}

type intOrNumber = number

export interface HealthResponse {
  status: string
  model_loaded: boolean
  model_architecture?: string | null
  num_classes: number
  classes: string[]
  model_accuracy_note: string
  error?: string | null
  preprocessing: Record<string, unknown>
}

export interface HistoryQueryParams {
  page?: number
  page_size?: number
  search?: string
  recycling_status?: string
  sort?: 'newest' | 'oldest'
}
