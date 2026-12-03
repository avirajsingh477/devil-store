import { z } from 'zod'
import { parsePriceToCents } from './lib/money.js'

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(190)
const name = z.string().trim().min(2, 'Please enter your name').max(80)
const password = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/[0-9]/, 'Include at least one number')

// ── Auth ──────────────────────────────────────────────────────
export const registerSchema = z
  .object({
    name,
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(128),
})

export const mfaSchema = z.object({
  challengeToken: z.string().min(20).max(200),
  code: z.string().trim().regex(/^[0-9]{6}$/, 'Enter the 6-digit code'),
})

export const adminInvitationSchema = z.object({
  email,
  name,
  role: z.enum(['SECOND_OWNER', 'CO_OWNER']),
  scope: z.enum(['STORE', 'BOTH']),
  permissions: z.array(z.string().trim().min(3).max(80)).max(40).default([]),
  message: z.string().trim().max(500).optional().or(z.literal('')),
})

export const adminInvitationAcceptSchema = z.object({
  token: z.string().min(20).max(200),
  name: z.string().trim().min(2).max(80).optional(),
  password: z.string().min(10).max(128).optional(),
  confirmPassword: z.string().optional(),
})

export const adminAccessUpdateSchema = z.object({
  role: z.enum(['SECOND_OWNER', 'CO_OWNER']).optional(),
  scope: z.enum(['STORE', 'BOTH']).optional(),
  permissions: z.array(z.string().trim().min(3).max(80)).max(40).optional(),
  confirmEmail: z.string().trim().toLowerCase().email().max(190),
})

export const adminStatusSchema = z.object({
  confirmEmail: z.string().trim().toLowerCase().email().max(190),
})

export const forgotPasswordSchema = z.object({ email })
export const resetPasswordSchema = z
  .object({ token: z.string().min(10).max(200), password, confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })
export const tokenSchema = z.object({ token: z.string().min(10).max(200) })

// ── Account ───────────────────────────────────────────────────
export const profileSchema = z.object({
  name,
  phone: z.string().trim().max(30).optional().or(z.literal('')),
})
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })

// ── Cart ──────────────────────────────────────────────────────
export const cartItemSchema = z.object({
  productId: z.string().min(5).max(40),
  variantId: z.string().min(5).max(40).nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
})
export const cartQuantitySchema = z.object({ quantity: z.coerce.number().int().min(1).max(10) })
export const couponCodeSchema = z.object({ code: z.string().trim().min(2).max(40) })

// ── Checkout ──────────────────────────────────────────────────
export const checkoutSchema = z.object({
  name,
  email,
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  company: z.string().trim().max(120).optional().or(z.literal('')),
  country: z.string().trim().max(80).optional().or(z.literal('')),
  note: z.string().trim().max(1000).optional().or(z.literal('')),
  paymentProvider: z.string().trim().max(40).default('manual'),
  acceptedTerms: z.literal(true, { errorMap: () => ({ message: 'Please accept the terms to continue' }) }),
})

