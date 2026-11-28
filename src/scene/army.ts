// How the armies look: your troops standing in formation behind the gate,
// and both sides during a battle, with health bars, horses, candy shields,
// lutes and fog cannons.

import * as THREE from 'three';
import { TROOPS, Troop, UnitKind, isOut } from '../game/battle';
import { gateZ } from '../game/config';
import type { State } from '../game/game';
import { model } from './assets';
import { PINK } from './buildings';
import { animateWalk, makePerson } from './people';

const mat = (c: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true, ...extra });

function stripes(a: string, b: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = b;
  ctx.lineWidth = 9;
  for (let i = -64; i < 128; i += 22) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 64, 64);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function horse(): THREE.Group {
  const g = new THREE.Group();
  const brown = mat(0x8a5a34);
  const dark = mat(0x3a2414);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.55), brown);
  body.position.y = 0.36;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), brown);
  neck.position.set(0, 0.5, 0.26);
  neck.rotation.x = -0.5;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.22), brown);
  head.position.set(0, 0.6, 0.36);
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.14), dark);
  mane.position.set(0, 0.58, 0.22);
  g.add(body, neck, head, mane);
  const legs: THREE.Mesh[] = [];
  for (const [x, z] of [[-0.07, 0.2], [0.07, 0.2], [-0.07, -0.2], [0.07, -0.2]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.05), dark);
    leg.position.set(x, 0.14, z);
    g.add(leg);
    legs.push(leg);
  }
  g.userData.legs = legs;
  g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  return g;
}

/** A 3D unit of any kind. `userData.person` is the figure to animate. */
export function makeUnit(kind: UnitKind, armyColor = 0x2f6fd8): THREE.Group {
  const g = new THREE.Group();
  let person: THREE.Group | null = null;
  switch (kind) {
    case 'spear':
      person = makePerson({ shirt: armyColor, seed: 41, spear: true });
      break;
    case 'archer': {
      person = makePerson({ shirt: armyColor, seed: 17 });
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 4, 12, Math.PI), mat(0x7a5530));
      bow.position.set(-0.15, 0.36, 0.05);
      bow.rotation.z = Math.PI / 2;
      person.add(bow);
      break;
    }
    case 'rider': {
      const h = horse();
      g.add(h);
      g.userData.horse = h;
      person = makePerson({ shirt: armyColor, seed: 23, spear: true });
      person.position.y = 0.36;
      person.scale.setScalar(0.85);
      break;
    }
    case 'sampler': {
      person = makePerson({ shirt: PINK, seed: 5 });
      person.scale.setScalar(0.92);
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.14), mat(0xffffff));
      tray.position.set(0, 0.36, 0.15);
      person.add(tray);
      for (let i = 0; i < 3; i++) {
        const v = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.03), mat([0xff7ac8, 0x7cf3ff, 0xffd23f][i]));
        v.position.set(-0.06 + i * 0.06, 0.4, 0.15);
        person.add(v);
      }
      break;
    }
    case 'flavour': {
      person = makePerson({ shirt: 0xd9479f, seed: 8 });
      person.scale.setScalar(1.25);
      const helm = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 8), mat(0xffb3dc, { metalness: 0.3 }));
      helm.position.y = 0.66;
      const shield = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), new THREE.MeshStandardMaterial({ map: stripes('#ff7ac8', '#ffffff'), side: THREE.DoubleSide }));
      shield.position.set(-0.15, 0.32, 0.08);
      shield.rotation.y = -0.6;
      person.add(helm, shield);
      break;
    }
    case 'bard': {
      person = makePerson({ shirt: 0x8a63c9, seed: 30 });
      const lute = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat(0xc98a3a));
      lute.scale.set(1, 1.3, 0.5);
      lute.position.set(0.05, 0.3, 0.13);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.2, 0.02), mat(0x5a3a22));
      neck.position.set(0.12, 0.42, 0.13);
      neck.rotation.z = -0.6;
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.18, 4), mat(0xffd23f));
      feather.position.set(0.05, 0.68, 0);
      feather.rotation.z = -0.4;
      person.add(lute, neck, feather);
      break;
    }
    case 'captain': {
      person = makePerson({ shirt: armyColor, seed: 2, spear: true });
      const gold = mat(0xf2b632, { metalness: 0.4 });
      const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.08, 10), gold);
      helm.position.y = 0.62;
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 6), mat(armyColor));
      plume.position.y = 0.74;
      const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.34), new THREE.MeshStandardMaterial({ color: armyColor, side: THREE.DoubleSide }));
      cape.position.set(0, 0.32, -0.12);
      cape.rotation.x = 0.15;
      person.add(helm, plume, cape);
      person.scale.setScalar(1.25);
      break;
    }
    case 'cannon': {
      const c = model('castle/siege-ballista', { w: 1.3, tint: PINK });
      g.add(c);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffc2e4, transparent: true, opacity: 0.85 }));
      puff.position.set(0, 0.95, 0);
      g.add(puff);
      break;
    }
  }
  if (person) {
    g.add(person);
    g.userData.person = person;
  }
  return g;
}

