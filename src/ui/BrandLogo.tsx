import { useId } from 'react';
import { useTheme } from '../scene/useTheme';

/**
 * Official Crown & Clash heraldic medallion (crest): beveled double ring,
 * royal shield, glowing arcane star-diamond and crown points. Adapts to the active theme.
 */
export function BrandCrest({ size = 40, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const theme = useTheme();
  const orbital = theme.biome === 'orbital';
  const hi = orbital ? '#e8fbff' : '#fae4ae';
  const mid = orbital ? '#4be0ff' : '#d4a14f';
  const lo = orbital ? '#1f74a8' : '#8c5f24';
  const bg0 = orbital ? '#16283d' : '#242e42';
  const bg1 = orbital ? '#0a1220' : '#111826';
  const core = orbital ? '#9bf6ff' : '#ffe9b2';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`brand-crest ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`g-ring-${id}`} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={hi} />
          <stop offset="52%" stopColor={mid} />
          <stop offset="100%" stopColor={lo} />
        </linearGradient>
        <radialGradient id={`g-bg-${id}`} cx="50%" cy="32%" r="68%">
          <stop offset="0%" stopColor={bg0} />
          <stop offset="100%" stopColor={bg1} />
        </radialGradient>
        <linearGradient id={`g-shield-${id}`} x1="32" y1="16" x2="32" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={orbital ? '#1d3b54' : '#2a364d'} />
          <stop offset="100%" stopColor={orbital ? '#0d1a2c' : '#131b2b'} />
        </linearGradient>
      </defs>
      {/* Outer beveled medallion */}
      <circle cx="32" cy="32" r="30" fill={`url(#g-bg-${id})`} stroke={`url(#g-ring-${id})`} strokeWidth="2.4" />
      <circle cx="32" cy="32" r="25.2" stroke={`url(#g-ring-${id})`} strokeOpacity="0.45" strokeWidth="1" />
      {/* Cardinal subtle ticks */}
      <path d="M32 4.5v3M32 56.5v3M4.5 32h3M56.5 32h3" stroke={mid} strokeOpacity="0.6" strokeWidth="1.2" strokeLinecap="round" />
      {/* Heraldic shield */}
      <path
        d="M32 14.5 L46.5 19.5 V31.5 C46.5 41.2 40 47.4 32 51 C24 47.4 17.5 41.2 17.5 31.5 V19.5 Z"
        fill={`url(#g-shield-${id})`}
        stroke={`url(#g-ring-${id})`}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Inner crown & radiant star */}
      <path
        d="M23.5 28.5 L26 22.5 L30 26.2 L32 20.5 L34 26.2 L38 22.5 L40.5 28.5 Z"
        fill={`url(#g-ring-${id})`}
      />
      <path
        d="M32 30.8 L34.6 36.2 L40 38.8 L34.6 41.4 L32 46.8 L29.4 41.4 L24 38.8 L29.4 36.2 Z"
        fill={core}
        fillOpacity="0.92"
      />
      <circle cx="32" cy="38.8" r="2" fill={bg1} />
    </svg>
  );
}

/**
 * Official stacked Crown & Clash wordmark: sculpted 3-peak crown above CROWN,
 * central ornate &, and CLASH beneath. Matches the approved concept mockup.
 */
export function BrandWordmark({ variant = 'compact', className = '' }: { variant?: 'compact' | 'hero'; className?: string }) {
  const id = useId().replace(/:/g, '');
  const theme = useTheme();
  const orbital = theme.biome === 'orbital';
  const hi = orbital ? '#ecfdff' : '#fae7b6';
  const mid = orbital ? '#54e2ff' : '#d6a553';
  const lo = orbital ? '#2379b0' : '#946628';

  return (
    <svg
      viewBox="0 0 210 92"
      fill="none"
      className={`brand-wordmark brand-wordmark-${variant} ${className}`.trim()}
      role="img"
      aria-label="Crown & Clash"
    >
      <defs>
        <linearGradient id={`wm-${id}`} x1="105" y1="6" x2="105" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={hi} />
          <stop offset="48%" stopColor={mid} />
          <stop offset="100%" stopColor={lo} />
        </linearGradient>
        <filter id={`wm-shadow-${id}`} x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#05080f" floodOpacity="0.72" />
        </filter>
      </defs>
      <g filter={`url(#wm-shadow-${id})`}>
        {/* Royal 3-peak crown perched over CROWN */}
        <path
          d="M84 22.5 L88.5 11.5 L98 18 L105 7.5 L112 18 L121.5 11.5 L126 22.5 Z"
          fill={`url(#wm-${id})`}
        />
        <rect x="85.5" y="23.8" width="39" height="2.4" rx="1.2" fill={`url(#wm-${id})`} />
        <circle cx="105" cy="5.2" r="2.1" fill={hi} />
        <circle cx="88.2" cy="9.4" r="1.5" fill={hi} />
        <circle cx="121.8" cy="9.4" r="1.5" fill={hi} />

        {/* CROWN */}
        <text
          x="105"
          y="50.5"
          textAnchor="middle"
          fill={`url(#wm-${id})`}
          fontFamily="Cinzel, Georgia, serif"
          fontWeight="700"
          fontSize="31"
          letterSpacing="3.4"
        >
          CROWN
        </text>

        {/* Subtle divider + ornate & */}
        <path d="M56 58.5 H93 M117 58.5 H154" stroke={`url(#wm-${id})`} strokeOpacity="0.42" strokeWidth="1" strokeLinecap="round" />
        <text
          x="105"
          y="63"
          textAnchor="middle"
          fill={hi}
          fontFamily="Cinzel, Georgia, serif"
          fontWeight="600"
          fontSize="14"
        >
          &amp;
        </text>

        {/* CLASH */}
        <text
          x="105"
          y="86"
          textAnchor="middle"
          fill={`url(#wm-${id})`}
          fontFamily="Cinzel, Georgia, serif"
          fontWeight="700"
          fontSize="29.5"
          letterSpacing="4.6"
        >
          CLASH
        </text>
      </g>
    </svg>
  );
}
