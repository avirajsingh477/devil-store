import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowLeft, ImagePlus, Loader2, Plus, Trash2, Upload } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/data'
import { Field, FormError, Input, Textarea } from '@/components/ui/form'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import type { Category, ProductDetail } from '@/lib/types'

const PRODUCT_TYPES = [
  { value: 'DIGITAL_KEY', label: 'Digital key' },
  { value: 'AUTHORIZED_ACCOUNT', label: 'Authorised account' },
  { value: 'SOFTWARE_LICENSE', label: 'Software license' },
  { value: 'DOWNLOADABLE', label: 'Downloadable' },
  { value: 'MANUAL_DELIVERY', label: 'Manual delivery' },
  { value: 'SUBSCRIPTION', label: 'Subscription' },
  { value: 'GIFT_CARD', label: 'Gift card / Voucher' },
  { value: 'COURSE', label: 'Course / Educational content' },
  { value: 'BOOKING', label: 'Booking / Appointment' },
  { value: 'MEMBERSHIP', label: 'Membership / Premium access' },
  { value: 'CREDITS', label: 'Credits / Account top-up' },
  { value: 'DIGITAL_SERVICE', label: 'Digital service' },
  { value: 'PHYSICAL_PRODUCT', label: 'Physical product' },
  { value: 'PRODUCT_BUNDLE', label: 'Product bundle' },
]

const DELIVERY_TYPES = [
  { value: 'INSTANT_KEY', label: 'Instant key' },
  { value: 'ACCOUNT_CREDENTIALS', label: 'Account credentials' },
  { value: 'LICENSE_KEY', label: 'License key' },
  { value: 'DOWNLOAD_LINK', label: 'Download link' },
  { value: 'MANUAL', label: 'Manual' },
  { value: 'GIFT_VOUCHER', label: 'Gift card / Voucher code' },
  { value: 'COUPON', label: 'Coupon / Redeem code' },
  { value: 'DOWNLOADABLE_FILE', label: 'Uploaded downloadable file' },
  { value: 'STATIC_INSTRUCTIONS', label: 'Static text / Instructions' },
  { value: 'MANUAL_FULFILLMENT', label: 'Manual fulfillment' },
  { value: 'GENERATED_LICENSE', label: 'Generated license' },
  { value: 'WEBHOOK_API', label: 'Webhook / API delivery' },
  { value: 'MEMBERSHIP_ACCESS', label: 'Membership / Access delivery' },
  { value: 'CREDITS_DELIVERY', label: 'Credits delivery' },
  { value: 'PHYSICAL_SHIPPING', label: 'Physical inventory / Shipping' },
  { value: 'NO_STOCK', label: 'No stock required' },
]

const TYPE_TO_DELIVERY: Record<string, string> = {
  DIGITAL_KEY: 'INSTANT_KEY',
  AUTHORIZED_ACCOUNT: 'ACCOUNT_CREDENTIALS',
  SOFTWARE_LICENSE: 'LICENSE_KEY',
  DOWNLOADABLE: 'DOWNLOAD_LINK',
  MANUAL_DELIVERY: 'MANUAL',
  SUBSCRIPTION: 'LICENSE_KEY',
  GIFT_CARD: 'GIFT_VOUCHER',
  COURSE: 'DOWNLOAD_LINK',
  BOOKING: 'MANUAL',
  MEMBERSHIP: 'MEMBERSHIP_ACCESS',
  CREDITS: 'CREDITS_DELIVERY',
  DIGITAL_SERVICE: 'WEBHOOK_API',
  PHYSICAL_PRODUCT: 'PHYSICAL_SHIPPING',
  PRODUCT_BUNDLE: 'NO_STOCK',
}

const STOCK_TYPES = [
  { value: 'Activation key', label: 'Activation key' },
  { value: 'Account credentials', label: 'Account & password' },
  { value: 'License key', label: 'License key' },
  { value: 'Download link', label: 'Download link' },
  { value: 'Gift card / Voucher', label: 'Gift card / Voucher' },
  { value: 'Coupon / Redeem code', label: 'Coupon / Redeem code' },
  { value: 'Uploaded file', label: 'Uploaded downloadable file' },
  { value: 'Static instructions', label: 'Static text / Instructions' },
  { value: 'Manual fulfillment', label: 'Manual fulfillment' },
  { value: 'Generated license', label: 'Generated license' },
  { value: 'Webhook / API delivery', label: 'Webhook / API delivery' },
  { value: 'Membership / Access', label: 'Membership / Access' },
  { value: 'Credits delivery', label: 'Credits delivery' },
  { value: 'Physical inventory / Shipping', label: 'Physical inventory / Shipping' },
  { value: 'No stock required', label: 'No stock required' },
]

