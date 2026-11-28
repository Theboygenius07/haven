// The game: one object that holds the state and the rules for changing it.
// No rendering here. The 3D scene and the React UI read `state` and call actions.

import { KINDS, Kind, PLOTS, TUNE, WALLS, gateZ, plotById } from './config';
import { SIGN_ORDER, STEWARD, SignId } from './content';
import * as D from './dependence';
import { Ability, BattleEvent, BattleSetup, BattleState, ENEMIES, Enemy, TROOPS, Troop, startBattle, stepBattle, useAbility, waveSummary } from './battle';
import { BUILD_QUESTS, Quest, playGoals } from './quests';
import { ActiveBoost, boostById, boostTotal, farmMultiplier } from './shop';
import { DRILL_CARDS } from './drill';
import { CHECK_CARDS, CHECK_EVERY, CHECK_GAIN, CHECK_GRACE, ClinicState, InCare, Organ, SymptomId, clinicSupport, diagnose, makePatient, newClinic, symptomsFor, treat } from './clinic';
import { broken, crateAt } from './inspect';
import { DEFAULT_PROFILE, Profile } from './profile';

export type Phase = 'title' | 'build' | 'offer' | 'play' | 'end';
/** Season: one short story (a lesson). Kingdom: a saved kingdom you come back to. */
export type Mode = 'season' | 'kingdom';

export interface Building {
  plot: string;
  kind: Kind;
  level: number;
  stored: number;
}

export interface Citizen {
  id: number;
  home: string;
  young: boolean;
  hooked: boolean;
}

export interface Sample {
  h: number;
  mood: number;
  normal: number;
}

export type FxEvent =
  | BattleEvent
  | { type: 'dose' }
  | { type: 'coins'; plot: string; amount: number }
  | { type: 'built'; plot: string }
  | { type: 'quest'; text: string }
  | { type: 'cured'; citizenId: number };

export interface State {
  mode: Mode;
  /** The player's name, army colour and crest. */
  profile: Profile;
  phase: Phase;
  /** Which VYBE season this is (Kingdom mode plays several). */
  season: number;
  seasonStartH: number;
  /** Seconds until VYBE's wagon arrives with the next offer. */
  offerIn: number | null;
  /** Palisade ring, 1 to 3. */
  wall: number;
  coins: number;
  collected: number;
  /** Game hours since midnight on day 1. */
  hour: number;
  paused: boolean;
  speed: 1 | 2;
  /** Collect coins automatically (unlocked after the tutorial teaches tapping). */
  autoCollect: boolean;
  buildings: Record<string, Building>;
  citizens: Citizen[];
  questIndex: number;
  shipAt: number | null;
  offer: {
    checked: string[];
    decision: 'accept' | 'decline' | null;
    /** Did the player judge each source's trust correctly? */
    judged: Record<string, boolean>;
    /** Their guess before seeing a source, as an option index. */
    guessed: Record<string, number>;
    /** Questions the ruler asked VYBE before deciding. */
    asked: string[];
  };
  dep: {
    active: boolean;
    source: 'well' | 'stall' | null;
    startedH: number;
    s: D.DepState;
    closedAtH: number | null;
    standingOrder: boolean;
    restocks: number;
    skipped: number;
    paid: number;
    /** A restock waiting for your answer, with its price. */
    pending: { price: number } | null;
    /** When the Cloud Legion attacks next (game hour), once VYBE is angry. */
    attackAt: number | null;
  };
  /** Tonight's battle against the Cloud Legion, while it's on. */
  battle: BattleState | null;
  army: Record<Troop, number>;
  /** What happened in the last battle, until the player closes it. */
  report: BattleReport | null;
  /** Enemy types the player has met (each is explained the first time). */
  seenEnemies: Enemy[];
  /** An enemy type to explain right now, if any. */
  meet: Enemy | null;
  /** Saying-no drill: how many done, and how many got the best answer. */
  drills: { done: number; best: number };
  /** Crates seized in battle, waiting to be inspected; and how inspections went. */
  crates: number;
  inspected: { done: number; right: number };
  clinic: ClinicState;
  boosts: ActiveBoost[];
  /** Battles fought this season. */
  battles: number;
  stopped: number;
  through: number;
  upgrades: { bows: number; spears: number; shields: number };
  signs: Record<SignId, number | null>;
  samples: Sample[];
  /** What the clouds have done to Haven so far, from every angle. */
  effects: Effects;
  /** The line on screen now, and the ones waiting to be said. */
  steward: { key: string; text: string; n: number } | null;
  lines: { key: string; text: string }[];
  said: string[];
  ending: 'clear' | 'time' | null;
}

export function newState(mode: Mode = 'season', profile: Profile = DEFAULT_PROFILE): State {
  const citizens: Citizen[] = [];
  for (let i = 0; i < TUNE.startCitizens; i++) citizens.push({ id: i, home: 'castle', young: i % 3 === 1, hooked: false });
  return {
    mode,
    profile,
    phase: 'title',
    season: 1,
    seasonStartH: 0,
    offerIn: null,
    wall: 1,
    coins: TUNE.startCoins,
    collected: 0,
    hour: TUNE.startHour,
    paused: false,
    speed: 1,
    autoCollect: false,
    buildings: { castle: { plot: 'castle', kind: 'castle', level: 1, stored: 0 } },
    citizens,
    questIndex: 0,
    shipAt: null,
    offer: { checked: [], decision: null, judged: {}, guessed: {}, asked: [] },
    dep: {
      active: false,
      source: null,
      startedH: 0,
      s: { tol: 0, craving: 0, buzz: 0, supply: 0, untilDose: 0 },
      closedAtH: null,
      standingOrder: false,
      restocks: 0,
      skipped: 0,
      paid: 0,
      pending: null,
      attackAt: null,
    },
    battle: null,
    army: { spear: 0, archer: 0, rider: 0 },
    report: null,
    seenEnemies: [],
    meet: null,
    drills: { done: 0, best: 0 },
    crates: 0,
    inspected: { done: 0, right: 0 },
    clinic: newClinic(),
    boosts: [],
    battles: 0,
    stopped: 0,
    through: 0,
    upgrades: { bows: 0, spears: 0, shields: 0 },
    signs: { buzz: null, more: null, grumpy: null, paying: null, auto: null },
    samples: [],
    effects: { coughs: 0, arguments: 0, badNights: 0, litter: 0, cleaned: 0 },
    steward: null,
    lines: [],
    said: [],
    ending: null,
  };
}

