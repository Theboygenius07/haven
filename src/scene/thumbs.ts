// Pictures of each building, rendered once from the real 3D models, so the
// menus show what you'll get instead of words.

import * as THREE from 'three';
import type { Kind } from '../game/config';
import { makeBuilding } from './buildings';
import { makePerson } from './people';
import { JOSH_GREEN, addCap } from './people';

const cache = new Map<string, string>();

export function thumb(kind: Kind): string | undefined {
  return cache.get(kind);
}

export function renderThumbs(kinds: Kind[]): void {
  const size = 192;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(size, size);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe4f4ff, 0x7c9a56, 1.4));
  const sun = new THREE.DirectionalLight(0xffeccc, 2.2);
  sun.position.set(-4, 8, 3);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
  for (const kind of kinds) {
    const g = makeBuilding(kind, kind === 'castle' ? 2 : 1);
    scene.add(g);
    const box = new THREE.Box3().setFromObject(g);
    const c = box.getCenter(new THREE.Vector3());
    const s = box.getSize(new THREE.Vector3());
    const d = Math.max(s.x, s.y, s.z) * 2.5;
    cam.position.set(c.x + d * 0.62, c.y + d * 0.55, c.z + d * 0.62);
    cam.lookAt(c);
    r.render(scene, cam);
    cache.set(kind, r.domElement.toDataURL('image/png'));
    scene.remove(g);
  }
  r.dispose();
  r.forceContextLoss();
}

export type Speaker = 'velvet' | 'bram' | 'healer' | 'josh';

/** Head-and-shoulders portraits of the story characters, in the game's 3D style. */
export function renderPortraits(): void {
  const size = 256;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(size, size);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x99aacc, 1.6));
  const key = new THREE.DirectionalLight(0xfff0dd, 2.2);
  key.position.set(1.5, 2, 2);
  scene.add(key);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.01, 20);
  cam.position.set(0.1, 0.55, 0.78);
  cam.lookAt(0, 0.47, 0);
  const mat = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true });

  const make = (who: Speaker): THREE.Group => {
    const shirt = who === 'velvet' ? 0xff7ac8 : who === 'bram' ? 0x6b8f3a : who === 'josh' ? JOSH_GREEN : 0xf4f1ea;
    const p = makePerson({ shirt, seed: who === 'velvet' ? 4 : who === 'bram' ? 2 : who === 'josh' ? 1 : 11 });
    addFace(p, who === 'velvet' ? 'smirk' : who === 'bram' ? 'grin' : 'kind');
    if (who === 'josh') addCap(p);
    if (who === 'velvet') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.015, 20), mat(0x2b1b2b));
      brim.position.y = 0.63;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.17, 20), mat(0x2b1b2b));
      top.position.y = 0.72;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.03, 20), mat(0xff7ac8));
      band.position.y = 0.66;
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12), mat(0xffd23f));
      bow.position.set(0, 0.42, 0.11);
      p.add(brim, top, band, bow);
    }
    if (who === 'bram') {
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0x6b3f22));
      beard.position.set(0, 0.52, 0.04);
      beard.scale.set(1.1, 1.3, 1);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.12, 12), mat(0x8a2b2b));
      cap.position.y = 0.68;
      cap.rotation.z = 0.3;
      p.add(beard, cap);
    }
    if (who === 'healer') {
      const scarf = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.9), mat(0x3f9b4f));
      scarf.position.y = 0.56;
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.01), mat(0xffffff));
      cross.position.set(0, 0.36, 0.115);
      const cross2 = cross.clone();
      cross2.rotation.z = Math.PI / 2;
      p.add(scarf, cross, cross2);
    }
    return p;
  };
  for (const who of ['velvet', 'bram', 'healer', 'josh'] as Speaker[]) {
    const p = make(who);
    p.rotation.y = 0.12;
    scene.add(p);
    r.render(scene, cam);
    cache.set(`face:${who}`, r.domElement.toDataURL('image/png'));
    scene.remove(p);
  }
  r.dispose();
  r.forceContextLoss();
}

export const portrait = (who: Speaker) => cache.get(`face:${who}`);

/** Eyes, brows, cheeks and a mouth, for close-ups. */
export function addFace(p: THREE.Group, style: 'smirk' | 'grin' | 'kind') {
  const dark = new THREE.MeshBasicMaterial({ color: 0x1d1420 });
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blush = new THREE.MeshBasicMaterial({ color: 0xff8fa3, transparent: true, opacity: 0.6 });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), dark);
    eye.position.set(sx * 0.034, 0.552, 0.088);
    eye.scale.set(1, style === 'smirk' && sx > 0 ? 0.6 : 1.25, 0.6);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 4), shine);
    glint.position.set(sx * 0.034 + 0.004, 0.558, 0.096);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.006, 0.006), dark);
    brow.position.set(sx * 0.034, 0.576, 0.088);
    brow.rotation.z = style === 'smirk' ? sx * 0.35 : style === 'grin' ? -sx * 0.15 : 0;
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.014, 12), blush);
    cheek.position.set(sx * 0.055, 0.53, 0.082);
    cheek.lookAt(sx * 0.2, 0.53, 1);
    p.add(eye, glint, brow, cheek);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 6, 16, Math.PI), dark);
  mouth.position.set(style === 'smirk' ? 0.01 : 0, 0.522, 0.09);
  mouth.rotation.z = Math.PI + (style === 'smirk' ? 0.35 : 0);
  if (style === 'grin') mouth.scale.set(1.3, 1.2, 1);
  p.add(mouth);
}
