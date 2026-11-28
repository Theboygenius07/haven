// A 3D vape for the "What is Flavoured Air?" explainer. It turns slowly on
// its own; drag it any way to turn it yourself, and pinch or scroll to zoom. It comes apart into its four parts (mouthpiece,
// tank, heater coil, battery); tapping a part lifts it out and zooms in.
// Styled like a glossy toy in a little photo studio, not a photo.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Orbit } from './orbit';
import { makeStudio, softDot, Studio } from './studio';

export type VapePart = 'mouth' | 'tank' | 'coil' | 'battery';

/** A rounded box, optionally narrower at the top (like a mouthpiece). */
function block(w: number, h: number, d: number, r: number, mat: THREE.Material, topX = 1, topZ = 1): THREE.Mesh {
  const geo = new RoundedBoxGeometry(w, h, d, 6, r);
  if (topX !== 1 || topZ !== 1) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getY(i) + h / 2) / h;
      pos.setX(i, pos.getX(i) * (1 + (topX - 1) * t));
      pos.setZ(i, pos.getZ(i) * (1 + (topZ - 1) * t));
    }
    geo.computeVertexNormals();
  }
  return new THREE.Mesh(geo, mat);
}

/** The VYBE logo, drawn on a canvas so there is no image file to load. */
function logoTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 128px "Lilita One", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VYBE', 256, 120);
  ctx.font = 'bold 34px "Nunito", sans-serif';
  ctx.globalAlpha = 0.8;
  ctx.fillText('FLAVOURED AIR', 256, 200);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Where each part sits when put together, and when taken apart. */
const LAYOUT: Record<VapePart, { together: number; apart: number }> = {
  mouth: { together: 1.32, apart: 2.05 },
  tank: { together: 0.78, apart: 1.18 },
  coil: { together: 0.34, apart: 0.3 },
  battery: { together: -0.45, apart: -0.78 },
};

