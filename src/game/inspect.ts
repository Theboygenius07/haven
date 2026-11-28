// "Spot the illegal vape": crates seized from the Cloud Legion are checked
// against the real UK rules for vapes (Tobacco and Related Products
// Regulations 2016): nicotine at most 20 mg/ml, a tank of at most 2 ml, and
// a nicotine warning on the pack. Skill practised: judging a product when
// the information about it may be incomplete or untrue.

export interface Crate {
  flavour: string;
  nicotine: number; // mg/ml
  tank: number; // ml
  warning: boolean;
  /** What the box claims, which may not be true. */
  claim?: string;
}

export const RULES = [
  { id: 'nicotine', text: 'Nicotine: 20 mg/ml or less' },
  { id: 'tank', text: 'Tank: 2 ml or less' },
  { id: 'warning', text: 'Nicotine warning on the pack' },
] as const;

export const WARNING_TEXT = 'This product contains nicotine which is a highly addictive substance.';

const CRATES: Crate[] = [
  { flavour: 'Mango Ice', nicotine: 50, tank: 2, warning: true },
  { flavour: 'Bubblegum', nicotine: 20, tank: 2, warning: true },
  { flavour: 'Blue Razz', nicotine: 20, tank: 10, warning: true },
  { flavour: 'Cotton Candy', nicotine: 20, tank: 2, warning: false, claim: '0% nicotine!' },
  { flavour: 'Watermelon', nicotine: 35, tank: 15, warning: false },
  { flavour: 'Strawberry', nicotine: 20, tank: 2, warning: true },
];

export const crateAt = (i: number): Crate => CRATES[i % CRATES.length];

/** Which rules a crate breaks. Empty means it's legal to sell to adults. */
export function broken(c: Crate): string[] {
  const out: string[] = [];
  if (c.nicotine > 20) out.push(`${c.nicotine} mg/ml is more nicotine than the law allows (20).`);
  if (c.tank > 2) out.push(`A ${c.tank} ml tank is bigger than the law allows (2 ml).`);
  if (!c.warning) out.push('There is no nicotine warning on the pack.');
  return out;
}
