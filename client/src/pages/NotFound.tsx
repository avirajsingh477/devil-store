import { useEffect, useState } from 'react'
import { PortalCanvas } from '@/components/notfound/PortalCanvas'
import { MagneticButton } from '@/components/notfound/MagneticButton'

export function NotFoundPage() {
  const [reducedMotion, setReducedMotion] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 1100)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
      document.documentElement.style.overflow = ''
    }
  }, [])

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-[#030306] text-white">
      {/* 3D scene (decorative, behind content) */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <PortalCanvas reducedMotion={reducedMotion} />
      </div>

      {/* Vignette + depth gradient overlays */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(3,3,6,0.58) 0%, rgba(3,3,6,0.5) 40%, rgba(3,3,6,0.38) 66%, rgba(3,3,6,0.9) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(180deg, rgba(3,3,6,0.6) 0%, transparent 22%, transparent 78%, rgba(3,3,6,0.75) 100%)',
        }}
      />

      {/* Loading transition */}
      <div
        className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#030306] transition-opacity duration-700"
        style={{ opacity: loading ? 1 : 0 }}
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="h-px w-40 overflow-hidden bg-white/10">
            <div
              className="h-full w-1/3 bg-gradient-to-r from-transparent via-white to-transparent"
              style={{ animation: reducedMotion ? 'none' : 'loadbar 1.1s ease-in-out infinite' }}
            />
          </div>
        </div>
      </div>

      {/* Content — heading top centre, return-home bottom-left, explore-store bottom-right */}
      <div className="relative z-20 h-full w-full">
        <h1 className="absolute left-1/2 top-5 w-[calc(100%-2rem)] -translate-x-1/2 whitespace-nowrap text-center font-display text-[clamp(1.05rem,5.6vw,2.85rem)] font-bold leading-[1.08] tracking-[-0.02em] text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.7)] sm:top-8">
          404 Lost in Another Dimensions
        </h1>

        <div className="absolute inset-x-4 bottom-6 flex items-end justify-center gap-6 sm:bottom-10 lg:gap-[10cm]">
          <MagneticButton
            to="/"
            variant="default"
            buttonClassName="min-w-[140px] px-4 max-[369px]:min-w-[120px] max-[369px]:px-3 max-[369px]:text-[13px] sm:min-w-[170px] sm:px-6"
          >
            RETURN HOME
          </MagneticButton>
          <MagneticButton
            to="/shop"
            variant="subtle"
            buttonClassName="min-w-[140px] px-4 max-[369px]:min-w-[120px] max-[369px]:px-3 max-[369px]:text-[13px] sm:min-w-[170px] sm:px-6"
          >
            EXPLORE STORE
          </MagneticButton>
        </div>
      </div>

      <style>{`
        @keyframes loadbar {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
      `}</style>
    </div>
  )
}