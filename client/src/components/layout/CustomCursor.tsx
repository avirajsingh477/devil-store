import { Suspense, lazy, useEffect, useState } from 'react'

// Three.js is heavy, so the cursor arrives as its own chunk after the page is interactive.
const BlobCursor = lazy(() => import('@/components/ui/BlobCursor'))

/**
 * Site-wide liquid cursor. Skipped on touch devices and for visitors who ask for
 * reduced motion, so it never replaces or delays real pointer feedback for them.
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const root = document.documentElement
    const sync = () => {
      const active = fine.matches && !reduce.matches
      setEnabled(active)
      root.classList.toggle('custom-cursor-active', active)
    }
    sync()
    fine.addEventListener('change', sync)
    reduce.addEventListener('change', sync)
    return () => {
      fine.removeEventListener('change', sync)
      reduce.removeEventListener('change', sync)
      root.classList.remove('custom-cursor-active')
    }
  }, [])

  if (!enabled) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[80]" aria-hidden="true">
      <Suspense fallback={null}>
      <BlobCursor
        material="chrome"
        color="#FF2020"
        size={30}
        morph={0.2}
        morphSpeed={0.25}
        trail={12}
        lag={0.3}
        goo={0.9}
        stretch={0.5}
        wobble={0.8}
        drip={0.35}
        shine={1}
        blend="normal"
        splash
        splashCount={5}
        splashSize={0.45}
        splashSpeed={0.45}
        hideCursor={false}
      />
      </Suspense>
    </div>
  )
}
