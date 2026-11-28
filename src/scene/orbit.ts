// Turn a small 3D model with a finger or mouse: drag sideways to spin it,
// up and down to tilt it, scroll or pinch to zoom. The model moves the way
// you drag, as if you were holding it.

import type * as THREE from 'three';

const TILT = 1.25; // how far up or down you can tilt, in radians
const ZOOM: [number, number] = [0.45, 1.6];

/** How one model is turned, tilted and zoomed, and the pointer handling that changes it. */
export class Orbit {
  zoom = 1;
  private pointers = new Map<number, { x: number; y: number }>();
  private start = { yaw: 0, pitch: 0, x: 0, y: 0, moved: 0, pinch: 0, zoom: 1 };
  private el: HTMLElement | null = null;
  private onTap: (x: number, y: number) => void = () => {};

  constructor(
    public yaw: number,
    public pitch: number,
  ) {}

  private touched = 0;

  get dragging() {
    return this.pointers.size > 0;
  }

  /** True once nobody has touched the model for a few seconds, so it can turn on its own. */
  get resting() {
    return !this.dragging && performance.now() - this.touched > 3000;
  }

  /** Listen for drags, pinches and the scroll wheel. A press that barely moves (under 6 px) is a tap. */
  bind(el: HTMLElement, onTap: (x: number, y: number) => void) {
    this.el = el;
    this.onTap = onTap;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', this.down);
    el.addEventListener('pointermove', this.move);
    el.addEventListener('pointerup', this.up);
    el.addEventListener('pointercancel', this.up);
    el.addEventListener('wheel', this.wheel, { passive: false });
  }

  unbind() {
    const el = this.el;
    if (!el) return;
    el.removeEventListener('pointerdown', this.down);
    el.removeEventListener('pointermove', this.move);
    el.removeEventListener('pointerup', this.up);
    el.removeEventListener('pointercancel', this.up);
    el.removeEventListener('wheel', this.wheel);
  }

  /** Put the camera on the orbit around (0, y, 0). */
  place(camera: THREE.Camera, y: number, dist: number, lift = 0) {
    const d = dist * this.zoom;
    const c = Math.cos(this.pitch);
    camera.position.set(Math.sin(this.yaw) * c * d, y + lift + Math.sin(this.pitch) * d, Math.cos(this.yaw) * c * d);
    camera.lookAt(0, y, 0);
  }

  /** Remember where a drag or pinch starts, so movement is measured from there. */
  private reset() {
    const pts = [...this.pointers.values()];
    const [a, b] = pts;
    this.start = {
      yaw: this.yaw,
      pitch: this.pitch,
      x: a?.x ?? 0,
      y: a?.y ?? 0,
      moved: this.pointers.size > 1 ? 99 : this.start.moved,
      pinch: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0,
      zoom: this.zoom,
    };
  }

  // One finger (or the mouse) turns the model; two fingers pinch to zoom.
  private down = (e: PointerEvent) => {
    this.el?.setPointerCapture(e.pointerId);
    if (!this.pointers.size) this.start.moved = 0;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.reset();
  };

  private move = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.touched = performance.now();
    const pts = [...this.pointers.values()];
    if (pts.length >= 2) {
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.start.pinch > 0) this.zoom = clamp((this.start.zoom * this.start.pinch) / d, ...ZOOM);
      return;
    }
    const dx = e.clientX - this.start.x;
    const dy = e.clientY - this.start.y;
    this.start.moved = Math.max(this.start.moved, Math.hypot(dx, dy));
    // Drag right and the front of the model follows your finger to the right.
    this.yaw = this.start.yaw - dx * 0.01;
    // Drag down and the model tips towards you, so you see more of the top.
    this.pitch = clamp(this.start.pitch + dy * 0.008, -TILT, TILT);
  };

  private up = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.delete(e.pointerId);
    if (!this.pointers.size && this.start.moved < 6) this.onTap(e.clientX, e.clientY);
    this.reset();
  };

  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    this.touched = performance.now();
    this.zoom = clamp(this.zoom * Math.exp(e.deltaY * 0.0015), ...ZOOM);
  };
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
