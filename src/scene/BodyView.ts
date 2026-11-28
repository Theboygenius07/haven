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
import { Orbit } from './orbit';
import { makeStudio, softDot, Studio } from './studio';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const PINK = 0xff7ac8;

/** Smooth a geometry's seams: shared corners get one normal. */
function smooth(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  const out = mergeVertices(geo, 1e-4);
  out.computeVertexNormals();
  return out;
}

/** A smooth blob: a unit sphere bent into shape by `f`, which moves each point in place. */
function shaped(detail: number, f: (v: THREE.Vector3) => void): THREE.BufferGeometry {
  const geo = smooth(new THREE.IcosahedronGeometry(1, detail));
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    f(v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** See-through X-ray skin: nearly clear where it faces you, glowing at the edges. */
function xrayShell(color: number, base: number, edge: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, base: { value: base }, edge: { value: edge } },
    vertexShader: `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 color;
      uniform float base;
      uniform float edge;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
        gl_FragColor = vec4(color, base + f * edge);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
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

/** The X-ray body. Mount it in an element, and call dispose() when it closes. */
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
  private orbit = new Orbit(0.15, 0.05);
  private heartRate = 1;
  private irritation = 0;
  private time = 0;
  // X-ray reveal: the skin is clipped above the scan line.
  private clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 3);
  private scanY = 3;
  private scanning = false;
  private beam!: THREE.Group;
  private studio: Studio;
  private glowTex = softDot(1);
  private dotGeo = new THREE.SphereGeometry(0.022, 10, 8);
  private dotMats = new Map<number, { core: THREE.MeshBasicMaterial; halo: THREE.SpriteMaterial }>();
  private xray = false;
  // Camera framing (smoothly follows the goal).
  private look = { y: 1.25, dist: 6.4 };
  private lookGoal = { y: 1.25, dist: 6.4 };

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.localClippingEnabled = true;
    host.appendChild(this.renderer.domElement);
    this.studio = makeStudio(this.renderer, this.scene, { rim: 1.8 });
    this.build();
    this.bind();
    this.resize();
    window.addEventListener('resize', this.resize);
    this.loop();
  }

  // ---------- model ----------
  /**
   * Make the skin, skeleton and organs, and the paths a cloud follows (airways
   * and blood). Organ meshes carry userData.organ so a tap knows what it hit.
   */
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

    // Inside: a glassy X-ray outline that glows at its edges.
    const xMat = xrayShell(0x8fd3ff, 0.035, 0.6);
    const profile = new THREE.SplineCurve(
      [
        [0.0, 0.3], [0.3, 0.31], [0.4, 0.45], [0.43, 0.7], [0.4, 0.95], [0.44, 1.22], [0.43, 1.38], [0.32, 1.49], [0.15, 1.56], [0.12, 1.65], [0.12, 1.76], [0.0, 1.79],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
    ).getPoints(60);
    profile[0].x = 0;
    profile[profile.length - 1].x = 0;
    const shell = new THREE.Mesh(smooth(new THREE.LatheGeometry(profile, 56)), xMat);
    shell.scale.set(1, 1, 0.7);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 40, 30), xMat);
    head.position.set(0, 2.02, 0.02);
    head.scale.set(1, 1.1, 1.05);
    const limbs: THREE.Mesh[] = [];
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5, 8, 20), xMat);
      leg.position.set(sx * 0.17, 0.34, 0);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.62, 8, 20), xMat);
      arm.position.set(sx * 0.47, 1.02, 0);
      arm.rotation.z = sx * 0.12;
      limbs.push(leg, arm);
    }
    this.scene.add(shell, head, ...limbs);
    this.buildSkeleton();

    // Brain: see-through, with folds, so the reward centre inside can be watched.
    const brainMat = new THREE.MeshPhysicalMaterial({ color: 0xf4a3c4, roughness: 0.55, sheen: 1, sheenColor: 0xffe0ec, sheenRoughness: 0.5, transparent: true, opacity: 0.62, depthWrite: false });
    const brain = new THREE.Mesh(
      shaped(26, (v) => {
        const { x, y, z } = v;
        const g = Math.sin(x * 11 + Math.sin(z * 7) * 2) * Math.sin(z * 10 + Math.sin(y * 8) * 2) * Math.sin(y * 12 + Math.sin(x * 9) * 2);
        let r = 0.97 + 0.07 * (1 - Math.abs(g)); // ridges and grooves
        if (y > -0.3) r *= 1 - 0.13 * Math.exp(-(x * x) / 0.006); // the gap between the two halves
        v.set(x * 0.24 * r, y * 0.2 * r * (y < -0.5 ? 0.85 : 1), z * 0.28 * r);
      }),
      brainMat,
    );
    brain.position.set(0, 2.08, 0.01);
    const cerebellum = new THREE.Mesh(
      shaped(12, (v) => {
        const r = 1 + 0.05 * Math.sin(v.y * 34);
        v.set(v.x * 0.13 * r, v.y * 0.065 * r, v.z * 0.08 * r);
      }),
      brainMat,
    );
    cerebellum.position.set(0, 1.93, -0.15);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.2, 16), brainMat);
    stem.position.set(0, 1.86, -0.07);
    this.scene.add(brain, cerebellum, stem);
    this.reward = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 16), new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffc400, emissiveIntensity: 0.2 }));
    this.reward.position.set(0, 2.05, 0.03);
    this.receptors.position.copy(this.reward.position);
    this.scene.add(this.reward, this.receptors);
    this.setTolerance(0);

    // Mouth, throat and windpipe (with its rings of cartilage).
    const tissue = (c: number) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, sheen: 1, sheenColor: 0xffe2e6, sheenRoughness: 0.6, clearcoat: 0.3, clearcoatRoughness: 0.4, emissive: 0x000000 });
    const mouthPt = new THREE.Vector3(0, 1.9, 0.22);
    const throat = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.92, 0.5), mouthPt, new THREE.Vector3(0, 1.8, 0.12), new THREE.Vector3(0, 1.6, 0.04), new THREE.Vector3(0, 1.3, 0.02)]);
    const throatTube = new THREE.CatmullRomCurve3([mouthPt, new THREE.Vector3(0, 1.8, 0.12), new THREE.Vector3(0, 1.6, 0.04), new THREE.Vector3(0, 1.3, 0.02)]);
    const throatMesh = new THREE.Mesh(new THREE.TubeGeometry(throatTube, 40, 0.038, 16), tissue(0xf4ada4));
    const ringMat = tissue(0xfbd6cf);
    const rings = [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.008, 8, 24), ringMat);
      r.position.set(0, 1.34 + i * 0.04, 0.025 + i * 0.002);
      r.rotation.x = Math.PI / 2;
      return r;
    });
    const lips = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.02, 12, 28), tissue(0xe07c8a));
    lips.position.copy(mouthPt);
    const bronchi: THREE.CatmullRomCurve3[] = [-1, 1].map(
      (sx) => new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.3, 0.02), new THREE.Vector3(sx * 0.1, 1.22, 0.02), new THREE.Vector3(sx * 0.2, 1.1, 0.02)]),
    );
    const bronchiMat = tissue(0xf4ada4);
    const bronchiMesh = bronchi.map((c) => new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.024, 12), bronchiMat));
    this.scene.add(throatMesh, lips, ...rings, ...bronchiMesh);
    this.airway = [throat, ...bronchi];

    // Lungs: narrow at the top, flat where they meet the heart, curved over the
    // diaphragm, with grooves between the lobes.
    const lungMat = tissue(0xff8fa3);
    const lungs = [-1, 1].map((side) => {
      const l = new THREE.Mesh(
        shaped(16, (v) => {
          const { x, y, z } = v;
          const s = 1 - 0.42 * Math.max(0, y);
          let px = x * 0.2 * s;
          let py = y * 0.33;
          let pz = z * 0.16 * s;
          if (px * side < 0) px *= 0.5;
          if (y < -0.55) py += 0.07 * (1 - Math.min(1, (x * x + z * z) * 1.6));
          const g = py * 0.75 + pz * 0.66;
          let groove = Math.exp(-(g * g) / 0.0008);
          if (side < 0 && pz > 0) groove = Math.max(groove, Math.exp(-((py - 0.04) ** 2) / 0.0006) * Math.min(1, pz * 12));
          const k = 1 - 0.1 * groove;
          v.set(px * k, py, pz * k);
        }),
        lungMat,
      );
      l.position.set(side * 0.21, 1.04, 0);
      return l;
    });
    this.scene.add(...lungs);

    // Heart: rounded, pointing down to the left, with the big vessels on top.
    const heartMat = new THREE.MeshPhysicalMaterial({ color: 0xd42f3e, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.6, sheenColor: 0xff9aa5, emissive: 0x000000 });
    const heartGeo = shaped(14, (v) => {
      const { x, y, z } = v;
      const s = y < 0 ? 1 - 0.55 * -y : 1 + 0.08 * Math.cos(x * 6) * y;
      let pz = z * 0.09 * s;
      const px = x * 0.1 * s;
      const sulcus = Math.exp(-((px + y * 0.03) ** 2) / 0.0005) * Math.max(0, z);
      pz *= 1 - 0.1 * sulcus;
      v.set(px, y * 0.125, pz);
    });
    heartGeo.rotateZ(0.5);
    this.heart = new THREE.Mesh(heartGeo, heartMat);
    this.heart.position.set(0.05, 0.88, 0.12);
    const aorta = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.02, 0.96, 0.13), new THREE.Vector3(0.01, 1.1, 0.1), new THREE.Vector3(0.04, 1.18, 0.0), new THREE.Vector3(0.06, 1.1, -0.08), new THREE.Vector3(0.06, 0.88, -0.1)]), 32, 0.026, 12),
      heartMat,
    );
    const pulmonary = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.01, 0.95, 0.16), new THREE.Vector3(-0.07, 1.05, 0.12), new THREE.Vector3(-0.15, 1.05, 0.06)]), 20, 0.02, 10),
      new THREE.MeshPhysicalMaterial({ color: 0x8a5bbf, roughness: 0.4, clearcoat: 0.5, emissive: 0x000000 }),
    );
    this.scene.add(this.heart, aorta, pulmonary);

    // Liver (on the body's right, which is your left): a smooth wedge.
    const liver = new THREE.Mesh(
      shaped(14, (v) => {
        const { x, y, z } = v;
        const t = 1 - 0.55 * ((x + 1) / 2);
        let py = y * 0.11 * t;
        if (y < 0) py *= 0.55;
        v.set(x * 0.25, py, z * 0.15 * (0.7 + 0.3 * t));
      }),
      new THREE.MeshPhysicalMaterial({ color: 0x8e3427, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2, emissive: 0x000000 }),
    );
    liver.position.set(-0.1, 0.7, 0.05);
    this.scene.add(liver);

    // Stomach and gut, faint, so the body feels full without getting in the way.
    const gutMat = new THREE.MeshPhysicalMaterial({ color: 0xf0a58e, roughness: 0.5, transparent: true, opacity: 0.32, depthWrite: false });
    const stomach = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.08, 0.8, 0.06), new THREE.Vector3(0.2, 0.7, 0.09), new THREE.Vector3(0.2, 0.58, 0.1), new THREE.Vector3(0.1, 0.52, 0.1), new THREE.Vector3(0.0, 0.56, 0.08)]), 32, 0.055, 14),
      gutMat,
    );
    const gutPts = Array.from({ length: 22 }, (_, i) => new THREE.Vector3(Math.sin(i * 1.7) * 0.17, 0.5 - i * 0.008, 0.05 + Math.cos(i * 2.3) * 0.05));
    const gut = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gutPts), 160, 0.032, 10), gutMat);
    this.scene.add(stomach, gut);

    // A blood vessel from the lungs, via the heart, up to the brain.
    this.blood = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, 1.0, 0.06),
      new THREE.Vector3(0.05, 0.9, 0.14),
      new THREE.Vector3(0.12, 1.3, 0.1),
      new THREE.Vector3(0.1, 1.7, 0.05),
      new THREE.Vector3(0.04, 2.02, 0.03),
    ]);
    const vessel = new THREE.Mesh(new THREE.TubeGeometry(this.blood, 64, 0.013, 8), new THREE.MeshPhysicalMaterial({ color: 0xc0283a, roughness: 0.35, clearcoat: 0.5, transparent: true, opacity: 0.7 }));
    this.scene.add(vessel);

    // The scan beam: a bright ring of light with a soft glow inside.
    this.beam = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.008, 8, 96), new THREE.MeshBasicMaterial({ color: 0x9ff8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(1, 0.75, 1);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.75, 64), new THREE.MeshBasicMaterial({ map: this.glowTex, color: 0x5fe6ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    disc.rotation.x = -Math.PI / 2;
    disc.scale.set(1, 0.75, 1);
    this.beam.add(ring, disc);
    this.beam.visible = false;
    this.scene.add(this.beam);

    const reg = (o: Organ, ...meshes: THREE.Mesh[]) => {
      this.organs.set(o, meshes);
      for (const m of meshes) {
        m.userData.organ = o;
        this.base.set(m, (m.material as THREE.MeshStandardMaterial).color.clone());
      }
    };
    reg('brain', brain, cerebellum, stem);
    reg('mouth', throatMesh, lips, ...rings);
    reg('lungs', ...lungs, ...bronchiMesh);
    reg('heart', this.heart, aorta, pulmonary);
    reg('liver', liver);
  }

  /** Bones, softly glowing: spine, ribs, breastbone, collarbones, hips, arms and legs. */
  private buildSkeleton() {
    const bone = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, emissive: 0x6fb6ee, emissiveIntensity: 0.45, roughness: 0.6, transparent: true, opacity: 0.5, depthWrite: false });
    const add = (...m: THREE.Object3D[]) => this.scene.add(...m);
    const tube = (pts: number[][], r: number) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 24, r, 6), bone);
    const vert = new RoundedBoxGeometry(0.07, 0.045, 0.06, 2, 0.015);
    for (let i = 0; i < 16; i++) {
      const y = 0.46 + i * 0.083;
      const v = new THREE.Mesh(vert, bone);
      v.position.set(0, y, -0.16 + Math.sin(y * 2.4) * 0.025);
      add(v);
    }
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const y = 1.36 - i * 0.085;
        const w = 0.3 - Math.abs(i - 2.5) * 0.018;
        const pts = [[sx * 0.03, y, -0.15], [sx * w * 0.8, y - 0.01, -0.12], [sx * w, y - 0.04, 0.0], [sx * w * 0.75, y - 0.08, 0.14]];
        if (i < 6) pts.push([sx * 0.05, y - 0.12, 0.21]);
        add(tube(pts, 0.011));
      }
      add(tube([[sx * 0.03, 1.43, 0.17], [sx * 0.2, 1.46, 0.1], [sx * 0.36, 1.43, 0.0]], 0.012));
      // Arm and leg bones, with joints.
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.72, 8), bone);
      arm.position.set(sx * 0.47, 1.02, 0);
      arm.rotation.z = sx * 0.12;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.6, 8), bone);
      leg.position.set(sx * 0.17, 0.33, 0);
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), bone);
      knee.position.set(sx * 0.17, 0.3, 0.01);
      const hip = new THREE.Mesh(shaped(4, (v) => v.set(v.x * 0.12, v.y * 0.09, v.z * 0.03)), bone);
      hip.position.set(sx * 0.16, 0.5, -0.04);
      hip.rotation.y = sx * 0.5;
      add(arm, leg, knee, hip);
    }
    const sternum = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.34, 0.025, 2, 0.01), bone);
    sternum.position.set(0, 1.2, 0.215);
    const pelvis = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 8, 32), bone);
    pelvis.rotation.x = Math.PI / 2;
    pelvis.scale.set(1.2, 0.75, 1);
    pelvis.position.y = 0.43;
    add(sternum, pelvis);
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
  /** How irritated the mouth and airways look, from 0 to 1 (they turn redder). */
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

  /** Send one glowing dot along a path: vapour down the airways, or nicotine in the blood. */
  private addDot(curve: THREE.Curve<THREE.Vector3>, color: number, speed: number) {
    // A bright dot with a soft halo, so it reads as a glowing particle.
    let mats = this.dotMats.get(color);
    if (!mats) {
      mats = {
        core: new THREE.MeshBasicMaterial({ color, toneMapped: false }),
        halo: new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
      };
      this.dotMats.set(color, mats);
    }
    const m = new THREE.Mesh(this.dotGeo, mats.core);
    const halo = new THREE.Sprite(mats.halo);
    halo.scale.setScalar(0.11);
    m.add(halo);
    this.scene.add(m);
    this.dots.push({ m, curve, t: 0, speed });
  }

  /** A spark from the reward centre when nicotine reaches it. */
  private sparkle() {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.02), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true }));
    m.position.copy(this.reward.position);
    m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 0.5, Math.random() * 0.4, (Math.random() - 0.5) * 0.3);
    m.userData.life = 1;
    this.scene.add(m);
    this.sparks.push(m);
  }

  // ---------- input ----------
  /** Drag to turn, pinch or scroll to zoom, tap to pick an organ (see orbit.ts). */
  private bind() {
    const el = this.renderer.domElement;
    this.orbit.bind(el, (x, y) => this.pick(x, y));
  }

  /** Pick the organ under a screen point. Only works once the X-ray has run. */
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
  /** Every frame: the scan, heartbeat, breathing, glows and moving dots, then draw. */
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    if (this.orbit.resting) this.orbit.yaw += Math.sin(this.time * 0.4) * 0.0015;
    const k = Math.min(1, dt * 3);
    this.look.y += (this.lookGoal.y - this.look.y) * k;
    this.look.dist += (this.lookGoal.dist - this.look.dist) * k;
    this.orbit.place(this.camera, this.look.y, this.look.dist, 0.12);

    // The scan beam sweeps down; the skin above it disappears.
    if (this.scanning) {
      this.scanY -= dt * 1.9;
      this.beam.position.set(0, this.scanY, 0);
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
    this.heart.scale.set(1 + beat * 0.12, 1 + beat * 0.12, 1 + beat * 0.1);
    this.heartRate += ((this.sore.has('heart') ? 1.7 : 1.1) - this.heartRate) * dt * 0.15;

    // Lungs breathe; organs that are sore pulse red; taps flash.
    const breath = Math.sin(this.time * 1.6) * 0.04;
    for (const l of this.organs.get('lungs')!.slice(0, 2)) l.scale.set(1 + breath, 1 + breath * 1.5, 1 + breath);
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
    this.orbit.unbind();
    window.removeEventListener('resize', this.resize);
    this.studio.dispose();
    this.glowTex.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
