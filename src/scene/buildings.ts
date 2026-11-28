// What each building looks like at each level, assembled from kit pieces.

import * as THREE from 'three';
import type { Kind } from '../game/config';
import { model, stack } from './assets';

export const PINK = 0xff7ac8;

function at<T extends THREE.Object3D>(o: T, x: number, z: number, y = 0, rot = 0): T {
  o.position.set(x, y, z);
  o.rotation.y = rot;
  return o;
}

const STONE = 0xe4d9c0;
const DIRT = 0xc99f6a;

/** A rounded slab the building stands on, so it looks placed, not dropped. */
function slab(w: number, d: number, color: number): THREE.Mesh {
  const r = Math.min(w, d) * 0.18;
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2 + r, -d / 2);
  sh.lineTo(w / 2 - r, -d / 2);
  sh.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  sh.lineTo(w / 2, d / 2 - r);
  sh.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  sh.lineTo(-w / 2 + r, d / 2);
  sh.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  sh.lineTo(-w / 2, -d / 2 + r);
  sh.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  m.receiveShadow = true;
  m.position.y = 0.0;
  return m;
}

const BASES: Partial<Record<Kind, [number, number, number]>> = {
  castle: [6.2, 3.6, STONE],
  house: [2.2, 2.2, DIRT],
  market: [3.8, 3.4, STONE],
  tower: [2.0, 2.0, STONE],
  barracks: [3.4, 2.8, DIRT],
  healer: [3.0, 2.8, STONE],
};

export function makeBuilding(kind: Kind, level: number): THREE.Group {
  const g = new THREE.Group();
  const base = BASES[kind];
  if (base) g.add(slab(base[0], base[1], base[2]));
  switch (kind) {
    case 'castle': {
      const floors = [model('castle/tower-square-base', { w: 2.6 })];
      if (level >= 2) floors.push(model('castle/tower-square-mid-windows', { w: 2.6 }));
      if (level >= 3) floors.push(model('castle/tower-square-mid', { w: 2.6 }));
      floors.push(model('castle/tower-square-top-roof-high', { w: 2.6 }));
      g.add(stack(floors, 0.02));
      if (level >= 2) {
        for (const sx of [-1, 1]) {
          const side = stack([model('castle/tower-hexagon-base', { w: 1.5 }), model('castle/tower-hexagon-mid', { w: 1.5 }), model('castle/tower-hexagon-roof', { w: 1.5 })], 0.02);
          g.add(at(side, sx * 2.3, 0.3));
          g.add(at(model('castle/wall', { w: 1.2 }), sx * 1.5, 0.3, 0, Math.PI / 2));
        }
      }
      const flag = model(level >= 3 ? 'castle/flag-banner-long' : 'castle/flag', { h: level >= 2 ? 1.4 : 1 });
      g.add(at(flag, 0.6, 0.6, 0));
      flag.position.y = 0; // placed on the ground beside the keep
      break;
    }
    case 'farm': {
      g.add(wheatField(level));
      g.add(at(model('town/windmill', { h: 2.6 }), 1.9, -1.1, 0, -0.4));
      g.add(at(model('nature/fence_simple', { w: 2.6 }), -0.1, 1.45));
      break;
    }
    case 'house': {
      g.add(cottage(level));
      g.add(at(model('nature/plant_bush', { w: 0.5 }), 0.95, 0.75));
      g.add(at(model('nature/flower_redA', { w: 0.3 }), -0.8, 0.85));
      break;
    }
    case 'market': {
      g.add(at(model('town/stall-red', { w: 1.5 }), -1.1, 0, 0, 0.2));
      g.add(at(model('town/stall-green', { w: 1.5 }), 1.0, -0.3, 0, -0.2));
      g.add(at(model('town/cart', { w: 1.1 }), 0, 1.2, 0, 0.6));
      if (level >= 2) g.add(at(model('town/stall', { w: 1.5 }), 0.2, -1.6));
      g.add(at(model('town/banner-red', { h: 1.6 }), -0.2, -0.6));
      break;
    }
    case 'tower': {
      g.add(stack([model('td/tower-round-bottom-a', { w: 1.5 }), model('td/tower-round-middle-a', { w: 1.5 }), model('td/tower-round-top-a', { w: 1.5 })], 0.02));
      break;
    }
    case 'barracks': {
      g.add(at(armyTent(), -0.7, -0.2, 0, 0.3));
      if (level >= 2) g.add(at(armyTent(), 0.9, 0.5, 0, -0.4));
      g.add(at(model('castle/flag-pennant', { h: 1.6 }), 0.5, -0.9));
      g.add(at(spearRack(), 0.7, -0.6, 0, 0.5));
      break;
    }
    case 'healer': {
      g.add(stack([model('town/wall-block', { w: 1.8 }), model('town/roof-high-point', { w: 1.9 })], 0.02));
      g.add(at(model('town/banner-green', { h: 1.4 }), 1.2, 0.6));
      g.add(at(model('town/lantern', { h: 1.0 }), -1.1, 0.8));
      g.add(at(model('nature/flower_redA', { w: 0.35 }), 0.6, 1.1));
      g.add(at(model('nature/flower_yellowA', { w: 0.35 }), -0.5, 1.1));
      break;
    }
    case 'field': {
      const pitch = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 2.2), new THREE.MeshStandardMaterial({ color: 0x5fbf4a }));
      pitch.receiveShadow = true;
      g.add(pitch);
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 2.0), lineMat);
      g.add(line);
      for (const sx of [-1, 1]) {
        const goal = new THREE.Group();
        const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        for (const sz of [-0.4, 0.4]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5), postMat);
          post.position.set(0, 0.25, sz);
          goal.add(post);
        }
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8), postMat);
        bar.rotation.x = Math.PI / 2;
        bar.position.y = 0.5;
        goal.add(bar);
        goal.position.x = sx * 1.5;
        g.add(goal);
      }
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      ball.position.set(0.3, 0.12, 0.2);
      ball.name = 'ball';
      g.add(ball);
      break;
    }
    case 'well': {
      g.add(model('town/fountain-round', { w: 2.4, tint: PINK }));
      g.add(sign('VYBE', 1.6));
      break;
    }
    case 'stall': {
      g.add(model('town/stall', { w: 1.6, tint: PINK }));
      g.add(sign('VYBE', 1.2));
      break;
    }
  }
  // Lift everything onto the foundation slab.
  if (base) g.children.forEach((c, i) => i > 0 && (c.position.y += 0.12));
  return g;
}

