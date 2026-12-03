import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FolderTree, PackagePlus, SlidersHorizontal, X } from 'lucide-react'
import { api, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/form'
import { Badge, Pagination, Separator } from '@/components/ui/data'
import { Select } from '@/components/ui/select'
import { ProductGrid } from '@/components/product/ProductGrid'
import { useAuth } from '@/providers/auth'
import InfiniteSpiral from '@/components/ui/InfiniteSpiral'
import { buildSpiralItems } from '@/lib/spiral'
import { cn } from '@/lib/utils'
import type { Category, Pagination as PaginationType, Product } from '@/lib/types'

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'best-selling', label: 'Best selling' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'name', label: 'Name A–Z' },
]

const TYPES = [
  { value: '', label: 'All product types' },
  { value: 'DIGITAL_KEY', label: 'Digital keys' },
  { value: 'AUTHORIZED_ACCOUNT', label: 'Authorised accounts' },
  { value: 'SOFTWARE_LICENSE', label: 'Software licenses' },
  { value: 'DOWNLOADABLE', label: 'Downloads' },
  { value: 'MANUAL_DELIVERY', label: 'Manual delivery' },
  { value: 'SUBSCRIPTION', label: 'Subscriptions' },
]

const AVAILABILITY = [
  { value: '', label: 'Any availability' },
  { value: 'in_stock', label: 'In stock only' },
  { value: 'out_of_stock', label: 'Out of stock' },
]

const PRICE_RANGES = [
  { value: '', label: 'Any price', min: '', max: '' },
  { value: 'under-10', label: 'Under $10', min: '', max: '10' },
  { value: '10-25', label: '$10 – $25', min: '10', max: '25' },
  { value: '25-50', label: '$25 – $50', min: '25', max: '50' },
  { value: '50-plus', label: '$50 and above', min: '50', max: '' },
]

