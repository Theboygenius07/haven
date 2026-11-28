// Battles: VYBE's Cloud Legion marches up the road to force clouds on your
// people. Your army marches out of the gate to stop them; watchtowers shoot.
// If the gate falls, enemies get into town, hook people and take coins.
//
// Each enemy type is a real marketing tactic, explained when you first meet it.
// Pure logic, no rendering: positions are in map units on the ground plane.

import { TUNE } from './config';

export type Troop = 'spear' | 'archer' | 'rider';
export type Enemy = 'sampler' | 'flavour' | 'bard' | 'cannon';
/** Captain Ash, your hero, leads every battle. */
export type Hero = 'captain';
export type UnitKind = Troop | Enemy | Hero;

export const HERO: UnitDef = {
  name: 'Captain Ash', icon: '⚜️', hp: 70, dmg: 5, range: 1.0, cd: 0.9, speed: 2.4, aggro: 6,
  blurb: 'Your hero. Leads from the front and comes back for every battle.',
};

/** Abilities you can use during a battle: each one is a real-life counter. */
export type Ability = 'volley' | 'together' | 'fresh';
export const ABILITIES: Record<Ability, { name: string; skill: string; cooldown: number; firstAt: number }> = {
  volley: { name: 'Fact Volley', skill: 'Every archer and tower fires at once. Facts pierce the candy armour.', cooldown: 16, firstAt: 2 },
  together: { name: 'Say No Together', skill: 'Your army moves faster and hits harder for a few seconds. Friends who back each other up are hard to pressure.', cooldown: 20, firstAt: 5 },
  fresh: { name: 'Fresh Air', skill: 'Blows the fog away and heals your troops.', cooldown: 24, firstAt: 8 },
};

export interface UnitDef {
  name: string;
  icon: string;
  hp: number;
  dmg: number;
  /** Attack reach. Above 1.5 counts as ranged. */
  range: number;
  /** Seconds between attacks. */
  cd: number;
  speed: number;
  /** How far away it notices a target. */
  aggro: number;
  blurb: string;
}

/** Your troops. Each one is strongest against one VYBE tactic, like a real-life skill. */
export const TROOPS: Record<Troop, UnitDef & { cost: number; space: number; castle: number; beats: Enemy; skill: string }> = {
  spear: {
    name: 'Spear guard', icon: '🔱', hp: 34, dmg: 5, range: 0.9, cd: 0.9, speed: 1.7, aggro: 3, cost: 10, space: 1, castle: 1, beats: 'sampler',
    blurb: 'Holds the line up close. Stops Samplers.', skill: 'Saying no: "No thanks, I\'m good."',
  },
  archer: {
    name: 'Archer', icon: '🏹', hp: 16, dmg: 4, range: 4.2, cd: 1.1, speed: 1.7, aggro: 5, cost: 12, space: 1, castle: 1, beats: 'flavour',
    blurb: 'Arrows pierce candy armour. Stops Flavour Knights.', skill: 'Knowing what is really inside: nicotine.',
  },
  rider: {
    name: 'Rider', icon: '🐎', hp: 40, dmg: 6, range: 1.0, cd: 1.0, speed: 3.2, aggro: 6, cost: 20, space: 2, castle: 2, beats: 'bard',
    blurb: 'Fast enough to reach the Hype Bards at the back.', skill: 'Knowing the real numbers: most young people don\'t vape.',
  },
};

/** Damage multiplier: strong against the tactic it beats, weaker against others. */
export function counterBonus(attacker: UnitKind, target: UnitKind): number {
  if (attacker === 'captain') return 1.3;
  if (!isTroop(attacker)) return 1;
  if (TROOPS[attacker].beats === target) return 2.6;
  if (attacker === 'spear' && target === 'flavour') return 0.6;
  if (attacker === 'archer' && target === 'sampler') return 0.6;
  return 1;
}

