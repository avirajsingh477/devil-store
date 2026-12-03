import { Link, useParams } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'

const titles: Record<string, string> = {
  terms: 'Terms of service',
  privacy: 'Privacy policy',
  refunds: 'Refund policy',
}

export function PoliciesPage() {
  const { doc = 'terms' } = useParams()
  const { settings } = useStore()
  const key = (doc in titles ? doc : 'terms') as 'terms' | 'privacy' | 'refunds'
  const content = settings.policies[key]?.trim()

  return (
    <div className="container max-w-3xl py-14 sm:py-20">
      <p className="eyebrow">Legal</p>
      <h1 className="mt-2.5 font-display text-4xl font-semibold tracking-tight">{titles[key]}</h1>
      <p className="mt-2 text-xs text-ink-faint">Last updated by the store administrator.</p>

      <div className="mt-8 rounded-2xl border border-line bg-surface p-6 sm:p-8">
        {content ? (
          <PolicyBody content={content} />
        ) : (
          <div className="py-6 text-center">
            <FileText className="mx-auto h-6 w-6 text-ink-faint" />
            <p className="mt-3 text-sm text-ink-muted">This policy has not been published yet.</p>
            <Button asChild variant="outline" size="sm" className="mt-4">
              <Link to="/support">Ask support</Link>
            </Button>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3 text-xs text-ink-muted">
        {Object.entries(titles).map(([slug, title]) => (
          <Link
            key={slug}
            to={`/policies/${slug}`}
            className={slug === key ? 'font-medium text-ink underline underline-offset-4' : 'hover:text-ink hover:underline'}
          >
            {title}
          </Link>
        ))}
      </div>
    </div>
  )
}

/** Minimal, safe Markdown-ish renderer: headings, bullets and paragraphs. */
function PolicyBody({ content }: { content: string }) {
  const blocks: React.ReactNode[] = []
  let list: string[] = []

  const flushList = () => {
    if (list.length > 0) {
      blocks.push(
        <ul key={`list-${blocks.length}`} className="my-3 list-disc space-y-1 pl-5 text-[15px] leading-relaxed text-ink-muted">
          {list.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>,
      )
      list = []
    }
  }

  content.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim()
    if (!line) {
      flushList()
      return
    }
    if (line.startsWith('### ')) {
      flushList()
      blocks.push(
        <h3 key={index} className="mt-5 font-display text-base font-semibold text-ink">
          {line.slice(4)}
        </h3>,
      )
    } else if (line.startsWith('## ')) {
      flushList()
      blocks.push(
        <h2 key={index} className="mt-6 font-display text-lg font-semibold text-ink">
          {line.slice(3)}
        </h2>,
      )
    } else if (line.startsWith('# ')) {
      flushList()
      blocks.push(
        <h2 key={index} className="mt-6 font-display text-xl font-semibold text-ink">
          {line.slice(2)}
        </h2>,
      )
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      list.push(line.slice(2))
    } else {
      flushList()
      blocks.push(
        <p key={index} className="my-3 text-[15px] leading-relaxed text-ink-muted">
          {line}
        </p>,
      )
    }
  })
  flushList()

  return <div>{blocks}</div>
}
