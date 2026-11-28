// Haven's icon set: simple 2px line glyphs on one 24px grid, drawn in the
// current text colour so they pick up whatever palette colour sits around them.
// The game data uses emoji; the maps at the bottom swap them for these icons.

import type { ReactNode } from 'react';

const fill = { fill: 'currentColor', stroke: 'none' } as const;

const PATHS = {
  // controls
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  play: <path d="M8 5.8v12.4a.6.6 0 00.9.5l9.6-6.2a.6.6 0 000-1L8.9 5.3a.6.6 0 00-.9.5z" {...fill} />,
  pause: (
    <>
      <rect x="6.5" y="5.5" width="3.8" height="13" rx="1" {...fill} />
      <rect x="13.7" y="5.5" width="3.8" height="13" rx="1" {...fill} />
    </>
  ),
  speaker: (
    <>
      <path d="M4.5 9.5h3l4.5-3.8v12.6l-4.5-3.8h-3z" {...fill} />
      <path d="M15.5 9.2a4 4 0 010 5.6M18.2 6.6a7.6 7.6 0 010 10.8" />
    </>
  ),
  speak: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M3 20a6 6 0 0112 0M16.5 6.5a4 4 0 010 5M19 4a7.5 7.5 0 010 10" />
    </>
  ),
  note: (
    <>
      <path d="M9.5 17V6.5l9-2V15" />
      <circle cx="7.5" cy="17" r="2.5" {...fill} />
      <circle cx="16.5" cy="15" r="2.5" {...fill} />
    </>
  ),
  noteOff: (
    <>
      <path d="M9.5 17V6.5l9-2V15" opacity=".4" />
      <circle cx="7.5" cy="17" r="2.5" {...fill} opacity=".4" />
      <circle cx="16.5" cy="15" r="2.5" {...fill} opacity=".4" />
      <path d="M4.5 4.5l15 15" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  ban: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M6 6l12 12" />
    </>
  ),
  question: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.4a2.5 2.5 0 114 2.1c-1 .7-1.6 1.2-1.6 2.5" />
      <circle cx="12" cy="17" r=".6" {...fill} />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6" />
      <circle cx="12" cy="16.6" r=".6" {...fill} />
    </>
  ),
  arrowDown: <path d="M9 3.5h6v8h4.5L12 20.5 4.5 11.5H9z" />,
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z" {...fill} />,

  // the kingdom
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  moon: <path d="M19.5 14.5A7.5 7.5 0 019.5 4.5a7.5 7.5 0 1010 10z" />,
  hammer: (
    <>
      <path d="M13.5 4.5l6 6-2.5 2.5-6-6z" />
      <path d="M12 9L4.2 16.8a1.6 1.6 0 002.3 2.3L14.3 11.3" />
    </>
  ),
  bag: (
    <>
      <path d="M5 8.5h14l-1.2 11a1 1 0 01-1 .9H7.2a1 1 0 01-1-.9z" />
      <path d="M9 8.5V7a3 3 0 016 0v1.5" />
    </>
  ),
  chart: <path d="M4 20h16M6.5 20v-6M11 20V9M15.5 20v-8M20 20V5" />,
  scroll: (
    <>
      <path d="M7 4h10.5A1.5 1.5 0 0119 5.5V18a2 2 0 01-2 2H7" />
      <path d="M7 4a2 2 0 00-2 2v1.5h4V6a2 2 0 00-2-2zM7 20a2 2 0 002-2v-1.5H5V18a2 2 0 002 2zM11.5 9h4M11.5 12.5h4" />
    </>
  ),
  crown: <path d="M4 8.5l4 3.5 4-6 4 6 4-3.5-1.5 10h-13z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  fence: <path d="M5 20V8l2-3 2 3v12M15 20V8l2-3 2 3v12M3 11h18M3 16.5h18" />,
  tower: <path d="M7 20.5V10h10v10.5M5.5 10V5h2.5v2h2.5V5h3v2H16V5h2.5v5M4 20.5h16M10.5 20.5v-4a1.5 1.5 0 013 0v4" />,
  gate: <path d="M4 20.5v-10a8 8 0 0116 0v10M3 20.5h18M9 20.5v-8M15 20.5v-8M12 20.5V9.5" />,
  door: (
    <>
      <path d="M6 20.5V4h11v16.5M4 20.5h16" />
      <circle cx="14" cy="12.5" r=".8" {...fill} />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c3 3.3 3 13.7 0 17M12 3.5c-3 3.3-3 13.7 0 17" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5 5" />
    </>
  ),
  speech: <path d="M4.5 5h15a1 1 0 011 1v9a1 1 0 01-1 1H10l-4.5 4v-4h-1a1 1 0 01-1-1V6a1 1 0 011-1z" />,
  gift: (
    <>
      <rect x="4" y="10" width="16" height="10" rx="1" />
      <path d="M3 7h18v3H3zM12 7v13M12 7C10.5 3.5 6.5 3.8 7.5 7M12 7c1.5-3.5 5.5-3.2 4.5 0" />
    </>
  ),
  trophy: <path d="M8 4h8v5.5a4 4 0 01-8 0zM8 6H5.5a3 3 0 003 4.5M16 6h2.5a3 3 0 01-3 4.5M12 13.5v4M8.5 20h7M10 17.5h4" />,
  broom: <path d="M15 3.5l-3.5 8M7 11.5h9l2 9H5z" />,
  loop: <path d="M5 12a7 7 0 0112-4.9M19 12a7 7 0 01-12 4.9M17.5 3.5v4h-4M6.5 20.5v-4h4" />,
  hourglass: <path d="M7 3.5h10M7 20.5h10M8 3.5c0 5 8 4.5 8 8.5s-8 3.5-8 8.5M16 3.5c0 5-8 4.5-8 8.5s8 3.5 8 8.5" />,
  bed: (
    <>
      <path d="M3 6v13.5M21 19.5v-6a2 2 0 00-2-2h-8.5V15M3 15h18" />
      <circle cx="6.8" cy="12.3" r="1.8" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20.5a7.5 7.5 0 0115 0" />
    </>
  ),
  medic: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0112 7.3a4.2 4.2 0 017.5 2.5C19.5 15.4 12 20 12 20z" />,
  bolt: <path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" />,
  cloud: <path d="M7 18.5h10a4 4 0 00.3-8 5.5 5.5 0 00-10.6-1.2A4.4 4.4 0 007 18.5z" />,
  mood3: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8 13.5a4.5 4.5 0 008 0" />
      <circle cx="9" cy="9.8" r=".9" {...fill} />
      <circle cx="15" cy="9.8" r=".9" {...fill} />
    </>
  ),
  mood2: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.8 14.5a4 4 0 006.4 0" />
      <circle cx="9" cy="9.8" r=".9" {...fill} />
      <circle cx="15" cy="9.8" r=".9" {...fill} />
    </>
  ),
  mood1: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.8 15h6.4" />
      <circle cx="9" cy="9.8" r=".9" {...fill} />
      <circle cx="15" cy="9.8" r=".9" {...fill} />
    </>
  ),
  mood0: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.8 16a4 4 0 016.4 0" />
      <circle cx="9" cy="9.8" r=".9" {...fill} />
      <circle cx="15" cy="9.8" r=".9" {...fill} />
    </>
  ),

  // army and the Cloud Legion
  sword: <path d="M19.5 4.5L9 15M19.5 4.5h-4M19.5 4.5v4M6 12l6 6M8 16l-4 4" />,
  spear: (
    <>
      <path d="M4 20L16 8" />
      <path d="M14 5.5L20 4l-1.5 6z" />
    </>
  ),
  bow: (
    <>
      <path d="M5.5 3.5c8 1 14 7 15 15" />
      <path d="M5.5 3.5l15 15M4 14L14 4M14 4h-3.5M14 4v3.5" />
    </>
  ),
  horseshoe: <path d="M6.5 19.5V11a5.5 5.5 0 0111 0v8.5M4.5 19.5h4M15.5 19.5h4M9 9.5h.01M15 9.5h.01" />,
  shield: <path d="M12 3.5l7 2.8v5c0 4.6-3 8-7 9.7-4-1.7-7-5.1-7-9.7v-5z" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" {...fill} />
    </>
  ),
  candy: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M8.5 10L4 7v10l4.5-3M15.5 10L20 7v10l-4.5-3" />
    </>
  ),
  lollipop: (
    <>
      <circle cx="12" cy="9" r="5.5" />
      <path d="M12 14.5v6.5M12 9a2 2 0 112 2" />
    </>
  ),
  wind: <path d="M3 9h11a3 3 0 10-3-3M3 13h15a3 3 0 11-3 3M3 17h6" />,

  // power-ups
  wheat: <path d="M12 21V8.5M12 8.5C9.5 8.5 8.5 6 8.5 4c2.5 0 3.5 2 3.5 4.5zm0 0c2.5 0 3.5-2.5 3.5-4.5-2.5 0-3.5 2-3.5 4.5zM12 14c-2.5 0-3.5-2-3.5-4 2.5 0 3.5 1.5 3.5 4zm0 0c2.5 0 3.5-2 3.5-4-2.5 0-3.5 1.5-3.5 4z" />,
  flag: <path d="M5.5 21V4M5.5 4.5h12l-2.5 4 2.5 4h-12" />,
  ball: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8.3l3 2.2-1.1 3.5h-3.8L9 10.5zM12 3.5v4.8M20.3 10l-5.3.5M17 19l-3.1-5M7 19l3.1-5M3.7 10l5.3.5" />
    </>
  ),
  scales: <path d="M12 4v16M8 20h8M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5zM2.5 13a2.5 2.5 0 005 0M16.5 13a2.5 2.5 0 005 0" />,
  flask: <path d="M9.5 3.5h5M10.5 3.5v5.5L5 18.5a1.4 1.4 0 001.2 2h11.6a1.4 1.4 0 001.2-2L13.5 9V3.5M7.5 14.5h9" />,
  tag: (
    <>
      <path d="M3.5 12.2V4.5a1 1 0 011-1h7.7l8.3 8.3a1 1 0 010 1.4l-7.6 7.6a1 1 0 01-1.4 0z" />
      <circle cx="8" cy="8" r="1.3" />
    </>
  ),
  letter: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="M4 6.5l8 6 8-6" />
    </>
  ),
  people: (
    <>
      <circle cx="8.5" cy="8.5" r="3" />
      <circle cx="16" cy="9.5" r="2.5" />
      <path d="M3 19.5a5.5 5.5 0 0111 0M14 14.3a4.5 4.5 0 016.5 4.2" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={`icon ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

/** Icons for things the game data names with emoji. */
export const TROOP_ICON: Record<string, IconName> = { spear: 'spear', archer: 'bow', rider: 'horseshoe', tower: 'tower' };
export const ENEMY_ICON: Record<string, IconName> = { sampler: 'candy', flavour: 'lollipop', bard: 'note', cannon: 'wind' };
export const BOOST_ICON: Record<string, IconName> = { harvest: 'wheat', festival: 'flag', watch: 'bow', gum: 'candy', football: 'ball', talk: 'speech' };
export const SOURCE_ICON: Record<string, IconName> = { alchemist: 'flask', label: 'tag', coast: 'compass', prices: 'scroll' };
export const ANGLE_ICON: Record<string, IconName> = { body: 'heart', mind: 'bolt', money: 'bag', friends: 'people', town: 'globe' };
export const moodIcon = (m: number): IconName => (m > 65 ? 'mood3' : m > 50 ? 'mood2' : m > 35 ? 'mood1' : 'mood0');

/** Content emoji (signs, vape facts) to icons. Anything not listed falls back to a dot. */
export const EMOJI_ICON: Record<string, IconName> = {
  '😄': 'mood3',
  '🔁': 'loop',
  '😠': 'mood0',
  '💰': 'bag',
  '🔄': 'loop',
  '⚠️': 'alert',
  '🍬': 'candy',
  '⚖️': 'scales',
  '🚫': 'ban',
};
export function EmojiIcon({ emoji, size = 22 }: { emoji: string; size?: number }) {
  const name = EMOJI_ICON[emoji];
  return name ? <Icon name={name} size={size} /> : <span className="dot" aria-hidden />;
}

/** "In real life" marker used on every real-world note. */
export function Real() {
  return <Icon name="globe" size={18} className="real-icon" />;
}
