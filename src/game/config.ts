// Static game data: what can be built, where, and the numbers that tune the game.
// Everything a designer might want to tweak lives here, not in the logic.

export type Kind =
  | 'castle'
  | 'farm'
  | 'house'
  | 'market'
  | 'tower'
  | 'barracks'
  | 'healer'
  | 'field'
  | 'well'
  | 'stall';

export interface KindInfo {
  name: string;
  icon: string;
  /** Cost to build (index 0) and to reach each next level. */
  cost: number[];
  /** Coins produced per second at level 1, before mood is applied. */
  rate: number;
  /** Most coins the building can hold before you collect. */
  cap: number;
  blurb: string;
}

export const KINDS: Record<Kind, KindInfo> = {
  castle: { name: 'Castle', icon: '🏰', cost: [0, 60, 160], rate: 0, cap: 0, blurb: 'Your home. Level it up to grow the kingdom.' },
  farm: { name: 'Farm', icon: '🌾', cost: [0, 40], rate: 1.2, cap: 30, blurb: 'Grows food to sell. Tap the coins to collect.' },
  house: { name: 'House', icon: '🏠', cost: [15], rate: 0.25, cap: 15, blurb: 'A home for 3 more people. More people, more coins.' },
  market: { name: 'Market', icon: '🛒', cost: [30, 70], rate: 2, cap: 50, blurb: 'Where your people buy and sell. Makes the most coins.' },
  tower: { name: 'Watchtower', icon: '🏹', cost: [40], rate: 0, cap: 0, blurb: 'Archers on top shoot at VYBE peddlers at night.' },
  barracks: { name: 'Barracks', icon: '🛡️', cost: [35, 60], rate: 0, cap: 0, blurb: 'Spear guards who hold the gate at night.' },
  healer: { name: "Healer's House", icon: '💚', cost: [50, 60, 90], rate: 0, cap: 0, blurb: 'Where unwell or hooked people get help. Cravings feel softer.' },
  field: { name: 'Games Field', icon: '⚽', cost: [35], rate: 0, cap: 0, blurb: 'Somewhere fun to go. Busy people crave less.' },
  well: { name: 'Cloud Well', icon: '☁️', cost: [0], rate: 0, cap: 0, blurb: "VYBE's gift." },
  stall: { name: 'VYBE Stall', icon: '☁️', cost: [0], rate: 0, cap: 0, blurb: 'VYBE set up shop anyway.' },
};

export interface Plot {
  id: string;
  kind: Kind;
  x: number;
  z: number;
  /** Facing, in radians. */
  rot?: number;
  /** Which palisade ring has to be built before this plot can be used (Kingdom mode). */
  ring?: number;
}

