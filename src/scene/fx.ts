// Small visual effects: soft clouds, emoji badges, arrows.

import * as THREE from 'three';

let softTex: THREE.Texture | null = null;
/** A soft round puff, white so it can be tinted. */
export function softTexture(): THREE.Texture {
  if (softTex) return softTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  softTex = new THREE.CanvasTexture(c);
  return softTex;
}

const emojiCache = new Map<string, THREE.Texture>();
export function emojiTexture(emoji: string): THREE.Texture {
  const hit = emojiCache.get(emoji);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.font = '72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 48, 54);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  emojiCache.set(emoji, t);
  return t;
}

interface Puff {
  s: THREE.Sprite;
  age: number;
  life: number;
  vy: number;
  grow: number;
  alpha: number;
}

/** A pool of rising, fading cloud puffs. */
export class Puffs {
  group = new THREE.Group();
  private live: Puff[] = [];
  private free: THREE.Sprite[] = [];

  spawn(x: number, y: number, z: number, color: THREE.ColorRepresentation, n = 4, size = 0.5, alpha = 0.8) {
    for (let i = 0; i < n; i++) {
      const s = this.free.pop() ?? new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), transparent: true, depthWrite: false }));
      (s.material as THREE.SpriteMaterial).color.set(color);
      s.position.set(x + (Math.random() - 0.5) * 0.4, y + Math.random() * 0.2, z + (Math.random() - 0.5) * 0.4);
      s.scale.setScalar(size * (0.6 + Math.random() * 0.5));
      this.group.add(s);
      this.live.push({ s, age: 0, life: 1.4 + Math.random() * 0.8, vy: 0.35 + Math.random() * 0.3, grow: 0.5 + Math.random() * 0.4, alpha });
    }
  }

  update(dt: number) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i];
      p.age += dt;
      const f = p.age / p.life;
      p.s.position.y += p.vy * dt;
      p.s.scale.multiplyScalar(1 + p.grow * dt);
      (p.s.material as THREE.SpriteMaterial).opacity = p.alpha * (1 - f) * Math.min(1, f * 6);
      if (f >= 1) {
        this.group.remove(p.s);
        this.free.push(p.s);
        this.live.splice(i, 1);
      }
    }
  }
}

interface Shot {
  m: THREE.Mesh;
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
}

/** Arrows from the watchtowers. */
export class Arrows {
  group = new THREE.Group();
  private shots: Shot[] = [];
  private geo = new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4).rotateX(Math.PI / 2);
  private mat = new THREE.MeshBasicMaterial({ color: 0x5a3a1a });

  fire(from: THREE.Vector3, to: THREE.Vector3) {
    const m = new THREE.Mesh(this.geo, this.mat);
    this.group.add(m);
    this.shots.push({ m, from: from.clone(), to: to.clone(), t: 0 });
  }

  update(dt: number) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.t += dt / 0.28;
      const p = s.from.clone().lerp(s.to, Math.min(1, s.t));
      p.y += Math.sin(Math.min(1, s.t) * Math.PI) * 0.8;
      s.m.position.copy(p);
      s.m.lookAt(s.to);
      if (s.t >= 1) {
        this.group.remove(s.m);
        this.shots.splice(i, 1);
      }
    }
  }
}