/** Soldiers per squad: one trained unit is a small formation, like a real army. */
const SQUAD: Partial<Record<UnitKind, [number, number][]>> = {
  spear: [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.2], [0.22, 0.2]],
  archer: [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.2], [0.22, 0.2]],
  rider: [[-0.26, 0], [0.26, 0]],
  sampler: [[0, 0.22], [-0.24, -0.15], [0.24, -0.15]],
  flavour: [[-0.24, 0], [0.24, 0]],
  bard: [[0, 0]],
};

/** A squad of soldiers moving as one unit. `userData.members` are the soldiers. */
export function makeSquad(kind: UnitKind, armyColor?: number): THREE.Group {
  const g = new THREE.Group();
  const spots = SQUAD[kind] ?? [[0, 0]];
  const members = spots.map(([x, z]) => {
    const m = makeUnit(kind, armyColor);
    m.position.set(x, 0, z);
    g.add(m);
    return m;
  });
  g.userData.members = members;
  return g;
}

interface View {
  g: THREE.Group;
  bar: THREE.Group;
  fill: THREE.Mesh;
  phase: number;
  lastX: number;
  lastZ: number;
  flash: number;
  lastHp: number;
}

interface Shot {
  m: THREE.Mesh;
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
}

const barGeo = new THREE.PlaneGeometry(0.5, 0.07);
/** Units are drawn a little larger than townsfolk so battles read clearly. */
const UNIT_SCALE = 1.2;

function hpBar(ours: boolean): { bar: THREE.Group; fill: THREE.Mesh } {
  const bar = new THREE.Group();
  const bg = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: 0x1d1420, depthTest: false, transparent: true, opacity: 0.7 }));
  const fill = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: ours ? 0x5fd16b : 0xff5aa8, depthTest: false }));
  fill.position.z = 0.001;
  bg.renderOrder = 10;
  fill.renderOrder = 11;
  bar.add(bg, fill);
  return { bar, fill };
}

export class ArmyView {
  group = new THREE.Group();
  private idle = new THREE.Group();
  private idleKey = '';
  private views = new Map<number, View>();
  private shots: Shot[] = [];

  constructor(private onLand: (x: number, z: number) => void) {
    this.group.add(this.idle);
  }

