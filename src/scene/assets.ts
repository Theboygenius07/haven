// Loads the 3D models (Kenney's free CC0 kits) once, then hands out
// normalised copies: centred, sitting on the ground, scaled to a width.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const ready = new Map<string, THREE.Object3D>();

export const MODELS = [
  'castle/tower-square-base', 'castle/tower-square-mid', 'castle/tower-square-mid-windows',
  'castle/tower-square-top-roof-high', 'castle/tower-square-roof', 'castle/tower-hexagon-base',
  'castle/tower-hexagon-mid', 'castle/tower-hexagon-roof', 'castle/wall', 'castle/gate',
  'castle/flag', 'castle/flag-banner-long', 'castle/flag-pennant', 'castle/siege-ballista',
  'castle/rocks-large', 'castle/tree-large', 'castle/tree-small',
  'town/windmill', 'town/stall', 'town/stall-red', 'town/stall-green', 'town/fountain-round',
  'town/cart', 'town/cart-high', 'town/lantern', 'town/banner-red', 'town/banner-green', 'town/tree', 'town/tree-high',
  'town/hedge', 'town/wall-block', 'town/wall-wood-door', 'town/wall-wood-window-shutters',
  'town/wall-window-shutters', 'town/roof-gable', 'town/roof-point', 'town/roof-high-point', 'town/chimney',
  'town/stall-bench', 'town/fence',
  'nature/tree_oak', 'nature/tree_default', 'nature/tree_pineRoundA', 'nature/tree_pineRoundC',
  'nature/tree_fat', 'nature/plant_bush', 'nature/plant_bushLarge', 'nature/flower_redA',
  'nature/flower_yellowA', 'nature/flower_purpleA', 'nature/rock_largeA', 'nature/rock_smallA',
  'nature/rock_tallA', 'nature/crops_wheatStageB', 'nature/crops_cornStageD', 'nature/crops_dirtRow',
  'nature/tent_detailedOpen', 'nature/campfire_stones', 'nature/log_stack', 'nature/grass_large',
  'nature/fence_simple',
  'td/tower-round-bottom-a', 'td/tower-round-middle-a', 'td/tower-round-top-a', 'td/weapon-ballista',
] as const;

export type ModelName = (typeof MODELS)[number];

export async function preload(onProgress?: (done: number, total: number) => void): Promise<void> {
  let done = 0;
  await Promise.all(
    MODELS.map(async (name) => {
      const gltf = await loader.loadAsync(`./models/${name}.glb`);
      gltf.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
      ready.set(name, gltf.scene);
      onProgress?.(++done, MODELS.length);
    }),
  );
}

export interface ModelOpts {
  /** Target width of the widest side, in metres. */
  w?: number;
  /** Target height instead of width. */
  h?: number;
  /** Multiply every material colour by this (copies the materials). */
  tint?: THREE.ColorRepresentation;
}

/** A fresh copy of a model, centred on x/z with its base at y = 0. */
export function model(name: ModelName, opts: ModelOpts = {}): THREE.Group {
  const src = ready.get(name);
  if (!src) throw new Error(`Model not loaded: ${name}`);
  const inner = src.clone(true);
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  let scale = 1;
  if (opts.h) scale = opts.h / size.y;
  else if (opts.w) scale = opts.w / Math.max(size.x, size.z);
  inner.scale.setScalar(scale);
  const c = box.getCenter(new THREE.Vector3());
  inner.position.set(-c.x * scale, -box.min.y * scale, -c.z * scale);
  if (opts.tint !== undefined) {
    const tint = new THREE.Color(opts.tint);
    inner.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const copies = mats.map((mat) => {
        const cm = (mat as THREE.MeshStandardMaterial).clone();
        cm.color.multiply(tint);
        return cm;
      });
      m.material = Array.isArray(m.material) ? copies : copies[0];
    });
  }
  const g = new THREE.Group();
  g.add(inner);
  return g;
}

/** Height of an object once placed (for stacking parts on top of each other). */
export function heightOf(o: THREE.Object3D): number {
  return new THREE.Box3().setFromObject(o).max.y;
}

/** Stack parts vertically, each sitting on top of the one before. */
export function stack(parts: THREE.Object3D[], overlap = 0): THREE.Group {
  const g = new THREE.Group();
  let y = 0;
  for (const p of parts) {
    p.position.y += y;
    g.add(p);
    y = heightOf(g) - overlap;
  }
  return g;
}