export function ShopPage({ categorySlug }: { categorySlug?: string }) {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [searchDraft, setSearchDraft] = useState(params.get('search') ?? '')
  const category = categorySlug ?? params.get('category') ?? ''
  const search = params.get('search') ?? ''
  const sort = params.get('sort') ?? 'newest'
  const type = params.get('type') ?? ''
  const availability = params.get('availability') ?? ''
  const price = params.get('price') ?? ''
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)

  useEffect(() => {
    setSearchDraft(search)
  }, [search])

  const categories = useAsync(() => api.get<{ categories: Category[] }>('/categories'), [])
  const range = PRICE_RANGES.find((item) => item.value === price)

  const products = useAsync(
    () =>
      api.get<{ items: Product[]; pagination: PaginationType }>(
        `/products${query({
          search,
          category,
          sort,
          type,
          availability,
          minPrice: range?.min,
          maxPrice: range?.max,
          page,
          perPage: 12,
        })}`,
      ),
    [search, category, sort, type, availability, price, page],
  )

  const categoryList = categories.data?.categories ?? []
  const categoryName = useMemo(
    () => categoryList.find((item) => item.slug === category)?.name,
    [categoryList, category],
  )

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }

  const activeFilters = [
    search ? { key: 'search', label: `“${search}”` } : null,
    !categorySlug && category ? { key: 'category', label: categoryName ?? category } : null,
    type ? { key: 'type', label: TYPES.find((item) => item.value === type)?.label ?? type } : null,
    availability ? { key: 'availability', label: AVAILABILITY.find((item) => item.value === availability)?.label ?? availability } : null,
    price ? { key: 'price', label: PRICE_RANGES.find((item) => item.value === price)?.label ?? price } : null,
  ].filter(Boolean) as { key: string; label: string }[]

  const items = products.data?.items ?? []
  const pagination = products.data?.pagination
  const total = pagination?.total ?? 0
  const spiralItems = useMemo(() => buildSpiralItems(items), [items])
  const noCatalogue =
    !products.loading &&
    !products.error &&
    items.length === 0 &&
    !search &&
    !category &&
    !type &&
    !availability &&
    !price
  const isAdmin = Boolean(user && ['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER'].includes(user.role))

  return (
    <div className="container py-10 sm:py-14">
      <div className="grid items-center gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <header className="max-w-2xl">
          <p className="eyebrow">{categoryName ? 'Category' : 'Catalogue'}</p>
          <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.03em] sm:text-[36px]">
            {categoryName ?? 'All products'}
          </h1>
          <p className="mt-2.5 text-base leading-[1.7] text-ink-muted">
            Every product is reviewed before listing. Prices include the full licence or subscription term shown on the product page.
          </p>
        </header>
        {spiralItems.length > 0 ? (
          <div className="relative h-[240px] overflow-hidden sm:h-[300px] lg:h-[320px]">
            <InfiniteSpiral
              items={spiralItems}
              animationMode="all"
              speed={0.5}
              radius={150}
              cardWidth={86}
              cardHeight={86}
              verticalSpacing={48}
              cardsPerTurn={7}
              centerScale={1.22}
              cardRadius={12}
              edgeBlur={4}
              perspective={900}
              pauseOnHover
            />
          </div>
        ) : null}
      </div>

      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form
            className="flex flex-1 items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              update({ search: searchDraft.trim() })
            }}
          >
            <Input
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder="Search the catalogue…"
              aria-label="Search products"
              className="max-w-sm"
            />
            <Button type="submit" variant="subtle" size="sm">
              Search
            </Button>
          </form>
          <div className="flex items-center gap-2 sm:ml-auto">
            <SlidersHorizontal className="hidden h-4 w-4 text-ink-faint sm:block" aria-hidden />
            <Select
              value={sort}
              onValueChange={(value) => update({ sort: value })}
              options={SORTS}
              aria-label="Sort products"
              className="w-full sm:w-48"
            />
          </div>
        </div>

        <Separator />

        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect label="Availability" value={availability} options={AVAILABILITY} onChange={(value) => update({ availability: value })} />
          <FilterSelect label="Type" value={type} options={TYPES} onChange={(value) => update({ type: value })} />
          <FilterSelect label="Price" value={price} options={PRICE_RANGES} onChange={(value) => update({ price: value })} />
          {!categorySlug ? (
            <FilterSelect
              label="Category"
              value={category}
              options={[{ value: '', label: 'All categories' }, ...categoryList.map((item) => ({ value: item.slug, label: item.name }))]}
              onChange={(value) => update({ category: value })}
            />
          ) : null}
          {activeFilters.length > 0 ? (
            <button
              type="button"
              onClick={() => setParams(new URLSearchParams(), { replace: true })}
              className="ml-auto inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" /> Clear all
            </button>
          ) : null}
        </div>

        {activeFilters.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {activeFilters.map((filter) => (
              <button key={filter.key} type="button" onClick={() => update({ [filter.key]: '' })} className="group">
                <Badge tone="neutral" className="gap-1.5 transition-colors group-hover:border-brand/30">
                  {filter.label}
                  <X className="h-3 w-3" />
                </Badge>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-7 flex items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">
          {products.loading ? 'Loading products…' : `${total} product${total === 1 ? '' : 's'}`}
        </p>
        {categoryList.length > 0 ? (
          <div className="hidden items-center gap-1.5 md:flex">
            <Link
              to="/shop"
              className={cn(
                'rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors',
                !category ? 'border-brand bg-brand text-white' : 'border-line text-ink-muted hover:border-brand/40 hover:text-ink',
              )}
            >
              All
            </Link>
            {categoryList.slice(0, 5).map((item) => (
              <Link
                key={item.id}
                to={`/category/${item.slug}`}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors',
                  category === item.slug ? 'border-brand bg-brand text-white' : 'border-line text-ink-muted hover:border-brand/40 hover:text-ink',
                )}
              >
                {item.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-6">
        {products.error ? (
          <div className="rounded-2xl border border-brand/20 bg-brand-soft p-6 text-sm text-brand">{products.error}</div>
        ) : (
          <ProductGrid
            products={items}
            loading={products.loading}
            emptyTitle={noCatalogue ? 'No products available yet' : 'No products match these filters'}
            emptyDescription={
              noCatalogue
                ? 'The catalogue is empty. New products will appear here as soon as they are published.'
                : 'Try removing a filter or searching for a different term.'
            }
          />
        )}
        {noCatalogue && isAdmin ? (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-line bg-surface p-5">
            <p className="mr-auto text-sm text-ink-muted">Catalogue is empty — publish your first product or create a category.</p>
            <Button asChild size="sm">
              <Link to="/admin/products/new">
                <PackagePlus className="h-3.5 w-3.5" /> Add product
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/categories">
                <FolderTree className="h-3.5 w-3.5" /> Create category
              </Link>
            </Button>
          </div>
        ) : null}
      </div>

      {pagination ? (
        <Pagination
          page={pagination.page}
          pages={pagination.pages}
          onChange={(next) => update({ page: String(next) })}
          className="mt-12"
        />
      ) : null}
    </div>
  )
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-ink-faint">
      <span className="sr-only">{label}</span>
      <Select
        value={value}
        onValueChange={onChange}
        options={options}
        aria-label={label}
        className="h-9 w-auto min-w-[9.5rem] rounded-lg text-[13px]"
      />
    </label>
  )
}
