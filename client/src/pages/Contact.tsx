import { Link } from 'react-router-dom'
import { ArrowRight, Clock, Mail, MessageSquare, ShieldCheck } from 'lucide-react'
import { useStore } from '@/providers/store'

export function ContactPage() {
  const { settings } = useStore()

  return (
    <div className="container max-w-4xl py-14 sm:py-20">
      <p className="eyebrow">Contact</p>
      <h1 className="mt-2.5 font-display text-4xl font-semibold tracking-tight">Talk to a human</h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-muted">
        No chatbots. Every message is read by our team, and replies stay attached to your account.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <a href={`mailto:${settings.supportEmail}`} className="group rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-line-strong">
          <Mail className="h-5 w-5 text-ink-muted" aria-hidden />
          <h2 className="mt-3 font-display text-base font-semibold">Email us</h2>
          <p className="mt-1 text-sm text-ink-muted">{settings.supportEmail}</p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs text-ink">
            Write an email <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </a>

        <Link to="/support" className="group rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-line-strong">
          <MessageSquare className="h-5 w-5 text-ink-muted" aria-hidden />
          <h2 className="mt-3 font-display text-base font-semibold">Open a ticket</h2>
          <p className="mt-1 text-sm text-ink-muted">Best for order issues — we can see your order.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs text-ink">
            Contact support <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Clock, title: 'Response time', copy: 'Usually within one business day.' },
          { icon: ShieldCheck, title: 'Buyer protection', copy: 'Issues resolved directly by our team.' },
          { icon: Mail, title: 'Order updates', copy: 'Delivery details are emailed and stored in your account.' },
        ].map((item) => (
          <div key={item.title} className="rounded-xl border border-line bg-surface-alt/60 p-4">
            <item.icon className="h-4 w-4 text-ink-faint" aria-hidden />
            <p className="mt-2 text-[13px] font-medium">{item.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{item.copy}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-xs text-ink-muted">
        <span>Prefer to read first?</span>
        <div className="flex gap-3">
          <Link to="/faq" className="underline underline-offset-4 hover:text-ink">
            FAQ
          </Link>
          <Link to="/policies/refunds" className="underline underline-offset-4 hover:text-ink">
            Refund policy
          </Link>
          <Link to="/policies/privacy" className="underline underline-offset-4 hover:text-ink">
            Privacy
          </Link>
        </div>
      </div>
    </div>
  )
}
