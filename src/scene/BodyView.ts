// The patient in the Healer's House. They look normal until you run an X-ray:
// a scan beam sweeps down and reveals the skeleton and organs inside. Problem
// organs glow. Tap an organ to zoom in. You can also follow a cloud from the
// lungs, into the blood and up to the brain, where the reward centre is
// ringed by nicotine receptors: with tolerance there are more of them, so the
// same cloud lights up a smaller share. That is tolerance, made visible.

import * as THREE from 'three';
import type { Organ } from '../game/clinic';
import { addFace } from './thumbs';
import { makePerson } from './people';

const PINK = 0xff7ac8;

function lumpy(geo: THREE.BufferGeometry, amount: number, seed: number): THREE.BufferGeometry {
  const pos = geo.attributes.position;
  let a = seed;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const seen = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    let f = seen.get(key);
    if (f === undefined) {
      f = 1 + (rnd() - 0.5) * amount;
      seen.set(key, f);
    }
    pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f);
  }
  geo.computeVertexNormals();
  return geo;
}

interface Dot {
  m: THREE.Mesh;
  curve: THREE.Curve<THREE.Vector3>;
  t: number;
  speed: number;
}

const FOCUS: Record<Organ, { y: number; dist: number }> = {
  brain: { y: 2.08, dist: 1.5 },
  mouth: { y: 1.78, dist: 1.7 },
  lungs: { y: 1.08, dist: 2.1 },
  heart: { y: 0.9, dist: 1.6 },
  liver: { y: 0.72, dist: 1.8 },
};