export const day = (h: number) => Math.floor(h / 24) + 1;
export const clock = (h: number) => h % 24;
export const isNight = (h: number) => clock(h) >= TUNE.nightStart || clock(h) < TUNE.nightEnd;

export class Game {
  state: State = newState();
  /** One-shot events for the 3D scene (arrows, coin pops). Drained each frame. */
  fx: FxEvent[] = [];
  private listeners = new Set<() => void>();
  private version = 0;
  private lastSampleH = -1;
  /** The clock only tells React about changes ~10 times a second. */
  private emitIn = 0;
  private tickChanged(dt: number) {
    this.emitIn -= dt;
    if (this.emitIn <= 0) {
      this.emitIn = 0.1;
      this.changed();
    }
  }

  // ---------- subscription (React reads through useSyncExternalStore) ----------
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getVersion = () => this.version;
  private changed() {
    this.version++;
    this.listeners.forEach((fn) => fn());
  }

  // ---------- derived values ----------
  /** Average mood of the kingdom, 0 to 100. */
  mood(): number {
    const s = this.state;
    if (!s.citizens.length) return 70;
    const hookedMood = this.hookedMood();
    const inCare = new Map(s.clinic.ward.map((w) => [w.citizenId, w]));
    const sum = s.citizens.reduce((n, c) => {
      const w = inCare.get(c.id);
      if (w) return n + 35 + 0.35 * w.recovery;
      return n + (c.hooked ? hookedMood : 70);
    }, 0);
    return Math.min(100, sum / s.citizens.length + boostTotal(s.boosts, s.hour, 'mood'));
  }
  hookedMood(): number {
    const d = this.state.dep.s;
    return D.hookedMood(d.tol, d.buzz, d.craving);
  }
  hookedCount(): number {
    return this.state.citizens.filter((c) => c.hooked).length;
  }
  support(): number {
    const b = this.state.buildings;
    return Math.min(0.85, D.supportLevel(!!b.healer, !!b.field) + clinicSupport(this.state.clinic) + boostTotal(this.state.boosts, this.state.hour, 'support'));
  }
  /** Patients waiting at the Healer's House. */
  waiting() {
    return this.state.clinic.patients.filter((p) => !p.treated);
  }

  /** Can this citizen be sent to the Healer's House right now? */
  canRefer(citizenId: number): boolean {
    const s = this.state;
    const c = s.citizens[citizenId];
    return !!c?.hooked && !!s.buildings.healer && !s.clinic.patients.some((p) => p.citizenId === citizenId && !p.treated) && this.waiting().length < 4;
  }
  /** Send a citizen you noticed to the Healer's House. */
  refer(citizenId: number) {
    if (!this.canRefer(citizenId)) return;
    const d = this.state.dep.s;
    makePatient(this.state.clinic, citizenId, symptomsFor(d.tol, d.craving, d.buzz, this.state.dep.closedAtH === null, citizenId + this.state.clinic.nextId));
    this.changed();
  }

  /** Beds at the Healer's House: 2 per level. */
  beds(): number {
    const h = this.state.buildings.healer;
    return h ? h.level * 2 : 0;
  }
  /** Patients who've been examined and are waiting for a bed. */
  queued() {
    const inWard = new Set(this.state.clinic.ward.map((w) => w.patientId));
    return this.state.clinic.patients.filter((p) => p.treated && !inWard.has(p.id) && !p.done);
  }
  private admit(patientId: number) {
    const s = this.state;
    const p = s.clinic.patients.find((x) => x.id === patientId);
    if (!p || s.clinic.ward.some((w) => w.patientId === patientId)) return;
    if (s.clinic.ward.length >= this.beds()) return; // waits for a bed
    s.clinic.ward.push({ patientId, citizenId: p.citizenId, name: p.name, recovery: 10, dueAt: s.hour + CHECK_EVERY, checks: 0, seen: [], admittedAt: s.hour });
  }
  /** Check-ups that are due now. */
  dueChecks(): InCare[] {
    return this.state.clinic.ward.filter((w) => this.state.hour >= w.dueAt);
  }
  /** Answer a check-up card. Returns the chosen option, for feedback. */
  checkUp(citizenId: number, cardId: string, option: number) {
    const s = this.state;
    const w = s.clinic.ward.find((x) => x.citizenId === citizenId);
    const card = CHECK_CARDS.find((c) => c.id === cardId);
    if (!w || !card) return null;
    const o = card.options[option];
    w.recovery = Math.min(100, w.recovery + CHECK_GAIN[o.score]);
    w.seen.push(card.id);
    w.checks++;
    w.dueAt = s.hour + CHECK_EVERY;
    s.clinic.checks++;
    if (o.score === 2) s.clinic.bestAnswers++;
    this.discharge();
    this.changed();
    return o;
  }
  /** Anyone at 100% goes back to work, cured. */
  private discharge() {
    const s = this.state;
    for (const w of [...s.clinic.ward]) {
      if (w.recovery < 100) continue;
      s.clinic.ward = s.clinic.ward.filter((x) => x !== w);
      const c = s.citizens[w.citizenId];
      if (c) c.hooked = false;
      const p = s.clinic.patients.find((x) => x.id === w.patientId);
      if (p) p.done = true;
      s.clinic.cured++;
      s.coins += 15;
      this.fx.push({ type: 'cured', citizenId: w.citizenId });
      this.say('cured', true);
    }
    for (const p of this.queued()) this.admit(p.id);
  }