// ── Reviews ───────────────────────────────────────────────────
export const reviewSchema = z.object({
  productId: z.string().min(5).max(40),
  orderId: z.string().min(5).max(40).optional(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().or(z.literal('')),
  body: z.string().trim().min(20, 'Tell us a little more (20 characters minimum)').max(2000),
})

// ── Support ───────────────────────────────────────────────────
export const ticketSchema = z.object({
  name,
  email,
  subject: z.string().trim().min(4).max(140),
  message: z.string().trim().min(20).max(4000),
  orderNumber: z.string().trim().max(40).optional().or(z.literal('')),
})
export const ticketReplySchema = z.object({ body: z.string().trim().min(2).max(4000) })

// ── Admin: catalogue ──────────────────────────────────────────
const moneyInput = z
  .union([z.string(), z.number()])
  .transform((value) => parsePriceToCents(value))
  .refine((value) => Number.isFinite(value) && value >= 0, 'Enter a valid price')

const optionalMoney = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((value) => {
    if (value === null || value === undefined || value === '') return null
    return parsePriceToCents(value)
  })

export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().max(90).optional().or(z.literal('')),
  categoryId: z.string().min(5).max(40),
  shortDescription: z.string().trim().min(10).max(400),
  description: z.string().trim().min(10).max(20000),
  price: moneyInput,
  compareAtPrice: optionalMoney,
  sku: z.string().trim().max(60).optional().or(z.literal('')),
  stockQty: z.coerce.number().int().min(0).max(1000000).default(0),
  stockUnlimited: z.boolean().default(false),
  lowStockAt: z.coerce.number().int().min(0).max(10000).default(3),
  productType: z.enum([
    'DIGITAL_KEY',
    'AUTHORIZED_ACCOUNT',
    'SOFTWARE_LICENSE',
    'DOWNLOADABLE',
    'MANUAL_DELIVERY',
    'SUBSCRIPTION',
    'GIFT_CARD',
    'COURSE',
    'BOOKING',
    'MEMBERSHIP',
    'CREDITS',
    'DIGITAL_SERVICE',
    'PHYSICAL_PRODUCT',
    'PRODUCT_BUNDLE',
  ]),
  deliveryType: z.enum(['INSTANT_KEY', 'ACCOUNT_CREDENTIALS', 'LICENSE_KEY', 'DOWNLOAD_LINK', 'MANUAL', 'GIFT_VOUCHER', 'COUPON', 'DOWNLOADABLE_FILE', 'STATIC_INSTRUCTIONS', 'MANUAL_FULFILLMENT', 'GENERATED_LICENSE', 'WEBHOOK_API', 'MEMBERSHIP_ACCESS', 'CREDITS_DELIVERY', 'PHYSICAL_SHIPPING', 'NO_STOCK']),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  isFeatured: z.boolean().default(false),
  seoTitle: z.string().trim().max(160).optional().or(z.literal('')),
  seoDescription: z.string().trim().max(320).optional().or(z.literal('')),
  features: z
    .array(z.object({ title: z.string().trim().min(2).max(80), description: z.string().trim().max(300), icon: z.string().trim().max(40) }))
    .max(8)
    .default([]),
  specs: z.array(z.object({ label: z.string().trim().min(1).max(60), value: z.string().trim().max(200) })).max(20).default([]),
  images: z
    .array(z.object({ url: z.string().trim().min(1).max(500), alt: z.string().trim().max(160).optional().or(z.literal('')) }))
    .min(1, 'Add at least one image')
    .max(8),
  variants: z
    .array(
      z.object({
        id: z.string().max(40).optional(),
        name: z.string().trim().min(1).max(40),
        value: z.string().trim().min(1).max(60),
        priceCents: z.coerce.number().int().min(0).max(10000000).nullable().optional(),
        stockQty: z.coerce.number().int().min(0).max(1000000).default(0),
        sku: z.string().trim().max(60).optional().or(z.literal('')),
        isActive: z.boolean().default(true),
      }),
    )
    .max(12)
    .default([]),
  faqs: z
    .array(z.object({ question: z.string().trim().min(3).max(200), answer: z.string().trim().min(3).max(2000) }))
    .max(12)
    .default([]),
})

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().max(60).optional().or(z.literal('')),
  description: z.string().trim().max(400).optional().or(z.literal('')),
  imageUrl: z.string().trim().max(500).optional().or(z.literal('')),
  position: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
})

export const faqInputSchema = z.object({
  question: z.string().trim().min(3).max(200),
  answer: z.string().trim().min(3).max(4000),
  productId: z.string().trim().max(40).optional().nullable(),
  position: z.coerce.number().int().min(0).max(999).default(0),
  isPublished: z.boolean().default(true),
})

export const couponInputSchema = z
  .object({
    code: z.string().trim().min(3).max(40),
    description: z.string().trim().max(200).optional().or(z.literal('')),
    type: z.enum(['PERCENT', 'FIXED']),
    value: z.coerce.number().min(0).max(1000000),
    minSubtotalCents: z.coerce.number().int().min(0).max(10000000).default(0),
    maxUses: z.union([z.coerce.number().int().min(0).max(1000000), z.null()]).optional(),
    perCustomerLimit: z.union([z.coerce.number().int().min(0).max(1000000), z.null()]).optional(),
    firstOrderOnly: z.boolean().optional().default(false),
    stackable: z.boolean().optional().default(false),
    allowedProductIds: z.array(z.string().min(3).max(60)).optional(),
    allowedCategoryIds: z.array(z.string().min(3).max(60)).optional(),
    startsAt: z.string().trim().max(40).optional().or(z.literal('')),
    expiresAt: z.string().trim().max(40).optional().or(z.literal('')),
    isActive: z.boolean().default(true),
  })
  .refine((data) => (data.type === 'PERCENT' ? data.value <= 100 : true), {
    message: 'A percentage discount cannot exceed 100',
    path: ['value'],
  })

