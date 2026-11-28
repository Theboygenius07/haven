// Development tool: export every 3D model in the game as glTF (.glb), so
// they can be opened in Blender. Not part of the game itself; App only loads
// this file in development, as window.exportModels().

import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import type { UnitKind } from '../game/battle';
import type { Kind } from '../game/config';
import { makeUnit } from '../scene/army';
import { BodyView } from '../scene/BodyView';
import { makeBuilding } from '../scene/buildings';
import type { World } from '../scene/World';

const BUILDINGS: [Kind, number][] = [
  ['castle', 1], ['castle', 2], ['castle', 3], ['farm', 1], ['farm', 2], ['house', 1], ['market', 1], ['market', 2],
  ['tower', 1], ['barracks', 1], ['barracks', 2], ['healer', 1], ['field', 1], ['well', 1], ['stall', 1],
];
const UNITS: UnitKind[] = ['captain', 'spear', 'archer', 'rider', 'sampler', 'flavour', 'bard', 'cannon'];

/** A copy that exporters and Blender handle well: no sprites, instances expanded. */
function exportable(root: THREE.Object3D): THREE.Object3D {
  const copy = root.clone(true);
  const drop: THREE.Object3D[] = [];
  copy.traverse((o) => {
    if ((o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints) drop.push(o);
    if ((o as THREE.Light).isLight) drop.push(o);
  });
  drop.forEach((o) => o.parent?.remove(o));
  const instanced: THREE.InstancedMesh[] = [];
  copy.traverse((o) => {
    if ((o as THREE.InstancedMesh).isInstancedMesh) instanced.push(o as THREE.InstancedMesh);
  });
  for (const im of instanced) {
    const group = new THREE.Group();
    group.name = im.name || 'instances';
    group.position.copy(im.position);
    group.quaternion.copy(im.quaternion);
    group.scale.copy(im.scale);
    const m = new THREE.Matrix4();
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m);
      const mesh = new THREE.Mesh(im.geometry, im.material);
      m.decompose(mesh.position, mesh.quaternion, mesh.scale);
      group.add(mesh);
    }
    im.parent?.add(group);
    im.parent?.remove(im);
  }
  return copy;
}

function toGlb(root: THREE.Object3D): Promise<string> {
  return new Promise((resolve, reject) => {
    new GLTFExporter().parse(
      exportable(root),
      (result) => {
        const bytes = new Uint8Array(result as ArrayBuffer);
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        resolve(btoa(bin));
      },
      reject,
      { binary: true },
    );
  });
}

/** Every model, as base64 .glb files keyed by name. */
export async function exportAll(world: World | null): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [kind, level] of BUILDINGS) out[`building-${kind}-level${level}`] = await toGlb(makeBuilding(kind, level));
  for (const kind of UNITS) out[`unit-${kind}`] = await toGlb(makeUnit(kind));
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;width:300px;height:400px;left:-9999px';
  document.body.appendChild(host);
  const body = new BodyView(host);
  out['xray-body'] = await toGlb(body.exportRoot());
  body.dispose();
  host.remove();
  if (world) out['town'] = await toGlb(world.scene);
  return out;
}