  /** The three stars for this season. */
  stars(): { label: string; done: boolean; progress: string }[] {
    const s = this.state;
    const hooked = this.hookedCount();
    return [
      { label: 'Get everyone off the clouds', done: s.dep.active && hooked === 0 && s.dep.closedAtH !== null, progress: s.dep.active ? `${hooked} hooked` : '' },
      { label: "Help 3 people at the Healer's House", done: s.clinic.cured >= 3, progress: `${Math.min(3, s.clinic.cured)}/3` },
      { label: 'Let no more than 1 enemy through', done: s.battles > 0 && s.through <= 1, progress: s.battles ? `${s.through} through` : 'no battles yet' },
    ];
  }

  /** Healer's House: tap an organ for a symptom. */
  diagnose(patientId: number, symptom: SymptomId, organ: Organ): boolean {
    const p = this.state.clinic.patients.find((x) => x.id === patientId);
    if (!p) return false;
    const ok = diagnose(this.state.clinic, p, symptom, organ);
    this.changed();
    return ok;
  }
  /** Healer's House: choose a care plan. */
  treat(patientId: number, planId: string) {
    const p = this.state.clinic.patients.find((x) => x.id === patientId);
    if (!p) return null;
    const plan = treat(this.state.clinic, p, planId);
    if (plan.best) this.admit(p.id);
    this.changed();
    return plan;
  }
  quests(): Quest[] {
    const s = this.state;
    if (s.phase === 'build') return BUILD_QUESTS;
    if (s.phase === 'play') return playGoals(s);
    return [];
  }
  currentQuest(): Quest | null {
    const s = this.state;
    if (s.phase === 'build') return BUILD_QUESTS[s.questIndex] ?? null;
    if (s.phase === 'play') return playGoals(s).find((q) => !q.done(s)) ?? null;
    return null;
  }
  costOf(plot: string): number | null {
    const b = this.state.buildings[plot];
    const kind = plotById(plot).kind;
    const costs = KINDS[kind].cost;
    const idx = b ? b.level : 0;
    if (idx >= costs.length) return null;
    // Your first farm is free; after that farms cost coins like everything else.
    if (kind === 'farm' && !b && Object.values(this.state.buildings).some((x) => x.kind === 'farm')) return 25;
    return costs[idx];
  }
  /** Can this plot be built on (or upgraded) right now? */
  available(plot: string): boolean {
    const s = this.state;
    const p = plotById(plot);
    if (p.kind === 'well' || p.kind === 'stall') return false;
    if ((p.ring ?? 1) > s.wall) return false;
    if (s.phase === 'build') {
      // During the tutorial, only what the quests have unlocked so far.
      const unlocked = BUILD_QUESTS.slice(0, s.questIndex + 1).map((q) => q.plot);
      return unlocked.includes(plot) || !!s.buildings[plot];
    }
    if (p.kind === 'healer' || p.kind === 'field') return s.phase === 'play';
    return s.phase === 'play';
  }

  // ---------- actions ----------
  start(mode: Mode = 'season', profile: Profile = this.state.profile) {
    this.state = newState(mode, profile);
    this.state.phase = 'build';
    this.lastSampleH = -1;
    this.say('welcome');
    this.changed();
  }

  build(plot: string): boolean {
    const s = this.state;
    const cost = this.costOf(plot);
    if (cost === null || s.coins < cost || !this.available(plot)) return false;
    const p = plotById(plot);
    s.coins -= cost;
    const b = s.buildings[plot];
    if (b) b.level += 1;
    else {
      s.buildings[plot] = { plot, kind: p.kind, level: 1, stored: 0 };
      if (p.kind === 'house') this.addCitizens(plot);
      if (p.kind === 'healer' || p.kind === 'field') this.say('easier', true);
      if (p.kind === 'barracks') {
        // A barracks comes with a starting army.
        s.army.spear += 2;
        s.army.archer += 1;
      }
    }
    this.fx.push({ type: 'built', plot });
    this.checkQuests();
    this.changed();
    return true;
  }

  collect(plot: string) {
    const b = this.state.buildings[plot];
    if (!b || b.stored < 1) return;
    const amount = Math.floor(b.stored);
    b.stored -= amount;
    this.state.coins += amount;
    this.state.collected += amount;
    this.fx.push({ type: 'coins', plot, amount });
    this.checkQuests();
    this.changed();
  }

  /** Send a scout to check a source. You have 2. */
  check(sourceId: string) {
    const o = this.state.offer;
    if (o.checked.length >= 2 || o.checked.includes(sourceId)) return;
    o.checked.push(sourceId);
    this.changed();
  }

  /** The player says whether they trust a source. Returns whether they were right. */
  judge(sourceId: string, trust: boolean, actual: 'low' | 'high'): boolean {
    const right = trust === (actual === 'high');
    if (!(sourceId in this.state.offer.judged)) this.state.offer.judged[sourceId] = right;
    this.changed();
    return right;
  }
  ask(questionId: string) {
    if (!this.state.offer.asked.includes(questionId)) this.state.offer.asked.push(questionId);
    this.changed();
  }
  guess(sourceId: string, option: number) {
    if (!(sourceId in this.state.offer.guessed)) this.state.offer.guessed[sourceId] = option;
    this.changed();
  }