export class BodyView {
  onOrgan: (o: Organ) => void = () => {};
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  private organs = new Map<Organ, THREE.Mesh[]>();
  private base = new Map<THREE.Mesh, THREE.Color>();
  private flash = new Map<Organ, { color: THREE.Color; t: number }>();
  private sore = new Set<Organ>();
  private heart!: THREE.Mesh;
  private reward!: THREE.Mesh;
  private receptors = new THREE.Group();
  private lit = 0;
  private glow = 0;
  private craving = 0;
  private dots: Dot[] = [];
  private sparks: THREE.Mesh[] = [];
  private airway: THREE.Curve<THREE.Vector3>[] = [];
  private blood!: THREE.CatmullRomCurve3;
  private raf = 0;
  private last = performance.now();
  private yaw = 0.15;
  private drag: { x: number; yaw: number; moved: number } | null = null;
  private heartRate = 1;
  private irritation = 0;
  private time = 0;
  // X-ray reveal: the skin is clipped above the scan line.
  private clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 3);
  private scanY = 3;
  private scanning = false;
  private beam!: THREE.Mesh;
  private xray = false;
  // Camera framing (smoothly follows the goal).
  private look = { y: 1.25, dist: 6.4 };
  private lookGoal = { y: 1.25, dist: 6.4 };

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.localClippingEnabled = true;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.touchAction = 'none';
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8899bb, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(2, 4, 3);
    this.scene.add(key);
    this.build();
    this.bind();
    this.resize();
    window.addEventListener('resize', this.resize);
    this.loop();
  }

  // ---------- model ----------
  private build() {
    // The patient as you first see them: a normal person, scaled up.
    const skin = makePerson({ shirt: 0x3d7dd8, seed: 9 });
    addFace(skin, 'kind');
    skin.scale.set(4.6, 3.6, 4.2);
    skin.position.y = 0.02;
    skin.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = (m.material as THREE.Material).clone();
      mat.clippingPlanes = [this.clip];
      m.material = mat;
    });
    this.scene.add(skin);

    // Inside: a see-through body outline and a simple skeleton.
    const xMat = new THREE.MeshBasicMaterial({ color: 0x7cc4ff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
    const rim = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.18, side: THREE.BackSide, depthWrite: false });
    const bodyShape = [
      [0.0, 0.3], [0.33, 0.32], [0.42, 0.55], [0.45, 0.9], [0.44, 1.2], [0.38, 1.42], [0.16, 1.56], [0.12, 1.62], [0.12, 1.76], [0.0, 1.78],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const shell = new THREE.Mesh(new THREE.LatheGeometry(bodyShape, 40), xMat);
    shell.scale.set(1, 1, 0.7);
    const shellRim = new THREE.Mesh(new THREE.LatheGeometry(bodyShape.map((p) => new THREE.Vector2(p.x * 1.04, p.y)), 40), rim);
    shellRim.scale.set(1, 1, 0.72);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), xMat);
    head.position.set(0, 2.02, 0.02);
    head.scale.set(1, 1.1, 1.05);
    const legs = [-1, 1].map((sx) => {
      const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5, 6, 12), xMat);
      l.position.set(sx * 0.17, 0.34, 0);
      return l;
    });
    this.scene.add(shell, shellRim, head, ...legs);
    const bone = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, emissive: 0x5fa8e0, emissiveIntensity: 0.35, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.34 - Math.abs(i - 2.5) * 0.025, 0.012, 6, 28, Math.PI * 1.6), bone);
      rib.rotation.x = Math.PI / 2;
      rib.rotation.z = -Math.PI * 0.3;
      rib.scale.set(1, 0.7, 1);
      rib.position.y = 1.32 - i * 0.1;
      this.scene.add(rib);
    }
    for (let i = 0; i < 14; i++) {
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), bone);
      v.position.set(0, 0.45 + i * 0.085, -0.17);
      this.scene.add(v);
    }
    const pelvis = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 20), bone);
    pelvis.rotation.x = Math.PI / 2;
    pelvis.position.y = 0.42;
    this.scene.add(pelvis);

    const mat = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, emissive: 0x000000 });

    // Brain: see-through, so the reward centre inside can be watched.
    const brain = new THREE.Mesh(
      lumpy(new THREE.IcosahedronGeometry(0.24, 3), 0.12, 7),
      new THREE.MeshStandardMaterial({ color: 0xf6a9c9, roughness: 0.6, transparent: true, opacity: 0.6, depthWrite: false }),
    );
    brain.position.set(0, 2.08, 0.01);
    brain.scale.set(1, 0.82, 1.15);
    this.scene.add(brain);
    this.reward = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffc400, emissiveIntensity: 0.2 }));
    this.reward.position.set(0, 2.05, 0.03);
    this.receptors.position.copy(this.reward.position);
    this.scene.add(this.reward, this.receptors);
    this.setTolerance(0);

    // Mouth, throat and airways.
    const mouthPt = new THREE.Vector3(0, 1.9, 0.22);
    const throat = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.92, 0.5), mouthPt, new THREE.Vector3(0, 1.8, 0.12), new THREE.Vector3(0, 1.6, 0.04), new THREE.Vector3(0, 1.3, 0.02)]);
    const airMat = mat(0xf7b7ad);
    const throatTube = new THREE.CatmullRomCurve3([mouthPt, new THREE.Vector3(0, 1.8, 0.12), new THREE.Vector3(0, 1.6, 0.04), new THREE.Vector3(0, 1.3, 0.02)]);
    const throatMesh = new THREE.Mesh(new THREE.TubeGeometry(throatTube, 24, 0.04, 10), airMat);
    const lips = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 20), mat(0xe8828e));
    lips.position.copy(mouthPt);
    const bronchi: THREE.CatmullRomCurve3[] = [-1, 1].map(
      (sx) => new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.3, 0.02), new THREE.Vector3(sx * 0.1, 1.22, 0.02), new THREE.Vector3(sx * 0.2, 1.1, 0.02)]),
    );
    const bronchiMesh = bronchi.map((c) => new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.025, 8), airMat));
    this.scene.add(throatMesh, lips, ...bronchiMesh);
    this.airway = [throat, ...bronchi];

    // Lungs.
    const lungs = [-1, 1].map((sx, i) => {
      const l = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(0.2, 2), 0.08, 11 + i), mat(0xff97a8));
      l.position.set(sx * 0.21, 1.04, 0);
      l.scale.set(0.95, 1.7, 0.8);
      return l;
    });
    this.scene.add(...lungs);

    // Heart.
    this.heart = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(0.095, 2), 0.06, 3), mat(0xe2343f));
    this.heart.position.set(0.05, 0.88, 0.12);
    this.heart.scale.set(1, 1.15, 0.9);
    this.scene.add(this.heart);

    // Liver (on the body's right, which is your left).
    const liver = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(0.16, 2), 0.1, 21), mat(0x9a3b2e));
    liver.position.set(-0.13, 0.7, 0.04);
    liver.scale.set(1.5, 0.7, 0.9);
    this.scene.add(liver);

    // A blood vessel from the lungs, via the heart, up to the brain.
    this.blood = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, 1.0, 0.06),
      new THREE.Vector3(0.05, 0.9, 0.14),
      new THREE.Vector3(0.12, 1.3, 0.1),
      new THREE.Vector3(0.1, 1.7, 0.05),
      new THREE.Vector3(0.04, 2.02, 0.03),
    ]);
    const vessel = new THREE.Mesh(new THREE.TubeGeometry(this.blood, 40, 0.012, 6), new THREE.MeshStandardMaterial({ color: 0xc0283a, transparent: true, opacity: 0.55 }));
    this.scene.add(vessel);

    // The scan beam.
    this.beam = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 0.05),
      new THREE.MeshBasicMaterial({ color: 0x7cf3ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.beam.rotation.x = -Math.PI / 2.2;
    this.beam.visible = false;
    this.scene.add(this.beam);

    const reg = (o: Organ, ...meshes: THREE.Mesh[]) => {
      this.organs.set(o, meshes);
      for (const m of meshes) {
        m.userData.organ = o;
        this.base.set(m, (m.material as THREE.MeshStandardMaterial).color.clone());
      }
    };
    reg('brain', brain);
    reg('mouth', throatMesh, lips);
    reg('lungs', ...lungs, ...bronchiMesh);
    reg('heart', this.heart);
    reg('liver', liver);
  }

  // ---------- state ----------
  /** More receptors with tolerance: 6 at the start, up to 20. */
  setTolerance(tol: number) {
    const n = 6 + Math.round(Math.min(1, tol) * 14);
    this.receptors.clear();
    const geo = new THREE.SphereGeometry(0.014, 8, 6);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const ring = i % 2 ? 0.085 : 0.07;
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x8a7fb3, emissive: 0xffd23f, emissiveIntensity: 0 }));
      m.position.set(Math.cos(a) * ring, Math.sin(a) * ring * 0.7, Math.sin(a * 3) * 0.02 + 0.03);
      this.receptors.add(m);
    }
  }
  setIrritation(v: number) {
    this.irritation = v;
  }
  /** Organs that glow red on the X-ray because something is wrong there. */
  setSore(organs: Organ[]) {
    this.sore = new Set(organs);
  }

  /** Sweep the X-ray beam down the body. */
  scan(): Promise<void> {
    this.scanning = true;
    this.beam.visible = true;
    this.scanY = 2.5;
    return new Promise((resolve) => {
      const id = window.setInterval(() => {
        if (!this.scanning) {
          window.clearInterval(id);
          this.xray = true;
          resolve();
        }
      }, 50);
    });
  }

  /** Zoom the camera to an organ, or back out with null. */
  zoomTo(o: Organ | null) {
    this.lookGoal = o ? { ...FOCUS[o] } : { y: 1.25, dist: this.xray ? 5.4 : 6.4 };
  }

  /** Flash an organ green (right) or red (wrong). */
  flashOrgan(o: Organ, right: boolean) {
    this.flash.set(o, { color: new THREE.Color(right ? 0x3fd06b : 0xffb000), t: 1 });
  }

  /** Follow one cloud. Calls onStep(0..4) as it goes. */
  playDose(onStep: (i: number) => void): Promise<void> {
    this.zoomTo(null);
    return new Promise((resolve) => {
      const at = (ms: number, fn: () => void) => window.setTimeout(fn, ms);
      onStep(0);
      for (let i = 0; i < 16; i++) at(i * 60, () => this.addDot(this.airway[0], PINK, 0.8));
      at(1000, () => {
        for (let i = 0; i < 16; i++) at(i * 40, () => this.addDot(this.airway[1 + (i % 2)], PINK, 1.6));
        this.irritation = Math.min(1, this.irritation + 0.25);
      });
      at(1800, () => {
        onStep(1);
        for (let i = 0; i < 18; i++) at(i * 70, () => this.addDot(this.blood, 0xff3355, 0.75));
        this.heartRate = 1.9;
      });
      at(3300, () => {
        onStep(2);
        this.lookGoal = { y: 2.06, dist: 2.2 };
      });
      at(3900, () => {
        onStep(3);
        this.glow = 1;
        this.lit = 6;
        for (let i = 0; i < 14; i++) this.sparkle();
      });
      at(6600, () => {
        onStep(4);
        this.lit = 0;
        this.craving = 1;
      });
      at(8200, () => {
        this.heartRate = 1.2;
        resolve();
      });
    });
  }

  private addDot(curve: THREE.Curve<THREE.Vector3>, color: number, speed: number) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), new THREE.MeshBasicMaterial({ color, transparent: true }));
    this.scene.add(m);
    this.dots.push({ m, curve, t: 0, speed });
  }

  private sparkle() {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.02), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true }));
    m.position.copy(this.reward.position);
    m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 0.5, Math.random() * 0.4, (Math.random() - 0.5) * 0.3);
    m.userData.life = 1;
    this.scene.add(m);
    this.sparks.push(m);
  }

  // ---------- input ----------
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
      this.yaw = this.drag.yaw + dx * 0.01;
    });
    el.addEventListener('pointerup', (e) => {
      if (this.drag && this.drag.moved < 6) this.pick(e.clientX, e.clientY);
      this.drag = null;
    });
  }

  private pick(cx: number, cy: number) {
    if (!this.xray) return;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const meshes = [...this.organs.values()].flat();
    const hit = ray.intersectObjects(meshes, false)[0];
    if (hit) this.onOrgan(hit.object.userData.organ as Organ);
  }

  private resize = () => {
    const w = this.host.clientWidth || 300;
    const h = this.host.clientHeight || 400;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  // ---------- loop ----------
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    if (!this.drag) this.yaw += Math.sin(this.time * 0.4) * 0.0015;
    const k = Math.min(1, dt * 3);
    this.look.y += (this.lookGoal.y - this.look.y) * k;
    this.look.dist += (this.lookGoal.dist - this.look.dist) * k;
    this.camera.position.set(Math.sin(this.yaw) * this.look.dist, this.look.y + 0.12, Math.cos(this.yaw) * this.look.dist);
    this.camera.lookAt(0, this.look.y, 0);

    // The scan beam sweeps down; the skin above it disappears.
    if (this.scanning) {
      this.scanY -= dt * 1.9;
      this.beam.position.set(0, this.scanY, 0.15);
      this.clip.constant = this.scanY;
      if (this.scanY < -0.3) {
        this.scanning = false;
        this.beam.visible = false;
        this.clip.constant = -1;
        this.zoomTo(null);
      }
    }

    // Heartbeat
    const beat = Math.pow(Math.max(0, Math.sin(this.time * Math.PI * 2 * this.heartRate)), 8);
    this.heart.scale.set(1 + beat * 0.12, 1.15 + beat * 0.14, 0.9 + beat * 0.1);
    this.heartRate += ((this.sore.has('heart') ? 1.7 : 1.1) - this.heartRate) * dt * 0.15;

    // Lungs breathe; organs that are sore pulse red; taps flash.
    const breath = Math.sin(this.time * 1.6) * 0.04;
    for (const l of this.organs.get('lungs')!.slice(0, 2)) l.scale.set(0.95 + breath, 1.7 + breath * 1.5, 0.8 + breath);
    const irritated = new THREE.Color(0xd64a68);
    const red = new THREE.Color(0xff2a2a);
    const pulse = Math.sin(this.time * 5) * 0.5 + 0.5;
    for (const [o, meshes] of this.organs) {
      const f = this.flash.get(o);
      const sore = this.xray && this.sore.has(o);
      for (const m of meshes) {
        const mat = m.material as THREE.MeshStandardMaterial;
        const base = this.base.get(m)!.clone();
        if (o === 'lungs' || o === 'mouth') base.lerp(irritated, this.irritation * 0.5);
        if (f) base.lerp(f.color, f.t);
        mat.color.copy(base);
        const e = f ? f.color.clone().multiplyScalar(f.t * 0.5) : sore ? red.clone().multiplyScalar(0.25 + pulse * 0.35) : new THREE.Color(0);
        mat.emissive.copy(e);
      }
      if (f) {
        f.t -= dt * 1.2;
        if (f.t <= 0) this.flash.delete(o);
      }
    }

    // The reward centre: the buzz glows, then fades into a craving.
    this.glow = Math.max(0, this.glow - dt * 0.35);
    const n = this.receptors.children.length;
    this.receptors.children.forEach((r, i) => {
      const m = (r as THREE.Mesh).material as THREE.MeshStandardMaterial;
      const on = i < this.lit;
      m.emissiveIntensity += ((on ? 1.6 : 0) - m.emissiveIntensity) * Math.min(1, dt * 6);
      m.color.setHex(on ? 0xffe066 : 0x8a7fb3);
    });
    const rm = this.reward.material as THREE.MeshStandardMaterial;
    rm.emissiveIntensity = 0.2 + this.glow * 2.5 * (n ? 6 / n : 1);
    this.reward.scale.setScalar(1 + this.glow * 0.6);
    if (this.craving > 0) {
      this.craving = Math.max(0, this.craving - dt * 0.25);
      const p = (Math.sin(this.time * 8) * 0.5 + 0.5) * this.craving;
      rm.emissive.setRGB(1, 0.75 - p * 0.6, 0);
    } else rm.emissive.setRGB(1, 0.77, 0);

    for (let i = this.dots.length - 1; i >= 0; i--) {
      const dd = this.dots[i];
      dd.t += dt * dd.speed;
      if (dd.t >= 1) {
        this.scene.remove(dd.m);
        this.dots.splice(i, 1);
        continue;
      }
      dd.m.position.copy(dd.curve.getPoint(dd.t));
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.userData.life -= dt;
      s.position.addScaledVector(s.userData.v as THREE.Vector3, dt);
      (s.material as THREE.MeshBasicMaterial).opacity = Math.max(0, s.userData.life);
      if (s.userData.life <= 0) {
        this.scene.remove(s);
        this.sparks.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  /** The whole body scene, for exporting the models. */
  exportRoot(): THREE.Object3D {
    return this.scene;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
