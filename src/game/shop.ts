// The shop: things you can buy whenever you like, explained for 11 to 16 year
// olds. Power-ups last a while; the Healer's shelf holds support that makes
// cravings easier, based on NHS tips (something to chew, keep busy, talk).

export interface Boost {
  id: string;
  icon: string;
  name: string;
  /** One short line a pupil can understand. */
  desc: string;
  cost: number;
  /** How long it lasts, in game hours. */
  hours: number;
  tab: 'power' | 'healer';
  /** Extra recovery support (0 to 1), while it lasts. */
  support?: number;
  /** Extra mood, while it lasts. */
  mood?: number;
  /** Farms produce this many times as much. */
  farm?: number;
  /** Extra arrow damage at night. */
  arrows?: number;
}

export const BOOSTS: Boost[] = [
  { id: 'harvest', icon: '🌾', name: 'Harvest helpers', desc: 'Extra hands on the farms. Farms make double coins for a day.', cost: 35, hours: 24, tab: 'power', farm: 2 },
  { id: 'festival', icon: '🎉', name: 'Festival', desc: 'Music and food in the square. Everyone is happier for a day.', cost: 40, hours: 24, tab: 'power', mood: 12 },
  { id: 'watch', icon: '🏹', name: 'Night watch', desc: 'Extra archers on the walls. Arrows hit harder tonight.', cost: 30, hours: 18, tab: 'power', arrows: 1 },
  { id: 'gum', icon: '🍬', name: 'Sugar-free gum', desc: 'Something to chew when a craving hits. Cravings feel softer for a day.', cost: 20, hours: 24, tab: 'healer', support: 0.15 },
  { id: 'football', icon: '⚽', name: 'Football day', desc: 'Everyone plays a match. Busy people think about clouds less.', cost: 30, hours: 24, tab: 'healer', support: 0.15, mood: 6 },
  { id: 'talk', icon: '💬', name: 'Talk it out', desc: 'The healer visits every home to listen, not judge. Cravings softer for 2 days.', cost: 25, hours: 48, tab: 'healer', support: 0.2 },
];

export interface ActiveBoost {
  id: string;
  until: number;
}

export const boostById = (id: string) => BOOSTS.find((b) => b.id === id);

/** Sum one effect over the boosts active at `hour`. */
export function boostTotal(active: ActiveBoost[], hour: number, key: 'support' | 'mood' | 'arrows'): number {
  return active.filter((a) => a.until > hour).reduce((n, a) => n + (boostById(a.id)?.[key] ?? 0), 0);
}
export function farmMultiplier(active: ActiveBoost[], hour: number): number {
  return active.filter((a) => a.until > hour).reduce((n, a) => Math.max(n, boostById(a.id)?.farm ?? 1), 1);
}
