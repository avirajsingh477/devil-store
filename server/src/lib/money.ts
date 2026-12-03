/**
 * All monetary values in Devil Store are integer minor units (cents).
 * Nothing in the codebase performs floating point money arithmetic.
 */

export function formatCents(cents: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100)
}

export function discountPercent(priceCents: number, compareAtCents?: number | null): number {
  if (!compareAtCents || compareAtCents <= priceCents) return 0
  return Math.round(((compareAtCents - priceCents) / compareAtCents) * 100)
}

export function lineTotal(unitPriceCents: number, quantity: number): number {
  return unitPriceCents * quantity
}

export type CouponLike = {
  type: 'PERCENT' | 'FIXED'
  value: number
  minSubtotalCents: number
}

/** Never returns more than the subtotal, never a negative discount. */
export function couponDiscount(coupon: CouponLike, subtotalCents: number): number {
  if (subtotalCents < coupon.minSubtotalCents) return 0
  const raw =
    coupon.type === 'PERCENT'
      ? Math.round((subtotalCents * Math.min(Math.max(coupon.value, 0), 100)) / 100)
      : Math.max(coupon.value, 0)
  return Math.min(raw, subtotalCents)
}

export function parsePriceToCents(input: string | number): number {
  if (typeof input === 'number') return Math.round(input * 100)
  const normalized = input.replace(/[^0-9.,-]/g, '').replace(',', '.')
  const value = Number.parseFloat(normalized)
  if (Number.isNaN(value)) return 0
  return Math.round(value * 100)
}
