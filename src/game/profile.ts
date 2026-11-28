// The player's own kingdom: a ruler name, an army colour and a crest.
// Kept on this device only. Pupils are nudged to use a nickname.

export interface Profile {
  name: string;
  /** Army colour, as a hex number. */
  color: number;
  crest: Crest;
}

export type Crest = 'star' | 'tower' | 'tree' | 'sun' | 'wave';
export const CRESTS: Crest[] = ['star', 'tower', 'tree', 'sun', 'wave'];

/** Army colours. VYBE's pink is left out on purpose. */
export const COLOURS: { name: string; hex: number }[] = [
  { name: 'Red', hex: 0xc8443a },
  { name: 'Blue', hex: 0x2f6fd8 },
  { name: 'Green', hex: 0x3f9b4f },
  { name: 'Purple', hex: 0x7a52c7 },
  { name: 'Orange', hex: 0xe0862b },
];

export const DEFAULT_PROFILE: Profile = { name: 'Ruler', color: 0x2f6fd8, crest: 'star' };

/** Keep names short and plain: letters, numbers, spaces and a few marks. */
export function cleanName(raw: string): string {
  const name = raw.replace(/[^\p{L}\p{N} '\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  return name || DEFAULT_PROFILE.name;
}

export const hexCss = (hex: number) => `#${hex.toString(16).padStart(6, '0')}`;