export const ENEMIES: Record<Enemy, UnitDef & { tactic: string; loot: number }> = {
  sampler: {
    name: 'Sampler', icon: '🍬', hp: 14, dmg: 3, range: 0.8, cd: 0.9, speed: 2.5, aggro: 1.4, loot: 3,
    blurb: 'Fast. Runs past your army for your houses.',
    tactic: 'Free samples. Get people to try it once, and the nicotine does the rest.',
  },
  flavour: {
    name: 'Flavour Knight', icon: '🍭', hp: 52, dmg: 6, range: 0.9, cd: 1.2, speed: 1.15, aggro: 2.5, loot: 6,
    blurb: 'Tough armour. Batters your gate.',
    tactic: 'Sweet flavours and bright colours that make vaping look harmless.',
  },
  bard: {
    name: 'Hype Bard', icon: '🎵', hp: 16, dmg: 2, range: 3.5, cd: 1.4, speed: 1.4, aggro: 3.5, loot: 5,
    blurb: 'Makes nearby enemies faster and stronger. Take them out first!',
    tactic: '"Everyone\'s doing it." Influencers and hype make vaping seem normal. It isn\'t: most young people don\'t vape.',
  },
  cannon: {
    name: 'Fog Cannon', icon: '💨', hp: 75, dmg: 0, range: 7, cd: 4.5, speed: 0.7, aggro: 0, loot: 10,
    blurb: 'Fires pink clouds over your walls. Each one can hook someone.',
    tactic: 'Ads and displays everywhere, so it feels hard to escape.',
  },
};

export const isTroop = (k: UnitKind): k is Troop => k in TROOPS;
export const defOf = (k: UnitKind): UnitDef => (k === 'captain' ? HERO : isTroop(k) ? TROOPS[k] : ENEMIES[k as Enemy]);

export interface Unit {
  id: number;
  kind: UnitKind;
  ours: boolean;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  cd: number;
  target: number | null;
  /** 'inside' got into town; 'gone' rolled away (a Fog Cannon out of clouds). */
  state: 'move' | 'fight' | 'ko' | 'inside' | 'gone';
  /** Seconds in the current state, for animation. */
  t: number;
  /** Where a defender stands when there's nothing to fight. */
  homeX: number;
  homeZ: number;
}

export interface BattleSetup {
  army: Record<Troop, number>;
  towers: { x: number; z: number }[];
  gateZ: number;
  gateHp: number;
  /** Upgrades bought: 0 or 1 each. */
  spears: number;
  bows: number;
  shields: number;
}

export interface BattleState {
  units: Unit[];
  gateHp: number;
  gateMax: number;
  toSpawn: Enemy[];
  spawnIn: number;
  nextId: number;
  towerCd: number[];
  cannonCd: Record<number, number>;
  cannonShots: Record<number, number>;
  over: null | 'held' | 'breached';
  /** Enemy kinds seen so far this battle (for "know your enemy"). */
  seen: Enemy[];
  defeated: number;
  gotIn: number;
  fogged: number;
  loot: number;
  lost: Record<Troop, number>;
  /** Seeded randomness, so the same night always plays out the same way. */
  seed: number;
  /** Enemies that reached the gate or town, by kind (for the battle report). */
  leaked: Partial<Record<Enemy, number>>;
  /** Seconds since the battle began. */
  time: number;
  /** When each ability can next be used (battle time). */
  ready: Record<Ability, number>;
  /** "Say No Together" lasts until this time. */
  boostUntil: number;
  /** Fog clouds that Fresh Air will blow away. */
  fogShield: number;
}

export type BattleEvent =
  | { type: 'arrow'; from: [number, number, number]; to: [number, number] }
  | { type: 'fogshot'; from: [number, number]; to: [number, number] }
  | { type: 'hit'; at: [number, number]; ours: boolean }
  | { type: 'ko'; at: [number, number]; ours: boolean; kind: UnitKind }
  | { type: 'gate'; hp: number }
  | { type: 'fog'; at: [number, number] }
  | { type: 'new-enemy'; kind: Enemy }
  | { type: 'super'; at: [number, number] }
  | { type: 'ability'; ability: Ability }
  | { type: 'heal'; at: [number, number] };

/** The Cloud Legion grows every night. */
/**
 * The Cloud Legion grows with every battle and with the size of your kingdom
 * (`level` 1 for a small town, higher as the castle and walls grow).
 */
export function waveFor(night: number, level = 1): Enemy[] {
  const grow = level - 1;
  const count: Record<Enemy, number> = {
    sampler: 4 + night + grow * 2,
    flavour: 1 + Math.floor((night + 1) / 2) + grow,
    bard: night >= 1 || grow >= 2 ? 1 + Math.floor((night + grow) / 3) : 0,
    cannon: night >= 2 || grow >= 3 ? 1 + Math.floor((night + grow) / 4) : 0,
  };
  // Interleave them so they don't arrive in neat blocks.
  const w: Enemy[] = [];
  const kinds: Enemy[] = ['sampler', 'flavour', 'sampler', 'bard', 'cannon'];
  while (Object.values(count).some((n) => n > 0)) {
    for (const k of kinds) {
      if (count[k] > 0) {
        w.push(k);
        count[k]--;
      }
    }
  }
  return w;
}

