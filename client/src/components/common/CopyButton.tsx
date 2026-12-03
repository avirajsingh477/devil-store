import { useState } from 'react'
import { ClipboardCopy } from 'lucide-react'
import { toast } from 'sonner'

export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          toast.success('Copied to clipboard')
          window.setTimeout(() => setCopied(false), 1600)
        } catch {
          toast.error('Could not copy. Select the text manually.')
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2 py-1 text-xs text-ink-muted transition-colors hover:border-brand/40 hover:text-ink"
    >
      <ClipboardCopy className="h-3 w-3" /> {copied ? 'Copied' : label}
    </button>
  )
}
