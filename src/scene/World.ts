// The 3D island. Reads the game state every frame and draws it.
// Owns the camera controls (drag, pinch, wheel, keys) and tapping on plots.

import * as THREE from 'three';
import { PLOTS, ROAD, WALLS, gateZ, plotById } from '../game/config';
import { FxEvent, Game, clock } from '../game/game';
import { ModelName, model } from './assets';
import { PINK, makeBuilding } from './buildings';
import { ArmyView } from './army';
import { Arrows, Puffs, softTexture } from './fx';
import { animateWalk, makeBadge, makePerson } from './people';

interface Walker {
  g: THREE.Group;
  id: number;
  x: number;
  z: number;
  tx: number;
  tz: number;
  wait: number;
  phase: number;
  /** Heading to the well for a dose. */
  dosing: boolean;
  /** Seconds left stopped to talk or cough. */
  hold: number;
  coughIn: number;
  hit: THREE.Mesh;
  grumpy: THREE.Sprite;
  happy: THREE.Sprite;
}

const SKY = {
  day: new THREE.Color(0x9fd8f2),
  dusk: new THREE.Color(0xf2a98a),
  night: new THREE.Color(0x182241),
};

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.5, 500);
  onPick: (plot: string) => void = () => {};
  onCitizen: (id: number) => void = () => {};
  private goal: { x: number; z: number; dist: number } | null = null;
  /** Called after every frame, for HTML overlays that follow 3D points. */
  private frameFns = new Set<() => void>();
  addFrameListener(fn: () => void): () => void {
    this.frameFns.add(fn);
    return () => this.frameFns.delete(fn);
  }
  /** Every game event, for sounds and UI feedback. */
  onFx: (e: FxEvent) => void = () => {};

  private target = new THREE.Vector3(0, 0, 0.8);
  private dist = 40;
  /** Diamond view, like classic base-builders: the map is turned 45 degrees. */
  private yaw = Math.PI / 4;
  private pitch = 0.86;
  private hemi = new THREE.HemisphereLight(0xe4f4ff, 0x7c9a56, 1.25);
  private sun = new THREE.DirectionalLight(0xffeccc, 2.4);
  private buildings = new Map<string, { g: THREE.Group; key: string; born: number }>();
  private pads = new Map<string, THREE.Mesh>();
  private walkers: Walker[] = [];
  private army = new ArmyView((x, z) => this.puffs.spawn(x, 0.4, z, PINK, 10, 0.9, 0.8));
  private archers = new Map<string, THREE.Group>();
  private lanternGlows: THREE.Sprite[] = [];
  private haze: THREE.Sprite[] = [];
  private wagon = new THREE.Group();
  private wagonZ = 70;
  private territory!: THREE.Mesh;
  private palisade: THREE.Group | null = null;
  private wallLevel = 0;
  private wallColor = -1;
  /** Empty clouds thrown on the streets (instanced, shown up to the litter count). */
  private litter!: THREE.InstancedMesh;
  private puffs = new Puffs();
  private arrows = new Arrows();
  private pickables: THREE.Object3D[] = [];
  private bounceWalker: { w: Walker; t: number } | null = null;
  private bounces = new Map<string, number>();
  /** Camera shake (0 to 1, squared when applied) and slow motion, for big moments. */
  private trauma = 0;
  private slowFor = 0;
  private ripples: { m: THREE.Mesh; t: number }[] = [];
  private ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private raycaster = new THREE.Raycaster();
  private clockT = 0;
  private raf = 0;
  private last = performance.now();
  private pointers = new Map<number, { x: number; y: number }>();
  private down: { x: number; y: number; t: number; moved: number } | null = null;
  private keys = new Set<string>();

  constructor(private host: HTMLElement, private game: Game) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.touchAction = 'none';

    this.scene.background = SKY.day.clone();
    this.scene.fog = new THREE.Fog(SKY.day.clone(), 58, 130);
    this.sun.position.set(-20, 30, 2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -22;
    sc.right = sc.top = 22;
    sc.near = 1;
    sc.far = 90;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.hemi, this.sun, this.puffs.group, this.arrows.group, this.army.group);

    this.buildLand();
    this.buildLitter();
    this.buildPads();
    this.buildWagon();
    this.bindInput();
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  // ---------- setup ----------
  private buildLand() {
    // Endless grassland: wild meadow outside, mown grass inside the palisade.
    const wild = new THREE.Mesh(new THREE.CircleGeometry(260, 64), new THREE.MeshStandardMaterial({ map: grassTexture('#6fb44f', 60), roughness: 1 }));
    wild.rotation.x = -Math.PI / 2;
    wild.receiveShadow = true;
    this.territory = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshStandardMaterial({ map: grassTexture('#82c95e', 5), roughness: 1 }));
    this.territory.rotation.x = -Math.PI / 2;
    this.territory.position.y = 0.004;
    this.territory.receiveShadow = true;
    this.scene.add(wild, this.territory);

    const dirt = new THREE.MeshStandardMaterial({ color: 0xd2ac72, roughness: 1 });
    const stone = new THREE.MeshStandardMaterial({ color: 0xded6c6, roughness: 1 });
    // The road from the border to the square.
    for (let i = 0; i < ROAD.length - 1; i++) {
      const [x1, z1] = ROAD[i];
      const [x2, z2] = ROAD[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, len), dirt);
      seg.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
      seg.receiveShadow = true;
      this.scene.add(seg);
    }
    const far = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 80), dirt);
    far.position.set(0, 0.02, ROAD[0][1] + 40);
    this.scene.add(far);
    // Paths to the castle and between the houses.
    const paths: [number, number, number, number][] = [
      [0, -1.6, 0, -4.6],
      [-1.8, 0.4, -6.2, 0.4],
      [1.8, 0.4, 6.2, 0.4],
    ];
    for (const [x1, z1, x2, z2] of paths) {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(x1 === x2 ? 1.0 : len, 0.04, x1 === x2 ? len : 1.0), dirt);
      seg.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
      seg.receiveShadow = true;
      this.scene.add(seg);
    }
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.06, 40), stone);
    plaza.position.set(0, 0.03, 0.4);
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Lanterns along the road; they glow at night.
    for (const [x, z] of [[-1, 3.2], [1, 5.6], [-1, 8.4], [1.1, 13.6], [-1.1, 17.4], [1.1, 21.6], [-2.6, -0.6], [2.6, 1.6]] as [number, number][]) {
      const l = model('town/lantern', { h: 1.1 });
      l.position.set(x, 0, z);
      this.scene.add(l);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: 0xffc46b, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      glow.position.set(x, 1.0, z);
      glow.scale.setScalar(1.6);
      this.scene.add(glow);
      this.lanternGlows.push(glow);
    }

    // A forest beyond the land you can claim, in clumps, plus flowers in the meadow.
    const r = rng(7);
    const outer = WALLS[WALLS.length - 1].r + 2.2;
    const nearRoad = (x: number, z: number) => Math.abs(x) < 2.4 && z > 0;
    const trees: ModelName[] = ['town/tree', 'town/tree-high', 'castle/tree-large', 'castle/tree-small'];
    for (let c = 0; c < 46; c++) {
      const a = r() * Math.PI * 2;
      const rad = outer + 1 + r() * 20;
      const cx = Math.cos(a) * rad;
      const cz = Math.sin(a) * rad;
      const n = 2 + Math.floor(r() * 5);
      for (let i = 0; i < n; i++) {
        const x = cx + (r() - 0.5) * 5;
        const z = cz + (r() - 0.5) * 5;
        if (Math.hypot(x, z) < outer || nearRoad(x, z)) continue;
        const t = model(trees[Math.floor(r() * trees.length)], { h: 1.8 + r() * 1.6 });
        t.position.set(x, 0, z);
        t.rotation.y = r() * 6;
        this.scene.add(t);
      }
    }
    this.scatterMeadow(r, outer);
  }

  /** Grass tufts, flowers and a few rocks, instanced so they cost almost nothing. */
  private scatterMeadow(r: () => number, outer: number) {
    const blocked = (x: number, z: number) =>
      (Math.abs(x) < 2.2 && z > -1) ||
      Math.hypot(x, z - 0.4) < 2.8 ||
      PLOTS.some((p) => Math.hypot(p.x - x, p.z - z) < 2.0) ||
      WALLS.some((w) => Math.abs(Math.hypot(x, z) - w.r) < 0.6);
    const spots = (n: number, rMin: number, rMax: number) => {
      const out: [number, number][] = [];
      for (let i = 0; i < n * 3 && out.length < n; i++) {
        const a = r() * Math.PI * 2;
        const rad = rMin + Math.sqrt(r()) * (rMax - rMin);
        const x = Math.cos(a) * rad;
        const z = Math.sin(a) * rad;
        if (!blocked(x, z)) out.push([x, z]);
      }
      return out;
    };
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    // Grass tufts
    const tuftSpots = spots(520, 2, outer + 14);
    const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 0.28, 4), new THREE.MeshStandardMaterial({ color: 0x5c9e3e, flatShading: true }), tuftSpots.length * 3);
    let i = 0;
    for (const [x, z] of tuftSpots) {
      for (let k = 0; k < 3; k++) {
        const sc = 0.7 + r() * 0.6;
        q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5));
        m.compose(new THREE.Vector3(x + (r() - 0.5) * 0.25, 0.12 * sc, z + (r() - 0.5) * 0.25), q, new THREE.Vector3(sc, sc, sc));
        tuft.setMatrixAt(i++, m);
      }
    }
    this.scene.add(tuft);
    // Flowers: little coloured heads on stems
    const colours = [0xff6b6b, 0xffd23f, 0xffffff, 0xc77dff, 0xff9f1c];
    const flowerSpots = spots(260, 3, outer + 10);
    const heads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ flatShading: true }), flowerSpots.length);
    const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 3), new THREE.MeshStandardMaterial({ color: 0x4f8a35 }), flowerSpots.length);
    q.identity();
    flowerSpots.forEach(([x, z], j) => {
      m.compose(new THREE.Vector3(x, 0.24, z), q, new THREE.Vector3(1, 1, 1));
      heads.setMatrixAt(j, m);
      heads.setColorAt(j, new THREE.Color(colours[j % colours.length]));
      m.compose(new THREE.Vector3(x, 0.11, z), q, new THREE.Vector3(1, 1, 1));
      stems.setMatrixAt(j, m);
    });
    this.scene.add(heads, stems);
    // A few rocks out in the meadow
    for (const [x, z] of spots(26, 13, outer + 12)) {
      const o = model('castle/rocks-large', { w: 0.6 + r() * 0.8 });
      o.position.set(x, 0, z);
      o.rotation.y = r() * 6;
      this.scene.add(o);
    }
  }

  /** Small pink empty vapes dropped around town, revealed as litter grows. */
  private buildLitter() {
    const max = 160;
    const geo = new THREE.CapsuleGeometry(0.035, 0.11, 3, 6).rotateZ(Math.PI / 2);
    this.litter = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: PINK, roughness: 0.5 }), max);
    const r = rng(99);
    const m = new THREE.Matrix4();
    for (let i = 0; i < max; i++) {
      // Most of it near the well and the houses; some anywhere in town.
      const a = r() * Math.PI * 2;
      const rad = i % 3 ? 1.5 + r() * 4 : 2 + r() * 9;
      m.makeRotationY(r() * Math.PI);
      m.setPosition(Math.cos(a) * rad, 0.04, 0.4 + Math.sin(a) * rad);
      this.litter.setMatrixAt(i, m);
    }
    this.litter.count = 0;
    this.scene.add(this.litter);
  }

  /** The wooden palisade around the town, rebuilt when it moves out. */
  private syncWall() {
    const level = this.game.state.wall;
    const color = this.game.state.profile.color;
    if (level === this.wallLevel && color === this.wallColor) return;
    this.wallColor = color;
    const grew = this.wallLevel > 0 && level > this.wallLevel;
    this.wallLevel = level;
    this.dist = Math.max(this.dist, 40 + (level - 1) * 10);
    if (this.palisade) this.scene.remove(this.palisade);
    const R = gateZ(level);
    this.territory.scale.setScalar(R + 0.4);
    const g = new THREE.Group();
    const gap = 1.5 / R;
    const step = 0.27 / R;
    const angles: number[] = [];
    for (let a = Math.PI / 2 + gap; a < Math.PI / 2 + Math.PI * 2 - gap; a += step) angles.push(a);
    const log = new THREE.CylinderGeometry(0.13, 0.14, 1, 7);
    const tip = new THREE.ConeGeometry(0.14, 0.3, 7);
    const wood = new THREE.MeshStandardMaterial({ color: 0x9c6b3f, roughness: 0.95, flatShading: true });
    const woodLight = new THREE.MeshStandardMaterial({ color: 0xb98552, roughness: 0.95, flatShading: true });
    const logs = new THREE.InstancedMesh(log, wood, angles.length);
    const tips = new THREE.InstancedMesh(tip, woodLight, angles.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const rr = rng(level * 31);
    angles.forEach((a, i) => {
      const h = 1.25 + rr() * 0.3;
      const x = Math.cos(a) * R;
      const z = Math.sin(a) * R;
      m.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(1, h, 1));
      logs.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, h + 0.15, z), q, new THREE.Vector3(1, 1, 1));
      tips.setMatrixAt(i, m);
    });
    logs.castShadow = tips.castShadow = true;
    logs.receiveShadow = true;
    g.add(logs, tips);
    // A rail around the inside.
    const rail = new THREE.Mesh(new THREE.TorusGeometry(R - 0.16, 0.05, 4, 120, Math.PI * 2 - gap * 2), wood);
    rail.rotation.x = Math.PI / 2;
    rail.rotation.z = Math.PI / 2 + gap;
    rail.position.y = 0.85;
    g.add(rail);
    // The gate: two thick posts, a beam and pennants.
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 2.3, 8), wood);
      post.position.set(sx * 1.35, 1.15, R);
      post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.5, 8), new THREE.MeshStandardMaterial({ color, flatShading: true }));
      cap.position.set(sx * 1.35, 2.55, R);
      cap.castShadow = true;
      const flag = model('castle/flag-pennant', { h: 0.9 });
      flag.position.set(sx * 1.35, 2.6, R);
      g.add(post, cap, flag);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.22, 0.28), wood);
    beam.position.set(0, 2.05, R);
    beam.castShadow = true;
    g.add(beam);
    this.palisade = g;
    this.scene.add(g);
    // Guards move to the new gate.
    if (grew) for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      this.puffs.spawn(Math.cos(a) * R, 0.6, Math.sin(a) * R, 0xffffff, 2, 1.0, 0.7);
    }
  }

  private buildPads() {
    const geo = new THREE.RingGeometry(0.9, 1.25, 40);
    for (const p of PLOTS) {
      if (p.kind === 'castle' || p.kind === 'well' || p.kind === 'stall') continue;
      const lot = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      lot.rotation.x = -Math.PI / 2;
      lot.position.set(p.x, 0.015, p.z);
      this.scene.add(lot);
      const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, 0.05, p.z);
      ring.userData.plot = p.id;
      lot.userData.plot = p.id;
      this.scene.add(ring);
      this.pads.set(p.id, ring);
      this.pickables.push(lot);
    }
  }

  /** VYBE's pink wagon, which brings the envoy up the road. */
  private buildWagon() {
    const cart = model('town/cart-high', { w: 1.8, tint: PINK });
    const driver = makePerson({ shirt: PINK, seed: 77 });
    driver.position.set(0, 0, -1.2);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5), new THREE.MeshStandardMaterial({ color: PINK, side: THREE.DoubleSide }));
    banner.position.set(0, 1.7, 0);
    // Velvet, VYBE's envoy, rides along: pink coat, top hat.
    const velvet = makePerson({ shirt: PINK, seed: 4 });
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.17, 16), new THREE.MeshStandardMaterial({ color: 0x2b1b2b }));
    hat.position.y = 0.72;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.015, 16), new THREE.MeshStandardMaterial({ color: 0x2b1b2b }));
    brim.position.y = 0.63;
    velvet.add(hat, brim);
    velvet.scale.setScalar(1.3);
    velvet.position.set(-1.2, 0, -0.6);
    velvet.rotation.y = Math.PI;
    this.wagon.add(cart, driver, banner, velvet);
    this.wagon.position.set(1.8, 0, this.wagonZ);
    this.scene.add(this.wagon);
  }

  // ---------- input ----------
  private bindInput() {
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) this.down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
    });
    el.addEventListener('pointermove', (e) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      const pts = [...this.pointers.values()];
      if (this.pointers.size === 2) {
        const other = pts.find((p) => p !== prev)!;
        const d0 = Math.hypot(prev.x - other.x, prev.y - other.y);
        const d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (d0 > 0) this.zoom(d0 / d1);
        const a0 = Math.atan2(prev.y - other.y, prev.x - other.x);
        const a1 = Math.atan2(e.clientY - other.y, e.clientX - other.x);
        this.yaw -= a1 - a0;
        if (this.down) this.down.moved += 99;
      } else {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        if (e.buttons === 2) this.yaw -= dx * 0.008;
        else this.pan(dx, dy);
        if (this.down) this.down.moved += Math.abs(dx) + Math.abs(dy);
      }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    const up = (e: PointerEvent) => {
      if (this.down && this.pointers.size === 1 && this.down.moved < 8 && performance.now() - this.down.t < 600) this.pick(e.clientX, e.clientY);
      this.pointers.delete(e.pointerId);
      if (!this.pointers.size) this.down = null;
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', (e) => {
      this.pointers.delete(e.pointerId);
      this.down = null;
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom(Math.exp(e.deltaY * 0.0012));
    }, { passive: false });
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
    this.keys.add(e.key.toLowerCase());
    if (e.key === '+' || e.key === '=') this.zoom(0.85);
    if (e.key === '-' || e.key === '_') this.zoom(1.18);
  };
  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());

  private pan(dx: number, dy: number) {
    this.goal = null;
    const k = this.dist * 0.0016;
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    this.target.x -= (rx * dx + fx * dy) * k;
    this.target.z -= (rz * dx + fz * dy) * k;
    const len = Math.hypot(this.target.x, this.target.z);
    const lim = gateZ(this.game.state.wall) + 4;
    if (len > lim) this.target.multiplyScalar(lim / len);
  }

  private zoom(f: number) {
    this.dist = THREE.MathUtils.clamp(this.dist * f, 14, 64);
  }

  /** Move the camera to look at a point (used to show where things happen). */
  focus(x: number, z: number, dist?: number) {
    this.goal = { x, z, dist: dist ?? this.dist };
  }

  /** Where a citizen's head is, for speech bubbles. */
  citizenPos(id: number): [number, number, number] | null {
    const w = this.walkers[id];
    if (!w || !w.g.visible) return null;
    return [w.x, 1.05, w.z];
  }
  /** Where a battle unit is, for shouts. */
  unitPos(id: number): [number, number, number] | null {
    return this.army.unitPos(id);
  }
  visibleCitizens(): number[] {
    return this.walkers.filter((w) => w.g.visible).map((w) => w.id);
  }

  private pick(cx: number, cy: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const people = this.raycaster.intersectObjects(this.walkers.filter((w) => w.g.visible).map((w) => w.hit), false);
    if (people.length) {
      const w = this.walkers.find((x) => x.hit === people[0].object)!;
      w.hold = 3.2;
      w.g.rotation.y = Math.atan2(this.camera.position.x - w.x, this.camera.position.z - w.z);
      this.bounceWalker = { w, t: 0 };
      this.onCitizen(w.id);
      return;
    }
    const hits = this.raycaster.intersectObjects(this.pickables, true);
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o && !o.userData.plot) o = o.parent;
      if (o) {
        const plot = o.userData.plot as string;
        this.bounces.set(plot, 0);
        const p = plotById(plot);
        this.ripple(p.x, p.z, 0xffe066);
        this.onPick(plot);
        return;
      }
    }
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.ground, hit)) this.ripple(hit.x, hit.z, 0xffffff);
  }

  /** A ring that spreads out on the ground where you tapped. */
  private ripple(x: number, z: number, color: number) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.08, z);
    this.scene.add(m);
    this.ripples.push({ m, t: 0 });
  }

  /** Screen position of a 3D point, for HTML overlays. */
  project(x: number, y: number, z: number): { x: number; y: number; on: boolean } {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return { x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height, on: v.z < 1 };
  }

  private resize = () => {
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    // Pull back a little on tall (portrait) screens so the island fits.
    this.camera.fov = w / h < 1 ? 42 : 30;
    this.camera.updateProjectionMatrix();
  };

  // ---------- loop ----------
  start() {
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      // Slow motion briefly after the last enemy falls.
      this.slowFor = Math.max(0, this.slowFor - dt);
      this.game.tick(this.slowFor > 0 ? dt * 0.3 : dt);
      this.frame(dt);
    };
    loop();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKeyUp);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  frame(dt: number) {
    const s = this.game.state;
    this.clockT += dt;

    // Keyboard camera.
    const k = this.keys;
    if (k.has('arrowleft') || k.has('a')) this.pan(dt * 420, 0);
    if (k.has('arrowright') || k.has('d')) this.pan(-dt * 420, 0);
    if (k.has('arrowup') || k.has('w')) this.pan(0, dt * 420);
    if (k.has('arrowdown') || k.has('s')) this.pan(0, -dt * 420);
    if (k.has('q')) this.yaw += dt * 1.4;
    if (k.has('e')) this.yaw -= dt * 1.4;

    if (this.goal) {
      const k = Math.min(1, dt * 2.2);
      this.target.x += (this.goal.x - this.target.x) * k;
      this.target.z += (this.goal.z - this.target.z) * k;
      this.dist += (this.goal.dist - this.dist) * k;
      if (Math.abs(this.goal.dist - this.dist) < 0.05 && Math.hypot(this.goal.x - this.target.x, this.goal.z - this.target.z) < 0.05) this.goal = null;
    }
    if (this.bounceWalker) {
      const b = this.bounceWalker;
      b.t += dt;
      const wv = Math.sin(b.t * 24) * Math.exp(-b.t * 6);
      b.w.g.scale.set(1 - wv * 0.12, 1 + wv * 0.25, 1 - wv * 0.12);
      if (b.t > 0.9) {
        b.w.g.scale.setScalar(1);
        this.bounceWalker = null;
      }
    }
    const cp = Math.cos(this.pitch);
    this.camera.position.set(
      this.target.x + Math.sin(this.yaw) * cp * this.dist,
      this.target.y + Math.sin(this.pitch) * this.dist,
      this.target.z + Math.cos(this.yaw) * cp * this.dist,
    );
    this.camera.lookAt(this.target);
    if (this.trauma > 0) {
      const k = this.trauma * this.trauma * 0.5;
      this.camera.position.x += (Math.random() - 0.5) * k;
      this.camera.position.y += (Math.random() - 0.5) * k;
      this.trauma = Math.max(0, this.trauma - dt * 1.8);
    }

    this.syncSky(s.phase === 'play' ? clock(s.hour) : 10);
    this.syncBuildings();
    this.syncPads();
    this.syncWalkers(dt);
    this.syncDefence(dt);
    this.syncWagon(dt);
    const e = this.game.state.effects;
    this.litter.count = Math.min(160, Math.max(0, Math.round(e.litter - e.cleaned)));
    this.syncWall();
    this.drainFx();
    this.puffs.update(dt);
    this.arrows.update(dt);
    for (const [k, v] of this.bounces) this.bounces.set(k, v + dt);
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.t += dt / 0.55;
      r.m.scale.setScalar(0.4 + r.t * 2.2);
      (r.m.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - r.t);
      if (r.t >= 1) {
        this.scene.remove(r.m);
        this.ripples.splice(i, 1);
      }
    }


    this.renderer.render(this.scene, this.camera);
    this.frameFns.forEach((fn) => fn());
  }

  private syncSky(h: number) {
    // 0 at night, 1 in full day, with dawn 5 to 8 and dusk 18 to 21.
    const day = h < 5 || h > 21 ? 0 : h < 8 ? (h - 5) / 3 : h > 18 ? (21 - h) / 3 : 1;
    const dusk = h > 16 && h < 21 ? 1 - Math.abs(h - 19) / 2.5 : h > 5 && h < 8 ? 1 - Math.abs(h - 6.5) / 1.5 : 0;
    const c = SKY.night.clone().lerp(SKY.day, day).lerp(SKY.dusk, Math.max(0, dusk) * 0.45);
    (this.scene.background as THREE.Color).copy(c);
    this.scene.fog!.color.copy(c);
    this.hemi.intensity = 0.55 + 0.7 * day;
    this.hemi.color.setHex(day < 0.4 ? 0x9fb2ff : 0xe4f4ff);
    this.hemi.groundColor.setHex(day < 0.4 ? 0x2e3a5c : 0x7c9a56);
    this.sun.intensity = 0.45 + 1.95 * day;
    this.sun.color.setHex(day < 0.3 ? 0x9fb4ff : 0xfff1d6);
    const glow = 1 - day;
    for (const g of this.lanternGlows) (g.material as THREE.SpriteMaterial).opacity = glow * 0.9;
  }

  private syncBuildings() {
    const s = this.game.state;
    const now = this.clockT;
    for (const p of PLOTS) {
      const b = s.buildings[p.id];
      const cur = this.buildings.get(p.id);
      const key = b ? `${b.kind}:${b.level}` : '';
      if (cur && cur.key === key) {
        const age = now - cur.born;
        if (age < 0.6) {
          const t = age / 0.6;
          cur.g.scale.setScalar(0.3 + 0.7 * (1 - Math.pow(1 - t, 3)) + Math.sin(t * Math.PI) * 0.12);
        } else {
          // Squash and stretch when tapped.
          const bt = this.bounces.get(p.id);
          if (bt !== undefined) {
            const w = Math.sin(bt * 26) * Math.exp(-bt * 7);
            cur.g.scale.set(1 - w * 0.07, 1 + w * 0.14, 1 - w * 0.07);
            if (bt > 0.8) this.bounces.delete(p.id);
          } else cur.g.scale.setScalar(1);
        }
        continue;
      }
      if (cur) {
        this.scene.remove(cur.g);
        this.pickables = this.pickables.filter((o) => o !== cur.g);
        this.buildings.delete(p.id);
      }
      if (!b) continue;
      const g = makeBuilding(b.kind, b.level);
      g.position.set(p.x, 0, p.z);
      g.rotation.y = p.rot ?? 0;
      g.userData.plot = p.id;
      this.scene.add(g);
      this.pickables.push(g);
      this.buildings.set(p.id, { g, key, born: now });
      if (cur) this.puffs.spawn(p.x, 0.5, p.z, 0xffffff, 8, 0.9, 0.7);
    }
  }

  private syncPads() {
    const s = this.game.state;
    const quest = this.game.currentQuest();
    for (const [id, ring] of this.pads) {
      const built = !!s.buildings[id];
      const avail = !built && this.game.available(id);
      ring.visible = avail;
      const pulse = quest?.plot === id ? 1 + Math.sin(this.clockT * 5) * 0.12 : 1;
      ring.scale.setScalar(pulse);
      (ring.material as THREE.MeshBasicMaterial).color.setHex(quest?.plot === id ? 0xffe066 : 0xfff3b0);
    }
  }

  /** Where a citizen goes next. */
  private pickTarget(w: Walker): [number, number] {
    const s = this.game.state;
    const c = s.citizens[w.id];
    const home = plotById(c?.home ?? 'castle');
    const places: [number, number][] = [[home.x, home.z + 1.2]];
    for (const p of PLOTS) {
      const b = s.buildings[p.id];
      if (!b) continue;
      if (b.kind === 'farm' || b.kind === 'market' || b.kind === 'field' || b.kind === 'healer') places.push([p.x + (Math.random() - 0.5) * 2, p.z + 1.4]);
    }
    places.push([(Math.random() - 0.5) * 3, 0.4 + (Math.random() - 0.5) * 3]);
    return places[Math.floor(Math.random() * places.length)];
  }

  private syncWalkers(dt: number) {
    const s = this.game.state;
    while (this.walkers.length < s.citizens.length) {
      const id = this.walkers.length;
      const c = s.citizens[id];
      const home = plotById(c.home);
      const g = makePerson({ seed: id * 13 + 5 });
      const grumpy = makeBadge('😠');
      const happy = makeBadge('😄');
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial());
      hit.position.y = 0.35;
      hit.visible = false;
      g.add(grumpy, happy, hit);
      g.position.set(home.x, 0, home.z + 1.2);
      this.scene.add(g);
      this.walkers.push({ g, id, x: home.x, z: home.z + 1.2, tx: home.x, tz: home.z + 1.2, wait: Math.random() * 2, phase: 0, dosing: false, hold: 0, coughIn: 4 + Math.random() * 10, hit, grumpy, happy });
    }
    const night = s.phase === 'play' && (clock(s.hour) >= 21 || clock(s.hour) < 6);
    const dep = s.dep;
    const source = dep.source === 'well' ? plotById('square') : plotById('stall');
    const grumpy = dep.s.craving > 25;
    for (const w of this.walkers) {
      const c = s.citizens[w.id];
      const home = plotById(c.home);
      if (night && !w.dosing) {
        w.tx = home.x;
        w.tz = home.z + 1.2;
      } else if (w.wait <= 0 && Math.hypot(w.tx - w.x, w.tz - w.z) < 0.1) {
        [w.tx, w.tz] = this.pickTarget(w);
        w.wait = 1 + Math.random() * 3;
      }
      const dx = w.tx - w.x;
      const dz = w.tz - w.z;
      const d = Math.hypot(dx, dz);
      const speed = (c.hooked && grumpy ? 0.8 : 1.25) * (s.speed === 2 ? 2 : 1);
      if (w.hold > 0) w.hold -= dt;
      // Hooked people stop to cough now and then.
      if (c.hooked && dep.s.tol > 0.2 && !night) {
        w.coughIn -= dt;
        if (w.coughIn <= 0) {
          w.coughIn = 7 + Math.random() * 10;
          w.hold = Math.max(w.hold, 0.9);
          this.puffs.spawn(w.x, 0.62, w.z, 0xcfc8d6, 3, 0.18, 0.8);
        }
      }
      const moving = d > 0.08 && !s.paused && !s.dep.pending && w.hold <= 0;
      if (moving) {
        const step = Math.min(d, speed * dt);
        w.x += (dx / d) * step;
        w.z += (dz / d) * step;
        w.g.rotation.y = Math.atan2(dx, dz);
        w.phase += dt * 11 * (speed / 1.25);
      } else {
        w.wait -= dt;
        if (w.dosing) {
          w.dosing = false;
          this.puffs.spawn(w.x, 0.7, w.z, PINK, 3, 0.45, 0.75);
          w.wait = 0.8;
        }
      }
      animateWalk(w.g, w.phase, moving);
      w.g.position.set(w.x, 0, w.z);
      const atHome = night && !w.dosing && d < 0.1;
      w.g.visible = !atHome;
      w.grumpy.visible = c.hooked && grumpy && dep.active;
      w.happy.visible = c.hooked && dep.s.buzz > 0.45 && dep.closedAtH === null && !w.grumpy.visible;
      w.grumpy.position.y = 0.9 + Math.sin(this.clockT * 4 + w.id) * 0.04;
      if (dep.active && dep.closedAtH === null && c.hooked && this.game.state.buildings[source.id] && w.wait < -6) {
        // Wandering past the well now and then.
        w.wait = 1;
      }
    }

    // Pink haze hangs over the kingdom while the supply is open.
    const hookedShare = s.citizens.length ? this.game.hookedCount() / s.citizens.length : 0;
    const hazeOn = dep.active && dep.closedAtH === null ? 0.12 + 0.25 * hookedShare * Math.min(1, dep.s.tol * 2 + 0.3) : 0;
    while (this.haze.length < 10) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: PINK, transparent: true, depthWrite: false, opacity: 0 }));
      const a = (this.haze.length / 10) * Math.PI * 2;
      sp.position.set(Math.cos(a) * 4, 1.6, 0.4 + Math.sin(a) * 4);
      sp.scale.setScalar(5 + (this.haze.length % 3));
      this.scene.add(sp);
      this.haze.push(sp);
    }
    this.haze.forEach((sp, i) => {
      const m = sp.material as THREE.SpriteMaterial;
      m.opacity += (hazeOn - m.opacity) * Math.min(1, dt * 0.8);
      sp.position.y = 1.6 + Math.sin(this.clockT * 0.4 + i) * 0.3;
    });
  }

  /** Called when the game says a dose happened: hooked people walk to the source. */
  private dose() {
    const s = this.game.state;
    const src = s.dep.source === 'well' ? plotById('square') : plotById('stall');
    if (!s.buildings[src.id]) return;
    for (const w of this.walkers) {
      if (!s.citizens[w.id]?.hooked) continue;
      const a = Math.random() * Math.PI * 2;
      w.tx = src.x + Math.cos(a) * 1.5;
      w.tz = src.z + Math.sin(a) * 1.5;
      w.dosing = true;
      w.wait = 0;
    }
    this.puffs.spawn(src.x, 1.2, src.z, PINK, 10, 0.9, 0.6);
  }

  /** Archers on each watchtower, and the armies. */
  private syncDefence(dt: number) {
    const s = this.game.state;
    for (const p of PLOTS) {
      if (p.kind !== 'tower' || !s.buildings[p.id] || this.archers.has(p.id)) continue;
      const a = makePerson({ shirt: 0x2f6b3a, seed: p.x > 0 ? 3 : 9 });
      a.position.set(p.x, 2.62, p.z);
      this.scene.add(a);
      this.archers.set(p.id, a);
    }
    this.army.sync(s, dt, this.camera, this.clockT);
  }

  private syncWagon(dt: number) {
    const s = this.game.state;
    const coming = (s.phase === 'build' && s.shipAt !== null) || (s.offerIn !== null && s.offerIn < 6) || s.phase === 'offer';
    const staying = s.dep.active && s.dep.closedAtH === null;
    const goal = coming || staying ? gateZ(s.wall) + 3.2 : 70;
    const before = this.wagonZ;
    this.wagonZ += Math.sign(goal - this.wagonZ) * Math.min(Math.abs(goal - this.wagonZ), dt * (goal < this.wagonZ ? 9 : 6));
    this.wagon.position.set(1.8, Math.abs(Math.sin(this.clockT * 9)) * (before !== this.wagonZ ? 0.04 : 0), this.wagonZ);
    this.wagon.rotation.y = goal < this.wagonZ || this.wagonZ === goal ? Math.PI : 0;
    this.wagon.visible = this.wagonZ < 66;
  }

  private drainFx() {
    const fx = this.game.fx.splice(0);
    for (const e of fx) {
      this.onFx(e);
      switch (e.type) {
        case 'dose':
          this.dose();
          break;
        case 'built': {
          const p = plotById(e.plot);
          this.puffs.spawn(p.x, 0.4, p.z, 0xffffff, 10, 1.0, 0.8);
          break;
        }
        case 'arrow':
          this.arrows.fire(new THREE.Vector3(...e.from), new THREE.Vector3(e.to[0], 0.45, e.to[1]));
          break;
        case 'fogshot':
          this.army.fogShot(e.from, e.to);
          break;
        case 'hit':
          this.puffs.spawn(e.at[0], 0.5, e.at[1], 0xffffff, 1, 0.25, 0.7);
          break;
        case 'ko': {
          this.puffs.spawn(e.at[0], 0.4, e.at[1], e.ours ? 0xffffff : PINK, 7, 0.6, 0.85);
          const b = this.game.state.battle;
          const lastOne = b && !e.ours && !b.toSpawn.length && b.units.every((u) => u.ours || u.state === 'ko' || u.state === 'inside' || u.state === 'gone');
          if (lastOne) {
            this.slowFor = 0.9;
            this.trauma = Math.min(1, this.trauma + 0.5);
          }
          break;
        }
        case 'gate':
          this.puffs.spawn((Math.random() - 0.5) * 2, 0.6, gateZ(this.game.state.wall) + 0.3, 0xd2ac72, 2, 0.4, 0.7);
          this.trauma = Math.min(1, this.trauma + 0.12);
          break;
        case 'fog':
          this.trauma = Math.min(1, this.trauma + 0.25);
          break;
        case 'ability':
          this.trauma = Math.min(1, this.trauma + 0.45);
          if (e.ability === 'fresh') this.puffs.spawn(0, 1.2, gateZ(this.game.state.wall), 0xd8f5ff, 24, 1.4, 0.7);
          break;
        case 'heal':
          this.puffs.spawn(e.at[0], 0.6, e.at[1], 0x8fd468, 2, 0.35, 0.8);
          break;
        case 'coins': {
          const p = plotById(e.plot);
          this.puffs.spawn(p.x, 1.4, p.z, 0xffd23f, Math.min(6, 2 + Math.floor(e.amount / 6)), 0.3, 1);
          break;
        }
        default:
          break;
      }
    }
  }
}

/** Grass with soft patches, so the ground doesn't look like flat plastic. */
function grassTexture(base = '#7cc35a', repeat = 4): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const r = rng(11);
  const tones = ['#74ba52', '#86cc62', '#6fb34e', '#8fd468', '#7abf58'];
  for (let i = 0; i < 260; i++) {
    const x = r() * 512;
    const y = r() * 512;
    const rad = 8 + r() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const col = tones[Math.floor(r() * tones.length)];
    g.addColorStop(0, col);
    g.addColorStop(1, col + '00');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = g;
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 900; i++) {
    ctx.strokeStyle = r() < 0.5 ? '#66a947' : '#98da72';
    ctx.lineWidth = 1.2;
    const x = r() * 512;
    const y = r() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 4);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}
