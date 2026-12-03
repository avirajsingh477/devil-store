import { cn } from '@/lib/utils'

/** The uploaded Devil Store logo. Black matte background blends into dark surfaces. */
export const BRAND_LOGO_SRC = '/brand/devil-store-logo-black.png'

export function BrandLogo({
  className,
  alt = 'Devil Store',
}: {
  className?: string
  alt?: string
}) {
  return (
    <img
      src={BRAND_LOGO_SRC}
      alt={alt}
      draggable={false}
      width={2048}
      height={2048}
      className={cn('block select-none object-contain mix-blend-screen', className)}
    />
  )
}
