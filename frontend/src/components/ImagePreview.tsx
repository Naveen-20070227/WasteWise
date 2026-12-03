import { RefreshCw, Trash2 } from 'lucide-react'

interface ImagePreviewProps {
  previewUrl: string
  file: File
  onReplace: () => void
  onRemove: () => void
  disabled?: boolean
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function ImagePreview({
  previewUrl,
  file,
  onReplace,
  onRemove,
  disabled = false,
}: ImagePreviewProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-800/50 bg-charcoal-950/70">
      <div className="relative flex max-h-[340px] min-h-[220px] items-center justify-center bg-[#090d0b] p-3">
        <img
          src={previewUrl}
          alt={`Preview of uploaded waste item ${file.name}`}
          className="max-h-[310px] w-auto rounded-xl object-contain"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-900/40 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[#edf2ee]" title={file.name}>
            {file.name}
          </p>
          <p className="text-xs font-mono text-emerald-200/60">{formatBytes(file.size)}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReplace}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-800/70 bg-forest-900/40 px-3 py-1.5 text-xs font-medium text-emerald-100 transition hover:border-lime-400/50 hover:text-lime-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Replace
          </button>
          <button
            type="button"
            onClick={onRemove}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </button>
        </div>
      </div>
    </div>
  )
}
