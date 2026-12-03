import type { JSX } from 'react'
import { cn } from '@/lib/utils'

/**
 * Hand-built SVG still-lifes for the category showcase.
 *
 * Each scene is a single lightweight SVG (no WebGL, no raster assets) drawn
 * with explicit light direction, extruded faces and contact shadows. Gradients,
 * filters and ids are namespaced per artwork so all six can share a page.
 */

export function CategoryArtwork({ index = 0, className }: { index?: number; className?: string }) {
  const Art = ARTWORKS[index % ARTWORKS.length] ?? FallbackArtwork
  return (
    <div className={cn('relative h-full w-full', className)} aria-hidden="true">
      <Art />
    </div>
  )
}

function NitroArtwork() {
  return (
    <svg viewBox="0 0 420 280" className="h-full w-full" focusable="false">
      <defs>
        <radialGradient id="nitro-ambient" cx="50%" cy="40%" r="62%">
          <stop offset="0%" stopColor="#C465FF" stopOpacity="0.32" />
          <stop offset="55%" stopColor="#8B3BE8" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#8B3BE8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nitro-plate" x1="0.12" y1="0" x2="0.88" y2="1">
          <stop offset="0%" stopColor="#6D4FB8" />
          <stop offset="32%" stopColor="#402A75" />
          <stop offset="68%" stopColor="#281A4D" />
          <stop offset="100%" stopColor="#150D2A" />
        </linearGradient>
        <linearGradient id="nitro-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3D9FF" stopOpacity="0.9" />
          <stop offset="38%" stopColor="#A97BE8" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#2A1650" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="nitro-bolt" x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="42%" stopColor="#FFE6FA" />
          <stop offset="74%" stopColor="#FF8FD1" />
          <stop offset="100%" stopColor="#C93C96" />
        </linearGradient>
        <linearGradient id="nitro-shard" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#B98BFF" />
          <stop offset="60%" stopColor="#7B3FD0" />
          <stop offset="100%" stopColor="#3A1A6B" />
        </linearGradient>
        <filter id="nitro-soft" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id="nitro-bolt-shadow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="7" stdDeviation="7" floodColor="#14081F" floodOpacity="0.6" />
        </filter>
      </defs>

      <ellipse cx="210" cy="128" rx="156" ry="112" fill="url(#nitro-ambient)" />
      <ellipse cx="212" cy="240" rx="86" ry="10" fill="#07050C" opacity="0.9" filter="url(#nitro-soft)" />

      <ellipse
        cx="208"
        cy="136"
        rx="134"
        ry="96"
        fill="none"
        stroke="#A56BFF"
        strokeOpacity="0.16"
        strokeWidth="1"
        transform="rotate(-18 208 136)"
      />

      <g transform="rotate(-9 210 134)">
        <rect x="132" y="60" width="160" height="160" rx="46" fill="#120A22" transform="translate(0 10)" />
        <rect
          x="132"
          y="60"
          width="160"
          height="160"
          rx="46"
          fill="url(#nitro-plate)"
          stroke="url(#nitro-rim)"
          strokeWidth="1.4"
        />
        <rect
          x="144"
          y="72"
          width="136"
          height="136"
          rx="36"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.13"
          strokeWidth="1"
        />
        <path
          d="M132 112 C132 82 154 60 182 60 L248 60 C214 76 188 94 168 126 C154 146 144 168 141 194 C135 170 132 140 132 112 Z"
          fill="#FFFFFF"
          opacity="0.055"
        />
        <ellipse
          cx="180"
          cy="88"
          rx="46"
          ry="12"
          fill="#FFFFFF"
          opacity="0.16"
          filter="url(#nitro-soft)"
          transform="rotate(-26 180 88)"
        />
        <path d="M204 84 L166 148 H196 L182 198 L230 130 H200 L218 84 Z" fill="#34103F" opacity="0.55" transform="translate(2.5 5)" />
        <path
          d="M204 84 L166 148 H196 L182 198 L230 130 H200 L218 84 Z"
          fill="url(#nitro-bolt)"
          stroke="#FFFFFF"
          strokeOpacity="0.5"
          strokeWidth="1"
          filter="url(#nitro-bolt-shadow)"
        />
        <path
          d="M150 83 C168 63 196 56 228 62"
          fill="none"
          stroke="#F6E6FF"
          strokeOpacity="0.6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M286 96 L286 178 C286 194 280 204 268 210" fill="none" stroke="#FF9BE0" strokeOpacity="0.18" strokeWidth="1.6" />
      </g>

      <g transform="rotate(-16 340 84)" opacity="0.85">
        <rect x="322" y="66" width="30" height="30" rx="9" fill="url(#nitro-shard)" />
        <rect x="322.5" y="66.5" width="29" height="29" rx="8.5" fill="none" stroke="#FFD9F4" strokeOpacity="0.5" />
      </g>
      <g transform="rotate(24 92 196)" opacity="0.6">
        <rect x="78" y="182" width="22" height="22" rx="6" fill="url(#nitro-shard)" />
        <rect x="78.5" y="182.5" width="21" height="21" rx="5.5" fill="none" stroke="#FFD9F4" strokeOpacity="0.35" />
      </g>

      <circle cx="304" cy="198" r="2.4" fill="#FFC7F0" opacity="0.8" />
      <circle cx="126" cy="122" r="1.8" fill="#E8CBFF" opacity="0.6" />
    </svg>
  )
}

