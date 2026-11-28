// A 3D vape for the "What is Flavoured Air?" explainer. It turns slowly and
// can be dragged round. It comes apart into its four parts (mouthpiece,
// tank, heater coil, battery); tapping a part lifts it out and zooms in.

import * as THREE from 'three';

export type VapePart = 'mouth' | 'tank' | 'coil' | 'battery';

const PINK = 0xff7ac8;

function rounded(w: number, h: number, d: number, r: number, mat: THREE.Material): THREE.Mesh {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: r * 0.4, bevelThickness: r * 0.4, bevelSegments: 4, curveSegments: 10 });
  geo.translate(0, 0, -d / 2);
  return new THREE.Mesh(geo, mat);
}

function logoTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e65aa9';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px "Lilita One", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VYBE', 128, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Where each part sits when put together, and when taken apart. */
const LAYOUT: Record<VapePart, { together: number; apart: number }> = {
  mouth: { together: 1.32, apart: 2.3 },
  tank: { together: 0.78, apart: 1.25 },
  coil: { together: 0.34, apart: 0.2 },
  battery: { together: -0.45, apart: -0.95 },
};

export class VapeView {
  onPart: (p: VapePart) => void = () => {};
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  private parts = new Map<VapePart, THREE.Group>();
  private glow!: THREE.MeshStandardMaterial;
  private puffs: { m: THREE.Mesh; t: number; v: THREE.Vector3 }[] = [];
  private active: VapePart | null = null;
  private apart = 0;
  private apartGoal = 0;
  private yaw = 0.5;
  private drag: { x: number; yaw: number; moved: number } | null = null;
  private time = 0;
  private last = performance.now();
  private raf = 0;
  private look = { y: 0.5, dist: 6.2 };

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.touchAction = 'none';
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a6c8, 1.5));
    const key = new THREE.DirectionalLight(0xffffff, 2);
    key.position.set(3, 5, 4);
    this.scene.add(key);
    this.build();
    this.bind();
    this.resize();
    window.addEventListener('resize', this.resize);
    this.loop();
  }

  private build() {
    const add = (id: VapePart, ...meshes: THREE.Object3D[]) => {
      const g = new THREE.Group();
      g.add(...meshes);
      g.traverse((o) => (o.userData.part = id));
      g.position.y = LAYOUT[id].together;
      this.scene.add(g);
      this.parts.set(id, g);
    };

    // Mouthpiece
    const dark = new THREE.MeshStandardMaterial({ color: 0x2b2233, roughness: 0.4 });
    const tip = rounded(0.42, 0.5, 0.22, 0.08, dark);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.08), new THREE.MeshStandardMaterial({ color: 0x0f0b12 }));
    slot.position.y = 0.27;
    add('mouth', tip, slot);

    // Tank: see-through, with pink e-liquid and bubbles inside.
    const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false });
    const shell = rounded(0.86, 0.66, 0.4, 0.1, glass);
    const liquid = rounded(0.72, 0.42, 0.28, 0.06, new THREE.MeshStandardMaterial({ color: PINK, transparent: true, opacity: 0.85, roughness: 0.2 }));
    liquid.position.y = -0.08;
    const bubbles = [0, 1, 2, 3].map((i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.03 + i * 0.006, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
      b.position.set(-0.22 + i * 0.15, -0.15 + (i % 2) * 0.12, 0.1);
      b.userData.bubble = i;
      return b;
    });
    add('tank', shell, liquid, ...bubbles);

    // Heater coil: a metal spring around a cotton wick, glowing when it heats.
    const helix = new THREE.CatmullRomCurve3(
      Array.from({ length: 121 }, (_, i) => {
        const t = i / 120;
        return new THREE.Vector3(Math.cos(t * Math.PI * 12) * 0.11, (t - 0.5) * 0.36, Math.sin(t * Math.PI * 12) * 0.11);
      }),
    );
    this.glow = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.6, roughness: 0.3, emissive: 0xff6a00, emissiveIntensity: 0 });
    const coil = new THREE.Mesh(new THREE.TubeGeometry(helix, 160, 0.018, 6), this.glow);
    coil.rotation.z = Math.PI / 2;
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 12), new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 1 }));
    wick.rotation.z = Math.PI / 2;
    const base = rounded(0.86, 0.12, 0.4, 0.04, new THREE.MeshStandardMaterial({ color: 0x5a4d63, metalness: 0.3 }));
    base.position.y = -0.2;
    add('coil', coil, wick, base);

    // Battery: the pink body with the VYBE logo and a light that glows on a puff.
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe65aa9, roughness: 0.35 });
    const body = rounded(0.92, 1.0, 0.42, 0.16, bodyMat);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshBasicMaterial({ map: logoTexture() }));
    logo.position.set(0, 0.12, 0.26);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0x7cf3ff, emissive: 0x7cf3ff, emissiveIntensity: 0.6 }));
    led.position.set(0, -0.28, 0.25);
    led.name = 'led';
    add('battery', body, logo, led);
  }

  /** Take it apart (true) or put it back together. */
  setApart(on: boolean) {
    this.apartGoal = on ? 1 : 0;
  }

  /** Highlight a part and zoom to it, or zoom back out with null. */
  setActive(p: VapePart | null) {
    this.active = p;
    if (p) {
      this.apartGoal = 1;
      this.look = { y: LAYOUT[p].apart, dist: 3.4 };
    } else this.look = { y: 0.5, dist: 6.2 };
    if (p === 'coil' || p === 'mouth') this.puff();
  }

  /** A puff: the coil glows, the light comes on, and vapour rises. */
  puff() {
    this.glow.emissiveIntensity = 2.2;
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.09 + Math.random() * 0.08, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffe3f2, transparent: true, opacity: 0.8, depthWrite: false }));
      const top = this.parts.get('mouth')!.position.y + 0.3;
      m.position.set((Math.random() - 0.5) * 0.1, top, (Math.random() - 0.5) * 0.1);
      this.scene.add(m);
      this.puffs.push({ m, t: -i * 0.06, v: new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.7 + Math.random() * 0.4, (Math.random() - 0.5) * 0.25) });
    }
  }

  private bind() {
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      this.drag = { x: e.clientX, yaw: this.yaw, moved: 0 };
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const dx = e.clientX - this.drag.x;
      this.drag.moved = Math.max(this.drag.moved, Math.abs(dx));
      this.yaw = this.drag.yaw + dx * 0.012;
    });
    el.addEventListener('pointerup', (e) => {
      if (this.drag && this.drag.moved < 6) this.pick(e.clientX, e.clientY);
      this.drag = null;
    });
  }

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

  private camY = 0.5;
  private camDist = 6.2;

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    if (!this.drag) this.yaw += dt * 0.35;
    const k = Math.min(1, dt * 3);
    this.camY += (this.look.y - this.camY) * k;
    this.camDist += (this.look.dist - this.camDist) * k;
    this.camera.position.set(Math.sin(this.yaw) * this.camDist, this.camY + 0.6, Math.cos(this.yaw) * this.camDist);
    this.camera.lookAt(0, this.camY, 0);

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
    this.glow.emissiveIntensity = Math.max(0, this.glow.emissiveIntensity - dt * 1.2);
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.t += dt;
      if (p.t < 0) continue;
      p.m.position.addScaledVector(p.v, dt);
      p.m.scale.multiplyScalar(1 + dt * 0.9);
      (p.m.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 0.8 - p.t * 0.45);
      if (p.t > 1.8) {
        this.scene.remove(p.m);
        this.puffs.splice(i, 1);
      }
    }
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