const moneyString = (label: string) =>
  z
    .string()
    .min(1, `Enter ${label}`)
    .refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0, 'Enter a valid amount')

const schema = z.object({
  name: z.string().trim().min(2, 'Enter a product name').max(140),
  slug: z.string().trim().max(90).optional(),
  categoryId: z.string().min(1, 'Choose a category'),
  shortDescription: z.string().trim().min(10, 'Add a short description').max(400),
  description: z.string().trim().min(10, 'Add a full description').max(20000),
  price: moneyString('a price'),
  compareAtPrice: z.string().optional(),
  sku: z.string().trim().max(60).optional(),
  stockQty: z.string().refine((value) => Number.isInteger(Number(value)) && Number(value) >= 0, 'Enter a whole number'),
  stockUnlimited: z.boolean(),
  lowStockAt: z.string().refine((value) => Number.isInteger(Number(value)) && Number(value) >= 0, 'Enter a whole number'),
  productType: z.string().min(1),
  deliveryType: z.string().min(1),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
  isFeatured: z.boolean(),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(320).optional(),
  images: z
    .array(z.object({ url: z.string().min(1, 'Upload or link an image'), alt: z.string().max(160).optional() }))
    .min(1, 'Add at least one image'),
  features: z.array(z.object({ title: z.string().min(2, 'Add a title'), description: z.string().max(300), icon: z.string().max(40) })),
  specs: z.array(z.object({ label: z.string().min(1, 'Add a label'), value: z.string().max(200) })),
  variants: z.array(
    z.object({
      id: z.string().optional(),
      name: z.string().min(1, 'Name the option'),
      value: z.string().min(1, 'Add a value'),
      priceCents: z.string().optional(),
      stockQty: z.string().refine((value) => Number.isInteger(Number(value)) && Number(value) >= 0, 'Whole numbers only'),
      sku: z.string().optional(),
      isActive: z.boolean(),
    }),
  ),
  faqs: z.array(z.object({ question: z.string().min(3, 'Add a question'), answer: z.string().min(3, 'Add an answer') })),
})
type FormValues = z.infer<typeof schema>

const blank: FormValues = {
  name: '',
  slug: '',
  categoryId: '',
  shortDescription: '',
  description: '',
  price: '',
  compareAtPrice: '',
  sku: '',
  stockQty: '0',
  stockUnlimited: false,
  lowStockAt: '3',
  productType: 'DIGITAL_KEY',
  deliveryType: 'INSTANT_KEY',
  status: 'DRAFT',
  isFeatured: false,
  seoTitle: '',
  seoDescription: '',
  images: [],
  features: [],
  specs: [],
  variants: [],
  faqs: [],
}