  decide(choice: 'accept' | 'decline') {
    const s = this.state;
    s.offer.decision = choice;
    s.dep.active = true;
    s.dep.startedH = s.hour;
    s.dep.source = choice === 'accept' ? 'well' : 'stall';
    const plot = choice === 'accept' ? 'square' : 'stall';
    s.buildings[plot] = { plot, kind: choice === 'accept' ? 'well' : 'stall', level: 1, stored: 0 };
    for (const c of s.citizens) c.hooked = choice === 'accept' || c.young;
    // The gift comes with a first supply.
    s.dep.s = { tol: 0, craving: 0, buzz: 0, supply: TUNE.dosesPerRestock, untilDose: 0.6 };
    s.phase = 'play';
    this.changed();
  }

  answerRestock(yes: boolean) {
    const s = this.state;
    const p = s.dep.pending;
    if (!p) return;
    if (yes) {
      if (s.coins < p.price) return;
      this.payRestock(p.price);
      if (s.dep.restocks >= TUNE.standingOrderAfter && !s.dep.standingOrder) {
        s.dep.standingOrder = true;
        this.sign('auto');
        this.say('auto');
      }
    } else {
      s.dep.skipped++;
      s.dep.attackAt ??= s.hour + 5;
      this.say('skipped', true);
    }
    s.dep.pending = null;
    this.changed();
  }

  cancelStandingOrder() {
    this.state.dep.standingOrder = false;
    this.changed();
  }

  /** Close the well (or shut the stall) for good. */
  closeSupply() {
    const s = this.state;
    if (!s.dep.active || s.dep.closedAtH !== null) return;
    s.dep.closedAtH = s.hour;
    s.dep.attackAt ??= s.hour + 4;
    s.dep.standingOrder = false;
    s.dep.pending = null;
    s.dep.s.supply = 0;
    const plot = s.dep.source === 'well' ? 'square' : 'stall';
    delete s.buildings[plot];
    this.say('closed', true);
    this.changed();
  }

  buyUpgrade(kind: 'bows' | 'spears' | 'shields') {
    const s = this.state;
    const cost = TUNE.upgradeCost[kind];
    if (s.upgrades[kind] >= 1 || s.coins < cost) return;
    s.coins -= cost;
    s.upgrades[kind] = 1;
    this.changed();
  }

  /** Kingdom mode: move the palisade out to claim more land. */
  canExtendWall(): boolean {
    const s = this.state;
    const next = WALLS[s.wall];
    return !!next && s.buildings.castle.level > s.wall && s.coins >= next.cost && s.phase === 'play';
  }
  extendWall() {
    const s = this.state;
    if (!this.canExtendWall()) return;
    s.coins -= WALLS[s.wall].cost;
    s.wall += 1;
    this.fx.push({ type: 'built', plot: 'castle' });
    this.say('wall', true);
    this.save();
    this.changed();
  }

  /** Kingdom mode: the next VYBE season. Your kingdom carries over. */
  nextSeason() {
    const s = this.state;
    const keep = newState(s.mode, s.profile);
    delete s.buildings.square;
    delete s.buildings.stall;
    for (const c of s.citizens) c.hooked = false;
    Object.assign(s, {
      phase: 'play',
      season: s.season + 1,
      seasonStartH: s.hour,
      offerIn: 40,
      offer: keep.offer,
      dep: keep.dep,
      battle: null,
      report: null,
      clinic: keep.clinic,
      battles: 0,
      stopped: 0,
      through: 0,
      signs: keep.signs,
      samples: [],
      said: [],
      ending: null,
      paused: false,
    } satisfies Partial<State>);
    this.lastSampleH = -1;
    this.say('peace', true);
    this.save();
    this.changed();
  }

  /** From the end of a Season: keep this kingdom and carry on in Kingdom mode. */
  toKingdom() {
    this.state.mode = 'kingdom';
    this.nextSeason();
  }

  // ---------- saving (stays on this device) ----------
  // Each mode keeps its own save, so a reload carries on where you were.
  // A finished season's save is cleared; a kingdom's carries on.
  static saveKey = (mode: Mode) => `haven.${mode}.v1`;
  save() {
    const s = this.state;
    if (s.phase === 'title') return;
    try {
      if (s.mode === 'season' && s.phase === 'end') localStorage.removeItem(Game.saveKey('season'));
      else localStorage.setItem(Game.saveKey(s.mode), JSON.stringify(s));
    } catch {
      /* storage can be full or blocked; the game still works */
    }
  }
  static hasSave(mode: Mode): boolean {
    try {
      return !!localStorage.getItem(Game.saveKey(mode));
    } catch {
      return false;
    }
  }
  static clearSaves() {
    try {
      for (const m of ['season', 'kingdom'] as Mode[]) localStorage.removeItem(Game.saveKey(m));
    } catch {
      /* nothing to clear */
    }
  }
  load(mode: Mode): boolean {
    try {
      const raw = localStorage.getItem(Game.saveKey(mode));
      if (!raw) return false;
      const loaded = JSON.parse(raw) as State;
      this.state = { ...newState(mode), ...loaded, mode, paused: false, steward: null };
      if (this.state.phase === 'title') this.state.phase = mode === 'kingdom' ? 'play' : 'build';
      this.lastSampleH = -1;
      this.changed();
      return true;
    } catch {
      return false;
    }
  }
  private saveIn = 5;

  // ---------- shop ----------
  /** The next empty plot where a building of this kind can go, if any. */
  freePlotFor(kind: Kind): string | null {
    const p = PLOTS.find((q) => q.kind === kind && !this.state.buildings[q.id] && this.available(q.id));
    return p ? p.id : null;
  }
  boostActive(id: string): boolean {
    return this.state.boosts.some((b) => b.id === id && b.until > this.state.hour);
  }
  buyBoost(id: string): boolean {
    const s = this.state;
    const b = boostById(id);
    if (!b || s.phase !== 'play' || s.coins < b.cost || this.boostActive(id)) return false;
    s.coins -= b.cost;
    s.boosts = s.boosts.filter((x) => x.until > s.hour);
    s.boosts.push({ id, until: s.hour + b.hours });
    this.changed();
    return true;
  }

