import { BrandLogo } from '@/components/brand/BrandLogo'
import { Spinner } from '@/components/ui/data'
import { SEASONAL_THEME } from './config'
import { SantaHat } from './SantaHat'

/**
 * Suspense fallback. The real store logo is always shown; the seasonal hat and
 * ring are layered on only while the winter theme is enabled.
 */
export function SeasonalLoader() {
  const seasonal = SEASONAL_THEME.enabled && SEASONAL_THEME.santaHat.enabled

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background text-sm text-ink-muted">
      <div className="relative flex items-center justify-center">
        <BrandLogo className="h-28 w-28" />
        {seasonal ? (
          <>
            <SantaHat className="absolute right-1 top-0 h-6 w-8 rotate-[14deg] drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)]" />
            <span className="seasonal-loader-ring" />
            <span className="seasonal-loader-flake absolute -left-6 top-12 h-1 w-1 rounded-full bg-white/70" />
            <span
              className="seasonal-loader-flake absolute -right-7 top-8 h-1.5 w-1.5 rounded-full bg-white/60"
              style={{ animationDelay: '1.4s' }}
            />
          </>
        ) : null}
      </div>
      <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-ink-faint">
        {seasonal ? null : <Spinner />}
        {seasonal ? 'Devil Store · Winter Edition' : 'Loading…'}
      </p>
    </div>
  )
}
