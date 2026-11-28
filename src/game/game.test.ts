import { describe, expect, it } from 'vitest';
import { TUNE } from './config';
import * as D from './dependence';
import { Game, day } from './game';

/** Run the game for `seconds` of real time, answering restocks with `yes`. */
function run(g: Game, seconds: number, yes: (g: Game) => boolean) {
  for (let t = 0; t < seconds; t += 0.1) {
    if (g.state.dep.pending) g.answerRestock(yes(g));
    if (g.state.meet) g.closeMeet();
    if (g.state.report) g.closeReport();
    g.tick(0.1);
  }
}

function playTutorial(g: Game, mode: 'season' | 'kingdom' = 'season') {
  g.start(mode);
  g.state.coins = 1000;
  for (const plot of ['farm1', 'house1', 'market', 'tower1']) {
    g.build(plot);
    if (plot === 'farm1') {
      for (let i = 0; i < 15; i++) g.tick(0.1);
      g.collect('farm1');
    }
  }
  g.build('castle');
  for (let i = 0; i < 40 && g.state.phase === 'build'; i++) g.tick(0.1);
}

describe('dependence model', () => {
  it('each dose does less as tolerance rises', () => {
    expect(D.buzzStrength(0)).toBeGreaterThan(D.buzzStrength(0.5));
    expect(D.doseInterval(0)).toBeGreaterThan(D.doseInterval(0.5));
    expect(D.normalMood(0)).toBeGreaterThan(D.normalMood(0.5));
  });

  it('cravings build without a dose and support lowers their ceiling', () => {
    const d: D.DepState = { tol: 0.5, craving: 0, buzz: 0, supply: 0, untilDose: 0 };
    D.stepDependence(d, 3, true, 0);
    const unsupported = d.craving;
    expect(unsupported).toBeGreaterThan(20);
    const e: D.DepState = { tol: 0.5, craving: 0, buzz: 0, supply: 0, untilDose: 0 };
    for (let i = 0; i < 10; i++) D.stepDependence(e, 1, false, D.supportLevel(true, true));
    expect(e.craving).toBeLessThan(D.cravingCap(0.5, 0));
  });

  it('recovery: with the supply closed, tolerance falls to zero', () => {
    const d: D.DepState = { tol: 0.6, craving: 40, buzz: 0, supply: 0, untilDose: 0 };
    for (let h = 0; h < 24 * 4; h++) D.stepDependence(d, 1, false, 0);
    expect(D.isRecovered(d)).toBe(true);
  });

  it('the first days are free, then the price rises', () => {
    expect(D.pricePerCitizen(0, 0.2)).toBe(0);
    expect(D.pricePerCitizen(TUNE.freeDays, 0.2)).toBeGreaterThan(0);
    expect(D.pricePerCitizen(5, 0.9)).toBeGreaterThan(D.pricePerCitizen(5, 0.2));
  });
});

describe('the whole game', () => {
  it('the tutorial ends with VYBE arriving', () => {
    const g = new Game();
    playTutorial(g);
    expect(g.state.phase).toBe('offer');
  });

  it('you only get 2 scouts', () => {
    const g = new Game();
    playTutorial(g);
    g.check('label');
    g.check('alchemist');
    g.check('coast');
    expect(g.state.offer.checked).toEqual(['label', 'alchemist']);
  });

  it('accepting and always restocking shows every sign of dependence, in order', () => {
    const g = new Game();
    playTutorial(g);
    g.decide('accept');
    g.state.coins = 10000;
    run(g, TUNE.hourSeconds * 24 * 5, () => true);
    const s = g.state.signs;
    expect(s.buzz).not.toBeNull();
    expect(s.more).not.toBeNull();
    expect(s.paying).not.toBeNull();
    expect(s.auto).not.toBeNull();
    expect(s.buzz!).toBeLessThan(s.more!);
    expect(g.state.dep.standingOrder).toBe(true);
  });

  it('declining hooks fewer people than accepting', () => {
    const a = new Game();
    playTutorial(a);
    a.decide('accept');
    const b = new Game();
    playTutorial(b);
    b.decide('decline');
    expect(b.hookedCount()).toBeLessThan(a.hookedCount());
    expect(b.hookedCount()).toBeGreaterThan(0);
  });

  it('closing the supply brings battles, and a defended kingdom recovers', () => {
    const g = new Game();
    playTutorial(g);
    g.decide('accept');
    g.state.coins = 10000;
    run(g, TUNE.hourSeconds * 24 * 3, () => true);
    g.build('tower2');
    g.build('barracks');
    g.build('barracks');
    g.buyUpgrade('bows');
    g.buyUpgrade('spears');
    for (let i = 0; i < 3; i++) g.train('archer');
    for (let i = 0; i < 3; i++) g.train('rider');
    g.build('healer');
    g.build('field');
    g.closeSupply();
    run(g, TUNE.hourSeconds * 24 * 5, () => true);
    expect(g.state.battles).toBeGreaterThan(0);
    expect(g.state.ending).toBe('clear');
    expect(day(g.state.hour)).toBeLessThan(TUNE.lastDay);
  });
});