  // ---------- presenter shortcuts (for demos) ----------
  /** Finish the tutorial at once: build what the quests ask for. */
  skipTutorial() {
    const s = this.state;
    if (s.phase !== 'build') return;
    s.coins += 200;
    s.collected = Math.max(1, s.collected);
    for (const q of BUILD_QUESTS) {
      this.checkQuests();
      if (q.id === 'castle') {
        if (s.buildings.castle.level < 2) this.build('castle');
      } else if (q.plot && !s.buildings[q.plot]) this.build(q.plot);
    }
    this.checkQuests();
    this.changed();
  }
  /**
   * Presenter tool: jump straight to a moment in the story, for demos.
   * Each jump builds on the one before, so the state always makes sense.
   */
  demoJump(to: 'offer' | 'hooked' | 'hospital' | 'battle' | 'end') {
    const s = this.state;
    // The presenter menu pauses the game, and the clock only runs unpaused.
    s.paused = false;
    s.meet = null;
    s.report = null;
    const toOffer = () => {
      if (s.phase === 'build') this.skipTutorial();
      for (let i = 0; i < 200 && s.phase === 'build'; i++) {
        if (s.shipAt !== null) s.shipAt = Math.min(s.shipAt, 0.01);
        this.tick(0.1);
      }
    };
    const toHooked = (choice: 'accept' | 'decline') => {
      toOffer();
      if (this.state.phase === 'offer') this.decide(choice);
      this.state.coins = Math.max(this.state.coins, 800);
      for (const p of ['house2', 'house3', 'healer', 'barracks', 'tower2']) if (!this.state.buildings[p]) this.build(p);
      if (this.state.dep.closedAtH === null && this.state.signs.more === null) this.fastForward(60, true);
      this.state.coins = Math.max(this.state.coins, 800);
    };
    if (to === 'offer') {
      if (s.phase !== 'build') this.start(s.mode, s.profile);
      toOffer();
    } else if (to === 'hooked') toHooked('accept');
    else if (to === 'hospital') {
      toHooked('accept');
      const c = this.state.clinic;
      for (let i = 0; i < 6 && !this.waiting().length; i++) {
        c.nextIn = 0;
        this.fastForward(1, true);
      }
    } else if (to === 'battle') {
      if (!this.state.dep.active) toHooked('decline');
      for (const k of ['spear', 'spear', 'archer', 'archer', 'rider'] as Troop[]) this.train(k);
      this.state.dep.attackAt = this.state.hour + 0.05;
      this.fastForward(0.2, true);
    } else {
      toHooked('accept');
      this.closeSupply();
      this.state.ending = 'clear';
      this.state.phase = 'end';
    }
    this.state.paused = false;
    this.changed();
  }

  /** Jump ahead a few game hours (answers restocks with yes; `skip` also closes battle cards). */
  fastForward(hours: number, skip = false) {
    const s = this.state;
    if (s.phase !== 'play') return;
    const steps = Math.round((hours * TUNE.hourSeconds) / 0.1);
    for (let i = 0; i < steps && !s.ending; i++) {
      if (s.dep.pending) this.answerRestock(s.coins >= s.dep.pending.price);
      if (skip) {
        s.meet = null;
        s.report = null;
      }
      this.tick(0.1 / s.speed);
    }
    this.changed();
  }

  togglePause() {
    this.state.paused = !this.state.paused;
    this.changed();
  }
  toggleSpeed() {
    this.state.speed = this.state.speed === 1 ? 2 : 1;
    this.changed();
  }
  finish() {
    this.state.phase = 'end';
    this.changed();
  }

  // ---------- the clock ----------
  /** Advance by `dt` real seconds. */
  tick(dtReal: number) {
    const s = this.state;
    if (s.paused || s.phase === 'title' || s.phase === 'offer' || s.phase === 'end') return;
    // Waiting for the ruler (a restock, a new enemy, the battle report), or the story is over.
    if (s.dep.pending || s.meet || s.report || s.ending) return;
    const dt = Math.min(0.1, dtReal) * s.speed;

    this.lineAge += dtReal;
    if (s.lines.length && this.lineAge > 4.5) {
      this.nextLine();
      this.changed();
    }
    this.produce(dt);

    if (s.phase === 'build') {
      if (s.shipAt !== null) {
        s.shipAt -= dt;
        if (s.shipAt <= 0) {
          s.shipAt = null;
          s.phase = 'offer';
          this.changed();
        }
      }
      this.tickChanged(dt);
      return;
    }

    // phase === 'play': the clock runs
    if (s.offerIn !== null) {
      s.offerIn -= dt;
      if (s.offerIn <= 4 && !s.said.includes('caravan')) this.say('caravan');
      if (s.offerIn <= 0) {
        s.offerIn = null;
        s.phase = 'offer';
        this.changed();
        return;
      }
    }
    const before = s.hour;
    let hours = dt / TUNE.hourSeconds;
    // Time stands still during a battle, so nothing else interrupts it.
    if (s.battle) hours = 0;
    s.hour += hours;
    this.crossed(before, s.hour);
    this.maybeAttack();
    this.stepDep(hours);
    this.stepBattle(dt);
    this.sample();
    this.saveIn -= dt;
    if (this.saveIn <= 0) {
      this.saveIn = 5;
      this.save();
    }
    const ended = this.checkEnd();
    if (ended || s.dep.pending) this.changed();
    else this.tickChanged(dt);
  }

