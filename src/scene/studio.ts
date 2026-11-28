// A small photo studio for the close-up 3D models (the vape and the body):
// filmic colour, a soft room to reflect in, and key, fill and rim lights.
// Stylised, not photoreal: soft light, glossy toys.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface Studio {
  dispose(): void;
}

/**
 * Light a scene like a product photo. `exposure` sets overall brightness,
 * `env` scales the soft fill light and `rim` the back light that outlines
 * the model. Call dispose() when the view closes.
 */
export function makeStudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene, opts: { exposure?: number; env?: number; rim?: number } = {}): Studio {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // A blurred virtual room for glossy and metal surfaces to reflect.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment(renderer);
  const env = pmrem.fromScene(room, 0.04).texture;
  scene.environment = env;
  room.dispose();
  pmrem.dispose();

  const amount = opts.env ?? 1;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa3b8, 0.55 * amount));
  const key = new THREE.DirectionalLight(0xfff4e8, 1.9);
  key.position.set(2.5, 4, 3.5);
  const fill = new THREE.DirectionalLight(0xdfeaff, 0.6);
  fill.position.set(-3, 1.5, 2);
  const rim = new THREE.DirectionalLight(0xffffff, opts.rim ?? 1.4);
  rim.position.set(-1.5, 2.5, -4);
  scene.add(key, fill, rim);

  return {
    dispose() {
      scene.environment = null;
      env.dispose();
    },
  };
}

/** A soft round glow (white in the middle, clear at the edge), for shadows, halos and vapour. */
export function softDot(inner = 1, size = 128): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, `rgba(255,255,255,${inner})`);
  g.addColorStop(0.45, `rgba(255,255,255,${inner * 0.45})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
