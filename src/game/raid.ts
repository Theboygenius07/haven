// Night raids: VYBE peddlers walk up the road from the docks to the square.
// Watchtower archers shoot from range; spear guards hold them at the gate.
// Pure logic, no rendering. Positions are distances along ROAD.

import { ROAD, TUNE } from './config';

export interface Peddler {
  id: number;
  /** Distance travelled along the road, in metres. */
  s: number;
  hp: number;
  /** 'walk' until stopped or through. */
  state: 'walk' | 'stopped' | 'through';
  /** Seconds since the state changed, for animations. */
  t: number;
}

export interface Defences {
  towers: { x: number; z: number }[];
  /** Where the gate is (it moves out when the palisade grows). */
  gateZ: number;
  bows: number; // 0 or 1
  spears: number; // 0 or 1
  guards: number; // spear guards at the gate
}

export interface RaidState {
  peddlers: Peddler[];
  toSpawn: number;
  spawnIn: number;
  nextId: number;
  towerCd: number[];
  spearCd: number;
}

export type RaidEvent =
  | { type: 'arrow'; from: [number, number]; to: [number, number] }
  | { type: 'spear'; at: [number, number] }
  | { type: 'stopped'; at: [number, number] }
  | { type: 'through'; at: [number, number] };

const SEGS = ROAD.slice(1).map((p, i) => {
  const a = ROAD[i];
  return { a, b: p, len: Math.hypot(p[0] - a[0], p[1] - a[1]) };
});
export const ROAD_LENGTH = SEGS.reduce((n, s) => n + s.len, 0);

/** Distance along the road at which a gate at `gateZ` stands. */
export function gateS(gateZ: number): number {
  let s = 0;
  for (const seg of SEGS) {
    if ((seg.a[1] - gateZ) * (seg.b[1] - gateZ) <= 0) {
      const f = (seg.a[1] - gateZ) / (seg.a[1] - seg.b[1] || 1);
      return s + f * seg.len;
    }
    s += seg.len;
  }
  return ROAD_LENGTH / 2;
}

/** World position of a point `s` metres along the road. */
export function roadPoint(s: number): [number, number] {
  let rest = Math.max(0, s);
  for (const seg of SEGS) {
    if (rest <= seg.len) {
      const f = rest / seg.len;
      return [seg.a[0] + (seg.b[0] - seg.a[0]) * f, seg.a[1] + (seg.b[1] - seg.a[1]) * f];
    }
    rest -= seg.len;
  }
  const last = ROAD[ROAD.length - 1];
  return [last[0], last[1]];
}

export function newRaid(night: number): RaidState {
  return {
    peddlers: [],
    toSpawn: TUNE.raidBase + night,
    spawnIn: 0.5,
    nextId: 1,
    towerCd: [],
    spearCd: 0,
  };
}

export function raidOver(r: RaidState): boolean {
  return r.toSpawn === 0 && r.peddlers.every((p) => p.state !== 'walk');
}

/** Advance the raid by `dt` real seconds. Returns what happened, for effects. */
export function stepRaid(r: RaidState, def: Defences, dt: number): RaidEvent[] {
  const ev: RaidEvent[] = [];

  r.spawnIn -= dt;
  if (r.toSpawn > 0 && r.spawnIn <= 0) {
    r.peddlers.push({ id: r.nextId++, s: 0, hp: TUNE.peddlerHp, state: 'walk', t: 0 });
    r.toSpawn -= 1;
    r.spawnIn = TUNE.raidSpawnGap;
  }

  const guardsUp = def.guards > 0;
  const GATE_S = gateS(def.gateZ);
  for (const p of r.peddlers) {
    p.t += dt;
    if (p.state !== 'walk') continue;
    const nearGate = guardsUp && Math.abs(p.s - GATE_S) < 0.9;
    p.s += TUNE.peddlerSpeed * dt * (nearGate ? TUNE.gateHold : 1);
    if (p.s >= ROAD_LENGTH) {
      p.state = 'through';
      p.t = 0;
      ev.push({ type: 'through', at: roadPoint(p.s) });
    }
  }

  // Archers: each tower shoots the walking peddler furthest along within range.
  const range = TUNE.towerRange[def.bows];
  const dmg = TUNE.towerDamage[def.bows];
  def.towers.forEach((tw, i) => {
    r.towerCd[i] = (r.towerCd[i] ?? 0) - dt;
    if (r.towerCd[i] > 0) return;
    let best: Peddler | null = null;
    for (const p of r.peddlers) {
      if (p.state !== 'walk') continue;
      const [x, z] = roadPoint(p.s);
      if (Math.hypot(x - tw.x, z - tw.z) > range) continue;
      if (!best || p.s > best.s) best = p;
    }
    if (best) {
      r.towerCd[i] = TUNE.towerCooldown;
      ev.push({ type: 'arrow', from: [tw.x, tw.z], to: roadPoint(best.s) });
      hit(best, dmg, ev);
    }
  });

  // Spear guards: hit everyone held at the gate.
  if (guardsUp) {
    r.spearCd -= dt;
    if (r.spearCd <= 0) {
      const held = r.peddlers.filter((p) => p.state === 'walk' && Math.abs(p.s - GATE_S) < 0.9);
      if (held.length) {
        r.spearCd = TUNE.spearCooldown;
        const per = TUNE.spearDamage[def.spears] * Math.min(def.guards, 3) * 0.5;
        for (const p of held.slice(0, def.guards)) {
          ev.push({ type: 'spear', at: roadPoint(p.s) });
          hit(p, per, ev);
        }
      }
    }
  }
  return ev;
}

/** The player taps a peddler: the nearest tower fires straight away. */
export function volley(r: RaidState, def: Defences, peddlerId: number): RaidEvent[] {
  const ev: RaidEvent[] = [];
  const p = r.peddlers.find((x) => x.id === peddlerId && x.state === 'walk');
  if (!p) return ev;
  const [x, z] = roadPoint(p.s);
  const from = def.towers.length ? def.towers.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)) : { x: 0, z: def.gateZ - 1 };
  ev.push({ type: 'arrow', from: [from.x, from.z], to: [x, z] });
  hit(p, TUNE.towerDamage[def.bows] * 0.75, ev);
  return ev;
}

function hit(p: Peddler, dmg: number, ev: RaidEvent[]): void {
  p.hp -= dmg;
  if (p.hp <= 0 && p.state === 'walk') {
    p.state = 'stopped';
    p.t = 0;
    ev.push({ type: 'stopped', at: roadPoint(p.s) });
  }
}
