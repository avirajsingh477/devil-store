/** Seeds only what a fresh Devil Store install needs: store settings and the
 * owner account. It creates no products, categories, images, orders, reviews,
 * coupons or tickets — the catalogue starts empty and is filled from the admin
 * panel (or `bun run admin:create` for administrators).
 *
 *   bun run db:seed
 *
 * Safe to re-run: settings and the owner are upserted by id/email.
 */
import { prisma } from '../src/db.js'
import { hashPassword } from '../src/lib/crypto.js'

async function main() {
  console.log('▸ Seeding Devil Store settings and owner')

  // ── Settings ────────────────────────────────────────────────
  await prisma.adminSettings.upsert({
    where: { id: 'singleton' },
    create: {
      id: 'singleton',
      storeName: 'DEVIL STORE',
      tagline: 'Your Digital World. Upgraded.',
      announcement: 'Instant delivery · Verified products · Real human support',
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
    },
    update: {},
  })

  // ── Main owner ──────────────────────────────────────────────
  const mainOwnerPassword = 'TempPassword123!'
  const mainOwner = await prisma.user.upsert({
    where: { email: 'dhruv.chaudhary578@gmail.com' },
    create: {
      email: 'dhruv.chaudhary578@gmail.com',
      name: 'Dhruv Chaudhary',
      passwordHash: await hashPassword(mainOwnerPassword),
      role: 'MAIN_OWNER',
      adminScope: 'BOTH',
      emailVerifiedAt: new Date(),
    },
    update: { role: 'MAIN_OWNER', adminScope: 'BOTH' },
  })

  console.log('✔ Settings ready (homepage featured slug unset until a product is published)')
  console.log(`✔ Main owner: ${mainOwner.email}`)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
