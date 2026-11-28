// A shield crest in the player's army colour, with a simple emblem.

import type { Crest as CrestName } from '../game/profile';
import { hexCss } from '../game/profile';

const EMBLEMS: Record<CrestName, JSX.Element> = {
  star: <path d="M32 16l4.7 9.6 10.6 1.5-7.7 7.5 1.8 10.5L32 40.1l-9.4 5 1.8-10.5-7.7-7.5 10.6-1.5z" />,
  tower: <path d="M22 20h4v4h4v-4h4v4h4v-4h4v10l-3 2v14H25V32l-3-2z" />,
  tree: (
    <>
      <path d="M32 14l11 16h-6l8 11H19l8-11h-6z" />
      <rect x="29.5" y="41" width="5" height="7" rx="1" />
    </>
  ),
  sun: (
    <>
      <circle cx="32" cy="32" r="7" />
      <path d="M32 15v6M32 43v6M15 32h6M43 32h6M20 20l4 4M40 40l4 4M44 20l-4 4M24 40l-4 4" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  wave: <path d="M17 28c5-5 10 5 15 0s10-5 15 0M17 38c5-5 10 5 15 0s10-5 15 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />,
};

export function Crest({ crest, color, size = 40 }: { crest: CrestName; color: number; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <path d="M32 4l24 8v18c0 15-10 25-24 30C18 55 8 45 8 30V12z" fill={hexCss(color)} stroke="#2b2233" strokeWidth="3" strokeLinejoin="round" />
      <g fill="#fff">{EMBLEMS[crest]}</g>
    </svg>
  );
}
