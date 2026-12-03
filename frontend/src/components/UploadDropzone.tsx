import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { ImagePlus, UploadCloud } from 'lucide-react'

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']
const MAX_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

interface UploadDropzoneProps {
  onFileSelected: (file: File) => void
  onValidationError: (message: string) => void
  disabled?: boolean
}

export function UploadDropzone({
  onFileSelected,
  onValidationError,
  disabled = false,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const validateAndEmit = (file: File | undefined) => {
    if (!file) return

    const lowerName = file.name.toLowerCase()
    const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
    const hasAllowedMime = file.type ? ALLOWED_MIME_TYPES.has(file.type.toLowerCase()) : false

    if (!hasAllowedExt && !hasAllowedMime) {
      onValidationError('Unsupported file format. Please upload a JPG, JPEG, PNG, or WEBP image.')
      return
    }

    if (file.size === 0) {
      onValidationError('The selected file is empty.')
      return
    }

    if (file.size > MAX_SIZE_BYTES) {
      onValidationError('File size exceeds the 10 MB upload limit.')
      return
    }

    onFileSelected(file)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (!disabled) setIsDragging(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (disabled) return
    const file = event.dataTransfer.files?.[0]
    validateAndEmit(file)
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    validateAndEmit(file)
    event.target.value = ''
  }

  const openPicker = () => {
    if (!disabled) {
      inputRef.current?.click()
    }
  }

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label="Upload waste image via drag and drop or file picker"
      onClick={openPicker}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault()
          openPicker()
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`group relative flex min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lime-400/60 sm:min-h-[280px] sm:p-8 ${
        disabled
          ? 'cursor-not-allowed border-emerald-900/30 bg-charcoal-900/40 opacity-60'
          : isDragging
            ? 'border-lime-400 bg-forest-900/45 shadow-[0_0_0_4px_rgba(163,230,53,0.12)]'
            : 'border-emerald-800/60 bg-charcoal-900/50 hover:border-lime-400/60 hover:bg-forest-950/40'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
        disabled={disabled}
      />

      <div
        className={`mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border transition-transform duration-200 group-hover:scale-105 ${
          isDragging
            ? 'border-lime-400/60 bg-lime-400/15 text-lime-300'
            : 'border-emerald-800/70 bg-forest-900/50 text-lime-400'
        }`}
      >
        {isDragging ? (
          <ImagePlus className="h-8 w-8" aria-hidden="true" />
        ) : (
          <UploadCloud className="h-8 w-8" aria-hidden="true" />
        )}
      </div>

      <h3 className="text-base font-semibold text-[#edf2ee] sm:text-lg">
        {isDragging ? 'Drop your waste image here' : 'Drag & drop a waste image'}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-emerald-100/65">
        or <span className="font-medium text-lime-300 underline underline-offset-4">browse files</span> from your device
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-emerald-200/60">
        <span className="rounded-md border border-emerald-900/60 bg-charcoal-950/60 px-2.5 py-1 font-mono">
          JPG / JPEG / PNG / WEBP
        </span>
        <span className="rounded-md border border-emerald-900/60 bg-charcoal-950/60 px-2.5 py-1 font-mono">
          Max 10 MB
        </span>
      </div>
    </div>
  )
}