describe('kingdom mode', () => {
  it('moving the palisade out opens new land', () => {
    const g = new Game();
    playTutorial(g, 'kingdom');
    g.decide('decline');
    g.state.coins = 1000;
    expect(g.available('farm3')).toBe(false);
    g.extendWall();
    expect(g.state.wall).toBe(2);
    expect(g.available('farm3')).toBe(true);
  });

  it('a new season keeps the kingdom but brings a new offer', () => {
    const g = new Game();
    playTutorial(g, 'kingdom');
    g.decide('accept');
    g.state.coins = 1000;
    const built = Object.keys(g.state.buildings).length;
    g.nextSeason();
    expect(g.state.season).toBe(2);
    expect(g.state.buildings.square).toBeUndefined();
    expect(Object.keys(g.state.buildings).length).toBe(built - 1);
    expect(g.hookedCount()).toBe(0);
    for (let i = 0; i < 500 && g.state.phase !== 'offer'; i++) g.tick(0.1);
    expect(g.state.phase).toBe('offer');
  });

  it('the wall needs a bigger castle before it can move out again', () => {
    const g = new Game();
    playTutorial(g);
    g.decide('decline');
    g.state.coins = 1000;
    g.extendWall();
    expect(g.state.wall).toBe(2);
    g.extendWall();
    expect(g.state.wall).toBe(2);
    g.build('castle');
    g.extendWall();
    expect(g.state.wall).toBe(3);
  });
});

describe('shop', () => {
  it('power-ups cost coins, last a while, and help', () => {
    const g = new Game();
    playTutorial(g);
    g.decide('accept');
    g.state.coins = 100;
    const before = g.support();
    expect(g.buyBoost('talk')).toBe(true);
    expect(g.state.coins).toBe(75);
    expect(g.support()).toBeGreaterThan(before);
    expect(g.buyBoost('talk')).toBe(false); // already active
    g.state.hour += 60;
    expect(g.boostActive('talk')).toBe(false);
  });

  it('finds the next free spot for a building', () => {
    const g = new Game();
    playTutorial(g);
    g.decide('decline');
    expect(g.freePlotFor('house')).toBe('house2');
  });
});

describe('presenter shortcuts', () => {
  it('skipping the tutorial brings VYBE', () => {
    const g = new Game();
    g.start();
    g.skipTutorial();
    expect(g.state.questIndex).toBe(6);
    for (let i = 0; i < 40 && g.state.phase === 'build'; i++) g.tick(0.1);
    expect(g.state.phase).toBe('offer');
  });

  it("Bram's tutorial tip changes as soon as a step is done", () => {
    const g = new Game();
    g.start();
    g.tick(0.1);
    expect(g.state.steward?.key).toBe('welcome');
    g.build('farm1');
    g.tick(0.1);
    expect(g.state.steward?.key).toBe('q-collect');
  });

  it('the demo runs 1 to 5 in order after saying yes', () => {
    const g = new Game();
    g.start('season');
    g.build('farm1');
    g.demoJump('offer');
    expect(g.state.phase).toBe('offer');
    g.decide('accept');
    g.demoJump('hooked');
    expect(g.state.phase).toBe('play');
    g.demoJump('hospital');
    expect(g.waiting().length).toBeGreaterThan(0);
    g.demoJump('battle');
    expect(g.state.battle).not.toBeNull();
    g.demoJump('end');
    expect(g.state.phase).toBe('end');
  });

  it('demo jumps work from the paused menu', () => {
    const g = new Game();
    g.start();
    g.state.paused = true;
    g.demoJump('hospital');
    expect(g.state.phase).toBe('play');
    expect(g.state.paused).toBe(false);
    expect(g.waiting().length).toBeGreaterThan(0);
    expect(g.state.meet).toBeNull();

    const b = new Game();
    b.start();
    b.state.paused = true;
    b.demoJump('battle');
    expect(b.state.battle).not.toBeNull();

    const o = new Game();
    o.start();
    o.state.paused = true;
    o.demoJump('offer');
    expect(o.state.phase).toBe('offer');
  });
});