  /** A cloud fired over the wall by a Fog Cannon. */
  fogShot(from: [number, number], to: [number, number]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: PINK }));
    this.group.add(m);
    this.shots.push({ m, from: new THREE.Vector3(from[0], 1, from[1]), to: new THREE.Vector3(to[0], 0.3, to[1]), t: 0 });
  }

  unitPos(id: number): [number, number, number] | null {
    const v = this.views.get(id);
    return v && v.g.visible ? [v.g.position.x, 1.2, v.g.position.z] : null;
  }

  sync(s: State, dt: number, camera: THREE.Camera, time: number) {
    const b = s.battle;
    this.idle.visible = !b;
    if (!b) {
      this.syncIdle(s, time);
      for (const [, v] of this.views) this.group.remove(v.g);
      this.views.clear();
    } else {
      const seen = new Set<number>();
      for (const u of b.units) {
        seen.add(u.id);
        let v = this.views.get(u.id);
        if (!v) {
          const g = makeSquad(u.kind, s.profile.color);
          const { bar, fill } = hpBar(u.ours);
          bar.position.y = u.kind === 'cannon' ? 1.5 : u.kind === 'flavour' ? 1.0 : 0.95;
          g.add(bar);
          g.position.set(u.x, 0, u.z);
          this.group.add(g);
          v = { g, bar, fill, phase: Math.random() * 6, lastX: u.x, lastZ: u.z, flash: 0, lastHp: u.hp };
          this.views.set(u.id, v);
        }
        const moved = Math.hypot(u.x - v.lastX, u.z - v.lastZ);
        if (moved > 0.002) v.g.rotation.y = Math.atan2(u.x - v.lastX, u.z - v.lastZ);
        v.lastX = u.x;
        v.lastZ = u.z;
        v.g.position.set(u.x, 0, u.z);
        v.phase += dt * 11;
        const walking = moved > 0.002 && u.state !== 'ko';
        // Soldiers drop out of the squad as it takes damage.
        const members = v.g.userData.members as THREE.Group[];
        const standing = u.state === 'ko' ? members.length : Math.max(1, Math.ceil((Math.max(0, u.hp) / u.maxHp) * members.length));
        members.forEach((m, i) => {
          m.visible = i < standing;
          const person = m.userData.person as THREE.Group | undefined;
          if (person) animateWalk(person, v!.phase + i * 0.7, walking && !m.userData.horse);
          const h = m.userData.horse as THREE.Group | undefined;
          if (h) (h.userData.legs as THREE.Mesh[]).forEach((l, k) => (l.rotation.x = walking ? Math.sin(v!.phase * 1.3 + k * 1.6 + i) * 0.6 : 0));
          // Lunge forward when attacking.
          if (u.state === 'fight' && person) person.position.z = Math.max(0, Math.sin(time * 9 + u.id + i * 1.3)) * 0.08;
        });
        // Flash when hit.
        if (u.hp < v.lastHp) v.flash = 1;
        v.lastHp = u.hp;
        v.flash = Math.max(0, v.flash - dt * 4);
        v.g.scale.setScalar(UNIT_SCALE * (1 + v.flash * 0.12));
        // Health bar faces the camera.
        const pct = Math.max(0, u.hp / u.maxHp);
        v.fill.scale.x = Math.max(0.001, pct);
        v.fill.position.x = -0.25 * (1 - pct);
        v.bar.quaternion.copy(camera.quaternion);
        v.bar.visible = u.state !== 'ko' && pct < 0.999;
        if (isOut(u)) {
          v.g.rotation.z = u.state === 'ko' ? Math.min(Math.PI / 2, u.t * 4) : 0;
          v.g.scale.setScalar(UNIT_SCALE * Math.max(0.01, 1 - u.t * 1.2));
          if (u.t > 0.9) v.g.visible = false;
        }
      }
      for (const [id, v] of this.views) {
        if (!seen.has(id)) {
          this.group.remove(v.g);
          this.views.delete(id);
        }
      }
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const sh = this.shots[i];
      sh.t += dt / 0.9;
      const p = sh.from.clone().lerp(sh.to, Math.min(1, sh.t));
      p.y += Math.sin(Math.min(1, sh.t) * Math.PI) * 3;
      sh.m.position.copy(p);
      if (sh.t >= 1) {
        this.onLand(sh.to.x, sh.to.z);
        this.group.remove(sh.m);
        this.shots.splice(i, 1);
      }
    }
  }

  /** Your army standing in rows behind the gate, ready. */
  private syncIdle(s: State, time: number) {
    const key = `${s.army.spear},${s.army.archer},${s.army.rider},${s.wall},${s.profile.color}`;
    if (key !== this.idleKey) {
      this.idleKey = key;
      this.idle.clear();
      const G = gateZ(s.wall);
      for (const kind of ['rider', 'spear', 'archer'] as Troop[]) {
        for (let n = 0; n < s.army[kind]; n++) {
          const row = kind === 'archer' ? 2 : 1;
          const u = makeSquad(kind, s.profile.color);
          u.position.set(((n % 7) - 3) * 0.7, 0, G - 1.4 * row - Math.floor(n / 7) * 0.8);
          u.scale.setScalar(UNIT_SCALE);
          u.userData.kind = kind;
          this.idle.add(u);
        }
      }
    }
    // A little idle sway so they look alive.
    this.idle.children.forEach((squad, i) =>
      ((squad as THREE.Group).userData.members as THREE.Group[]).forEach((m, k) => {
        const p = m.userData.person as THREE.Group | undefined;
        if (p) p.rotation.y = Math.sin(time * 0.8 + i + k) * 0.15;
      }),
    );
  }
}

export const troopCount = (s: State) => (Object.keys(TROOPS) as Troop[]).reduce((n, k) => n + s.army[k], 0);
