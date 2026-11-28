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

export function makeBuilding(kind: Kind, level: number): THREE.Group {
  const g = new THREE.Group();
  switch (kind) {
    case 'castle': {
      const floors = [model('castle/tower-square-base', { w: 2.6 }), model('castle/tower-square-mid-windows', { w: 2.6 })];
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
      for (let i = 0; i < 3; i++) {
        g.add(at(model('nature/crops_dirtRow', { w: 2.4 }), 0, -0.9 + i * 0.9));
        for (let j = 0; j < 4; j++) {
          const crop = level >= 2 && j % 2 ? 'nature/crops_cornStageD' : 'nature/crops_wheatStageB';
          g.add(at(model(crop, { w: 0.5 }), -0.9 + j * 0.6, -0.9 + i * 0.9));
        }
      }
      g.add(at(model('town/windmill', { h: 2.6 }), 1.9, -1.1, 0, -0.4));
      break;
    }
    case 'house': {
      const walls = level >= 1 ? 'town/wall-wood-window-shutters' : 'town/wall-wood-door';
      const body = stack([model(walls, { w: 1.6 }), model('town/roof-gable', { w: 1.6 })], 0.02);
      g.add(body);
      g.add(at(model('town/chimney', { w: 0.45 }), 0.45, 0.35, 1.45));
      g.add(at(model('nature/plant_bush', { w: 0.5 }), 0.95, 0.6));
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
      g.add(at(model('nature/tent_detailedOpen', { w: 1.6 }), -0.6, 0, 0, 0.3));
      if (level >= 2) g.add(at(model('nature/tent_detailedOpen', { w: 1.6 }), 1.1, 0.4, 0, -0.4));
      g.add(at(model('castle/flag-pennant', { h: 1.6 }), 0.4, -0.9));
      g.add(at(model('nature/campfire_stones', { w: 0.5 }), 0.3, 0.9));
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