  private produce(dt: number) {
    const s = this.state;
    const prod = D.productivity(this.mood());
    for (const b of Object.values(s.buildings)) {
      const k = KINDS[b.kind];
      if (!k.rate) continue;
      // The opening goes quicker, so the story arrives while it's still fresh.
      const boost = (b.kind === 'farm' ? farmMultiplier(s.boosts, s.hour) : 1) * (s.phase === 'build' ? TUNE.buildRush : 1);
      b.stored = Math.min(k.cap * b.level * boost, b.stored + k.rate * b.level * prod * boost * dt);
      if (s.autoCollect && b.stored >= Math.min(10, k.cap * b.level * 0.5)) {
        const amount = Math.floor(b.stored);
        b.stored -= amount;
        s.coins += amount;
        s.collected += amount;
        this.fx.push({ type: 'coins', plot: b.plot, amount });
      }
    }
  }
  /** How hard your people are working, as a share of normal (1 = 100%). */
  workRate(): number {
    return D.productivity(this.mood());
  }
  canAutoCollect(): boolean {
    return this.state.phase === 'play' || this.state.questIndex > 1;
  }
  toggleAuto() {
    if (!this.canAutoCollect()) return;
    this.state.autoCollect = !this.state.autoCollect;
    this.changed();
  }

  /** Things that happen at set times of day. */
  private crossed(from: number, to: number) {
    const s = this.state;
    const passed = (hourOfDay: number) => {
      const target = Math.floor(from / 24) * 24 + hourOfDay;
      return (from < target && to >= target) || (from < target + 24 && to >= target + 24);
    };
    if (passed(TUNE.restockHour) && s.dep.active && s.dep.closedAtH === null) this.morningRestock();

    if (passed(12) && s.signs.auto !== null && !s.said.includes('denial') && day(s.hour) > day(s.signs.auto)) this.say('denial');
    if (passed(12) && s.dep.closedAtH !== null) {
      if (!this.state.buildings.healer || !this.state.buildings.field) this.say('support');
      else this.say('withdrawal');
    }
  }

  private morningRestock() {
    const s = this.state;
    const daysHooked = Math.floor((s.hour - s.dep.startedH) / 24);
    const price = D.pricePerCitizen(daysHooked, s.dep.s.tol) * this.hookedCount();
    if (s.dep.standingOrder) {
      if (s.coins >= price) this.payRestock(price);
      else this.say('broke', true);
      return;
    }
    s.dep.pending = { price };
  }

  private payRestock(price: number) {
    const s = this.state;
    s.coins -= price;
    s.dep.paid += price;
    s.dep.restocks++;
    s.dep.s.supply += TUNE.dosesPerRestock;
    if (price > 0) {
      this.sign('paying');
      this.say('paying');
    }
  }

  private stepDep(hours: number) {
    const s = this.state;
    if (!s.dep.active) return;
    const supplyOn = s.dep.closedAtH === null;
    const r = D.stepDependence(s.dep.s, hours, supplyOn, this.support());
    this.stepEffects(hours, r.dosed);
    if (r.dosed) {
      this.fx.push({ type: 'dose' });
      if (this.sign('buzz')) this.say('buzz');
      if (s.dep.s.tol >= 0.3 && this.sign('more')) this.say('more');
    }
    if (s.dep.s.craving > 25 && supplyOn && this.sign('grumpy')) this.say('grumpy');
    if (!supplyOn && D.isRecovered(s.dep.s)) {
      // Withdrawal has passed for everyone left: they're back to normal.
      const inCare = new Set(s.clinic.ward.map((w) => w.citizenId));
      for (const c of s.citizens) if (c.hooked && !inCare.has(c.id)) c.hooked = false;
    }
    if (supplyOn && this.workRate() < 0.88 && !s.said.includes('slow')) this.say('slow');
    this.stepClinic(hours, supplyOn);
  }

  /** Count the effects as they happen: coughs, arguments, bad nights and litter. */
  private stepEffects(hours: number, dosed: boolean) {
    const s = this.state;
    const e = s.effects;
    const hooked = this.hookedCount();
    const d = s.dep.s;
    e.coughs += hooked * d.tol * hours * 0.35;
    if (d.craving > 25) e.arguments += hooked * hours * 0.12;
    if (isNight(s.hour) && d.craving > 20) e.badNights += hours / 9;
    if (dosed) e.litter += hooked * 0.5;
  }
  /** Shop: everyone pitches in to clear the empty clouds off the streets. */
  cleanUp(): boolean {
    const s = this.state;
    const cost = 20;
    if (s.coins < cost || s.effects.litter - s.effects.cleaned < 1) return false;
    s.coins -= cost;
    s.effects.cleaned = s.effects.litter;
    this.changed();
    return true;
  }

  private stepClinic(hours: number, supplyOn: boolean) {
    const s = this.state;
    const c = s.clinic;
    if (!s.buildings.healer) return;
    // People in beds recover a little on their own; check-ups do most of it.
    const support = this.support();
    for (const w of [...c.ward]) {
      w.recovery = Math.min(100, w.recovery + hours * (0.5 + support * 1.2));
      if (s.hour > w.dueAt + CHECK_GRACE) {
        if (supplyOn) {
          // Nobody checked on them, and the well is right there.
          c.ward = c.ward.filter((x) => x !== w);
          const p = c.patients.find((x) => x.id === w.patientId);
          if (p) p.done = true;
          c.walkedOut++;
          this.say('walkout', true);
        } else {
          w.recovery = Math.max(0, w.recovery - 15);
          w.dueAt = s.hour + CHECK_EVERY / 2;
        }
      } else if (s.hour >= w.dueAt && !s.said.includes('checkup')) this.say('checkup');
    }
    this.discharge();
    c.nextIn -= hours;
    if (c.nextIn > 0 || this.waiting().length >= 3) return;
    const busy = new Set(c.patients.map((p) => p.citizenId));
    const who = s.citizens.find((x) => x.hooked && !busy.has(x.id));
    if (!who) return;
    const d = s.dep.s;
    makePatient(c, who.id, symptomsFor(d.tol, d.craving, d.buzz, supplyOn, who.id + c.nextId));
    c.nextIn = 6;
    this.say('patient');
  }