/** How many of each enemy are coming: the scout report. */
export function waveSummary(night: number, level = 1): Partial<Record<Enemy, number>> {
  const out: Partial<Record<Enemy, number>> = {};
  for (const k of waveFor(night, level)) out[k] = (out[k] ?? 0) + 1;
  return out;
}

const ROAD_START = 26;
const SQUARE: [number, number] = [0, 1.2];

export function startBattle(setup: BattleSetup, night: number, level = 1): BattleState {
  const b: BattleState = {
    units: [],
    gateHp: setup.gateHp,
    gateMax: setup.gateHp,
    toSpawn: waveFor(night, level),
    spawnIn: 1.5,
    nextId: 1,
    towerCd: [],
    cannonCd: {},
    cannonShots: {},
    over: null,
    seen: [],
    defeated: 0,
    gotIn: 0,
    fogged: 0,
    loot: 0,
    lost: { spear: 0, archer: 0, rider: 0 },
    seed: 1000 + night * 7919,
    leaked: {},
    time: 0,
    ready: { volley: ABILITIES.volley.firstAt, together: ABILITIES.together.firstAt, fresh: ABILITIES.fresh.firstAt },
    boostUntil: 0,
    fogShield: 0,
  };
  // Captain Ash stands at the front, just inside the gate.
  b.units.push({ id: b.nextId++, kind: 'captain', ours: true, x: 0, z: setup.gateZ - 0.9, hp: HERO.hp, maxHp: HERO.hp, cd: 0, target: null, state: 'move', t: 0, homeX: 0, homeZ: setup.gateZ - 0.9 });
  // Your army lines up behind the gate: guards and riders in front, archers behind.
  let i = 0;
  for (const kind of ['rider', 'spear', 'archer'] as Troop[]) {
    for (let n = 0; n < setup.army[kind]; n++, i++) {
      const row = kind === 'archer' ? 2 : 1;
      const col = (n % 7) - 3;
      const hx = col * 0.7;
      const hz = setup.gateZ - 1.4 * row - Math.floor(n / 7) * 0.8;
      const d = TROOPS[kind];
      const hp = d.hp * (setup.shields ? 1.4 : 1);
      b.units.push({ id: b.nextId++, kind, ours: true, x: hx, z: hz, hp, maxHp: hp, cd: 0, target: null, state: 'move', t: 0, homeX: hx, homeZ: hz });
    }
  }
  return b;
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** A small seeded random number generator (mulberry32), advancing the battle's seed. */
function rand(b: BattleState): number {
  b.seed = (b.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(b.seed ^ (b.seed >>> 15), 1 | b.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/** Out of the fight: knocked out, got into town, or gone. */
export const isOut = (u: Unit) => u.state === 'ko' || u.state === 'inside' || u.state === 'gone';
/** Clouds a Fog Cannon carries before it rolls away. */
const CANNON_SHOTS = 3;
/** Hype Bards shield nearby enemies: only Riders hit them at full strength. */
const BARD_SHIELD = 0.55;

function moveTo(u: Unit, x: number, z: number, speed: number, dt: number): boolean {
  const dx = x - u.x;
  const dz = z - u.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.05) return true;
  const step = Math.min(d, speed * dt);
  u.x += (dx / d) * step;
  u.z += (dz / d) * step;
  return d <= step;
}

/** Advance the battle by `dt` seconds. Returns what happened, for effects and the game. */
export function stepBattle(b: BattleState, setup: BattleSetup, dt: number): BattleEvent[] {
  const ev: BattleEvent[] = [];
  if (b.over) return ev;
  b.time += dt;
  const G = setup.gateZ;
  const together = b.time < b.boostUntil;
  const gateOpen = b.gateHp <= 0;

  // Spawn the next enemy at the far end of the road.
  b.spawnIn -= dt;
  if (b.toSpawn.length && b.spawnIn <= 0) {
    const kind = b.toSpawn.shift()!;
    const d = ENEMIES[kind];
    const x = (rand(b) - 0.5) * 2.2;
    b.units.push({ id: b.nextId++, kind, ours: false, x, z: ROAD_START, hp: d.hp, maxHp: d.hp, cd: 0, target: null, state: 'move', t: 0, homeX: x, homeZ: ROAD_START });
    b.spawnIn = kind === 'cannon' ? 2.5 : 1.3;
    if (!b.seen.includes(kind)) {
      b.seen.push(kind);
      ev.push({ type: 'new-enemy', kind });
    }
  }

  const alive = b.units.filter((u) => !isOut(u));
  const ours = alive.filter((u) => u.ours);
  const theirs = alive.filter((u) => !u.ours);
  const byId = new Map(alive.map((u) => [u.id, u]));
  const bards = theirs.filter((u) => u.kind === 'bard');

  for (const u of b.units) u.t += dt;

  for (const u of alive) {
    if (isOut(u)) continue; // knocked out earlier this step
    const d = defOf(u.kind);
    // Hype Bards make enemies near them faster and stronger.
    const hyped = !u.ours && u.kind !== 'bard' && bards.some((bd) => dist(bd, u) < 2.6);
    const speed = d.speed * (hyped ? 1.3 : 1) * (u.ours && together ? 1.4 : 1);
    let dmg = d.dmg * (hyped ? 1.4 : 1) * (u.ours && together ? 1.6 : 1);
    if (u.ours && (u.kind === 'spear' || u.kind === 'rider') && setup.spears) dmg *= 1.5;
    if (u.ours && u.kind === 'archer' && setup.bows) dmg *= 1.5;
    u.cd -= dt;

    // Pick a target.
    let target = u.target !== null ? byId.get(u.target) : undefined;
    if (target && isOut(target)) target = undefined;
    if (!target || target.ours === u.ours) {
      const foes = u.ours ? theirs.filter((e) => e.z > G - 2 || gateOpen) : ours;
      let best: Unit | undefined;
      let bestD = u.ours ? 11 : d.aggro;
      for (const f of foes) {
        if (isOut(f)) continue;
        // Defenders only go out to enemies near the gate (or anywhere if the gate is down).
        const from = u.ours ? { x: 0, z: G } : u;
        const dd = u.ours ? Math.min(dist(from, f) + dist(u, f) * 0.2, 99) : dist(u, f);
        if (dd < bestD) {
          bestD = dd;
          best = f;
        }
      }
      target = best;
      u.target = best ? best.id : null;
    }

    if (u.kind === 'cannon') {
      // Roll up within range of the gate, then fire clouds over the wall.
      if (u.z > G + d.range - 1) moveTo(u, u.x, G + d.range - 1, speed, dt);
      else {
        b.cannonCd[u.id] = (b.cannonCd[u.id] ?? 1.5) - dt;
        if (b.cannonCd[u.id] <= 0) {
          b.cannonCd[u.id] = d.cd;
          b.cannonShots[u.id] = (b.cannonShots[u.id] ?? 0) + 1;
          if (b.cannonShots[u.id] > CANNON_SHOTS) {
            u.state = 'gone';
            u.t = 0;
            continue;
          }
          const to: [number, number] = [(rand(b) - 0.5) * 8, rand(b) * 5 - 1];
          ev.push({ type: 'fogshot', from: [u.x, u.z], to });
          if (b.fogShield > 0) b.fogShield--; // Fresh Air blows this one away
          else {
            ev.push({ type: 'fog', at: to });
            b.fogged++;
            b.leaked.cannon = (b.leaked.cannon ?? 0) + 1;
          }
        }
      }
      continue;
    }

    if (target) {
      const reach = d.range + 0.25;
      if (dist(u, target) > reach) {
        // Archers hold back; everyone else closes in.
        moveTo(u, target.x, target.z, speed, dt);
        u.state = 'move';
      } else {
        u.state = 'fight';
        if (u.cd <= 0) {
          u.cd = d.cd;
          if (d.range > 1.5) ev.push({ type: 'arrow', from: [u.x, 0.6, u.z], to: [target.x, target.z] });
          const shielded = !target.ours && u.kind !== 'rider' && bards.some((bd) => bd !== target && dist(bd, target) < 2.6);
          const bonus = counterBonus(u.kind, target.kind);
          target.hp -= dmg * bonus * (shielded ? BARD_SHIELD : 1);
          if (u.ours && bonus >= 2) ev.push({ type: 'super', at: [target.x, target.z] });
          ev.push({ type: 'hit', at: [target.x, target.z], ours: target.ours });
          if (target.hp <= 0) knockOut(b, target, ev);
        }
      }
      continue;
    }

    if (u.ours) {
      // Nothing to fight: go back to your place behind the gate.
      moveTo(u, u.homeX, u.homeZ, speed, dt);
      u.state = 'move';
      continue;
    }

    // Enemies head for the gate, then into town if it's down.
    if (!gateOpen && u.z > G + 0.7) {
      moveTo(u, u.x * 0.9, G + 0.6, speed, dt);
      u.state = 'move';
    } else if (!gateOpen) {
      u.state = 'fight';
      if (u.cd <= 0) {
        u.cd = d.cd;
        b.gateHp = Math.max(0, b.gateHp - dmg);
        ev.push({ type: 'gate', hp: b.gateHp });
        b.leaked[u.kind as Enemy] = Math.max(b.leaked[u.kind as Enemy] ?? 0, 1);
      }
    } else if (moveTo(u, SQUARE[0], SQUARE[1], speed, dt)) {
      // Got into town: they fog the square, hook someone, and leave.
      u.state = 'inside';
      b.gotIn++;
      b.leaked[u.kind as Enemy] = (b.leaked[u.kind as Enemy] ?? 0) + 1;
      ev.push({ type: 'fog', at: [u.x, u.z] });
    }
  }

  // Watchtowers shoot the nearest enemy in range.
  const range = TUNE.towerRange[setup.bows];
  const tdmg = TUNE.towerDamage[setup.bows] * 2.5;
  setup.towers.forEach((tw, i) => {
    b.towerCd[i] = (b.towerCd[i] ?? 0) - dt;
    if (b.towerCd[i] > 0) return;
    let best: Unit | undefined;
    let bestD = range;
    for (const e of theirs) {
      if (isOut(e)) continue;
      const dd = dist(tw, e);
      if (dd < bestD) {
        bestD = dd;
        best = e;
      }
    }
    if (best) {
      b.towerCd[i] = 1.1;
      ev.push({ type: 'arrow', from: [tw.x, 2.9, tw.z], to: [best.x, best.z] });
      const shielded = bards.some((bd) => bd !== best && dist(bd, best!) < 2.6);
      best.hp -= tdmg * (best.kind === 'cannon' ? 2.6 : 1) * (shielded ? BARD_SHIELD : 1);
      if (best.hp <= 0 && best.state !== 'ko') knockOut(b, best, ev);
    }
  });

  // Keep units from standing inside each other.
  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      const a = alive[i];
      const c = alive[j];
      const dx = c.x - a.x;
      const dz = c.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d > 0 && d < 0.5) {
        const push = (0.5 - d) / 2;
        a.x -= (dx / d) * push;
        a.z -= (dz / d) * push;
        c.x += (dx / d) * push;
        c.z += (dz / d) * push;
      }
    }
  }

  if (!b.toSpawn.length && b.units.every((u) => u.ours || isOut(u))) {
    b.over = b.gateHp > 0 && b.gotIn === 0 ? 'held' : 'breached';
  }
  return ev;
}

