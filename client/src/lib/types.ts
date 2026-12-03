export type Role = 'CUSTOMER' | 'MAIN_OWNER' | 'SECOND_OWNER' | 'CO_OWNER'

export type User = {
  id: string
  name: string
  email: string
  role: Role
  phone?: string | null
  emailVerified?: boolean
  createdAt?: string
  isAdmin?: boolean
  isOwner?: boolean
  isMainOwner?: boolean
  adminScope?: 'STORE' | 'BOTH' | null
  permissions?: string[]
}

export type StoreSettings = {
  storeName: string
  tagline: string
  logoUrl: string | null
  faviconUrl: string | null
  announcement: string | null
  announcementEnabled: boolean
  announcementLink: string | null
  supportEmail: string
  footerNote: string | null
  currency: string
  currencySymbol: string
  socials: { discord?: string; x?: string; instagram?: string; youtube?: string }
  policies: { terms?: string; privacy?: string; refunds?: string }
  guestCheckout: boolean
  maintenanceMode: boolean
  homepage: {
    heroEyebrow?: string
    heroTitle?: string
    heroDescription?: string
    featuredProductSlug?: string
    showBestSellers?: boolean
    showNewArrivals?: boolean
    showReviews?: boolean
    showFaqs?: boolean
  }
}

export type ProductType =
  | 'DIGITAL_KEY'
  | 'AUTHORIZED_ACCOUNT'
  | 'SOFTWARE_LICENSE'
  | 'DOWNLOADABLE'
  | 'MANUAL_DELIVERY'
  | 'SUBSCRIPTION'
  | 'GIFT_CARD'
  | 'COURSE'
  | 'BOOKING'
  | 'MEMBERSHIP'
  | 'CREDITS'
  | 'DIGITAL_SERVICE'
  | 'PHYSICAL_PRODUCT'
  | 'PRODUCT_BUNDLE'
export type DeliveryType = 'INSTANT_KEY' | 'ACCOUNT_CREDENTIALS' | 'LICENSE_KEY' | 'DOWNLOAD_LINK' | 'MANUAL' | 'GIFT_VOUCHER' | 'COUPON' | 'DOWNLOADABLE_FILE' | 'STATIC_INSTRUCTIONS' | 'MANUAL_FULFILLMENT' | 'GENERATED_LICENSE' | 'WEBHOOK_API' | 'MEMBERSHIP_ACCESS' | 'CREDITS_DELIVERY' | 'PHYSICAL_SHIPPING' | 'NO_STOCK'


export type StockLevel = 'in_stock' | 'low_stock' | 'out_of_stock'

export type ProductImage = { id: string; url: string; alt: string | null }

export type ProductVariant = {
  id: string
  name: string
  value: string
  priceCents: number
  inStock: boolean
  /** Admin-only fields */
  stockQty?: number
  sku?: string | null
  isActive?: boolean
}

export type Product = {
  id: string
  slug: string
  name: string
  sku: string | null
  shortDescription: string
  priceCents: number
  compareAtCents: number | null
  discountPercent: number | null
  currency: string
  productType: ProductType
  deliveryType: DeliveryType
  deliveryLabel: string
  stock: { inStock: boolean; level: StockLevel }
  stockUnlimited: boolean
  isFeatured: boolean
  rating: { average: number; count: number }
  salesCount: number
  category: { id: string; name: string; slug: string }
  images: ProductImage[]
  variants: ProductVariant[]
  publishedAt: string | null
  createdAt: string
  /** Admin-only fields */
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  lowStockAt?: number
  stockQty?: number
  availableStock?: number
  inventoryAvailable?: number
  usesInventory?: boolean
  reviewCount?: number
  seoTitle?: string | null
  seoDescription?: string | null
  categoryId?: string
  updatedAt?: string
  description?: string
}

export type Feature = { title: string; description: string; icon: string }
export type Spec = { label: string; value: string }

export type ProductDetail = Product & {
  description: string
  features: Feature[]
  specs: Spec[]
  faqs: { id: string; question: string; answer: string }[]
  seo: { title: string; description: string }
}

export type Category = {
  id: string
  name: string
  slug: string
  description: string | null
  imageUrl?: string | null
  productCount: number
}

export type Review = {
  id: string
  rating: number
  title: string | null
  body: string
  status?: 'PENDING' | 'APPROVED' | 'REJECTED'
  authorName: string
  isVerified?: boolean
  isDemo?: boolean
  adminNote?: string | null
  createdAt: string
  product?: { name: string; slug: string; image?: string | null }
}

