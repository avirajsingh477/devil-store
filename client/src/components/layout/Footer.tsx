import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Instagram, MessageCircle, Send, Youtube } from 'lucide-react'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { useStore } from '@/providers/store'
import { FooterWinter } from '@/seasonal/FooterWinter'
import { SantaHat } from '@/seasonal/SantaHat'
import { SEASONAL_THEME } from '@/seasonal/config'
import { OPEN_COOKIE_PREFERENCES_EVENT } from './CookieConsent'

const SHOP_LINKS = [
  { label: 'All products', to: '/shop' },
  { label: 'Best sellers', to: '/shop?sort=best-selling' },
  { label: 'New arrivals', to: '/shop?sort=newest' },
  { label: 'Categories', to: '/shop#categories' },
]

const SUPPORT_LINKS = [
  { label: 'Help centre', to: '/support' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Contact us', to: '/contact' },
  { label: 'Track an order', to: '/support#orders' },
]

const LEGAL_LINKS = [
  { label: 'Terms of service', to: '/policies/terms' },
  { label: 'Privacy policy', to: '/policies/privacy' },
  { label: 'Refund policy', to: '/policies/refunds' },
]

export function Footer() {
  const { settings } = useStore()
  const socials = [
    { href: settings.socials.discord, label: 'Discord', icon: MessageCircle },
    { href: settings.socials.x, label: 'X', icon: Send },
    { href: settings.socials.instagram, label: 'Instagram', icon: Instagram },
    { href: settings.socials.youtube, label: 'YouTube', icon: Youtube },
  ].filter((social) => !!social.href)

  return (
    <footer className="relative mt-16 border-t border-line bg-surface-alt/60">
      <FooterWinter />
      <div className="container py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" className="inline-flex items-center" aria-label={`${settings.storeName} home`}>
              <span className="relative inline-flex shrink-0">
                <span className="inline-flex h-20 w-20 overflow-hidden rounded-full">
                  <BrandLogo className="h-full w-full scale-[1.42]" />
                </span>
                {SEASONAL_THEME.enabled && SEASONAL_THEME.santaHat.enabled ? (
                  <SantaHat className="pointer-events-none absolute right-1 top-0 h-[17px] w-6 rotate-[16deg] drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]" />
                ) : null}
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-ink-muted">{settings.footerNote ?? settings.tagline}</p>
            <a
              href={`mailto:${settings.supportEmail}`}
              className="mt-4 inline-flex items-center gap-1.5 text-sm text-ink underline-offset-4 hover:underline"
            >
              {settings.supportEmail}
            </a>
            {socials.length > 0 ? (
              <div className="mt-5 flex items-center gap-2">
                {socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted transition-colors hover:border-brand hover:text-ink"
                    aria-label={social.label}
                  >
                    <social.icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
          <FooterColumn title="Shop" links={SHOP_LINKS} />
          <FooterColumn title="Support" links={SUPPORT_LINKS} />
          <FooterColumn title="Legal" links={LEGAL_LINKS}>
            <li>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_PREFERENCES_EVENT))}
                className="cursor-pointer text-sm text-ink-muted transition-colors hover:text-brand"
              >
                Cookie settings
              </button>
            </li>
          </FooterColumn>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-line pt-6 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
          </p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Secure checkout</span>
            <span aria-hidden>·</span>
            <span>Manual payment confirmation</span>
            <span aria-hidden>·</span>
            <Link to="/policies/refunds" className="inline-flex items-center gap-1 underline-offset-4 hover:text-ink hover:underline">
              Buyer protection <ArrowUpRight className="h-3 w-3" />
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({
  title,
  links,
  children,
}: {
  title: string
  links: { label: string; to: string }[]
  children?: ReactNode
}) {
  return (
    <div>
      <h3 className="text-xs font-medium tracking-[0.01em] text-ink-faint">{title}</h3>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.label}>
            <Link to={link.to} className="text-sm text-ink-muted transition-colors hover:text-brand">
              {link.label}
            </Link>
          </li>
        ))}
        {children}
      </ul>
    </div>
  )
}