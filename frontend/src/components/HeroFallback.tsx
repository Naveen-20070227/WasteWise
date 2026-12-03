import { Leaf, Recycle } from 'lucide-react'

export function HeroFallback() {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-emerald-900/40 bg-gradient-to-br from-[#0e1a15] via-[#0d1512] to-[#13261d]"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(163,230,53,0.12),transparent_62%)]" />
      <div className="relative flex items-center justify-center">
        <div className="h-36 w-36 rounded-full border border-emerald-500/25 bg-forest-900/30 shadow-inner" />
        <div className="absolute h-48 w-48 rounded-full border border-dashed border-lime-400/20" />
        <div className="absolute flex h-20 w-20 items-center justify-center rounded-2xl border border-lime-400/30 bg-[#101c16]/90 text-lime-300 shadow-lg">
          <Recycle className="h-9 w-9" />
        </div>
        <div className="absolute -right-6 -top-4 flex h-8 w-8 items-center justify-center rounded-full border border-emerald-700/50 bg-[#111c17] text-emerald-300">
          <Leaf className="h-4 w-4" />
        </div>
      </div>
    </div>
  )
}
