// The 3D island. Reads the game state every frame and draws it.
// Owns the camera controls (drag, pinch, wheel, keys) and tapping on plots.

import * as THREE from 'three';
import { GATE_Z, PLOTS, ROAD, TUNE, plotById } from '../game/config';
import { Game, clock } from '../game/game';
import { roadPoint } from '../game/raid';
import { ModelName, model, stack } from './assets';
import { PINK, makeBuilding } from './buildings';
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
  grumpy: THREE.Sprite;
  happy: THREE.Sprite;
}

interface PeddlerView {
  g: THREE.Group;
  gone: number;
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
  readonly camera = new THREE.PerspectiveCamera(32, 1, 0.5, 400);
  onPick: (plot: string) => void = () => {};
  /** Called after every frame, for HTML overlays that follow 3D points. */
  onFrame: (() => void) | null = null;

  private target = new THREE.Vector3(0, 0, 0.6);
  private dist = 44;
  private yaw = 0;
  private pitch = 0.98;
  private hemi = new THREE.HemisphereLight(0xeaf6ff, 0x6b8f4e, 1.6);
  private sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  private buildings = new Map<string, { g: THREE.Group; key: string; born: number }>();
  private pads = new Map<string, THREE.Mesh>();
  private walkers: Walker[] = [];
  private peddlers = new Map<number, PeddlerView>();
  private guards: THREE.Group[] = [];
  private archers = new Map<string, THREE.Group>();
  private lanternGlows: THREE.Sprite[] = [];
  private haze: THREE.Sprite[] = [];
  private ship = new THREE.Group();
  private shipZ = 60;
  private puffs = new Puffs();
  private arrows = new Arrows();
  private pickables: THREE.Object3D[] = [];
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
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.touchAction = 'none';

