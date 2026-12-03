import {
  ArrowUpRight,
  BadgePercent,
  Gift,
  Headphones,
  LifeBuoy,
  Megaphone,
  Users,
} from 'lucide-react'
import { Reveal } from '@/components/motion/Reveal'
import { DiscordMark } from '@/components/brand/DiscordMark'
import { Button } from '@/components/ui/button'

const DISCORD_INVITE = 'https://discord.gg/devilstore07'

const benefits = [
  {
    title: 'Customer support',
    description: 'Get help with purchases, orders and questions.',
    icon: Headphones,
  },
  {
    title: 'Exclusive deals',
    description: 'Special offers and promotions, shared first.',
    icon: BadgePercent,
  },
  {
    title: 'Giveaways',
    description: 'Join community giveaways and events.',
    icon: Gift,
  },
  {
    title: 'Latest updates',
    description: 'New products, services and announcements.',
    icon: Megaphone,
  },
  {
    title: 'Community',
    description: 'Connect with other members and be part of the community.',
    icon: Users,
  },
  {
    title: 'Help & assistance',
    description: 'Find a hand whenever you need it.',
    icon: LifeBuoy,
  },
]

export function DiscordCommunity() {
  return (
    <section
      aria-labelledby="discord-community-title"
      className="relative overflow-hidden pb-6 pt-10 sm:pb-8 sm:pt-14"
    >
      <div className="container relative">
        <Reveal>
          <div className="relative mx-auto max-w-[1200px] [perspective:1800px]">
            <div
              aria-hidden="true"
              className="absolute inset-x-10 -bottom-4 top-8 rounded-3xl border border-brand/15 bg-[#1B0808]/70 [transform:rotateX(3deg)]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-5 -bottom-2 top-4 rounded-3xl border border-line-strong bg-surface-alt [transform:rotateX(1.5deg)]"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-6 top-24 z-20 hidden animate-float xl:block"
            >
              <div className="flex h-12 w-12 -rotate-6 items-center justify-center rounded-xl border border-line-strong bg-surface shadow-panel">
                <Headphones className="h-5 w-5 text-brand/80" strokeWidth={1.8} />
              </div>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 bottom-20 z-20 hidden animate-float [animation-delay:1.6s] xl:block"
            >
              <div className="flex h-12 w-12 rotate-6 items-center justify-center rounded-xl border border-line-strong bg-surface shadow-panel">
                <Gift className="h-5 w-5 text-brand/80" strokeWidth={1.8} />
              </div>
            </div>

            <div className="relative z-10 overflow-hidden rounded-3xl border border-line-strong bg-surface shadow-panel">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent"
              />

              <div className="relative z-10 grid gap-9 p-6 sm:p-9 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-12 lg:p-12">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-alt px-3 py-1.5 text-xs font-medium text-ink-soft">
                    <DiscordMark className="h-3.5 w-3.5 text-brand" />
                    Official Discord community
                  </span>

                  <h2
                    id="discord-community-title"
                    className="mt-5 max-w-lg font-display text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[36px]"
                  >
                    Join the Devil Store community
                  </h2>

                  <p className="mt-4 max-w-lg text-base leading-[1.7] text-ink-muted">
                    More than just a store. Join our community to get support, discover exclusive
                    deals, stay updated and connect with our members.
                  </p>

                  <div className="mt-7">
                    <Button asChild variant="brand" size="lg" className="group/cta w-full sm:w-auto">
                      <a
                        href={DISCORD_INVITE}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Join our Discord (opens in a new tab)"
                      >
                        <DiscordMark className="h-5 w-5" />
                        Join our Discord
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover/cta:-translate-y-0.5 group-hover/cta:translate-x-0.5" />
                      </a>
                    </Button>
                  </div>

                  <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-faint">
                    <span aria-hidden="true" className="h-1 w-1 rounded-full bg-brand/70" />
                    Free to join. Opens in a new tab.
                  </p>
                </div>

                <ul className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {benefits.map((benefit) => (
                    <li
                      key={benefit.title}
                      className="group/card relative overflow-hidden rounded-xl border border-line bg-surface-alt p-3.5 transition-colors duration-300 hover:border-line-strong sm:p-4"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/20 bg-brand/10 text-brand transition-colors duration-300 group-hover/card:bg-brand/15">
                        <benefit.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 font-display text-[14px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                        {benefit.title}
                      </h3>
                      <p className="mt-1 text-[13px] leading-[1.55] text-ink-muted">
                        {benefit.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