/** The vape explainer. Mount it in an element, and call dispose() when it closes. */
export class VapeView {
  onPart: (p: VapePart) => void = () => {};
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  private studio: Studio;
  private parts = new Map<VapePart, THREE.Group>();
  private glow!: THREE.MeshStandardMaterial;
  private led!: THREE.MeshStandardMaterial;
  private shadow!: THREE.Mesh;
  private vapour = softDot(0.9);
  private puffs: { m: THREE.Sprite; t: number; v: THREE.Vector3 }[] = [];
  private active: VapePart | null = null;
  private apart = 0;
  private apartGoal = 0;
  private orbit = new Orbit(0.5, 0.12);
  private time = 0;
  private last = performance.now();
  private raf = 0;
  private look = { y: 0.45, dist: 6.2 };

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(this.renderer.domElement);
    this.studio = makeStudio(this.renderer, this.scene);
    this.build();
    this.bind();
    this.resize();
    window.addEventListener('resize', this.resize);
    this.loop();
  }

  /** Make the four parts. Every mesh carries userData.part, so a tap knows which part it hit. */
  private build() {
    const add = (id: VapePart, ...meshes: THREE.Object3D[]) => {
      const g = new THREE.Group();
      g.add(...meshes);
      g.traverse((o) => (o.userData.part = id));
      g.position.y = LAYOUT[id].together;
      this.scene.add(g);
      this.parts.set(id, g);
    };
    const metal = new THREE.MeshStandardMaterial({ color: 0xc9ccd3, metalness: 1, roughness: 0.32 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xe3b04b, metalness: 1, roughness: 0.25 });

    // Mouthpiece: glossy dark plastic, narrower at the top, with a slot.
    const plastic = new THREE.MeshPhysicalMaterial({ color: 0x2c2433, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.18 });
    const tip = block(0.5, 0.5, 0.28, 0.1, plastic, 0.66, 0.72);
    const slot = block(0.2, 0.05, 0.07, 0.02, new THREE.MeshStandardMaterial({ color: 0x0c090e, roughness: 0.9 }));
    slot.position.y = 0.245;
    add('mouth', tip, slot);

    // Tank: clear glass with pink e-liquid, an air tube up the middle, and bubbles.
    const glassBack = new THREE.MeshPhysicalMaterial({ color: 0xeef6ff, roughness: 0.05, transparent: true, opacity: 0.16, side: THREE.BackSide, depthWrite: false });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.24, envMapIntensity: 1.8, depthWrite: false });
    const shellBack = block(0.88, 0.64, 0.42, 0.12, glassBack);
    const shell = block(0.88, 0.64, 0.42, 0.12, glass);
    shell.renderOrder = 2;
    const liquid = block(0.76, 0.4, 0.3, 0.08, new THREE.MeshPhysicalMaterial({ color: 0xec3a98, roughness: 0.1, clearcoat: 1, emissive: 0xff2a8c, emissiveIntensity: 0.18, transparent: true, opacity: 0.92 }));
    liquid.position.y = -0.08;
    liquid.renderOrder = 1;
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.6, 20), metal);
    const bubbleMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75 });
    const bubbles = [0, 1, 2, 3].map((i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.026 + i * 0.006, 14, 10), bubbleMat);
      b.position.set(-0.24 + i * 0.16, -0.15 + (i % 2) * 0.12, 0.1);
      b.userData.bubble = i;
      b.renderOrder = 1;
      return b;
    });
    add('tank', shellBack, chimney, liquid, ...bubbles, shell);

    // Heater coil: a copper spring round a cotton wick, on a metal base with contacts.
    const helix = new THREE.CatmullRomCurve3(
      Array.from({ length: 161 }, (_, i) => {
        const t = i / 160;
        return new THREE.Vector3(Math.cos(t * Math.PI * 14) * 0.11, (t - 0.5) * 0.38, Math.sin(t * Math.PI * 14) * 0.11);
      }),
    );
    this.glow = new THREE.MeshStandardMaterial({ color: 0xd08a4e, metalness: 1, roughness: 0.26, emissive: 0xff5a00, emissiveIntensity: 0 });
    const coil = new THREE.Mesh(new THREE.TubeGeometry(helix, 240, 0.017, 8), this.glow);
    coil.rotation.z = Math.PI / 2;
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.64, 20), new THREE.MeshStandardMaterial({ color: 0xf6efe2, roughness: 1 }));
    wick.rotation.z = Math.PI / 2;
    const base = block(0.86, 0.12, 0.4, 0.05, metal);
    base.position.y = -0.2;
    const pins = [-0.14, 0.14].map((x) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 16), gold);
      p.position.set(x, -0.28, 0);
      return p;
    });
    add('coil', coil, wick, base, ...pins);

    // Battery: the glossy pink body with a metal band, the VYBE logo, a light and a charging port.
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xc8247c, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.1 });
    const body = block(0.92, 1.0, 0.44, 0.17, bodyMat);
    const band = block(0.95, 0.05, 0.47, 0.024, metal);
    band.position.y = 0.36;
    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.31),
      new THREE.MeshStandardMaterial({ map: logoTexture(), transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    logo.position.set(0, 0.1, 0.221);
    this.led = new THREE.MeshStandardMaterial({ color: 0x7cf3ff, emissive: 0x5ce8ff, emissiveIntensity: 0.5, roughness: 0.2 });
    const led = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.12, 6, 12), this.led);
    led.rotation.z = Math.PI / 2;
    led.position.set(0, -0.3, 0.22);
    led.name = 'led';
    const port = block(0.18, 0.03, 0.07, 0.014, new THREE.MeshStandardMaterial({ color: 0x15111a, roughness: 0.8 }));
    port.position.y = -0.5;
    add('battery', body, band, logo, led, port);

    // A soft round shadow under the vape (no hard lines).
    const shadowMat = new THREE.MeshBasicMaterial({ map: softDot(1), color: 0x1d2a20, transparent: true, opacity: 0.32, depthWrite: false });
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1), shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadow);
  }

  /** Take it apart (true) or put it back together. */
  setApart(on: boolean) {
    this.apartGoal = on ? 1 : 0;
    if (!on) this.setActive(null);
    else this.frame();
  }

  /** Highlight a part and zoom to it, or zoom back out with null. */
  setActive(p: VapePart | null) {
    this.active = p;
    if (p) this.apartGoal = 1;
    this.frame();
    if (p === 'coil' || p === 'mouth') this.puff();
  }

  /** Where the camera looks: the active part, or the whole vape (further back when it's apart). */
  private frame() {
    if (this.active) this.look = { y: LAYOUT[this.active].apart, dist: 3.4 };
    else this.look = this.apartGoal ? { y: 0.62, dist: 7.6 } : { y: 0.45, dist: 6.2 };
  }

  /** A puff: the coil glows, the light comes on, and vapour rises. */
  puff() {
    this.glow.emissiveIntensity = 2.6;
    this.led.emissiveIntensity = 3.2;
    const top = this.parts.get('mouth')!.position.y + 0.28;
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.vapour, color: 0xe4bfd6, transparent: true, opacity: 0, depthWrite: false }));
      m.position.set((Math.random() - 0.5) * 0.08, top, (Math.random() - 0.5) * 0.08);
      m.scale.setScalar(0.3 + Math.random() * 0.16);
      this.scene.add(m);
      this.puffs.push({ m, t: -i * 0.05, v: new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.75 + Math.random() * 0.45, (Math.random() - 0.5) * 0.3) });
    }
  }

  /** Drag to turn, pinch or scroll to zoom, tap to pick a part (see orbit.ts). */
  private bind() {
    this.orbit.bind(this.renderer.domElement, (x, y) => this.pick(x, y));
  }

  /** Pick the part under a screen point, if there is one. */
  private pick(cx: number, cy: number) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.camera);
    const hit = ray.intersectObjects([...this.parts.values()], true)[0];
    if (hit) this.onPart(hit.object.userData.part as VapePart);
  }

  private resize = () => {
    const w = this.host.clientWidth || 300;
    const h = this.host.clientHeight || 400;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  private camY = 0.45;
  private camDist = 6.2;

  /** Every frame: ease the camera and the parts towards where they're going, then draw. */
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    if (this.orbit.resting) this.orbit.yaw += dt * 0.35;
    const k = Math.min(1, dt * 3);
    this.camY += (this.look.y - this.camY) * k;
    this.camDist += (this.look.dist - this.camDist) * k;
    this.orbit.place(this.camera, this.camY, this.camDist);

    this.apart += (this.apartGoal - this.apart) * k;
    for (const [id, g] of this.parts) {
      const l = LAYOUT[id];
      g.position.y = l.together + (l.apart - l.together) * this.apart;
      const on = this.active === id;
      g.scale.setScalar(on ? 1.08 + Math.sin(this.time * 4) * 0.02 : 1);
      g.traverse((o) => {
        if (o.userData.bubble !== undefined) o.position.y = -0.15 + ((this.time * 0.2 + o.userData.bubble * 0.25) % 0.35);
      });
    }
    this.shadow.position.y = this.parts.get('battery')!.position.y - 0.53;
    this.glow.emissiveIntensity = Math.max(0, this.glow.emissiveIntensity - dt * 1.2);
    this.led.emissiveIntensity = Math.max(0.5, this.led.emissiveIntensity - dt * 2);
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.t += dt;
      if (p.t < 0) continue;
      p.m.position.addScaledVector(p.v, dt);
      p.v.multiplyScalar(1 - dt * 0.6);
      p.m.scale.multiplyScalar(1 + dt * 1.1);
      // Fade in quickly, then drift away and fade out.
      p.m.material.opacity = Math.min(0.85, p.t * 6) * Math.max(0, 1 - p.t / 2);
      if (p.t > 2) {
        this.scene.remove(p.m);
        p.m.material.dispose();
        this.puffs.splice(i, 1);
      }
    }
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.orbit.unbind();
    window.removeEventListener('resize', this.resize);
    this.studio.dispose();
    this.vapour.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