function BoostsArtwork() {
  return (
    <svg viewBox="0 0 420 280" className="h-full w-full" focusable="false">
      <defs>
        <radialGradient id="boost-ambient" cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#9F7BFF" stopOpacity="0.3" />
          <stop offset="55%" stopColor="#6D3FE0" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#6D3FE0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="boost-fl" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EFE6FF" />
          <stop offset="55%" stopColor="#C4AEFF" />
          <stop offset="100%" stopColor="#9E7EF5" />
        </linearGradient>
        <linearGradient id="boost-fr" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C2A8FF" />
          <stop offset="100%" stopColor="#6E4BD6" />
        </linearGradient>
        <linearGradient id="boost-bl" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#7A5BD6" />
          <stop offset="100%" stopColor="#40257F" />
        </linearGradient>
        <linearGradient id="boost-br" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#54359F" />
          <stop offset="100%" stopColor="#221048" />
        </linearGradient>
        <filter id="boost-soft" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <ellipse cx="210" cy="132" rx="158" ry="110" fill="url(#boost-ambient)" />
      <ellipse cx="210" cy="244" rx="94" ry="10" fill="#07060C" opacity="0.85" filter="url(#boost-soft)" />
      <ellipse cx="118" cy="222" rx="46" ry="7" fill="#07060C" opacity="0.6" filter="url(#boost-soft)" />
      <ellipse cx="322" cy="212" rx="40" ry="6" fill="#07060C" opacity="0.6" filter="url(#boost-soft)" />

      {/* Back-left crystal */}
      <g transform="translate(96 140) scale(0.62)" opacity="0.75">
        <path d="M0 -84 L-58 -14 L0 40 Z" fill="url(#boost-fl)" />
        <path d="M0 -84 L58 -14 L0 40 Z" fill="url(#boost-fr)" />
        <path d="M-58 -14 L0 40 L0 114 Z" fill="url(#boost-bl)" />
        <path d="M58 -14 L0 40 L0 114 Z" fill="url(#boost-br)" />
        <path d="M0 -84 L0 40" stroke="#F4ECFF" strokeOpacity="0.45" strokeWidth="1.5" />
      </g>

      {/* Right crystal */}
      <g transform="translate(322 148) rotate(10) scale(0.5)" opacity="0.9">
        <path d="M0 -84 L-58 -14 L0 40 Z" fill="url(#boost-fl)" />
        <path d="M0 -84 L58 -14 L0 40 Z" fill="url(#boost-fr)" />
        <path d="M-58 -14 L0 40 L0 114 Z" fill="url(#boost-bl)" />
        <path d="M58 -14 L0 40 L0 114 Z" fill="url(#boost-br)" />
        <path d="M0 -84 L0 40" stroke="#F4ECFF" strokeOpacity="0.4" strokeWidth="1.5" />
      </g>

      {/* Hero crystal */}
      <g transform="translate(210 116)">
        <path d="M0 -88 L-68 -14 L0 52 Z" fill="url(#boost-fl)" />
        <path d="M0 -88 L68 -14 L0 52 Z" fill="url(#boost-fr)" />
        <path d="M-68 -14 L0 52 L0 126 Z" fill="url(#boost-bl)" />
        <path d="M68 -14 L0 52 L0 126 Z" fill="url(#boost-br)" />

        {/* Inner refraction */}
        <path d="M0 -88 L-26 8 L0 52 Z" fill="#FFFFFF" opacity="0.1" />
        <path d="M0 -88 L0 52 L0 126" stroke="#F6EEFF" strokeOpacity="0.55" strokeWidth="1.6" />
        <path d="M-68 -14 L0 -2 L68 -14" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1.2" />
        <path d="M-44 26 L-14 42" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1.2" />
        <path d="M0 -88 L18 -22 L6 -30 Z" fill="#FFFFFF" opacity="0.4" />
        <path d="M-68 -14 L-46 6" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
      </g>

      <circle cx="86" cy="106" r="2.2" fill="#D9C6FF" opacity="0.7" />
      <circle cx="344" cy="96" r="1.8" fill="#D9C6FF" opacity="0.6" />
      <circle cx="300" cy="226" r="2.6" fill="#B79CFF" opacity="0.5" />
      <path d="M120 76 l7 12 -7 12 -7 -12 Z" fill="#CBB4FF" opacity="0.35" />
    </svg>
  )
}

