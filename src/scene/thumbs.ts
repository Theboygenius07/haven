// Pictures of each building, rendered once from the real 3D models, so the
// menus show what you'll get instead of words.

import * as THREE from 'three';
import type { Kind } from '../game/config';
import { makeBuilding } from './buildings';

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