  /** What you bring to a battle: troops, towers, the gate and upgrades. */
  private battleSetup(): BattleSetup {
    const s = this.state;
    const towers = PLOTS.filter((p) => p.kind === 'tower' && s.buildings[p.id]).map((p) => ({ x: p.x, z: p.z }));
    const bows = Math.min(TUNE.towerDamage.length - 1, s.upgrades.bows + boostTotal(s.boosts, s.hour, 'arrows'));
    return { army: { ...s.army }, towers, gateZ: gateZ(s.wall), gateHp: 140 + 60 * (s.wall - 1), spears: s.upgrades.spears, bows, shields: s.upgrades.shields };
  }

  // ---------- the army ----------
  /** How big your kingdom is, 1 and up: castle level plus how far the walls have moved out. */
  kingdomLevel(): number {
    const s = this.state;
    return s.buildings.castle.level + (s.wall - 1);
  }
  /**
   * Army space grows with your kingdom: citizens who can serve, the castle,
   * a bigger barracks, and how well your people are. Hooked, unhappy people
   * make a smaller army.
   */
  /** Every barracks you've built (one per wall ring at most). */
  barracksList(): Building[] {
    return Object.values(this.state.buildings).filter((b) => b.kind === 'barracks');
  }
  hasBarracks(): boolean {
    return this.barracksList().length > 0;
  }
  armySpace(): { citizens: number; castle: number; barracks: number; wellbeing: number; total: number } {
    const s = this.state;
    const all = this.barracksList();
    if (!all.length) return { citizens: 0, castle: 0, barracks: 0, wellbeing: 1, total: 0 };
    const citizens = Math.floor(s.citizens.length / 2);
    const castle = s.buildings.castle.level * 2;
    // Each barracks level adds room, so a second or third barracks grows the army.
    const barracks = all.reduce((n, b) => n + b.level * 3, 0);
    const wellbeing = Math.max(0.6, Math.min(1.2, this.mood() / 70));
    return { citizens, castle, barracks, wellbeing, total: Math.round((citizens + castle + barracks) * wellbeing) };
  }
  armyCap(): number {
    return this.armySpace().total;
  }
  armySize(): number {
    const a = this.state.army;
    return (Object.keys(a) as Troop[]).reduce((n, k) => n + a[k] * TROOPS[k].space, 0);
  }
  canTrain(kind: Troop): boolean {
    const s = this.state;
    const t = TROOPS[kind];
    return this.hasBarracks() && !s.battle && s.buildings.castle.level >= t.castle && this.armySize() + t.space <= this.armyCap() && s.coins >= t.cost;
  }
  train(kind: Troop): boolean {
    if (!this.canTrain(kind)) return false;
    this.state.coins -= TROOPS[kind].cost;
    this.state.army[kind]++;
    this.fx.push({ type: 'built', plot: 'barracks' });
    this.changed();
    return true;
  }
  /** Answer a saying-no drill card. A great answer trains a free Spear guard. */
  drill(cardId: string, option: number) {
    const s = this.state;
    const card = DRILL_CARDS.find((c) => c.id === cardId);
    if (!card) return null;
    const o = card.options[option];
    s.drills.done++;
    let trained = false;
    if (o.score === 2) {
      s.drills.best++;
      if (this.armySize() + TROOPS.spear.space <= this.armyCap()) {
        s.army.spear++;
        trained = true;
      }
    }
    this.changed();
    return { ...o, trained };
  }

  /** From the Learn menu: a few practice crates if there are none to check. */
  practiceCrates() {
    if (this.state.crates > 0) return;
    this.state.crates = 3;
    this.changed();
  }

  /** Inspect the next seized crate. `illegal` is the player's call. */
  inspect(illegal: boolean) {
    const s = this.state;
    if (s.crates <= 0) return null;
    const crate = crateAt(s.inspected.done);
    const reasons = broken(crate);
    const right = illegal === reasons.length > 0;
    s.crates--;
    s.inspected.done++;
    if (right) {
      s.inspected.right++;
      s.coins += 8;
    }
    this.changed();
    return { crate, reasons, right };
  }

  /** What the scouts say is coming next, and in how many hours, once VYBE is angry. */
  scoutReport(): { wave: Partial<Record<Enemy, number>>; inHours: number } | null {
    const s = this.state;
    if (s.battle || s.dep.attackAt === null) return null;
    return { wave: waveSummary(s.battles, this.kingdomLevel()), inHours: Math.max(0, Math.ceil(s.dep.attackAt - s.hour)) };
  }

  /** The Cloud Legion attacks when it's due, day or night. */
  private maybeAttack() {
    const s = this.state;
    if (s.battle || s.dep.attackAt === null || s.hour < s.dep.attackAt) return;
    s.battle = startBattle(this.battleSetup(), s.battles, this.kingdomLevel());
    s.battles++;
    // Once the well is shut, VYBE keeps coming back about every half a day.
    s.dep.attackAt = s.dep.closedAtH !== null ? s.hour + 14 : null;
    this.say('raid', true);
  }
  /** Use one of Captain Ash's abilities during a battle. */
  castAbility(a: Ability) {
    const s = this.state;
    if (!s.battle) return;
    for (const e of useAbility(s.battle, this.battleSetup(), a)) this.fx.push(e);
    this.changed();
  }