function DecorationsArtwork() {
  return (
    <svg viewBox="0 0 420 280" className="h-full w-full" focusable="false">
      <defs>
        <radialGradient id="deco-ambient" cx="50%" cy="40%" r="62%">
          <stop offset="0%" stopColor="#F472B6" stopOpacity="0.28" />
          <stop offset="52%" stopColor="#8B5CF6" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="deco-metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDFBFF" />
          <stop offset="22%" stopColor="#C9CBD8" />
          <stop offset="52%" stopColor="#7D7F91" />
          <stop offset="76%" stopColor="#B9A8D8" />
          <stop offset="100%" stopColor="#4A4658" />
        </linearGradient>
        <linearGradient id="deco-holo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.9" />
          <stop offset="42%" stopColor="#F9A8D4" stopOpacity="0.8" />
          <stop offset="72%" stopColor="#C4B5FD" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id="deco-avatar" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#4A4A59" />
          <stop offset="100%" stopColor="#232330" />
        </linearGradient>
        <linearGradient id="deco-inner" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16161E" />
          <stop offset="100%" stopColor="#0A0A0F" />
        </linearGradient>
        <filter id="deco-soft" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <ellipse cx="210" cy="132" rx="158" ry="112" fill="url(#deco-ambient)" />
      <ellipse cx="210" cy="238" rx="88" ry="10" fill="#07060B" opacity="0.85" filter="url(#deco-soft)" />

      {/* Offset holographic rings behind the frame */}
      <g transform="rotate(-16 210 136)" opacity="0.75">
        <ellipse cx="210" cy="136" rx="108" ry="98" fill="none" stroke="url(#deco-holo)" strokeWidth="1.6" opacity="0.5" />
      </g>
      <g transform="rotate(14 210 136)" opacity="0.6">
        <ellipse cx="210" cy="136" rx="96" ry="88" fill="none" stroke="url(#deco-holo)" strokeWidth="1.2" />
      </g>

      {/* Main frame */}
      <circle cx="210" cy="136" r="84" fill="none" stroke="#FFFFFF" strokeOpacity="0.07" strokeWidth="1" />
      <circle cx="210" cy="136" r="76" fill="url(#deco-inner)" stroke="url(#deco-metal)" strokeWidth="8" />
      <circle cx="210" cy="136" r="65" fill="#14141B" stroke="#FFFFFF" strokeOpacity="0.09" strokeWidth="1" />

      {/* Avatar silhouette */}
      <circle cx="210" cy="120" r="19" fill="url(#deco-avatar)" />
      <path d="M181 168 C181 149 194 138 210 138 C226 138 239 149 239 168 L239 174 L181 174 Z" fill="url(#deco-avatar)" />
      <path d="M194 112 C199 104 221 104 226 112" fill="none" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="3" strokeLinecap="round" />

      {/* Rim lights and notch */}
      <path d="M158 92 A70 70 0 0 1 226 61" fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M288 158 A76 76 0 0 1 262 200" fill="none" stroke="url(#deco-holo)" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
      <rect x="202" y="54" width="16" height="9" rx="3" fill="url(#deco-metal)" />
      <circle cx="272" cy="92" r="3" fill="#FBCFE8" opacity="0.8" />

      {/* Floating mini frames */}
      <g transform="rotate(12 340 190)" opacity="0.85">
        <rect x="318" y="168" width="44" height="44" rx="13" fill="#111118" stroke="url(#deco-metal)" strokeWidth="4" />
        <rect x="327" y="177" width="26" height="26" rx="8" fill="none" stroke="url(#deco-holo)" strokeWidth="1.4" />
      </g>
      <g transform="rotate(-18 84 96)" opacity="0.65">
        <rect x="70" y="82" width="30" height="30" rx="9" fill="#111118" stroke="url(#deco-metal)" strokeWidth="3" />
      </g>

      <circle cx="118" cy="222" r="2.2" fill="#F9A8D4" opacity="0.7" />
      <circle cx="314" cy="84" r="1.8" fill="#7DD3FC" opacity="0.6" />
    </svg>
  )
}

function BadgesArtwork() {
  return (
    <svg viewBox="0 0 420 280" className="h-full w-full" focusable="false">
      <defs>
        <radialGradient id="badge-ambient" cx="50%" cy="34%" r="62%">
          <stop offset="0%" stopColor="#F5C451" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#B7791F" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#B7791F" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="badge-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF2C4" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FFF2C4" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="badge-gold" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FFF0BC" />
          <stop offset="28%" stopColor="#F2C866" />
          <stop offset="62%" stopColor="#C08F2E" />
          <stop offset="100%" stopColor="#6E4A10" />
        </linearGradient>
        <linearGradient id="badge-silver" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#F7F9FB" />
          <stop offset="30%" stopColor="#C9CFD6" />
          <stop offset="66%" stopColor="#848D97" />
          <stop offset="100%" stopColor="#454D57" />
        </linearGradient>
        <linearGradient id="badge-gunmetal" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#98A2AE" />
          <stop offset="34%" stopColor="#5A636E" />
          <stop offset="72%" stopColor="#30363E" />
          <stop offset="100%" stopColor="#15181C" />
        </linearGradient>
        <filter id="badge-soft" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      <ellipse cx="210" cy="128" rx="160" ry="112" fill="url(#badge-ambient)" />
      <path d="M138 0 L192 0 L262 244 L214 244 Z" fill="url(#badge-beam)" />
      <path d="M236 0 L268 0 L318 236 L288 236 Z" fill="url(#badge-beam)" opacity="0.7" />
      <ellipse cx="216" cy="238" rx="96" ry="11" fill="#08070A" opacity="0.85" filter="url(#badge-soft)" />
      <ellipse cx="132" cy="212" rx="44" ry="7" fill="#08070A" opacity="0.6" filter="url(#badge-soft)" />
      <ellipse cx="306" cy="206" rx="40" ry="6" fill="#08070A" opacity="0.6" filter="url(#badge-soft)" />

      {/* Silver medal */}
      <g transform="translate(132 158) rotate(-13)">
        <circle r="42" fill="url(#badge-silver)" stroke="#333A42" strokeWidth="1" />
        <circle r="33" fill="none" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.2" />
        <circle r="27" fill="none" stroke="#2F363D" strokeOpacity="0.45" strokeWidth="1" />
        <path d="M-12 1 L-3 10 L14 -10" fill="none" stroke="#F8FAFC" strokeOpacity="0.9" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-32 -16 A38 38 0 0 1 -6 -36" fill="none" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M32 14 A38 38 0 0 1 8 36" fill="none" stroke="#1F252B" strokeOpacity="0.4" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* Gunmetal medal */}
      <g transform="translate(306 166) rotate(11)">
        <circle r="37" fill="url(#badge-gunmetal)" stroke="#101317" strokeWidth="1" />
        <circle r="28" fill="none" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1" />
        <path d="M0 -16 L13 0 L0 16 L-13 0 Z" fill="#0F1216" opacity="0.55" transform="translate(0 1.5)" />
        <path d="M0 -16 L13 0 L0 16 L-13 0 Z" fill="#AEB9C6" opacity="0.7" />
        <path d="M-27 -12 A31 31 0 0 1 -5 -31" fill="none" stroke="#FFFFFF" strokeOpacity="0.42" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Gold medal, front */}
      <g transform="translate(214 120) rotate(-4)">
        <circle r="58" fill="url(#badge-gold)" stroke="#5C4212" strokeWidth="1" />
        <circle r="47" fill="none" stroke="#FFF3C9" strokeOpacity="0.55" strokeWidth="1.5" />
        <circle r="39" fill="none" stroke="#7A5A18" strokeOpacity="0.55" strokeWidth="1" />
        <path d="M0 -17 L4.6 -5.6 17 -5.2 7.2 3.2 10.6 15.2 0 8 -10.6 15.2 -7.2 3.2 -17 -5.2 -4.6 -5.6 Z" fill="#6B4C13" opacity="0.45" transform="translate(0 2)" />
        <path d="M0 -17 L4.6 -5.6 17 -5.2 7.2 3.2 10.6 15.2 0 8 -10.6 15.2 -7.2 3.2 -17 -5.2 -4.6 -5.6 Z" fill="#FFF4CC" />
        <path d="M-42 -22 A50 50 0 0 1 2 -52" fill="none" stroke="#FFFDF2" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" />
        <path d="M42 24 A50 50 0 0 1 -4 52" fill="none" stroke="#5A3E0C" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      </g>

      <circle cx="86" cy="94" r="2.2" fill="#FFE7A3" opacity="0.7" />
      <circle cx="338" cy="92" r="1.8" fill="#FFE7A3" opacity="0.55" />
    </svg>
  )
}