    this.scene.background = SKY.day.clone();
    this.scene.fog = new THREE.Fog(SKY.day.clone(), 70, 160);
    this.sun.position.set(-18, 30, 14);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -22;
    sc.right = sc.top = 22;
    sc.near = 1;
    sc.far = 90;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.hemi, this.sun, this.puffs.group, this.arrows.group);

    this.buildIsland();
    this.buildPads();
    this.buildShip();
    this.bindInput();
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  // ---------- setup ----------
  private buildIsland() {
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.8, 1.6, 72), new THREE.MeshStandardMaterial({ color: 0x86c95b, roughness: 1 }));
    grass.position.y = -0.8;
    grass.receiveShadow = true;
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(17.6, 18.4, 1.2, 72), new THREE.MeshStandardMaterial({ color: 0xeedaa4, roughness: 1 }));
    sand.position.y = -0.72;
    sand.receiveShadow = true;
    const water = new THREE.Mesh(new THREE.CircleGeometry(220, 64), new THREE.MeshStandardMaterial({ color: 0x3aa6d4, roughness: 0.35, metalness: 0.05 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = -0.42;
    water.receiveShadow = true;
    const foam = new THREE.Mesh(new THREE.RingGeometry(18.2, 19.2, 72), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }));
    foam.rotation.x = -Math.PI / 2;
    foam.position.y = -0.4;
    foam.name = 'foam';
    this.scene.add(grass, sand, water, foam);

    const dirt = new THREE.MeshStandardMaterial({ color: 0xd2ac72, roughness: 1 });
    const stone = new THREE.MeshStandardMaterial({ color: 0xded6c6, roughness: 1 });
    // Road from the docks to the square.
    for (let i = 0; i < ROAD.length - 1; i++) {
      const [x1, z1] = ROAD[i];
      const [x2, z2] = ROAD[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, len), i === 0 ? new THREE.MeshStandardMaterial({ color: 0x9a6b3e }) : dirt);
      seg.position.set((x1 + x2) / 2, i === 0 ? 0.05 : 0.02, (z1 + z2) / 2);
      seg.receiveShadow = true;
      this.scene.add(seg);
    }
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

    // Dock over the water.
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 5), new THREE.MeshStandardMaterial({ color: 0x8c5e36 }));
    deck.position.set(0, 0.0, 18.6);
    deck.castShadow = deck.receiveShadow = true;
    this.scene.add(deck);
    for (const sx of [-0.8, 0.8]) for (const z of [16.6, 18.6, 20.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.2), new THREE.MeshStandardMaterial({ color: 0x6b4526 }));
      post.position.set(sx, -0.3, z);
      this.scene.add(post);
    }

    // Town wall with the gate on the road.
    for (let x = -6; x <= 6.01; x += 1.2) {
      if (Math.abs(x) < 1) continue;
      const w = model('castle/wall', { w: 1.22 });
      w.position.set(x, 0, GATE_Z);
      this.scene.add(w);
    }
    for (const sx of [-1, 1]) {
      const post = stack([model('castle/tower-hexagon-base', { w: 1.1 }), model('castle/tower-hexagon-roof', { w: 1.1 })], 0.02);
      post.position.set(sx * 1.05, 0, GATE_Z);
      this.scene.add(post);
    }

    // Lanterns along the road; they glow at night.
    for (const [x, z] of [[-1, 3.2], [1, 5.4], [-1, 9.6], [1, 12.6], [-2.6, -0.6], [2.6, 1.6]] as [number, number][]) {
      const l = model('town/lantern', { h: 1.1 });
      l.position.set(x, 0, z);
      this.scene.add(l);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: 0xffc46b, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      glow.position.set(x, 1.0, z);
      glow.scale.setScalar(1.6);
      this.scene.add(glow);
      this.lanternGlows.push(glow);
    }

    // Trees, bushes, rocks and flowers, kept clear of plots and the road.
    const r = rng(7);
    const clear = (x: number, z: number, pad: number) =>
      PLOTS.every((p) => Math.hypot(p.x - x, p.z - z) > pad) && !(Math.abs(x) < 2 && z > -2) && !(Math.abs(z - GATE_Z) < 1.2 && Math.abs(x) < 7.5);
    const trees: ModelName[] = ['nature/tree_oak', 'nature/tree_default', 'nature/tree_pineRoundA', 'nature/tree_fat', 'nature/tree_pineRoundC', 'castle/tree-large', 'town/tree'];
    let placed = 0;
    for (let i = 0; i < 400 && placed < 55; i++) {
      const a = r() * Math.PI * 2;
      const rad = 11 + r() * 4.6;
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      if (!clear(x, z, 2.8)) continue;
      const name = trees[Math.floor(r() * trees.length)];
      const t = model(name, { h: 1.6 + r() * 1.3 });
      t.position.set(x, 0, z);
      t.rotation.y = r() * 6;
      this.scene.add(t);
      placed++;
    }
    const small: [ModelName, number][] = [
      ['nature/plant_bush', 0.6], ['nature/plant_bushLarge', 0.8], ['nature/rock_largeA', 0.9], ['nature/rock_smallA', 0.5],
      ['nature/flower_redA', 0.35], ['nature/flower_yellowA', 0.35], ['nature/flower_purpleA', 0.35], ['nature/grass_large', 0.5],
    ];
    for (let i = 0; i < 110; i++) {
      const a = r() * Math.PI * 2;
      const rad = 9 + r() * 6.8;
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      if (!clear(x, z, 2.2)) continue;
      const [name, w] = small[Math.floor(r() * small.length)];
      const o = model(name, { w: w * (0.8 + r() * 0.5) });
      o.position.set(x, 0, z);
      o.rotation.y = r() * 6;
      this.scene.add(o);
    }
  }

  private buildPads() {
    const geo = new THREE.RingGeometry(0.9, 1.25, 40);
    for (const p of PLOTS) {
      if (p.kind === 'castle' || p.kind === 'well' || p.kind === 'stall') continue;
      const lot = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), new THREE.MeshStandardMaterial({ color: 0x9cbf6a, roughness: 1, transparent: true, opacity: 0.55 }));
      lot.rotation.x = -Math.PI / 2;
      lot.position.set(p.x, 0.015, p.z);
      lot.receiveShadow = true;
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

  private buildShip() {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 4.2), new THREE.MeshStandardMaterial({ color: 0x5b3a52 }));
    hull.position.y = 0.1;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.4, 4), new THREE.MeshStandardMaterial({ color: 0x5b3a52 }));
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.position.set(0, 0.1, -2.7);
    bow.scale.set(1.4, 1, 0.6);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4), new THREE.MeshStandardMaterial({ color: 0x3e2a1c }));
    mast.position.y = 2;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9, 6, 4), new THREE.MeshStandardMaterial({ color: PINK, side: THREE.DoubleSide, roughness: 0.7 }));
    sail.position.set(0, 2.3, 0.1);
    sail.rotation.y = Math.PI / 2;
    this.ship.add(hull, bow, mast, sail);
    this.ship.traverse((o) => ((o as THREE.Mesh).castShadow = true));
    this.ship.position.set(2.6, -0.3, this.shipZ);
    this.scene.add(this.ship);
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
    const k = this.dist * 0.0016;
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    this.target.x -= (rx * dx + fx * dy) * k;
    this.target.z -= (rz * dx + fz * dy) * k;
    const len = Math.hypot(this.target.x, this.target.z);
    if (len > 13) this.target.multiplyScalar(13 / len);
  }

  private zoom(f: number) {
    this.dist = THREE.MathUtils.clamp(this.dist * f, 14, 52);
  }

  /** Move the camera to look at a point (used to show where things happen). */
  focus(x: number, z: number, dist?: number) {
    this.target.set(x, 0, z);
    if (dist) this.dist = dist;
  }

  private pick(cx: number, cy: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, true);
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o && !o.userData.plot) o = o.parent;
      if (o) {
        this.onPick(o.userData.plot as string);
        return;
      }
    }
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
    this.camera.fov = w / h < 1 ? 44 : 32;
    this.camera.updateProjectionMatrix();
  };

  // ---------- loop ----------
  start() {
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      this.game.tick(dt);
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

    const cp = Math.cos(this.pitch);
    this.camera.position.set(
      this.target.x + Math.sin(this.yaw) * cp * this.dist,
      this.target.y + Math.sin(this.pitch) * this.dist,
      this.target.z + Math.cos(this.yaw) * cp * this.dist,
    );
    this.camera.lookAt(this.target);

    this.syncSky(s.phase === 'play' ? clock(s.hour) : 10);
    this.syncBuildings();
    this.syncPads();
    this.syncWalkers(dt);
    this.syncDefence(dt);
    this.syncShip(dt);
    this.drainFx();
    this.puffs.update(dt);
    this.arrows.update(dt);

    const foam = this.scene.getObjectByName('foam');
    if (foam) foam.scale.setScalar(1 + Math.sin(this.clockT * 0.8) * 0.01);

    this.renderer.render(this.scene, this.camera);
    this.onFrame?.();
  }

  private syncSky(h: number) {
    // 0 at night, 1 in full day, with dawn 5 to 8 and dusk 18 to 21.
    const day = h < 5 || h > 21 ? 0 : h < 8 ? (h - 5) / 3 : h > 18 ? (21 - h) / 3 : 1;
    const dusk = h > 16 && h < 21 ? 1 - Math.abs(h - 19) / 2.5 : h > 5 && h < 8 ? 1 - Math.abs(h - 6.5) / 1.5 : 0;
    const c = SKY.night.clone().lerp(SKY.day, day).lerp(SKY.dusk, Math.max(0, dusk) * 0.45);
    (this.scene.background as THREE.Color).copy(c);
    this.scene.fog!.color.copy(c);
    this.hemi.intensity = 0.45 + 1.2 * day;
    this.sun.intensity = 0.35 + 2.3 * day;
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
        } else cur.g.scale.setScalar(1);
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
      g.add(grumpy, happy);
      g.position.set(home.x, 0, home.z + 1.2);
      this.scene.add(g);
      this.walkers.push({ g, id, x: home.x, z: home.z + 1.2, tx: home.x, tz: home.z + 1.2, wait: Math.random() * 2, phase: 0, dosing: false, grumpy, happy });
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
      const moving = d > 0.08 && !s.paused && !s.dep.pending;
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

  private syncDefence(dt: number) {
    const s = this.game.state;
    // Spear guards at the gate, one per barracks level.
    const n = TUNE.spearGuards[s.buildings.barracks?.level ?? 0];
    while (this.guards.length < n) {
      const g = makePerson({ shirt: 0x8a2b2b, seed: 40 + this.guards.length, spear: true });
      const i = this.guards.length;
      g.position.set((i % 2 ? 1 : -1) * (0.45 + Math.floor(i / 2) * 0.5), 0, GATE_Z - 0.6);
      g.rotation.y = 0;
      this.scene.add(g);
      this.guards.push(g);
    }
    // Archers stand on each tower.
    for (const p of PLOTS) {
      if (p.kind !== 'tower') continue;
      const built = !!s.buildings[p.id];
      let a = this.archers.get(p.id);
      if (built && !a) {
        a = makePerson({ shirt: 0x2f6b3a, seed: p.x > 0 ? 3 : 9 });
        a.position.set(p.x, 2.62, p.z);
        a.rotation.y = 0;
        this.scene.add(a);
        this.archers.set(p.id, a);
      }
    }

    // Peddlers on the road.
    const seen = new Set<number>();
    for (const pd of s.raid?.peddlers ?? []) {
      seen.add(pd.id);
      let v = this.peddlers.get(pd.id);
      if (!v) {
        const g = new THREE.Group();
        const person = makePerson({ shirt: PINK, seed: pd.id * 5 });
        const cart = model('town/cart', { w: 0.8, tint: PINK });
        cart.position.set(0, 0, -0.55);
        g.add(person, cart);
        this.scene.add(g);
        v = { g, gone: 0 };
        this.peddlers.set(pd.id, v);
      }
      const [x, z] = roadPoint(pd.s);
      v.g.position.set(x, 0, z);
      v.g.rotation.y = Math.PI;
      animateWalk(v.g.children[0] as THREE.Group, this.clockT * 10 + pd.id, pd.state === 'walk');
      if (pd.state !== 'walk') {
        v.gone += dt;
        v.g.scale.setScalar(Math.max(0.01, 1 - v.gone * 1.6));
      } else v.g.scale.setScalar(1);
    }
    for (const [id, v] of this.peddlers) {
      if (!seen.has(id) || v.gone > 0.7) {
        this.scene.remove(v.g);
        this.peddlers.delete(id);
      }
    }
    for (const g of this.guards) {
      const spear = g.userData.spear as THREE.Group | undefined;
      if (spear) spear.position.z += (0.02 - spear.position.z) * Math.min(1, dt * 10);
    }
  }

  private syncShip(dt: number) {
    const s = this.game.state;
    const wantDocked = (s.phase === 'build' && s.shipAt !== null) || s.phase === 'offer' || (s.dep.active && s.dep.closedAtH === null && s.dep.source === 'well');
    const goal = wantDocked ? 19.5 : 70;
    this.shipZ += (goal - this.shipZ) * Math.min(1, dt * (wantDocked ? 0.9 : 0.25));
    this.ship.position.set(2.6, -0.3 + Math.sin(this.clockT * 1.3) * 0.06, this.shipZ);
    this.ship.rotation.z = Math.sin(this.clockT * 0.9) * 0.03;
    this.ship.visible = this.shipZ < 66;
  }

  private drainFx() {
    const fx = this.game.fx.splice(0);
    for (const e of fx) {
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
          this.arrows.fire(new THREE.Vector3(e.from[0], 3.0, e.from[1]), new THREE.Vector3(e.to[0], 0.4, e.to[1]));
          break;
        case 'spear':
          for (const g of this.guards) {
            const spear = g.userData.spear as THREE.Group | undefined;
            if (spear) spear.position.z = -0.25;
          }
          break;
        case 'stopped':
          this.puffs.spawn(e.at[0], 0.5, e.at[1], 0xffffff, 6, 0.6, 0.8);
          break;
        case 'through':
          this.puffs.spawn(e.at[0], 0.6, e.at[1], PINK, 12, 0.8, 0.8);
          break;
        default:
          break;
      }
    }
  }
}