export const inventoryImportSchema = z.object({
  productId: z.string().min(5).max(40),
  variantId: z.string().max(40).optional().nullable(),
  label: z.string().trim().max(80).optional().or(z.literal('')),
  entries: z
    .array(z.string().max(2000))
    .min(1, 'Add at least one entry')
    .max(500, 'Import at most 500 entries at a time'),
})

export const fulfilSchema = z
  .object({
    payload: z.string().trim().max(4000).optional().or(z.literal('')),
    instructions: z.string().trim().max(4000).optional().or(z.literal('')),
    inventoryItemId: z.string().max(40).optional().or(z.literal('')),
    internalNote: z.string().trim().max(2000).optional().or(z.literal('')),
    sendEmail: z.boolean().default(true),
    downloadLimit: z.union([z.coerce.number().int().min(0).max(1000000), z.null()]).optional(),
    downloadExpiresAt: z.string().trim().max(40).optional().or(z.literal('')),
  })
  .refine((data) => Boolean(data.payload) || Boolean(data.inventoryItemId), {
    message: 'Provide delivery details or pick an inventory item',
    path: ['payload'],
  })

export const settingsSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(160),
  logoUrl: z.string().trim().max(500).nullish(),
  faviconUrl: z.string().trim().max(500).nullish(),
  announcement: z.string().trim().max(300).nullish(),
  announcementEnabled: z.boolean(),
  announcementLink: z.string().trim().max(300).nullish(),
  supportEmail: z.string().trim().email().max(190),
  footerNote: z.string().trim().max(400).nullish(),
  currency: z.string().trim().length(3).toUpperCase(),
  currencySymbol: z.string().trim().max(4),
  guestCheckout: z.boolean(),
  maintenanceMode: z.boolean(),
  socials: z
    .object({
      discord: z.string().trim().max(300).optional().or(z.literal('')),
      x: z.string().trim().max(300).optional().or(z.literal('')),
      instagram: z.string().trim().max(300).optional().or(z.literal('')),
      youtube: z.string().trim().max(300).optional().or(z.literal('')),
    })
    .partial(),
  policies: z
    .object({
      terms: z.string().trim().max(20000).optional(),
      privacy: z.string().trim().max(20000).optional(),
      refunds: z.string().trim().max(20000).optional(),
    })
    .partial(),
  homepage: z
    .object({
      heroEyebrow: z.string().trim().max(80).optional(),
      heroTitle: z.string().trim().max(120).optional(),
      heroDescription: z.string().trim().max(300).optional(),
      featuredProductSlug: z.string().trim().max(90).optional(),
      showBestSellers: z.boolean().optional(),
      showNewArrivals: z.boolean().optional(),
      showReviews: z.boolean().optional(),
      showFaqs: z.boolean().optional(),
    })
    .partial(),
})

export const adminOrderActionSchema = z.object({
  action: z.enum(['mark_paid', 'mark_processing', 'cancel', 'refund', 'complete', 'reopen']),
  note: z.string().trim().max(1000).optional().or(z.literal('')),
})

export const adminCustomerActionSchema = z.object({
  action: z.enum(['suspend', 'activate']),
  reason: z.string().trim().max(300).optional().or(z.literal('')),
})

export const adminReviewActionSchema = z.object({
  action: z.enum(['approve', 'reject', 'delete']),
  note: z.string().trim().max(500).optional().or(z.literal('')),
})

export const adminTicketActionSchema = z.object({
  status: z.enum(['OPEN', 'PENDING', 'CUSTOMER_REPLY', 'RESOLVED', 'CLOSED']),
})