function GiftArtwork() {
  return (
    <svg viewBox="0 0 420 280" className="h-full w-full" focusable="false">
      <defs>
        <radialGradient id="gift-ambient" cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#FF3B3B" stopOpacity="0.26" />
          <stop offset="55%" stopColor="#B3121C" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#B3121C" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gift-top" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#3A3A41" />
          <stop offset="100%" stopColor="#202024" />
        </linearGradient>
        <linearGradient id="gift-right" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1C1C21" />
          <stop offset="100%" stopColor="#0B0B0E" />
        </linearGradient>
        <linearGradient id="gift-left" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#141418" />
          <stop offset="100%" stopColor="#070709" />
        </linearGradient>
        <linearGradient id="gift-ribbon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF7A7A" />
          <stop offset="28%" stopColor="#F02633" />
          <stop offset="70%" stopColor="#B00D18" />
          <stop offset="100%" stopColor="#6E050C" />
        </linearGradient>
        <linearGradient id="gift-ribbon-dark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E63B45" />
          <stop offset="50%" stopColor="#A50D17" />
          <stop offset="100%" stopColor="#5C0409" />
        </linearGradient>
        <filter id="gift-soft" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id="gift-bow-shadow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#120306" floodOpacity="0.6" />
        </filter>
      </defs>

      <ellipse cx="222" cy="126" rx="160" ry="110" fill="url(#gift-ambient)" />
      <ellipse cx="228" cy="240" rx="100" ry="12" fill="#07060A" opacity="0.9" filter="url(#gift-soft)" />

      {/* Floating gift marks */}
      <g opacity="0.45" stroke="#FF6B6B" fill="none" strokeWidth="1.4">
        <rect x="320" y="62" width="28" height="28" rx="6" transform="rotate(-12 334 76)" />
        <path d="M320 76 h28 M334 62 v28" transform="rotate(-12 334 76)" strokeOpacity="0.7" />
        <path d="M352 74 c4 -6 12 -3 9 4 c-2 5 -9 6 -9 6" />
        <rect x="82" y="84" width="22" height="22" rx="5" transform="rotate(14 93 95)" strokeOpacity="0.7" />
        <path d="M82 95 h22 M93 84 v22" transform="rotate(14 93 95)" strokeOpacity="0.5" />
      </g>
      <path d="M356 178 l6 10 -6 10 -6 -10 Z" fill="#FF6B6B" opacity="0.25" />
      <circle cx="74" cy="192" r="2" fill="#FFB4B4" opacity="0.7" />

      {/* Box faces */}
      <polygon points="204,150 312,130 312,214 204,234" fill="url(#gift-right)" />
      <polygon points="144,122 204,150 204,234 144,204" fill="url(#gift-left)" />
      <polygon points="204,150 312,130 252,102 144,122" fill="url(#gift-top)" />

      {/* Face edge highlights */}
      <path d="M204 150 L144 122" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1" />
      <path d="M204 150 L252 102" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1" />
      <path d="M204 150 L204 234" stroke="#FFFFFF" strokeOpacity="0.07" strokeWidth="1" />

      {/* Ribbon across the lid and down the front */}
      <polygon points="170,131 188,139 288,119 270,111" fill="url(#gift-ribbon)" />
      <polygon points="232,144 256,140 256,220 232,224" fill="url(#gift-ribbon)" opacity="0.92" />
      <polygon points="232,144 240,142.5 240,222 232,224" fill="#FF8A8A" opacity="0.35" />
      <polygon points="188,139 194,141 194,232 188,230" fill="#FFFFFF" opacity="0.08" />

      {/* Bow */}
      <g filter="url(#gift-bow-shadow)">
        <path
          d="M226 112 C202 102 186 84 194 72 C202 60 220 76 226 104 Z"
          fill="url(#gift-ribbon)"
        />
        <path
          d="M230 112 C252 100 266 80 258 70 C250 60 234 78 230 104 Z"
          fill="url(#gift-ribbon-dark)"
        />
        <path d="M198 78 C200 70 208 74 212 84" fill="none" stroke="#FFB0B0" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
        <path d="M222 116 C214 132 208 144 204 156" fill="none" stroke="url(#gift-ribbon)" strokeWidth="9" strokeLinecap="round" />
        <path d="M236 116 C244 132 250 144 254 154" fill="none" stroke="url(#gift-ribbon-dark)" strokeWidth="9" strokeLinecap="round" />
        <circle cx="228" cy="112" r="8" fill="url(#gift-ribbon)" stroke="#FF9C9C" strokeOpacity="0.4" strokeWidth="1" />
      </g>
    </svg>
  )
}