/** A small glowing VYBE sign on a post. */
function sign(text: string, height: number): THREE.Group {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2a0f2a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#ff7ac8';
  ctx.font = 'bold 64px Sora, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  board.position.y = height;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, height), new THREE.MeshStandardMaterial({ color: 0x4a3a4a }));
  post.position.y = height / 2;
  const g = new THREE.Group();
  g.add(board, post);
  g.position.set(1.1, 0, 0.9);
  return g;
}

const ROOFS = [0xc8553d, 0x3f7fbf, 0x6a9a3a, 0xb0743a];
let cottageN = 0;
/** A small cottage: plaster walls, timber trim, a door, windows and a pitched roof. */
function cottage(level: number): THREE.Group {
  const g = new THREE.Group();
  const roofColor = ROOFS[cottageN++ % ROOFS.length];
  const wall = new THREE.MeshStandardMaterial({ color: 0xf4e6c8, roughness: 0.9 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a4e2c, roughness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fd3ef, roughness: 0.3, emissive: 0x000000 });
  const roofM = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.85, flatShading: true });
  const W = 1.5, D = 1.25, H = 0.95;
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wall);
  body.position.y = H / 2;
  g.add(body);
  // timber corners and a beam
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, H, 0.1), wood);
    post.position.set((sx * W) / 2, H / 2, (sz * D) / 2);
    g.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.1, D + 0.08), wood);
  beam.position.y = H;
  g.add(beam);
  // door and windows on the front (+z)
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.56, 0.06), wood);
  door.position.set(0, 0.28, D / 2 + 0.02);
  g.add(door);
  for (const sx of [-0.48, 0.48]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.05), glass);
    win.position.set(sx, 0.58, D / 2 + 0.02);
    win.name = 'window';
    g.add(win);
  }
  for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.28), glass);
    win.position.set((sx * W) / 2 + sx * 0.02, 0.58, 0);
    win.name = 'window';
    g.add(win);
  }
  // pitched roof: a triangular prism with overhang
  const shape = new THREE.Shape();
  const ow = W / 2 + 0.18;
  shape.moveTo(-ow, 0);
  shape.lineTo(ow, 0);
  shape.lineTo(0, 0.75);
  shape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: D + 0.3, bevelEnabled: false });
  roofGeo.translate(0, 0, -(D + 0.3) / 2);
  const roof = new THREE.Mesh(roofGeo, roofM);
  roof.position.y = H + 0.04;
  g.add(roof);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.2), new THREE.MeshStandardMaterial({ color: 0x9a8f86 }));
  chimney.position.set(0.42, H + 0.5, -0.2);
  g.add(chimney);
  if (level >= 2) g.scale.setScalar(1.15);
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  return g;
}

/** Golden wheat in neat rows on tilled soil. */
function wheatField(level: number): THREE.Group {
  const g = new THREE.Group();
  const soil = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 2.5), new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 1 }));
  soil.position.y = 0.05;
  soil.receiveShadow = true;
  g.add(soil);
  const stalk = new THREE.ConeGeometry(0.09, 0.5, 5);
  const gold = new THREE.MeshStandardMaterial({ color: level >= 2 ? 0xf0c24a : 0xe8b43c, roughness: 0.8, flatShading: true });
  const n = 7 * 6;
  const inst = new THREE.InstancedMesh(stalk, gold, n);
  const m = new THREE.Matrix4();
  let i = 0;
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 7; col++) {
      const h = 0.8 + ((row * 7 + col) % 3) * 0.12;
      m.compose(new THREE.Vector3(-1.15 + col * 0.38, 0.1 + 0.25 * h, -1.0 + row * 0.4), new THREE.Quaternion(), new THREE.Vector3(1, h, 1));
      inst.setMatrixAt(i++, m);
    }
  }
  inst.castShadow = true;
  inst.receiveShadow = true;
  g.add(inst);
  return g;
}

/** A striped canvas army tent. */
function armyTent(): THREE.Group {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: 0xf2e6cf, flatShading: true, roughness: 0.9 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc8443a, flatShading: true });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.25, 6), cloth);
  body.position.y = 0.62;
  const band = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 6), red);
  band.position.y = 0.97;
  const door = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 3), new THREE.MeshStandardMaterial({ color: 0x5a2a24 }));
  door.position.set(0, 0.27, 0.62);
  door.rotation.x = -0.35;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4), new THREE.MeshStandardMaterial({ color: 0x6b4526 }));
  pole.position.y = 1.4;
  g.add(body, band, door, pole);
  g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  return g;
}

/** A rack of spears. */
function spearRack(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a5530 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9d0d6, metalness: 0.3 });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.06), wood);
  bar.position.y = 0.55;
  g.add(bar);
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1), wood);
    sp.position.set(-0.3 + i * 0.2, 0.55, 0);
    sp.rotation.z = 0.12;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 4), steel);
    tip.position.set(-0.3 + i * 0.2 - 0.07, 1.14, 0);
    g.add(sp, tip);
  }
  return g;
}
