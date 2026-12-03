# Christmas & Winter seasonal layer

Temporary seasonal decoration for the Devil Store storefront. It never changes
the store's content, products, cart, checkout, cursor system or layout.

## Disable everything

Set `enabled: false` in `config.ts`. Every seasonal component returns `null`, the
`seasonal-theme` class is not added, and the storefront renders exactly as before.
The existing announcement text, navbar, footer and product cards return unchanged.

Individual features can be disabled in the same file:

| Key | Effect |
| --- | --- |
| `snow` | Global canvas snowfall |
| `lights` | Bulb strand on the navbar |
| `santaHat` | Hat on the logo marks and loader |
| `hero` | Winter scenery in the homepage hero |
| `footer` | Footer snow and ornament |
| `announcement` | Seasonal announcement bar (message editable) |
| `products` | Seasonal card marks and labels |
| `buttons` | CTA glow |

## Remove completely

1. Delete `client/src/seasonal/`.
2. Remove the `<SeasonalTheme />` mount from `components/layout/StoreLayout.tsx`.
3. Remove `<ChristmasLights />` from `Navbar.tsx`, `<FooterWinter />` and the
   `SantaHat` from `Footer.tsx`, the `seasonal-*` helpers from
   `AnnouncementBar.tsx`, `ProductCard.tsx` and `WinterHeroDecor` from `Home.tsx`.
4. Replace `<SeasonalLoader />` in `App.tsx` with the original spinner fallback.

## Files

- `Snowfall.tsx` — one canvas, density scaled by viewport, paused when hidden,
  skipped for reduced motion.
- `ChristmasLights.tsx` — bulb strand rendered inside the sticky header.
- `SantaHat.tsx` — SVG hat drawn over (never inside) the logo artwork.
- `WinterHeroDecor.tsx` / `FooterWinter.tsx` — painted scenery layers.
- `SeasonalLoader.tsx` — Suspense fallback with the hat and a spinner.
- `seasonal.css` — keyframes scoped under `.seasonal-theme`.