function SteamArtwork() {
  return (
    <svg viewBox="0 0 420 280" className="h-full w-full" focusable="false">
      <defs>
        <radialGradient id="steam-ambient" cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#4C9EE8" stopOpacity="0.24" />
          <stop offset="55%" stopColor="#1E4E7A" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#1E4E7A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="steam-outer" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#3E6E96" />
          <stop offset="32%" stopColor="#22405B" />
          <stop offset="70%" stopColor="#0F2133" />
          <stop offset="100%" stopColor="#071019" />
        </linearGradient>
        <radialGradient id="steam-disc" cx="42%" cy="34%" r="70%">
          <stop offset="0%" stopColor="#16324A" />
          <stop offset="70%" stopColor="#0B1826" />
          <stop offset="100%" stopColor="#060D15" />
        </radialGradient>
        <linearGradient id="steam-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6E9CC2" />
          <stop offset="38%" stopColor="#487298" />
          <stop offset="100%" stopColor="#1B3247" />
        </linearGradient>
        <linearGradient id="steam-cap" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#8FB6D6" />
          <stop offset="50%" stopColor="#4F7A9F" />
          <stop offset="100%" stopColor="#1F3A50" />
        </linearGradient>
        <linearGradient id="steam-rod" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5E89AD" />
          <stop offset="55%" stopColor="#35587B" />
          <stop offset="100%" stopColor="#16293A" />
        </linearGradient>
        <linearGradient id="steam-wheel" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#7FA8C8" />
          <stop offset="45%" stopColor="#416A8E" />
          <stop offset="100%" stopColor="#112333" />
        </linearGradient>
        <filter id="steam-soft" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      <ellipse cx="208" cy="132" rx="160" ry="112" fill="url(#steam-ambient)" />
      <ellipse cx="210" cy="240" rx="92" ry="10" fill="#05080C" opacity="0.9" filter="url(#steam-soft)" />

      <circle cx="208" cy="136" r="92" fill="url(#steam-outer)" stroke="#3E6F9C" strokeOpacity="0.4" strokeWidth="1.2" />
      <circle cx="208" cy="136" r="80" fill="#0A1521" stroke="#2E5A80" strokeOpacity="0.45" strokeWidth="1" />
      <circle cx="208" cy="136" r="71" fill="url(#steam-disc)" />

      {/* Machined rings */}
      <circle cx="208" cy="136" r="60" fill="none" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1" />
      <path d="M148 168 C140 124 168 90 212 86" fill="none" stroke="#8CC4EA" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
      <path d="M266 96 A80 80 0 0 1 286 148" fill="none" stroke="#8CC4EA" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />

      {/* Piston + rod + crank */}
      <rect x="181" y="94" width="38" height="62" rx="9" fill="url(#steam-steel)" stroke="#08121C" strokeWidth="1" />
      <rect x="185" y="100" width="8" height="44" rx="4" fill="#FFFFFF" opacity="0.1" />
      <circle cx="200" cy="104" r="17" fill="url(#steam-cap)" stroke="#08121C" strokeWidth="1.2" />
      <circle cx="200" cy="104" r="7" fill="#0B1520" />
      <rect x="204" y="128" width="62" height="14" rx="7" fill="url(#steam-rod)" transform="rotate(27 204 135)" />
      <circle cx="252" cy="174" r="32" fill="url(#steam-wheel)" stroke="#08111A" strokeWidth="2" />
      <circle cx="252" cy="174" r="14" fill="#0A1520" stroke="#5D8CB2" strokeOpacity="0.4" strokeWidth="1" />
      <circle cx="252" cy="174" r="4.5" fill="#5D8CB2" opacity="0.8" />
      <path d="M232 154 A32 32 0 0 1 264 146" fill="none" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="2.4" strokeLinecap="round" />

      {/* Rim light */}
      <path d="M136 106 A92 92 0 0 1 208 44" fill="none" stroke="#BFE2FA" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />

      {/* Gaming marks */}
      <path d="M330 92 l20 11 -20 11 Z" fill="#3E6F9C" opacity="0.5" />
      <path d="M86 180 l15 8 -15 8 Z" fill="#3E6F9C" opacity="0.35" />
      <g opacity="0.35" stroke="#7FB6DD" strokeWidth="1.2" strokeLinecap="round">
        <path d="M92 108 h10 M97 103 v10" />
        <path d="M318 196 h8 M322 192 v8" />
      </g>
      <circle cx="338" cy="146" r="1.8" fill="#9CCBF0" opacity="0.6" />
    </svg>
  )
}

