import {
  Apple,
  Box,
  Cpu,
  FileText,
  Leaf,
  Milk,
  PackageOpen,
  Shirt,
  Trash2,
  Wine,
  type LucideIcon,
} from 'lucide-react'
import type { RecyclingStatus } from '../types/waste'

export const WASTE_CATEGORIES = [
  'Cardboard',
  'Food Organics',
  'Glass',
  'Metal',
  'Miscellaneous Trash',
  'Paper',
  'Plastic',
  'Textile Trash',
  'Vegetation',
] as const

export const RECYCLING_STATUSES: RecyclingStatus[] = [
  'Recyclable',
  'Conditionally Recyclable',
  'Generally Not Recyclable',
]

export interface CategoryMeta {
  icon: LucideIcon
  accentColor: string
  bgTint: string
  borderTint: string
  shortHint: string
}

const DEFAULT_META: CategoryMeta = {
  icon: Trash2,
  accentColor: '#9ca3af',
  bgTint: 'bg-zinc-500/10',
  borderTint: 'border-zinc-500/25',
  shortHint: 'Waste item',
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  Cardboard: {
    icon: Box,
    accentColor: '#d97706',
    bgTint: 'bg-amber-500/10',
    borderTint: 'border-amber-500/30',
    shortHint: 'Corrugated boxes & cartons',
  },
  'Food Organics': {
    icon: Apple,
    accentColor: '#84cc16',
    bgTint: 'bg-lime-500/10',
    borderTint: 'border-lime-500/30',
    shortHint: 'Compostable kitchen scraps',
  },
  Glass: {
    icon: Wine,
    accentColor: '#38bdf8',
    bgTint: 'bg-sky-500/10',
    borderTint: 'border-sky-500/30',
    shortHint: 'Bottles & jars',
  },
  Metal: {
    icon: Cpu,
    accentColor: '#94a3b8',
    bgTint: 'bg-slate-400/10',
    borderTint: 'border-slate-400/30',
    shortHint: 'Aluminum, tin & scrap metal',
  },
  'Miscellaneous Trash': {
    icon: PackageOpen,
    accentColor: '#fb7185',
    bgTint: 'bg-rose-500/10',
    borderTint: 'border-rose-500/30',
    shortHint: 'Mixed or non-standard waste',
  },
  Paper: {
    icon: FileText,
    accentColor: '#facc15',
    bgTint: 'bg-yellow-500/10',
    borderTint: 'border-yellow-500/30',
    shortHint: 'Sheets, newsprint & office paper',
  },
  Plastic: {
    icon: Milk,
    accentColor: '#2dd4bf',
    bgTint: 'bg-teal-500/10',
    borderTint: 'border-teal-500/30',
    shortHint: 'Resin-dependent polymers',
  },
  'Textile Trash': {
    icon: Shirt,
    accentColor: '#c084fc',
    bgTint: 'bg-purple-500/10',
    borderTint: 'border-purple-500/30',
    shortHint: 'Fabrics, garments & fibers',
  },
  Vegetation: {
    icon: Leaf,
    accentColor: '#4ade80',
    bgTint: 'bg-emerald-500/10',
    borderTint: 'border-emerald-500/30',
    shortHint: 'Leaves, branches & garden waste',
  },
}

export function getCategoryMeta(category: string): CategoryMeta {
  return CATEGORY_META[category] ?? DEFAULT_META
}

export function formatLocalDateTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp
  }
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}

export function formatLocalDateShort(isoTimestamp: string): string {
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp
  }
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'Recyclable':
      return '#84cc16'
    case 'Conditionally Recyclable':
      return '#f59e0b'
    case 'Generally Not Recyclable':
      return '#f43f5e'
    default:
      return '#94a3b8'
  }
}
