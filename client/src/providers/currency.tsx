import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { COUNTRIES, SORTED_COUNTRIES, DEFAULT_COUNTRY, getCurrencyCountries, CURRENCIES, type CountryCurrency, getCountriesByCurrency } from '@/lib/countries'

const STORAGE_KEY = 'devil-store-currency-selector'

interface CurrencyContextValue {
  // Selected country
  selectedCountry: CountryCurrency
  setSelectedCountry: (country: CountryCurrency) => void

  // Selected currency
  selectedCurrency: string
  setSelectedCurrency: (code: string) => void

  // All countries sorted alphabetically
  countries: CountryCurrency[]

  // Available currencies
  currencies: string[]

  // Country-to-currency mapping
  currencyMap: Map<string, CountryCurrency[]>

  // Exchange rates (base: INR)
  exchangeRates: Record<string, number>
  setExchangeRates: (rates: Record<string, number>) => void

  // Last updated time
  lastUpdated: string | null
  setLastUpdated: (time: string | null) => void

  // Loading state
  isLoadingRates: boolean
  setIsLoadingRates: (loading: boolean) => void

  // Error state
  rateError: string | null
  setRateError: (error: string | null) => void

  // Convert INR amount to selected currency
  convertINR: (amount: number) => number

  // Format price in selected currency
  formatPrice: (cents: number) => string
}

const FALLBACK_RATES: Record<string, number> = {
  USD: 0.011,
  EUR: 0.0093,
  GBP: 0.0078,
  AED: 0.039,
  CAD: 0.015,
  AUD: 0.017,
  JPY: 1.65,
}

// Load selection from localStorage
function loadSelection(): { countryCode: string; currencyCode: string } | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

// Save selection to localStorage
function saveSelection(countryCode: string, currencyCode: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ countryCode, currencyCode }))
  } catch {
    // Ignore storage errors
  }
}

// Fetch exchange rates from API with caching
async function fetchExchangeRates(base: string = 'INR'): Promise<Record<string, number>> {
  try {
    const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${base}`)
    if (!response.ok) throw new Error('API error')
    const data = await response.json()
    return data.rates || {}
  } catch (error) {
    console.error('Failed to fetch exchange rates:', error)
    throw error
  }
}

// Get cached exchange rates from localStorage
function getCachedRates(): Record<string, number> | null {
  try {
    const cached = localStorage.getItem('devil-store-exchange-rates')
    return cached ? JSON.parse(cached) : null
  } catch {
    return null
  }
}

// Cache exchange rates in localStorage
function cacheRates(rates: Record<string, number>): void {
  try {
    localStorage.setItem('devil-store-exchange-rates', JSON.stringify(rates))
  } catch {
    // Ignore storage errors
  }
}

export const CurrencyContext = createContext<CurrencyContextValue | null>(null)

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext)
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider')
  return ctx
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [selectedCountry, setSelectedCountry] = useState<CountryCurrency>(DEFAULT_COUNTRY)
  const [selectedCurrency, setSelectedCurrency] = useState<string>(DEFAULT_COUNTRY.currencyCode)
  const [countries] = useState<CountryCurrency[]>(SORTED_COUNTRIES)
  const [currencies] = useState<string[]>(CURRENCIES)
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({})
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const [isLoadingRates, setIsLoadingRates] = useState(false)
  const [rateError, setRateError] = useState<string | null>(null)
  const [currencyMap, setCurrencyMap] = useState<Map<string, CountryCurrency[]>>(new Map())

  // Load saved selection on mount
  useEffect(() => {
    const stored = loadSelection()
    if (stored) {
      const country = COUNTRIES.find((c) => c.code === stored.countryCode)
      if (country) {
        setSelectedCountry(country)
        setSelectedCurrency(stored.currencyCode || country.currencyCode)
        // Restore cached rates if available
        const cached = getCachedRates()
        if (cached) {
          setExchangeRates(cached)
          setLastUpdated(new Date().toLocaleString())
        }
      }
    }
  }, [])

  // Save selection when country or currency changes
  useEffect(() => {
    saveSelection(selectedCountry.code, selectedCurrency)
  }, [selectedCountry.code, selectedCurrency])

  // Fetch exchange rates from API on mount or when currency changes, with fallback to cached rates
  useEffect(() => {
    let cancelled = false

    const run = async () => {
      setIsLoadingRates(true)
      setRateError(null)

      // Try to get cached rates first
      const cached = getCachedRates()
      if (cached) {
        setExchangeRates(cached)
        setLastUpdated(new Date().toLocaleString())
        setIsLoadingRates(false)
        return
      }

      // Fetch from API
      try {
        const rates = await fetchExchangeRates('INR')
        setExchangeRates(rates)
        cacheRates(rates)
        setLastUpdated(new Date().toLocaleString())
        setRateError(null)
      } catch (error: any) {
        // Use fallback rates if API fails
        setExchangeRates({ ...FALLBACK_RATES })
        setLastUpdated(new Date().toLocaleString())
        setRateError('Using cached rates. API unavailable.')
      } finally {
        if (!cancelled) {
          setIsLoadingRates(false)
        }
      }
    }

    run()

    return () => {
      cancelled = true
    }
  }, [])

  // Update currency map when countries change
  useEffect(() => {
    setCurrencyMap(getCurrencyCountries())
  }, [countries])

  // Derive display currency when country changes
  useEffect(() => {
    const countryCurrencies = getCountriesByCurrency(selectedCountry.currencyCode)
    const countryCurrencyCodes = new Set(countryCurrencies.map((c: CountryCurrency) => c.currencyCode))

    let newCurrency = selectedCurrency
    if (!countryCurrencyCodes.has(selectedCurrency)) {
      if (countryCurrencyCodes.size > 0) {
        newCurrency = Array.from(countryCurrencyCodes)[0]
      } else {
        newCurrency = 'INR'
      }
    }
    setSelectedCurrency(newCurrency)
  }, [selectedCountry, selectedCurrency])

  // Convert INR to selected currency
  const convertINR = useCallback((amount: number): number => {
    if (amount <= 0) return 0
    const rate = exchangeRates[selectedCurrency] || exchangeRates['USD'] || FALLBACK_RATES['USD'] || 0.011
    return Math.round(amount * rate * 100) / 100 // round to 2 decimal places
  }, [exchangeRates, selectedCurrency])

  // Format price in selected currency
  const formatPrice = useCallback((cents: number): string => {
    if (cents <= 0) return ''
    const value = cents / 100
    const rate = exchangeRates[selectedCurrency] || FALLBACK_RATES[selectedCurrency] || 0.011
    const converted = Math.round(value * rate * 100) / 100

    // Use Intl.NumberFormat for proper formatting
    try {
      const formatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: selectedCurrency,
        minimumFractionDigits: converted % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      })
      return formatter.format(converted)
    } catch {
      // Fallback formatting if Intl.NumberFormat fails
      return `${selectedCurrency}${converted.toFixed(2)}`
    }
  }, [selectedCurrency, exchangeRates])

  return (
    <CurrencyContext value={{
      selectedCountry,
      setSelectedCountry,
      selectedCurrency,
      setSelectedCurrency,
      countries,
      currencies,
      currencyMap,
      exchangeRates,
      setExchangeRates,
      lastUpdated,
      setLastUpdated,
      isLoadingRates,
      setIsLoadingRates,
      rateError,
      setRateError,
      convertINR,
      formatPrice,
    }}>
      {children}
    </CurrencyContext>
  )
}