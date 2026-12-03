import { Link } from 'react-router-dom'
import { HelpCircle, LifeBuoy } from 'lucide-react'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { EmptyState, Skeleton } from '@/components/ui/data'

export function FaqPage() {
  const { data, loading } = useAsync(() => api.get<{ faqs: { id: string; question: string; answer: string }[] }>('/faqs'), [])

  return (
    <div className="container max-w-3xl py-14 sm:py-20">
      <p className="eyebrow">Help centre</p>
      <h1 className="mt-2.5 font-display text-4xl font-semibold tracking-tight">Frequently asked questions</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
        How delivery works, how payments are confirmed, and what happens if something goes wrong.
      </p>

      <div className="mt-8 rounded-2xl border border-line bg-surface px-5">
        {loading ? (
          <div className="space-y-3 py-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : data && data.faqs.length > 0 ? (
          <Accordion type="single" collapsible>
            {data.faqs.map((faq) => (
              <AccordionItem key={faq.id} value={faq.id}>
                <AccordionTrigger>{faq.question}</AccordionTrigger>
                <AccordionContent>{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <div className="py-8">
            <EmptyState icon={<HelpCircle className="h-5 w-5" />} title="No published questions yet" description="Contact support and we’ll answer directly." />
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-surface-alt/60 p-5 sm:flex-row sm:items-center">
        <div>
          <p className="font-display text-[15px] font-semibold">Still stuck?</p>
          <p className="mt-0.5 text-sm text-ink-muted">Open a ticket and a person will reply.</p>
        </div>
        <Button asChild>
          <Link to="/support">
            <LifeBuoy className="h-4 w-4" /> Contact support
          </Link>
        </Button>
      </div>
    </div>
  )
}
