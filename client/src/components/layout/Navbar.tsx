import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronDown, LayoutDashboard, LogOut, Menu, Search, ShoppingBag, User as UserIcon, X } from 'lucide-react'
import { useAuth } from '@/providers/auth'
import { useCart } from '@/providers/cart'
import { useStore } from '@/providers/store'
import { CountryCurrencySelector } from '@/components/common/CountryCurrencySelector'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { DiscordMark } from '@/components/brand/DiscordMark'
import { ChristmasLights } from '@/seasonal/ChristmasLights'
import { SantaHat } from '@/seasonal/SantaHat'
import { SEASONAL_THEME } from '@/seasonal/config'
import { cn, initials } from '@/lib/utils'
import { SearchDialog } from './SearchDialog'

const DISCORD_INVITE = 'https://discord.gg/devilstore07'

const NAV_LINKS = [
  { label: 'Shop', to: '/shop' },
  { label: 'Best sellers', to: '/shop?sort=best-selling' },
  { label: 'New arrivals', to: '/shop?sort=newest' },
  { label: 'Support', to: '/support' },
  { label: 'FAQ', to: '/faq' },
]

export function Navbar() {
  const { user, signOut } = useAuth()
  const { count, setOpen } = useCart()
  const { settings } = useStore()
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const seasonalHat = SEASONAL_THEME.enabled && SEASONAL_THEME.santaHat.enabled

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-background/95 backdrop-blur-md">
        <div className="container flex h-16 items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-8">
            <button
              type="button"
              className="-ml-1 rounded-lg p-2 text-ink transition-colors hover:bg-surface-alt lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex items-center gap-2.5" aria-label={`${settings.storeName} home`}>
              <span className="relative inline-flex shrink-0">
                <span className="inline-flex h-12 w-12 overflow-hidden rounded-full sm:h-14 sm:w-14">
                  <BrandLogo alt="" className="h-full w-full scale-[1.42]" />
                </span>
                {seasonalHat ? (
                  <SantaHat className="pointer-events-none absolute right-0 top-0 h-[13px] w-[19px] rotate-[16deg] drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)] sm:h-[15px] sm:w-[21px]" />
                ) : null}
              </span>
              <span className="hidden whitespace-nowrap font-display text-[14px] font-semibold tracking-[-0.01em] text-ink sm:block">
                {settings.storeName}
              </span>
            </Link>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      'relative px-3 py-2 text-sm font-medium transition-colors',
                      isActive && !link.to.includes('?')
                        ? 'text-ink after:absolute after:inset-x-3 after:-bottom-px after:h-px after:bg-brand'
                        : 'text-ink-muted hover:text-ink',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <CountryCurrencySelector />
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-alt hover:text-ink"
              aria-label="Search products"
            >
              <Search className="h-[18px] w-[18px]" />
              <span className="hidden text-sm xl:block">Search</span>
            </button>

            {user ? (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    className="flex h-10 items-center gap-2 rounded-xl px-1.5 text-ink-muted transition-colors hover:bg-surface-alt hover:text-ink"
                    aria-label="Account menu"
                  >
                    <span className="brand-chip flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white">
                      {initials(user.name)}
                    </span>
                    <ChevronDown className="hidden h-3.5 w-3.5 sm:block" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="end"
                    sideOffset={8}
                    className="z-50 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-crisp data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
                  >
                    <div className="px-2.5 py-2">
                      <p className="truncate text-sm font-medium text-ink">{user.name}</p>
                      <p className="truncate text-xs text-ink-muted">{user.email}</p>
                    </div>
                    <DropdownMenu.Separator className="my-1 h-px bg-line" />
                    <DropdownMenu.Item asChild>
                      <Link to="/account" className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-ink outline-none hover:bg-surface-alt">
                        <UserIcon className="h-4 w-4 text-ink-muted" /> My account
                      </Link>
                    </DropdownMenu.Item>
                    {['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER'].includes(user.role) ? (
                      <DropdownMenu.Item asChild>
                        <Link to="/admin" className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-ink outline-none hover:bg-surface-alt">
                          <LayoutDashboard className="h-4 w-4 text-ink-muted" /> Admin panel
                        </Link>
                      </DropdownMenu.Item>
                    ) : null}
                    <DropdownMenu.Item
                      onSelect={() => void handleSignOut()}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-ink outline-none hover:bg-surface-alt"
                    >
                      <LogOut className="h-4 w-4 text-ink-muted" /> Sign out
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            ) : (
              <Link
                to="/login"
                className="flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-alt hover:text-ink"
              >
                <UserIcon className="h-[18px] w-[18px]" />
                <span className="hidden sm:block">Sign in</span>
              </Link>
            )}

            <a
              href={DISCORD_INVITE}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Join our Discord community (opens in a new tab)"
              className="group relative ml-1 hidden h-10 w-10 items-center justify-center rounded-xl border border-brand/25 bg-brand/[0.06] text-ink-soft shadow-[0_1px_2px_rgba(0,0,0,0.4)] transition-[background-color,border-color,box-shadow,color] duration-200 hover:border-brand/50 hover:bg-brand/10 hover:text-ink hover:shadow-[0_1px_2px_rgba(0,0,0,0.4),0_0_20px_-8px_rgba(255,32,32,0.55)] lg:flex xl:w-auto xl:gap-2 xl:px-3"
            >
              <DiscordMark className="h-[18px] w-[18px] shrink-0 text-brand transition-transform duration-200 group-hover:scale-105" />
              <span className="hidden text-[13px] font-medium xl:inline">Discord Community</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md border border-line bg-surface-alt px-2.5 py-1.5 text-[11px] font-medium text-ink-soft opacity-0 shadow-crisp transition-[opacity,transform] duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
              >
                Join Our Discord
              </span>
            </a>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="relative ml-1 flex h-10 w-10 items-center justify-center rounded-xl text-ink transition-colors hover:bg-surface-alt"
              aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
            >
              <ShoppingBag className="h-[19px] w-[19px]" />
              {count > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[11px] font-medium text-white">
                  {count > 9 ? '9+' : count}
                </span>
              ) : null}
            </button>
          </div>
        </div>
        <ChristmasLights />
      </header>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-hidden />
          <div className="absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-surface shadow-crisp">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <span className="font-display text-[15px] font-semibold tracking-[-0.01em]">{settings.storeName}</span>
              <div className="flex items-center gap-1">
                <a
                  href={DISCORD_INVITE}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Join our Discord community (opens in a new tab)"
                  onClick={() => setMobileOpen(false)}
                  className="group flex h-9 w-9 items-center justify-center rounded-lg border border-brand/25 bg-brand/[0.06] text-brand shadow-[0_1px_2px_rgba(0,0,0,0.4)] transition-[background-color,border-color,box-shadow,transform] duration-200 hover:border-brand/50 hover:bg-brand/10 hover:shadow-[0_0_18px_-7px_rgba(255,32,32,0.5)]"
                >
                  <DiscordMark className="h-4 w-4 transition-transform duration-200 group-hover:scale-105" />
                </a>
                <button type="button" onClick={() => setMobileOpen(false)} className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-alt" aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <nav className="flex-1 overflow-y-auto p-3" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3 py-3 font-display text-[16px] font-medium tracking-[-0.01em] text-ink hover:bg-surface-alt"
                >
                  {link.label}
                </Link>
              ))}
              <div className="my-2 h-px bg-line" />
              <Link to="/account" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-3 text-sm text-ink hover:bg-surface-alt">
                My account
              </Link>
              <Link to="/account/orders" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-3 text-sm text-ink hover:bg-surface-alt">
                My orders
              </Link>
              <Link to="/support" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-3 text-sm text-ink hover:bg-surface-alt">
                Contact support
              </Link>
              {['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER'].includes(user?.role ?? '') ? (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-3 text-sm text-ink hover:bg-surface-alt">
                  Admin panel
                </Link>
              ) : null}
            </nav>
            <div className="border-t border-line p-4">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    void handleSignOut()
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-sm text-ink hover:bg-surface-alt"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="brand-chip flex w-full items-center justify-center rounded-xl py-2.5 text-sm font-medium text-white"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