function FallbackArtwork() {
  return (
    <svg viewBox="0 0 420 280" className="h-full w-full" focusable="false">
      <defs>
        <radialGradient id="fallback-ambient" cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#FF2020" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FF2020" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fallback-plate" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#33333B" />
          <stop offset="100%" stopColor="#141419" />
        </linearGradient>
        <filter id="fallback-soft" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <ellipse cx="210" cy="130" rx="150" ry="104" fill="url(#fallback-ambient)" />
      <ellipse cx="210" cy="236" rx="80" ry="9" fill="#050505" opacity="0.85" filter="url(#fallback-soft)" />
      <g transform="translate(210 128)">
        <path d="M0 -74 L64 -37 L64 37 L0 74 L-64 37 L-64 -37 Z" fill="#101014" transform="translate(0 8)" />
        <path d="M0 -74 L64 -37 L64 37 L0 74 L-64 37 L-64 -37 Z" fill="url(#fallback-plate)" stroke="#FFFFFF" strokeOpacity="0.14" />
        <path d="M0 -56 L48 -28 L48 28 L0 56 L-48 28 L-48 -28 Z" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" />
        <circle cx="0" cy="0" r="9" fill="#FF2020" opacity="0.8" />
        <circle cx="0" cy="0" r="18" fill="none" stroke="#FF2020" strokeOpacity="0.3" />
      </g>
    </svg>
  )
}

const ARTWORKS: (() => JSX.Element)[] = [
  NitroArtwork,
  BoostsArtwork,
  DecorationsArtwork,
  BadgesArtwork,
  GiftArtwork,
  SteamArtwork,
]