function knockOut(b: BattleState, u: Unit, ev: BattleEvent[]) {
  if (u.state === 'ko') return;
  u.state = 'ko';
  u.t = 0;
  ev.push({ type: 'ko', at: [u.x, u.z], ours: u.ours, kind: u.kind });
  if (u.ours) {
    if (isTroop(u.kind)) b.lost[u.kind]++; // Captain Ash always comes back
  } else {
    b.defeated++;
    b.loot += ENEMIES[u.kind as Enemy].loot;
  }
}

/** Is this ability ready to use? */
export const abilityReady = (b: BattleState, a: Ability) => b.time >= b.ready[a];

/** Use an ability. Returns what happened, for effects. */
export function useAbility(b: BattleState, setup: BattleSetup, a: Ability): BattleEvent[] {
  const ev: BattleEvent[] = [];
  if (b.over || !abilityReady(b, a)) return ev;
  b.ready[a] = b.time + ABILITIES[a].cooldown;
  ev.push({ type: 'ability', ability: a });
  const enemies = b.units.filter((u) => !u.ours && !isOut(u));
  if (a === 'volley') {
    const shooters: [number, number, number][] = [
      ...setup.towers.map((t) => [t.x, 2.9, t.z] as [number, number, number]),
      ...b.units.filter((u) => u.ours && u.kind === 'archer' && !isOut(u)).map((u) => [u.x, 0.6, u.z] as [number, number, number]),
    ];
    if (!shooters.length) shooters.push([0, 2.5, setup.gateZ - 1]);
    for (const e of enemies) {
      if (Math.abs(e.z - setup.gateZ) > 9) continue;
      const from = shooters[e.id % shooters.length];
      ev.push({ type: 'arrow', from, to: [e.x, e.z] });
      e.hp -= 7 * counterBonus('archer', e.kind);
      if (counterBonus('archer', e.kind) >= 2) ev.push({ type: 'super', at: [e.x, e.z] });
      if (e.hp <= 0) knockOut(b, e, ev);
    }
  } else if (a === 'together') {
    b.boostUntil = b.time + 6;
  } else {
    b.fogShield += 2;
    for (const u of b.units) {
      if (!u.ours || isOut(u)) continue;
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.4);
      ev.push({ type: 'heal', at: [u.x, u.z] });
    }
  }
  return ev;
}
