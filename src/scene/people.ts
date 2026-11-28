// Little low-poly people: citizens, guards, archers and VYBE peddlers.

import * as THREE from 'three';
import { emojiTexture } from './fx';

const SKIN = [0xf1c7a5, 0xd9a27e, 0xa86f4c, 0x7a4a2e, 0xf6d5bd];
const SHIRTS = [0x3d7dd8, 0xe0b23a, 0x56a35a, 0xd8573d, 0x8a63c9, 0x2fa3a0, 0xe58a2f];
const HAIR = [0x2b1d14, 0x5a3a22, 0xc9a25a, 0x1a1a1a, 0x8a4b2a];

const geo = {
  body: new THREE.CylinderGeometry(0.09, 0.12, 0.3, 8),
  head: new THREE.SphereGeometry(0.095, 12, 10),
  hair: new THREE.SphereGeometry(0.1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.2),
  leg: new THREE.BoxGeometry(0.06, 0.16, 0.07),
  spear: new THREE.CylinderGeometry(0.012, 0.012, 0.7, 4),
  tip: new THREE.ConeGeometry(0.03, 0.08, 4),
};

const mats = new Map<number, THREE.MeshStandardMaterial>();
function mat(c: number): THREE.MeshStandardMaterial {
  let m = mats.get(c);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
    mats.set(c, m);
  }
  return m;
}

export interface PersonOpts {
  shirt?: number;
  seed?: number;
  spear?: boolean;
}

/** A person ~0.55 m tall, feet at y = 0. `userData.legs` animate when walking. */
export function makePerson(opts: PersonOpts = {}): THREE.Group {
  const seed = opts.seed ?? Math.floor(Math.random() * 1000);
  const g = new THREE.Group();
  const legs: THREE.Mesh[] = [];
  for (const sx of [-0.045, 0.045]) {
    const leg = new THREE.Mesh(geo.leg, mat(0x3a3340));
    leg.position.set(sx, 0.08, 0);
    leg.castShadow = true;
    g.add(leg);
    legs.push(leg);
  }
  const body = new THREE.Mesh(geo.body, mat(opts.shirt ?? SHIRTS[seed % SHIRTS.length]));
  body.position.y = 0.31;
  body.castShadow = true;
  const head = new THREE.Mesh(geo.head, mat(SKIN[(seed * 7) % SKIN.length]));
  head.position.y = 0.54;
  head.castShadow = true;
  const hair = new THREE.Mesh(geo.hair, mat(HAIR[(seed * 3) % HAIR.length]));
  hair.position.y = 0.555;
  g.add(body, head, hair);
  if (opts.spear) {
    const spear = new THREE.Group();
    const shaft = new THREE.Mesh(geo.spear, mat(0x7a5530));
    const tip = new THREE.Mesh(geo.tip, mat(0xbfc6cc));
    tip.position.y = 0.39;
    spear.add(shaft, tip);
    spear.position.set(0.14, 0.4, 0.02);
    g.add(spear);
    g.userData.spear = spear;
  }
  g.userData.legs = legs;
  return g;
}

/** Swing the legs. `phase` grows while walking. */
export function animateWalk(p: THREE.Group, phase: number, moving: boolean) {
  const legs = p.userData.legs as THREE.Mesh[];
  const a = moving ? Math.sin(phase) * 0.6 : 0;
  legs[0].rotation.x = a;
  legs[1].rotation.x = -a;
  p.children[2].position.y = 0.31 + (moving ? Math.abs(Math.sin(phase)) * 0.02 : 0);
}

/** A floating emoji above someone's head. */
export function makeBadge(emoji: string): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTexture(emoji), transparent: true, depthWrite: false }));
  s.scale.setScalar(0.32);
  s.position.y = 0.9;
  s.visible = false;
  return s;
}

/** Josh's green hoodie colour, so you can spot him in town. */
export const JOSH_GREEN = 0x7bc043;

/** A backwards cap (Josh's). */
export function addCap(p: THREE.Group) {
  const m = new THREE.MeshStandardMaterial({ color: 0x2f5fb3, roughness: 0.8 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.102, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), m);
  dome.position.y = 0.565;
  const peak = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.015, 0.09), m);
  peak.position.set(0, 0.585, -0.1);
  p.add(dome, peak);
}
