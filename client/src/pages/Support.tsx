import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowRight, Clock, LifeBuoy, Loader2, Mail, MessageSquare, ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAuth } from '@/providers/auth'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Field, FormError, Input, Textarea } from '@/components/ui/form'
import { Reveal } from '@/components/motion/Reveal'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { useAsync } from '@/hooks/useAsync'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email').max(190),
  subject: z.string().trim().min(4, 'Add a subject').max(140),
  orderNumber: z.string().trim().max(40).optional(),
  message: z.string().trim().min(20, 'Describe the issue in at least 20 characters').max(4000),
})
type Form = z.infer<typeof schema>

export function SupportPage() {
  const { user } = useAuth()
  const { settings } = useStore()
  const [serverError, setServerError] = useState('')
  const [created, setCreated] = useState<{ ticketNumber: string } | null>(null)
  const faqs = useAsync(() => api.get<{ faqs: { id: string; question: string; answer: string }[] }>('/faqs'), [])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: user?.name ?? '', email: user?.email ?? '', subject: '', orderNumber: '', message: '' },
  })

  const submit = handleSubmit(async (values) => {
    setServerError('')
    try {
      const data = await api.post<{ ticket: { ticketNumber: string }; message?: string }>('/support/tickets', values)
      setCreated(data.ticket)
      toast.success('Ticket created')
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <>
      <section className="border-b border-line bg-surface-alt/50">
        <div className="container py-14 sm:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">Support</p>
            <h1 className="mt-2.5 font-display text-4xl font-semibold tracking-[-0.03em] sm:text-[40px]">We’re here to help</h1>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">
              Real people answer every ticket. Include your order number where possible and we’ll get back to you by email and in your account.
            </p>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Mail, title: 'Email', copy: settings.supportEmail, href: `mailto:${settings.supportEmail}` },
              { icon: Clock, title: 'Response time', copy: 'Usually within one business day' },
              { icon: ShieldCheck, title: 'Order issues', copy: 'Buyer protection on every order', href: '/policies/refunds' },
            ].map((item) => (
              <Reveal key={item.title}>
                <div className="rounded-2xl border border-line bg-surface p-4">
                  <item.icon className="h-4 w-4 text-ink-muted" aria-hidden />
                  <p className="mt-3 text-[13px] font-medium text-ink">{item.title}</p>
                  {item.href ? (
                    <a href={item.href} className="mt-0.5 block text-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline">
                      {item.copy}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-xs text-ink-muted">{item.copy}</p>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container py-14" id="orders">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight">Open a ticket</h2>
            <p className="mt-2 text-sm text-ink-muted">
              {user
                ? `Signed in as ${user.email}. You can also view past conversations in your account.`
                : 'Checking out as a guest? Use the same email as your order so we can match it.'}
            </p>

            {created ? (
              <div className="mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5">
                <p className="font-display text-base font-semibold text-emerald-400">Ticket {created.ticketNumber} created</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-emerald-400">
                  We’ve emailed a confirmation. {user ? 'You can follow the thread in your account.' : 'Create an account with this email to follow the thread.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {user ? (
                    <Button asChild size="sm">
                      <Link to="/account/support">View my tickets</Link>
                    </Button>
                  ) : (
                    <Button asChild size="sm">
                      <Link to="/register">Create an account</Link>
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => setCreated(null)}>
                    Open another ticket
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                {serverError ? <FormError>{serverError}</FormError> : null}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Name" htmlFor="support-name" error={errors.name?.message} required>
                    <Input id="support-name" autoComplete="name" {...register('name')} />
                  </Field>
                  <Field label="Email" htmlFor="support-email" error={errors.email?.message} required>
                    <Input id="support-email" type="email" autoComplete="email" {...register('email')} />
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Subject" htmlFor="support-subject" error={errors.subject?.message} required>
                    <Input id="support-subject" placeholder="Delivery question" {...register('subject')} />
                  </Field>
                  <Field label="Order number" htmlFor="support-order" hint="Optional.">
                    <Input id="support-order" placeholder="DS-…" {...register('orderNumber')} />
                  </Field>
                </div>
                <Field label="Message" htmlFor="support-message" error={errors.message?.message} required>
                  <Textarea id="support-message" rows={6} placeholder="What happened? Include any relevant details." {...register('message')} />
                </Field>
                <Button type="submit" size="lg" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
                  Send message
                </Button>
              </form>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="flex items-center gap-2 font-display text-[15px] font-semibold">
                <LifeBuoy className="h-4 w-4 text-ink-muted" /> Before you write
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-ink-muted">
                <li>• Check your spam folder for delivery emails.</li>
                <li>• Delivery details also appear under your orders.</li>
                <li>• Include your order number for faster help.</li>
                <li>• Never share passwords or full card numbers.</li>
              </ul>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link to="/account/orders">View my orders</Link>
              </Button>
            </div>

            {faqs.data && faqs.data.faqs.length > 0 ? (
              <div className="rounded-2xl border border-line bg-surface px-5">
                <h2 className="pt-4 font-display text-[15px] font-semibold">Quick answers</h2>
                <Accordion type="single" collapsible>
                  {faqs.data.faqs.slice(0, 4).map((faq) => (
                    <AccordionItem key={faq.id} value={faq.id}>
                      <AccordionTrigger className="text-sm">{faq.question}</AccordionTrigger>
                      <AccordionContent>{faq.answer}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
                <Link to="/faq" className="mb-4 inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink">
                  All questions <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : null}
          </aside>
        </div>
      </section>
    </>
  )
}