export type ReviewSummary = {
  count: number
  average: number
  distribution: { rating: number; count: number }[]
}

export type CartLine = {
  id: string
  productId: string
  slug: string
  name: string
  image: string | null
  variantId: string | null
  variantLabel: string | null
  quantity: number
  unitPriceCents: number
  compareAtCents: number | null
  totalCents: number
  maxQuantity: number
  inStock: boolean
  stockLevel: StockLevel
  deliveryType: DeliveryType
  issue: string | null
}

export type CartCoupon = {
  code: string
  valid: boolean
  discountCents: number
  message?: string | null
}

export type CartQuote = {
  id: string
  items: CartLine[]
  subtotalCents: number
  discountCents: number
  totalCents: number
  currency: string
  coupon: CartCoupon | null
  itemCount: number
  hasIssues: boolean
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'AWAITING_MANUAL_FULFILMENT'
  | 'FULFILLED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUNDED'

export type PaymentStatus = 'UNPAID' | 'AUTHORIZED' | 'PAID' | 'REFUNDED' | 'FAILED'

export type OrderDelivery = {
  payload: string | null
  instructions: string | null
  fileName: string | null
  fileId: string | null
  deliveredAt: string
} | null

export type OrderItem = {
  id: string
  productId: string | null
  productSlug: string
  name: string
  image: string | null
  variantLabel: string | null
  quantity: number
  unitPriceCents: number
  totalCents: number
  deliveryType: DeliveryType
  fulfilled: boolean
  deliveredAt: string | null
  delivery: OrderDelivery
}

export type Order = {
  id: string
  orderNumber: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  email: string
  customerName: string
  phone: string | null
  company: string | null
  country: string | null
  subtotalCents: number
  discountCents: number
  totalCents: number
  currency: string
  couponCode: string | null
  paymentProvider: string
  paymentReference: string | null
  customerNote: string | null
  isGuest: boolean
  isDemo: boolean
  createdAt: string
  paidAt: string | null
  fulfilledAt: string | null
  completedAt: string | null
  items: OrderItem[]
  payment: { provider: string; status: PaymentStatus; amountCents: number; createdAt: string } | null
  timeline: { label: string; at: string | null }[]
  /** Admin-only */
  internalNote?: string | null
  adminNote?: string | null
}

export type Pagination = { page: number; perPage: number; total: number; pages: number }

export type FamGatewayConfig = {
  enabled: boolean
  environment: 'TEST' | 'PRODUCTION'
  endpoint: string
  configured: boolean
  apiKeyHint: string | null
  inrPerUnit: number
  webhookUrl: string
  updatedAt: string | null
  docsUrl: string
  notes: string[]
}

export type FamTransaction = {
  id: string
  gatewayOrderId: string
  transactionId: string | null
  utr: string | null
  orderId: string | null
  orderNumber: string
  amountCents: number
  currency: string
  amountInrPaise: number
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' | 'CANCELLED' | string
  gatewayStatus: string | null
  customerRef: string | null
  createdAt: string
  paidAt: string | null
}

export type SupportTicket = {
  id: string
  ticketNumber: string
  subject: string
  status: 'OPEN' | 'PENDING' | 'CUSTOMER_REPLY' | 'RESOLVED' | 'CLOSED'
  priority: 'LOW' | 'NORMAL' | 'HIGH'
  createdAt: string
  updatedAt?: string
  messageCount?: number
  orderNumber?: string | null
  lastMessage?: { body: string; createdAt: string; authorRole: string } | null
  messages?: {
    id: string
    body: string
    authorName: string
    authorRole: 'CUSTOMER' | 'ADMIN' | 'SYSTEM'
    createdAt: string
  }[]
}

export type AuditEntry = {
  id: string
  action: string
  entityType: string
  entityId: string | null
  metadata: unknown
  actor: { name: string; email: string | null }
  ip: string | null
  createdAt: string
}

export type Coupon = {
  id: string
  code: string
  description: string | null
  type: 'PERCENT' | 'FIXED'
  value: number
  minSubtotalCents: number
  maxUses: number | null
  usedCount: number
  expiresAt: string | null
  isActive: boolean
  createdAt?: string
}

export type Faq = {
  id: string
  question: string
  answer: string
  productId?: string | null
  position: number
  isPublished: boolean
}

export type CustomerRow = {
  id: string
  name: string
  email: string
  phone: string | null
  status: 'ACTIVE' | 'SUSPENDED'
  suspendedReason: string | null
  emailVerified: boolean
  createdAt: string
  orderCount: number
  totalSpentCents: number
  lastOrderAt: string | null
  isDemo?: boolean
}
