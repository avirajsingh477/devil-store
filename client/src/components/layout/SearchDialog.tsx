import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Search, X } from 'lucide-react'
import { api, query } from '@/lib/api'
import { useStore } from '@/providers/store'
import { useDebounced } from '@/hooks/useDebounced'
import { Spinner } from '@/components/ui/data'
import type { Product } from '@/lib/types'

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const debounced = useDebounced(term.trim(), 250)
  const { money } = useStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    if (debounced.length < 2) {
      setResults([])
      return
    }
    let active = true
    setLoading(true)
    api
      .get<{ items: Product[] }>(`/products${query({ search: debounced, perPage: 6 })}`)
      .then((data) => {
        if (active) setResults(data.items.slice(0, 6))
      })
      .catch(() => {
        if (active) setResults([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [debounced, open])

  useEffect(() => {
    if (!open) setTerm('')
  }, [open])

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-crisp data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <DialogPrimitive.Title className="sr-only">Search products</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Search the Devil Store catalogue
          </DialogPrimitive.Description>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (!term.trim()) return
              onOpenChange(false)
              navigate(`/shop?search=${encodeURIComponent(term.trim())}`)
            }}
            className="flex items-center gap-3 border-b border-line px-4"
          >
            <Search className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
            <input
              autoFocus
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search products, categories, software…"
              className="h-14 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-faint focus:outline-none"
              aria-label="Search products"
            />
            <DialogPrimitive.Close asChild>
              <button type="button" className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-alt hover:text-ink" aria-label="Close search">
                <X className="h-4 w-4" />
              </button>
            </DialogPrimitive.Close>
          </form>

          <div className="max-h-[52vh] overflow-y-auto p-2">
            {loading ? (
              <div className="flex items-center gap-2 px-3 py-6 text-sm text-ink-muted">
                <Spinner /> Searching…
              </div>
            ) : results.length > 0 ? (
              <ul>
                {results.map((product) => (
                  <li key={product.id}>
                    <Link
                      to={`/product/${product.slug}`}
                      onClick={() => onOpenChange(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-alt"
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-surface-alt">
                        {product.images[0] ? (
                          <img src={product.images[0].url} alt="" className="h-full w-full object-cover" />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{product.name}</p>
                        <p className="truncate text-xs text-ink-muted">{product.category.name}</p>
                      </div>
                      <span className="shrink-0 text-sm font-medium text-ink">{money(product.priceCents)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : debounced.length >= 2 ? (
              <p className="px-3 py-6 text-sm text-ink-muted">No products matched “{debounced}”.</p>
            ) : (
              <p className="px-3 py-6 text-sm text-ink-muted">Type at least two characters to search.</p>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-xs text-ink-faint">
            <span>Press Enter to see all results</span>
            <span>Esc to close</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
