import { useState, useRef, useEffect, useMemo } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { useCurrency } from '@/providers/currency'
import { SORTED_COUNTRIES } from '@/lib/countries'
import { cn } from '@/lib/utils'

export function CountryCurrencySelector() {
  const { selectedCountry, setSelectedCountry } = useCurrency()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Focus search input when opened
  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus()
    }
  }, [open])

  // Filter countries by search
  const filteredCountries = useMemo(() => {
    if (!search.trim()) return SORTED_COUNTRIES
    const lower = search.toLowerCase()
    return SORTED_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(lower) ||
        c.currencyCode.toLowerCase().includes(lower) ||
        c.currencyName.toLowerCase().includes(lower)
    )
  }, [search])

  // Handle country selection
  const handleSelect = (country: typeof SORTED_COUNTRIES[0]) => {
    setSelectedCountry(country)
    setOpen(false)
    setSearch('')
  }

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-ink-muted transition-colors hover:bg-surface-alt hover:text-ink"
        aria-label="Select country and currency"
      >
        <span className="text-base">{selectedCountry.flag}</span>
        <span className="hidden sm:inline font-medium">{selectedCountry.currencyCode}</span>
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-line bg-surface shadow-crisp">
          {/* Search input */}
          <div className="p-2 border-b border-line">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or currency..."
                className="w-full rounded-lg border border-line bg-surface-sunken py-2 pl-8 pr-3 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          {/* Country list */}
          <div className="max-h-64 overflow-y-auto p-1">
            {filteredCountries.length === 0 ? (
              <div className="px-3 py-4 text-center text-sm text-ink-muted">
                No countries found
              </div>
            ) : (
              filteredCountries.map((country) => (
                <button
                  key={country.code}
                  type="button"
                  onClick={() => handleSelect(country)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-surface-alt',
                    selectedCountry.code === country.code && 'bg-surface-alt'
                  )}
                >
                  <span className="text-base shrink-0">{country.flag}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-ink truncate">{country.name}</div>
                    <div className="text-xs text-ink-muted truncate">
                      {country.currencyCode} · {country.currencyName} {country.currencySymbol}
                    </div>
                  </div>
                  {selectedCountry.code === country.code && (
                    <Check className="h-4 w-4 text-brand shrink-0" />
                  )}
                </button>
              ))
            )}
          </div>

          {/* Footer with last updated */}
          <div className="border-t border-line px-3 py-2 text-xs text-ink-faint">
            Prices shown are approximate estimates
          </div>
        </div>
      )}
    </div>
  )
}