export function AdminProductEditorPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [stockKind, setStockKind] = useState('Activation key')
  const [stockInput, setStockInput] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const stockLines = stockInput
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  const categories = useAsync(() => api.get<{ categories: Category[] }>('/admin/categories'), [])
  const existing = useAsync(
    () => (id ? api.get<{ product: ProductDetail }>(`/admin/products/${id}`) : Promise.resolve(null)),
    [id],
  )

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: blank })
  const images = useFieldArray({ control: form.control, name: 'images' })
  const features = useFieldArray({ control: form.control, name: 'features' })
  const specs = useFieldArray({ control: form.control, name: 'specs' })
  const variants = useFieldArray({ control: form.control, name: 'variants' })
  const faqs = useFieldArray({ control: form.control, name: 'faqs' })

  const { errors, isSubmitting } = form.formState

  useEffect(() => {
    const product = existing.data?.product
    if (!product) return
    form.reset({
      name: product.name,
      slug: product.slug,
      categoryId: product.category.id,
      shortDescription: product.shortDescription,
      description: product.description ?? '',
      price: (product.priceCents / 100).toFixed(2),
      compareAtPrice: product.compareAtCents ? (product.compareAtCents / 100).toFixed(2) : '',
      sku: product.sku ?? '',
      stockQty: String(product.stockQty ?? 0),
      stockUnlimited: product.stockUnlimited,
      lowStockAt: String(product.lowStockAt ?? 3),
      productType: product.productType,
      deliveryType: product.deliveryType,
      status: product.status ?? 'DRAFT',
      isFeatured: product.isFeatured,
      seoTitle: product.seoTitle ?? '',
      seoDescription: product.seoDescription ?? '',
      images: product.images.map((image) => ({ url: image.url, alt: image.alt ?? '' })),
      features: (product.features ?? []).map((feature) => ({
        title: feature.title,
        description: feature.description ?? '',
        icon: feature.icon ?? '',
      })),
      specs: (product.specs ?? []).map((spec) => ({ label: spec.label, value: spec.value })),
      variants: product.variants.map((variant) => ({
        id: variant.id,
        name: variant.name,
        value: variant.value,
        priceCents: variant.priceCents ? String(variant.priceCents) : '',
        stockQty: String(variant.stockQty ?? 0),
        sku: variant.sku ?? '',
        isActive: true,
      })),
      faqs: (product.faqs ?? []).map((faq) => ({ question: faq.question, answer: faq.answer })),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing.data])

  const uploadImage = async (file: File) => {
    setUploading(true)
    try {
      const body = new FormData()
      body.append('file', file)
      const data = await api.post<{ url: string }>('/admin/uploads', body)
      images.append({ url: data.url, alt: form.getValues('name') })
      toast.success('Image uploaded')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const submit = form.handleSubmit(async (values) => {
    setServerError('')
    const payload = {
      ...values,
      price: Number(values.price),
      compareAtPrice: values.compareAtPrice ? Number(values.compareAtPrice) : null,
      stockQty: Number(values.stockQty),
      lowStockAt: Number(values.lowStockAt),
      variants: values.variants.map((variant) => ({
        ...variant,
        priceCents: variant.priceCents ? Number(variant.priceCents) : null,
        stockQty: Number(variant.stockQty),
      })),
    }
    try {
      const saved =
        isEdit && id
          ? await api.patch<{ product: { id: string } }>(`/admin/products/${id}`, payload)
          : await api.post<{ product: { id: string } }>('/admin/products', payload)

      if (stockLines.length > 0) {
        const imported = await api.post<{ imported: number }>('/admin/inventory/import', {
          productId: saved.product.id,
          label: stockKind,
          entries: stockLines,
        })
        toast.success(
          `${isEdit ? 'Product saved' : 'Product created'} · ${imported.imported} stock item${imported.imported === 1 ? '' : 's'} added`,
        )
      } else {
        toast.success(isEdit ? 'Product saved' : 'Product created')
      }
      navigate('/admin/products')
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  if (isEdit && existing.loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (isEdit && existing.error) {
    return <p className="text-sm text-brand">{existing.error}</p>
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <Link to="/admin/products" className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Products
      </Link>

      <AdminPageHeader
        title={isEdit ? 'Edit product' : 'New product'}
        description={isEdit ? 'Changes go live immediately for published products.' : 'Draft it first, publish when the details are ready.'}
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => navigate('/admin/products')}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isEdit ? 'Save changes' : 'Create product'}
            </Button>
          </>
        }
      />

      {serverError ? <FormError>{serverError}</FormError> : null}

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr] xl:items-start">
        <div className="space-y-5">
          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Basics</h2>
            <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
              <Field label="Name" htmlFor="p-name" error={errors.name?.message} required className="sm:col-span-2">
                <Input id="p-name" {...form.register('name')} invalid={Boolean(errors.name)} />
              </Field>
              <Field label="Category" htmlFor="p-category" error={errors.categoryId?.message} required>
                <Select
                  value={form.watch('categoryId')}
                  onValueChange={(value) => form.setValue('categoryId', value, { shouldValidate: true })}
                  options={(categories.data?.categories ?? []).map((category) => ({ value: category.id, label: category.name }))}
                  placeholder="Choose a category"
                />
              </Field>
              <Field label="SKU" htmlFor="p-sku" hint="Optional unique stock code.">
                <Input id="p-sku" {...form.register('sku')} />
              </Field>
              <Field label="Slug" htmlFor="p-slug" hint="Leave blank to generate from the name." className="sm:col-span-2">
                <Input id="p-slug" {...form.register('slug')} placeholder="devilclipper-pro" />
              </Field>
              <Field label="Short description" htmlFor="p-short" error={errors.shortDescription?.message} required className="sm:col-span-2">
                <Textarea id="p-short" rows={2} {...form.register('shortDescription')} invalid={Boolean(errors.shortDescription)} />
              </Field>
              <Field label="Full description" htmlFor="p-description" error={errors.description?.message} required className="sm:col-span-2">
                <Textarea id="p-description" rows={7} {...form.register('description')} invalid={Boolean(errors.description)} />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[15px] font-semibold">Images</h2>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void uploadImage(file)
                }}
              />
              <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()} disabled={uploading}>
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                Upload
              </Button>
            </div>
            {errors.images?.message ? <p className="mt-2 text-xs text-destructive">{errors.images.message}</p> : null}
            <ul className="mt-3 space-y-2">
              {images.fields.map((field, index) => (
                <li key={field.id} className="flex items-center gap-3 rounded-lg border border-line p-2">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-surface-alt">
                    {form.watch(`images.${index}.url`) ? (
                      <img src={form.watch(`images.${index}.url`)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ImagePlus className="m-auto h-4 w-4 text-ink-faint" />
                    )}
                  </div>
                  <Input placeholder="https://… or /uploads/…" className="h-9 flex-1" {...form.register(`images.${index}.url`)} />
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => images.remove(index)} aria-label="Remove image">
                    <Trash2 className="h-3.5 w-3.5 text-brand" />
                  </Button>
                </li>
              ))}
            </ul>
            <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => images.append({ url: '', alt: '' })}>
              <Plus className="h-3.5 w-3.5" /> Add image URL
            </Button>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Features</h2>
            <div className="mt-3 space-y-2">
              {features.fields.map((field, index) => (
                <div key={field.id} className="grid gap-2 rounded-lg border border-line p-2.5 sm:grid-cols-[1fr_1.4fr_auto]">
                  <Input placeholder="Title" className="h-9" {...form.register(`features.${index}.title`)} />
                  <Input placeholder="Description" className="h-9" {...form.register(`features.${index}.description`)} />
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => features.remove(index)} aria-label="Remove feature">
                    <Trash2 className="h-3.5 w-3.5 text-brand" />
                  </Button>
                </div>
              ))}
            </div>
            <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => features.append({ title: '', description: '', icon: '' })}>
              <Plus className="h-3.5 w-3.5" /> Add feature
            </Button>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Specifications</h2>
            <div className="mt-3 space-y-2">
              {specs.fields.map((field, index) => (
                <div key={field.id} className="grid gap-2 rounded-lg border border-line p-2.5 sm:grid-cols-[1fr_1.4fr_auto]">
                  <Input placeholder="Label" className="h-9" {...form.register(`specs.${index}.label`)} />
                  <Input placeholder="Value" className="h-9" {...form.register(`specs.${index}.value`)} />
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => specs.remove(index)} aria-label="Remove spec">
                    <Trash2 className="h-3.5 w-3.5 text-brand" />
                  </Button>
                </div>
              ))}
            </div>
            <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => specs.append({ label: '', value: '' })}>
              <Plus className="h-3.5 w-3.5" /> Add specification
            </Button>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Options</h2>
            <div className="mt-3 space-y-2">
              {variants.fields.map((field, index) => (
                <div key={field.id} className="grid gap-2 rounded-lg border border-line p-2.5 sm:grid-cols-[1fr_1fr_100px_90px_auto]">
                  <Input placeholder="Name (Duration)" className="h-9" {...form.register(`variants.${index}.name`)} />
                  <Input placeholder="Value (1 month)" className="h-9" {...form.register(`variants.${index}.value`)} />
                  <Input placeholder="Price ¢" className="h-9" {...form.register(`variants.${index}.priceCents`)} />
                  <Input placeholder="Stock" className="h-9" {...form.register(`variants.${index}.stockQty`)} />
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => variants.remove(index)} aria-label="Remove option">
                    <Trash2 className="h-3.5 w-3.5 text-brand" />
                  </Button>
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => variants.append({ name: '', value: '', priceCents: '', stockQty: '0', sku: '', isActive: true })}
            >
              <Plus className="h-3.5 w-3.5" /> Add option
            </Button>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Product FAQs</h2>
            <div className="mt-3 space-y-2">
              {faqs.fields.map((field, index) => (
                <div key={field.id} className="space-y-2 rounded-lg border border-line p-2.5">
                  <div className="flex gap-2">
                    <Input placeholder="Question" className="h-9" {...form.register(`faqs.${index}.question`)} />
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => faqs.remove(index)} aria-label="Remove FAQ">
                      <Trash2 className="h-3.5 w-3.5 text-brand" />
                    </Button>
                  </div>
                  <Textarea rows={2} placeholder="Answer" {...form.register(`faqs.${index}.answer`)} />
                </div>
              ))}
            </div>
            <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => faqs.append({ question: '', answer: '' })}>
              <Plus className="h-3.5 w-3.5" /> Add FAQ
            </Button>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Pricing & stock</h2>
            <div className="mt-3 space-y-3.5">
              <Field label="Price (INR)" htmlFor="p-price" error={errors.price?.message} required>
                <Input id="p-price" inputMode="decimal" placeholder="29.99" {...form.register('price')} invalid={Boolean(errors.price)} />
              </Field>
              <Field label="Compare at price" htmlFor="p-compare" hint="Shows a strikethrough original price.">
                <Input id="p-compare" inputMode="decimal" placeholder="49.99" {...form.register('compareAtPrice')} />
              </Field>
              <Field label="Stock quantity" htmlFor="p-stock" error={errors.stockQty?.message}>
                <Input id="p-stock" inputMode="numeric" {...form.register('stockQty')} />
              </Field>
              <Field label="Low stock alert at" htmlFor="p-low" error={errors.lowStockAt?.message}>
                <Input id="p-low" inputMode="numeric" {...form.register('lowStockAt')} />
              </Field>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
                <div>
                  <p className="text-[13px] font-medium text-ink">Unlimited stock</p>
                  <p className="text-xs text-ink-faint">Ignore quantity limits for this product.</p>
                </div>
                <Switch checked={form.watch('stockUnlimited')} onCheckedChange={(checked) => form.setValue('stockUnlimited', checked)} />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Type & delivery</h2>
            <div className="mt-3 space-y-3.5">
              <Field label="Product type" htmlFor="p-type">
                <Select value={form.watch('productType')} onValueChange={(value) => { form.setValue('productType', value); const suggested = TYPE_TO_DELIVERY[value]; if (suggested) form.setValue('deliveryType', suggested); }} options={PRODUCT_TYPES} />
              </Field>
              <Field label="Delivery type" htmlFor="p-delivery">
                <Select value={form.watch('deliveryType')} onValueChange={(value) => form.setValue('deliveryType', value)} options={DELIVERY_TYPES} />
              </Field>
              <Field label="Status" htmlFor="p-status">
                <Select
                  value={form.watch('status')}
                  onValueChange={(value) => form.setValue('status', value as FormValues['status'])}
                  options={[
                    { value: 'DRAFT', label: 'Draft' },
                    { value: 'PUBLISHED', label: 'Published' },
                    { value: 'ARCHIVED', label: 'Archived' },
                  ]}
                />
              </Field>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
                <div>
                  <p className="text-[13px] font-medium text-ink">Featured product</p>
                  <p className="text-xs text-ink-faint">Show this product in featured slots.</p>
                </div>
                <Switch checked={form.watch('isFeatured')} onCheckedChange={(checked) => form.setValue('isFeatured', checked)} />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">SEO</h2>
            <div className="mt-3 space-y-3.5">
              <Field label="SEO title" htmlFor="p-seo-title">
                <Input id="p-seo-title" maxLength={160} {...form.register('seoTitle')} />
              </Field>
              <Field label="SEO description" htmlFor="p-seo-desc">
                <Textarea id="p-seo-desc" rows={3} maxLength={320} {...form.register('seoDescription')} />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Stock &amp; delivery items</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Paste one activation key, account or code per line. Items are encrypted and handed out one per order.
            </p>
            <div className="mt-3 space-y-3">
              <Field label="Stock type" htmlFor="p-stock-kind">
                <Select value={stockKind} onValueChange={setStockKind} options={STOCK_TYPES} />
              </Field>
              <Field label="Items (one per line)" htmlFor="p-stock-items">
                <Textarea
                  id="p-stock-items"
                  rows={5}
                  value={stockInput}
                  onChange={(event) => setStockInput(event.target.value)}
                  placeholder={'XXXX-XXXX-XXXX-XXXX\ncustomer@email.com:Password123'}
                  className="text-sm leading-relaxed"
                />
              </Field>
              <p className="text-xs text-ink-faint">
                {stockLines.length > 0
                  ? `${stockLines.length} item${stockLines.length === 1 ? '' : 's'} will be added when you save.`
                  : 'Leave empty to add stock later.'}
              </p>
              <p className="text-xs leading-relaxed text-ink-muted">
                Review, disable or delete every item on the{' '}
                <Link to="/admin/inventory" className="underline underline-offset-2">
                  inventory
                </Link>{' '}
                page.
              </p>
            </div>
          </section>
        </aside>
      </div>

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="outline" onClick={() => navigate('/admin/products')}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {isEdit ? 'Save changes' : 'Create product'}
        </Button>
      </div>
    </form>
  )
}
