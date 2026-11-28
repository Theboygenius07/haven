import { describe, expect, it } from 'vitest';
import { BattleSetup, TROOPS, counterBonus, startBattle, stepBattle, waveFor, waveSummary } from './battle';

const setup = (army: BattleSetup['army'], towers = 2): BattleSetup => ({
  army,
  towers: towers ? [{ x: -2.6, z: 10.4 }, { x: 2.6, z: 10.4 }].slice(0, towers) : [],
  gateZ: 12.4,
  gateHp: 140,
  spears: 0,
  bows: 0,
  shields: 0,
});

function fight(s: BattleSetup, night: number) {
  const b = startBattle(s, night);
  for (let i = 0; i < 3000 && !b.over; i++) stepBattle(b, s, 0.05);
  return b;
}

describe('the Cloud Legion', () => {
  it('grows every night, and the scout report matches the wave', () => {
    expect(waveFor(2).length).toBeGreaterThan(waveFor(0).length);
    const sum = waveSummary(1);
    expect(Object.values(sum).reduce((a, b) => a + (b ?? 0), 0)).toBe(waveFor(1).length);
    expect(waveFor(0)).not.toContain('cannon');
    expect(waveFor(2)).toContain('cannon');
  });

  it('each troop is strong against one tactic', () => {
    for (const t of Object.values(TROOPS)) expect(counterBonus(Object.keys(TROOPS).find((k) => TROOPS[k as keyof typeof TROOPS] === t) as 'spear', t.beats)).toBeGreaterThan(2);
    expect(counterBonus('spear', 'flavour')).toBeLessThan(1);
  });

  it('with no army and no towers, the Legion gets in', () => {
    const b = fight(setup({ spear: 0, archer: 0, rider: 0 }, 0), 0);
    expect(b.over).toBe('breached');
    expect(b.gotIn).toBeGreaterThan(0);
  });

  it('the right counters hold the gate on the first night', () => {
    const b = fight(setup({ spear: 4, archer: 2, rider: 0 }), 0);
    expect(b.over).toBe('held');
    expect(b.defeated).toBe(waveFor(0).length);
  });

  it('Hype Bards need Riders: archers alone struggle more than a mixed army', () => {
    const archersOnly = fight(setup({ spear: 0, archer: 6, rider: 0 }), 1);
    const mixed = fight(setup({ spear: 2, archer: 2, rider: 1 }), 1);
    expect(mixed.gotIn).toBeLessThanOrEqual(archersOnly.gotIn);
  });
});
