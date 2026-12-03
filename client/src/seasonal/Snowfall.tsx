import { useEffect, useRef } from 'react'
import { SEASONAL_THEME } from './config'

type Particle = {
  x: number
  y: number
  r: number
  depth: number
  speed: number
  drift: number
  phase: number
  alpha: number
}

/**
 * Canvas snowfall. One fixed canvas, no DOM per flake, pointer-events disabled,
 * density scaled by viewport, paused while the tab is hidden and skipped for
 * visitors who prefer reduced motion.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!SEASONAL_THEME.enabled || !SEASONAL_THEME.snow.enabled) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduce.matches) return

    let width = 0
    let height = 0
    let particles: Particle[] = []
    let frame = 0
    let last = 0
    let elapsed = 0
    let running = true

    const targetCount = () => {
      const w = window.innerWidth
      if (w < 640) return SEASONAL_THEME.snow.mobileParticles
      if (w < 1024) return SEASONAL_THEME.snow.tabletParticles
      return SEASONAL_THEME.snow.desktopParticles
    }

    const makeParticle = (fromTop = false): Particle => {
      const depth = 0.35 + Math.random() * 0.65
      return {
        x: Math.random() * width,
        y: fromTop ? -12 - Math.random() * 40 : Math.random() * height,
        r: 0.6 + depth * 1.9,
        depth,
        speed: 0.28 + depth * 0.95,
        drift: 0.14 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.26 + depth * 0.52,
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      particles = Array.from({ length: targetCount() }, () => makeParticle())
    }

    const draw = (now: number) => {
      if (!running) return
      const delta = last ? Math.min(now - last, 50) : 16
      last = now
      elapsed += delta
      const step = delta / 16.67
      const wind = Math.sin(elapsed * 0.00008) * 0.22

      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = '#F2F7FF'

      for (const particle of particles) {
        particle.y += particle.speed * step * (1 + particle.depth * 0.55)
        particle.x +=
          (Math.sin(elapsed * 0.0006 + particle.phase) * particle.drift + wind * particle.depth) * step

        if (particle.y > height + 8) {
          particle.y = -8
          particle.x = Math.random() * width
        }
        if (particle.x < -10) particle.x = width + 10
        if (particle.x > width + 10) particle.x = -10

        ctx.globalAlpha = particle.alpha
        ctx.beginPath()
        ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2)
        ctx.fill()

        if (particle.depth > 0.82) {
          ctx.globalAlpha = particle.alpha * 0.16
          ctx.beginPath()
          ctx.arc(particle.x, particle.y, particle.r * 2.6, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      ctx.globalAlpha = 1
      frame = requestAnimationFrame(draw)
    }

    const start = () => {
      if (frame) return
      running = true
      last = 0
      frame = requestAnimationFrame(draw)
    }

    const stop = () => {
      running = false
      if (frame) cancelAnimationFrame(frame)
      frame = 0
    }

    const onVisibility = () => {
      if (document.hidden) stop()
      else start()
    }

    const onReducedMotion = () => {
      if (reduce.matches) {
        stop()
        ctx.clearRect(0, 0, width, height)
      } else {
        start()
      }
    }

    let resizeTimer: ReturnType<typeof setTimeout> | undefined
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        resize()
        if (!reduce.matches) start()
      }, 160)
    }

    resize()
    start()

    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)
    reduce.addEventListener('change', onReducedMotion)

    return () => {
      stop()
      if (resizeTimer) clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
      reduce.removeEventListener('change', onReducedMotion)
    }
  }, [])

  if (!SEASONAL_THEME.enabled || !SEASONAL_THEME.snow.enabled) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[45] h-full w-full select-none"
    />
  )
}
