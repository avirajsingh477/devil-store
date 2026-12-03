import { env } from '../env.js'
import { prisma } from '../db.js'

export type StoreSettings = {
  id: string
  storeName: string
  tagline: string
  logoUrl?: string | null
  faviconUrl?: string | null
  announcement: string
  announcementLink?: string | null
  announcementEnabled: boolean
  supportEmail: string
  socials: { discord: string; x: string; instagram: string; youtube: string }
  policies: { terms: string; privacy: string; refunds: string }
  footerNote: string
  currency: string
  currencySymbol: string
  guestCheckout: boolean
  maintenanceMode: boolean
  homepage: {
    heroEyebrow: string
    heroTitle: string
    heroDescription: string
    featuredProductSlug: string
    showBestSellers: boolean
    showNewArrivals: boolean
    showReviews: boolean
    showFaqs: boolean
  }
  storeOpen?: boolean
  updatedAt?: Date
}

const DEFAULTS: Omit<StoreSettings, 'id' | 'updatedAt'> = {
  storeName: 'DEVIL STORE',
  tagline: 'Your Digital World. Upgraded.',
  logoUrl: null,
  faviconUrl: null,
  announcement: 'Instant digital delivery on every order · Free support with real humans',
  announcementLink: null,
  announcementEnabled: true,
  supportEmail: 'support@devilstore.example',
  socials: {
    discord: 'https://discord.gg/devilstore',
    x: 'https://x.com/devilstore',
    instagram: 'https://instagram.com/devilstore',
    youtube: 'https://youtube.com/@devilstore',
  },
  policies: {
    terms:
      'By purchasing from Devil Store you agree to use every product lawfully and within the terms of its publisher or provider. Digital products are delivered electronically and are non-transferable.',
    privacy:
      'We collect only the information needed to process orders: your name, email address, order details and the delivery data you provide. We never sell customer data and we never store card numbers.',
    refunds:
      'Because digital products are delivered instantly and cannot be returned, refunds are considered case by case. If a key or license does not work, contact support within 14 days and we will replace it or refund you.',
  },
  footerNote: 'Independent digital retailer. All product names and logos belong to their respective owners.',
  currency: 'INR',
  currencySymbol: '₹',
  guestCheckout: true,
  maintenanceMode: false,
  homepage: {
    heroEyebrow: 'Premium digital marketplace',
    heroTitle: 'Your Digital World. Upgraded.',
    heroDescription:
      'Discover premium digital products, gaming essentials and powerful software — all in one place.',
    featuredProductSlug: '',
    showBestSellers: true,
    showNewArrivals: true,
    showReviews: true,
    showFaqs: true,
  },
}

export async function getSettings(): Promise<StoreSettings> {
  const row = await prisma.adminSettings.findUnique({ where: { id: 'singleton' } })
  if (!row) {
    return { id: 'singleton', ...DEFAULTS, storeOpen: env.storeOpen, updatedAt: new Date() }
  }
  return {
    id: 'singleton',
    storeName: row.storeName || DEFAULTS.storeName,
    tagline: row.tagline ?? DEFAULTS.tagline,
    logoUrl: row.logoUrl,
    faviconUrl: row.faviconUrl,
    announcement: row.announcement ?? DEFAULTS.announcement,
    announcementLink: row.announcementLink,
    announcementEnabled: row.announcementEnabled,
    supportEmail: row.supportEmail || DEFAULTS.supportEmail,
    socials: { ...DEFAULTS.socials, ...((row.socials as object | null) ?? {}) },
    policies: { ...DEFAULTS.policies, ...((row.policies as object | null) ?? {}) },
    footerNote: row.footerNote ?? DEFAULTS.footerNote,
    currency: row.currency || DEFAULTS.currency,
    currencySymbol: row.currencySymbol || DEFAULTS.currencySymbol,
    guestCheckout: row.guestCheckout,
    maintenanceMode: row.maintenanceMode,
    homepage: { ...DEFAULTS.homepage, ...((row.homepage as object | null) ?? {}) },
    storeOpen: env.storeOpen,
    updatedAt: row.updatedAt,
  }
}

export function defaultSettings() {
  return { ...DEFAULTS, storeOpen: env.storeOpen }
}
