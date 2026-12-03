import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnnouncementBar } from './AnnouncementBar'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { DiscordCommunity } from './DiscordCommunity'
import { CartDrawer } from './CartDrawer'
import { CookieConsent } from './CookieConsent'
import { SeasonalTheme } from '@/seasonal/SeasonalTheme'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

export function StoreLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SeasonalTheme />
      <ScrollToTop />
      <AnnouncementBar />
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <DiscordCommunity />
      <Footer />
      <CartDrawer />
      <CookieConsent />
    </div>
  )
}