  closeReport() {
    this.state.report = null;
    this.changed();
  }
  closeMeet() {
    this.state.meet = null;
    this.changed();
  }

  private stepBattle(dt: number) {
    const s = this.state;
    const b = s.battle;
    if (!b) return;
    for (const e of stepBattle(b, this.battleSetup(), dt)) {
      this.fx.push(e);
      if (e.type === 'new-enemy' && !s.seenEnemies.includes(e.kind)) {
        s.seenEnemies.push(e.kind);
        s.meet = e.kind;
      }
      if (e.type === 'fog') {
        // A cloud landed in town: someone new gets hooked.
        s.through++;
        D.relapse(s.dep.s);
        const inCare = new Set(s.clinic.ward.map((w) => w.citizenId));
        const target = s.citizens.find((c) => !c.hooked && !inCare.has(c.id));
        if (target) target.hooked = true;
        s.coins = Math.max(0, s.coins - 5);
      }
    }
    if (b.over) {
      s.stopped += b.defeated;
      s.coins += b.loot;
      for (const k of Object.keys(b.lost) as Troop[]) s.army[k] = Math.max(0, s.army[k] - b.lost[k]);
      s.report = makeReport(b);
      s.crates += Math.min(3, b.defeated);
      s.battle = null;
      this.say(b.over === 'held' ? 'held' : 'through', true);
    }
  }

  private sample() {
    const s = this.state;
    const h = Math.floor(s.hour);
    if (h === this.lastSampleH) return;
    this.lastSampleH = h;
    const hooked = s.dep.active && this.hookedCount() > 0;
    s.samples.push({
      h,
      mood: hooked ? this.hookedMood() : this.mood(),
      normal: hooked ? D.normalMood(s.dep.s.tol) : 70,
    });
  }

  /** Returns true when the game has just ended. */
  private checkEnd(): boolean {
    const s = this.state;
    if (s.ending) return false;
    if (s.dep.closedAtH !== null && s.battles > 0 && !s.battle && this.hookedCount() === 0) {
      s.ending = 'clear';
      this.say('clear', true);
      return true;
    }
    if (s.dep.active && (s.hour - s.seasonStartH) / 24 >= TUNE.lastDay - 1) {
      s.ending = 'time';
      return true;
    }
    return false;
  }

  private checkQuests() {
    const s = this.state;
    if (s.phase !== 'build') return;
    while (s.questIndex < BUILD_QUESTS.length && BUILD_QUESTS[s.questIndex].done(s)) {
      const q = BUILD_QUESTS[s.questIndex];
      s.coins += q.reward;
      this.fx.push({ type: 'quest', text: q.text });
      s.questIndex++;
      const next = BUILD_QUESTS[s.questIndex];
      if (next) this.say(`q-${next.id}`);
    }
    if (s.questIndex >= BUILD_QUESTS.length && s.shipAt === null) {
      s.shipAt = 2.5;
      this.say('ship', true);
    }
  }

  private addCitizens(home: string) {
    const s = this.state;
    for (let i = 0; i < TUNE.citizensPerHouse; i++) {
      const id = s.citizens.length;
      const young = id % 3 === 1;
      const hooked = s.dep.active && s.dep.closedAtH === null && (s.dep.source === 'well' || young);
      s.citizens.push({ id, home, young, hooked });
    }
  }

  /** Record the first time a sign appears. Returns true if it is new. */
  private sign(id: SignId): boolean {
    if (this.state.signs[id] !== null) return false;
    this.state.signs[id] = this.state.hour;
    return true;
  }

  /** Queue one of Bram's lines. They show one at a time so none get lost. */
  private say(key: string, repeat = false) {
    const s = this.state;
    if (!repeat && s.said.includes(key)) return;
    if (!s.said.includes(key)) s.said.push(key);
    const text = STEWARD[key];
    if (!text) return;
    // A newer tutorial hint replaces an older one that hasn't been shown yet.
    if (key.startsWith('q-')) s.lines = s.lines.filter((l) => !l.key.startsWith('q-'));
    s.lines.push({ key, text });
    // A tutorial hint is out of date the moment the next one arrives, so it goes straight away.
    const hint = (k?: string) => k === 'welcome' || !!k?.startsWith('q-');
    if (!s.steward || this.lineAge > 1.2 || (hint(key) && hint(s.steward.key))) this.nextLine();
  }
  private lineAge = 0;
  private nextLine() {
    const s = this.state;
    const l = s.lines.shift();
    if (!l) return;
    s.steward = { ...l, n: (s.steward?.n ?? 0) + 1 };
    this.lineAge = 0;
  }

}

export { SIGN_ORDER };

export interface BattleReport {
  held: boolean;
  defeated: number;
  lost: Record<Troop, number>;
  loot: number;
  /** What got through, and the troop (and real-life skill) that beats it. */
  lessons: { enemy: Enemy; troop: Troop | 'tower' }[];
}

function makeReport(b: BattleState): BattleReport {
  const lessons: BattleReport['lessons'] = [];
  for (const k of Object.keys(b.leaked) as Enemy[]) {
    const troop = (Object.keys(TROOPS) as Troop[]).find((t) => TROOPS[t].beats === k);
    lessons.push({ enemy: k, troop: troop ?? 'tower' });
  }
  return { held: b.over === 'held', defeated: b.defeated, lost: { ...b.lost }, loot: b.loot, lessons };
}

export { ENEMIES, TROOPS };

export interface Effects {
  coughs: number;
  arguments: number;
  /** Nights spent restless because of cravings. */
  badNights: number;
  /** Empty clouds thrown away. */
  litter: number;
  /** How much of the litter has been cleaned up. */
  cleaned: number;
}
