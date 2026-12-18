import { SCENES, type SceneId } from '../scene/themes';
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = (size = 18): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
});

export function IconSwords({ size = 18, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M14.5 17.5L3 6V3h3l11.5 11.5" />
      <path d="M13 19l6-6" />
      <path d="M16 16l4 4" />
      <path d="M19 21l2-2" />
      <path d="M14.5 6.5L18 3h3v3l-3.5 3.5" />
      <path d="M5 14l4 4" />
      <path d="M7 17l-3 3" />
      <path d="M3 19l2 2" />
    </svg>
  );
}

export function IconCpu({ size = 18, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" fillOpacity=".12" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
      <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
    </svg>
  );
}

export function IconShield({ size = 18, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M12 3l7 3v5.5c0 4.6-3 7.8-7 9.5-4-1.7-7-4.9-7-9.5V6l7-3z" fill="currentColor" fillOpacity=".14" />
      <path d="M12 7v10M8.5 10.5h7" />
    </svg>
  );
}

export function IconTarget({ size = 18, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function IconCrown({ size = 18, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M3 17l2-9 4.5 4L12 5l2.5 7L19 8l2 9H3z" fill="currentColor" fillOpacity=".15" />
      <path d="M4 20h16" />
    </svg>
  );
}

export function IconPortal({ size = 18, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <ellipse cx="12" cy="12" rx="8.5" ry="5" transform="rotate(-24 12 12)" />
      <ellipse cx="12" cy="12" rx="4.2" ry="2.4" transform="rotate(-24 12 12)" fill="currentColor" fillOpacity=".22" />
      <path d="M18.5 4.5l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconClock({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 1.8M9.5 2.5h5M12 2.5V5" />
    </svg>
  );
}

export function IconCastle({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M4 20V8h3v3h3V8h4v3h3V8h3v12H4z" fill="currentColor" fillOpacity=".14" />
      <path d="M10 20v-4a2 2 0 0 1 4 0v4" />
    </svg>
  );
}

export function IconOrbit({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <circle cx="12" cy="12" r="4.2" fill="currentColor" fillOpacity=".18" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-28 12 12)" />
    </svg>
  );
}

export function IconFlame({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M12 3c2.8 3.2 5.5 5.8 5.5 9.6A5.5 5.5 0 0 1 6.5 12.6c0-1.9.8-3.5 1.9-5 .2 1.5 1.1 2.4 2.1 2.4-.4-2.4.1-4.8 1.5-7z" fill="currentColor" fillOpacity=".2" />
    </svg>
  );
}

export function IconColumns({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M3 7l9-4 9 4H3z" fill="currentColor" fillOpacity=".14" />
      <path d="M5 10v7M9.7 10v7M14.3 10v7M19 10v7M3 20h18" />
    </svg>
  );
}

export function IconUndo({ size = 17, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

export function IconReset({ size = 17, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export function IconFlag({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M5 21V4" />
      <path d="M5 4h11l-2.2 4.5L16 13H5" fill="currentColor" fillOpacity=".14" />
    </svg>
  );
}

export function IconHandshake({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M7 11l3-3a2.5 2.5 0 0 1 3.5 0L17 11.5" />
      <path d="M3 12l4-4 5 5 5-5 4 4" />
      <path d="M8.5 15.5l2 2a2 2 0 0 0 3 0l2-2" />
    </svg>
  );
}

export function IconPlay({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <polygon points="7 4 19 12 7 20 7 4" fill="currentColor" fillOpacity=".2" />
    </svg>
  );
}

export function IconLightbulb({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M9 18h6M10 21h4" />
      <path d="M9 14.5C7.2 13.4 6 11.5 6 9.3a6 6 0 1 1 12 0c0 2.2-1.2 4.1-3 5.2-.5.4-.8 1-.8 1.5H9.8c0-.5-.3-1.1-.8-1.5z" fill="currentColor" fillOpacity=".16" />
    </svg>
  );
}

export function IconMenu({ size = 17, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M4 6.5h16M4 12h16M4 17.5h16" />
    </svg>
  );
}

export function IconClose({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function IconCheck({ size = 15, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function IconBack({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

export function IconSkip({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <polygon points="5 5 14 12 5 19 5 5" fill="currentColor" fillOpacity=".2" />
      <path d="M18 5v14" />
    </svg>
  );
}

export function IconFirst({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M6 5v14" />
      <polygon points="18 5 9 12 18 19 18 5" fill="currentColor" fillOpacity=".2" />
    </svg>
  );
}

export function IconPrev({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <polygon points="16 5 7 12 16 19 16 5" fill="currentColor" fillOpacity=".2" />
    </svg>
  );
}

export function IconNext({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <polygon points="8 5 17 12 8 19 8 5" fill="currentColor" fillOpacity=".2" />
    </svg>
  );
}

export function IconLast({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <polygon points="6 5 15 12 6 19 6 5" fill="currentColor" fillOpacity=".2" />
      <path d="M18 5v14" />
    </svg>
  );
}

export function IconHome({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5z" fill="currentColor" fillOpacity=".14" />
      <path d="M9.5 20.5V14h5v6.5" />
    </svg>
  );
}

export function IconZoomIn({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M12 6v12M6 12h12" />
    </svg>
  );
}

export function IconZoomOut({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M6 12h12" />
    </svg>
  );
}

export function IconHelp({ size = 15, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.1-2.3 3.7" />
      <circle cx="12" cy="17.2" r=".7" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconInfo({ size = 15, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <circle cx="12" cy="8" r=".7" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconUser({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <circle cx="12" cy="8.5" r="3.5" fill="currentColor" fillOpacity=".14" />
      <path d="M5 19.5a7 7 0 0 1 14 0" />
    </svg>
  );
}

export function IconBolt({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <polygon points="13 2 4 14 11.5 14 10.5 22 20 10 12.5 10 13 2" fill="currentColor" fillOpacity=".18" />
    </svg>
  );
}

export function IconTrophy({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M6 4h12v5a6 6 0 0 1-12 0V4z" fill="currentColor" fillOpacity=".16" />
      <path d="M12 15v5M8 20h8" />
    </svg>
  );
}

export function IconChart({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M4 20h16" />
      <rect x="6" y="12" width="3" height="8" rx="1" fill="currentColor" fillOpacity=".18" />
      <rect x="11" y="7" width="3" height="13" rx="1" fill="currentColor" fillOpacity=".22" />
      <rect x="16" y="4" width="3" height="16" rx="1" fill="currentColor" fillOpacity=".28" />
    </svg>
  );
}

export function IconChevronRight({ size = 15, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export function SceneIcon({ id: scene, size = 15 }: { id: SceneId; size?: number }) {
  const id = SCENES[scene].biome;
  if (id === 'orbital') return <IconOrbit size={size} />;
  if (id === 'cripta') return <IconFlame size={size} />;
  if (id === 'santuario') return <IconColumns size={size} />;
  if (id === 'nexo') return <IconBolt size={size} />;
  return <IconCastle size={size} />;
}

export function IconSettings({ size = 18, ...p }: IconProps) {
  return <svg {...base(size)} {...p}>
    <path d="M4 5h8m4 0h4M4 12h3m4 0h9M4 19h9m4 0h3"/>
    <circle cx="14" cy="5" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="19" r="2"/>
  </svg>;
}