describe('the ward', () => {
  it('check-ups get patients back to work, cured', () => {
    const g = new Game();
    playTutorial(g);
    g.decide('accept');
    g.state.coins = 5000;
    g.build('healer');
    run(g, TUNE.hourSeconds * 30, () => true);
    const p = g.waiting()[0];
    expect(p).toBeDefined();
    g.treat(p.id, 'support');
    expect(g.state.clinic.ward.length).toBe(1);
    const w = g.state.clinic.ward[0];
    for (let i = 0; i < 4 && g.state.clinic.ward.length; i++) {
      g.state.hour = w.dueAt;
      g.checkUp(w.citizenId, 'how', 0);
    }
    expect(g.state.clinic.cured).toBe(1);
    expect(g.state.citizens[w.citizenId].hooked).toBe(false);
  });

  it('turning VYBE down brings an attack within hours', () => {
    const g = new Game();
    playTutorial(g);
    g.decide('accept');
    run(g, TUNE.hourSeconds * 40, () => false);
    expect(g.state.dep.skipped).toBeGreaterThan(0);
    expect(g.state.battles).toBeGreaterThan(0);
  });
});

describe('saying-no drill', () => {
  it('a great answer trains a free Spear guard', () => {
    const g = new Game();
    playTutorial(g);
    g.decide('decline');
    g.state.coins = 100;
    g.build('barracks');
    const before = g.state.army.spear;
    const r = g.drill('party', 1);
    expect(r?.score).toBe(2);
    expect(g.state.army.spear).toBe(before + 1);
    g.drill('everyone', 2);
    expect(g.state.army.spear).toBe(before + 1);
    expect(g.state.drills).toEqual({ done: 2, best: 1 });
  });
});

describe('spot the illegal vape', () => {
  it('seized crates can be inspected, and right calls pay', () => {
    const g = new Game();
    playTutorial(g);
    g.decide('decline');
    g.state.crates = 2;
    const coins = g.state.coins;
    const a = g.inspect(true); // Mango Ice at 50 mg/ml: illegal
    expect(a?.right).toBe(true);
    const b = g.inspect(true); // Bubblegum follows the rules: legal
    expect(b?.right).toBe(false);
    expect(g.state.coins).toBe(coins + 8);
    expect(g.inspect(true)).toBeNull();
  });
});

describe('army space', () => {
  it('grows with citizens and the castle, and shrinks when people are unwell', () => {
    const g = new Game();
    playTutorial(g);
    g.decide('decline');
    g.state.coins = 5000;
    g.build('barracks');
    const small = g.armyCap();
    g.build('house2');
    g.build('house3');
    g.build('castle');
    expect(g.armyCap()).toBeGreaterThan(small);
    expect(g.kingdomLevel()).toBe(3);
  });
});

describe('demo jumps', () => {
  it('reach every moment of the story', () => {
    const g = new Game();
    g.start();
    g.demoJump('offer');
    expect(g.state.phase).toBe('offer');
    g.demoJump('hooked');
    expect(g.hookedCount()).toBeGreaterThan(0);
    g.demoJump('hospital');
    expect(g.waiting().length).toBeGreaterThan(0);
    g.demoJump('battle');
    expect(g.state.battle).not.toBeNull();
    const h = new Game();
    h.start();
    h.demoJump('end');
    expect(h.state.phase).toBe('end');
  });
});

describe('more barracks as the kingdom grows', () => {
  it('each new wall ring has room for another barracks, and it adds army space', () => {
    const g = new Game();
    g.start();
    g.demoJump('hooked');
    expect(g.freePlotFor('barracks')).toBeNull();
    const before = g.armySpace().barracks;
    g.state.wall = 2;
    expect(g.freePlotFor('barracks')).toBe('barracks2');
    g.state.coins = 999;
    expect(g.build('barracks2')).toBe(true);
    expect(g.armySpace().barracks).toBe(before + 3);
    g.state.wall = 3;
    expect(g.freePlotFor('barracks')).toBe('barracks3');
  });
});

describe('saving', () => {
  it('a season carries on after a reload, from any stage', () => {
    const store = new Map<string, string>();
    (globalThis as unknown as { localStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> }).localStorage = {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => void store.set(k, v),
      removeItem: (k) => void store.delete(k),
    };
    const g = new Game();
    g.start('season');
    g.build('farm1');
    g.save();
    expect(Game.hasSave('season')).toBe(true);
    const again = new Game();
    expect(again.load('season')).toBe(true);
    expect(again.state.phase).toBe('build');
    expect(again.state.buildings.farm1).toBeTruthy();
    g.demoJump('end');
    g.save();
    expect(Game.hasSave('season')).toBe(false);
    Game.clearSaves();
    expect(Game.hasSave('kingdom')).toBe(false);
  });
});