/** Map units are metres. The island is a circle of radius ~15 centred on 0,0. */
export const PLOTS: Plot[] = [
  { id: 'castle', kind: 'castle', x: 0, z: -6.5 },
  { id: 'farm1', kind: 'farm', x: -7.5, z: -1.5 },
  { id: 'farm2', kind: 'farm', x: -8, z: 3 },
  { id: 'house1', kind: 'house', x: -3.6, z: -2.6, rot: Math.PI / 2 },
  { id: 'house2', kind: 'house', x: 3.6, z: -2.6, rot: -Math.PI / 2 },
  { id: 'house3', kind: 'house', x: -3.8, z: 2.8, rot: Math.PI / 2 },
  { id: 'house4', kind: 'house', x: 3.8, z: 2.8, rot: -Math.PI / 2 },
  { id: 'market', kind: 'market', x: 7.5, z: 0 },
  { id: 'tower1', kind: 'tower', x: -2.6, z: 10.4 },
  { id: 'tower2', kind: 'tower', x: 2.6, z: 10.4 },
  { id: 'barracks', kind: 'barracks', x: -5.8, z: 8.2 },
  { id: 'healer', kind: 'healer', x: -8.6, z: -5.2 },
  { id: 'field', kind: 'field', x: 6.2, z: -7.5 },
  { id: 'square', kind: 'well', x: 0, z: 0.4 },
  { id: 'stall', kind: 'stall', x: 6.6, z: 3.2 },
  // Land you can claim in Kingdom mode by moving the palisade out.
  { id: 'farm3', kind: 'farm', x: -12.4, z: -2, ring: 2 },
  { id: 'house5', kind: 'house', x: -9.2, z: -9.4, ring: 2, rot: Math.PI / 4 },
  { id: 'house6', kind: 'house', x: 9.4, z: -9.2, ring: 2, rot: -Math.PI / 4 },
  { id: 'market2', kind: 'market', x: 12.2, z: 4, ring: 2 },
  { id: 'house7', kind: 'house', x: -10.4, z: 7.6, ring: 2, rot: Math.PI / 3 },
  { id: 'tower3', kind: 'tower', x: -2.6, z: 14.4, ring: 2 },
  { id: 'tower4', kind: 'tower', x: 2.6, z: 14.4, ring: 2 },
  // A bigger kingdom can field a bigger army: each new ring has room for another barracks.
  { id: 'barracks2', kind: 'barracks', x: 9.2, z: 10.2, ring: 2 },
  { id: 'farm4', kind: 'farm', x: 15.6, z: -4, ring: 3 },
  { id: 'house8', kind: 'house', x: -14.6, z: -8.6, ring: 3, rot: Math.PI / 3 },
  { id: 'house9', kind: 'house', x: 0, z: -15.6, ring: 3 },
  { id: 'field2', kind: 'field', x: -15, z: 4.4, ring: 3 },
  { id: 'tower5', kind: 'tower', x: -2.6, z: 18.4, ring: 3 },
  { id: 'tower6', kind: 'tower', x: 2.6, z: 18.4, ring: 3 },
  { id: 'barracks3', kind: 'barracks', x: -12.6, z: 12, ring: 3 },
];

/** The palisade rings. Kingdom mode can move the wall out to claim more land. */
export const WALLS = [
  { r: 12.4, cost: 0 },
  { r: 16.4, cost: 120 },
  { r: 20.4, cost: 260 },
];
/** Where the gate stands for a given wall level (1, 2 or 3). */
export const gateZ = (wall: number) => WALLS[Math.max(0, Math.min(WALLS.length, wall) - 1)].r;

export const plotById = (id: string): Plot => {
  const p = PLOTS.find((q) => q.id === id);
  if (!p) throw new Error(`Unknown plot ${id}`);
  return p;
};

/** The road peddlers walk at night: from the far border, through the gate, to the square. */
export const ROAD: [number, number][] = [
  [0, 34],
  [0, 22],
  [0, 12],
  [0, 3.4],
  [0, 1.6],
];

export const TUNE = {
  startCoins: 40,
  /** Buildings make coins this many times faster while you set up, before VYBE arrives. */
  buildRush: 1.8,
  startCitizens: 3,
  citizensPerHouse: 3,
  /** Real seconds per game hour once the clock is running. */
  hourSeconds: 1.25,
  /** The clock starts at this hour on day 1. */
  startHour: 9,
  /** Restock requests arrive at this hour each day. */
  restockHour: 8,
  /** Game ends at the start of this day if nothing else ends it. */
  lastDay: 10,
  nightStart: 20,
  nightEnd: 5,

  // Dependence (see dependence.ts for how these are used)
  dosesPerRestock: 4,
  freeDays: 2,
  standingOrderAfter: 4,
  toleranceGainPerDose: 0.03,
  maxTolerance: 0.85,
  toleranceLossPerHour: 0.008,
  declineShare: 1 / 3,

  // Battles (see battle.ts for unit stats)
  towerRange: [4.6, 5.8, 5.8],
  towerDamage: [1, 2, 3],
  upgradeCost: { bows: 45, spears: 35, shields: 40 },
};
