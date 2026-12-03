import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useStore } from '@/providers/store'
import { SEASONAL_THEME } from '@/seasonal/config'
import { SnowflakeMark } from '@/seasonal/SnowflakeMark'
import { cn } from '@/lib/utils'

export function AnnouncementBar() {
  const { settings } = useStore()
  const [dismissed, setDismissed] = useState(false)

  const seasonalMessage =
    SEASONAL_THEME.enabled && SEASONAL_THEME.announcement.enabled
      ? SEASONAL_THEME.announcement.message.trim()
      : ''
  const showSeasonal = seasonalMessage.length > 0

  if (dismissed) return null
  if (!showSeasonal && (!settings.announcementEnabled || !settings.announcement)) return null

  const message = showSeasonal ? seasonalMessage : settings.announcement
  const link = showSeasonal ? null : settings.announcementLink

  return (
    <div
      className={cn(
        'relative border-b border-line text-white',
        showSeasonal ? 'seasonal-announcement' : 'bg-surface-sunken',
      )}
    >
      <div className="container relative flex min-h-9 items-center justify-center gap-2 py-2 pr-8 text-center text-[12px] tracking-[0.01em]">
        {showSeasonal ? (
          <SnowflakeMark className="h-3.5 w-3.5 shrink-0 text-sky-100/75" />
        ) : (
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
        )}
        {link ? (
          <Link to={link} className="underline-offset-4 hover:underline">
            {message}
          </Link>
        ) : (
          <span>{message}</span>
        )}
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-md p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        aria-label="Dismiss announcement"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
