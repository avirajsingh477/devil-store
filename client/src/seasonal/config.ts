/**
 * TEMPORARY Christmas & Winter theme configuration.
 *
 * Everything seasonal reads from this one object. Set `enabled` to false (or
 * delete `client/src/seasonal` and the few imports listed in its README) to
 * return the storefront to its default appearance — no theme, content, product
 * or checkout code is overwritten by the seasonal layer.
 */
export const SEASONAL_THEME = {
  enabled: true,

  snow: {
    enabled: true,
    desktopParticles: 64,
    tabletParticles: 40,
    mobileParticles: 20,
  },

  lights: {
    enabled: true,
    count: 26,
  },

  santaHat: {
    enabled: true,
  },

  hero: {
    enabled: true,
  },

  footer: {
    enabled: true,
  },

  announcement: {
    enabled: true,
    /** Edit or clear this line to change the seasonal announcement. */
    message: 'Devil Store is entering the Winter Season.',
  },

  products: {
    enabled: true,
    /** Only every Nth product card receives a seasonal mark. */
    everyNth: 4,
    labels: ['Winter Sale', 'Festive Offer', 'Holiday Special', 'Limited Winter Offer'],
  },

  buttons: {
    enabled: true,
  },
} as const

export type SeasonalTheme = typeof SEASONAL_THEME

export function seasonalIsOn(): boolean {
  return SEASONAL_THEME.enabled
}

function hashId(id: string): number {
  let hash = 0
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0
  }
  return hash
}

/** Deterministic so a card keeps the same seasonal treatment between renders. */
export function isSeasonalProduct(id: string): boolean {
  if (!SEASONAL_THEME.enabled || !SEASONAL_THEME.products.enabled) return false
  return hashId(id) % SEASONAL_THEME.products.everyNth === 0
}

export function seasonalProductLabel(id: string): string {
  const labels = SEASONAL_THEME.products.labels
  // Higher bits of the same hash: the low two bits already chose which cards
  // are picks, so they cannot also choose the label.
  return labels[(hashId(id) >>> 3) % labels.length]
}
