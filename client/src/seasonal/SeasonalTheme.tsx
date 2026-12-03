import { useLayoutEffect } from 'react'
import { SEASONAL_THEME } from './config'
import { Snowfall } from './Snowfall'
import './seasonal.css'

/**
 * Global seasonal layer. Mounted once by the storefront layout; renders nothing
 * (and adds no CSS class) when the theme is disabled.
 */
export function SeasonalTheme() {
  useLayoutEffect(() => {
    if (!SEASONAL_THEME.enabled) return
    const root = document.documentElement
    root.classList.add('seasonal-theme')
    return () => root.classList.remove('seasonal-theme')
  }, [])

  if (!SEASONAL_THEME.enabled) return null
  return <Snowfall />
}
