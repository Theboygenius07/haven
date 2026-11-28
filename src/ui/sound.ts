// Sound effects, synthesised with Web Audio (no files to download).

type Sfx = 'chat' | 'click' | 'coin' | 'build' | 'arrow' | 'poof' | 'bell' | 'horn' | 'cheer' | 'quest' | 'sad';

let ctx: AudioContext | null = null;
let muted = readSetting('sfx') === 'off';
let lastArrow = 0;

/** Call from a click: browsers only allow sound after the player interacts. */
export function unlockAudio() {
  if (ctx) return;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
}

/** Sound effects on or off (music has its own switch in music.ts). */
export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  saveSetting('sfx', m ? 'off' : 'on');
}

/** Small helpers for remembering audio choices on this device. */
export function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(`haven.audio.${key}`);
  } catch {
    return null;
  }
}
export function saveSetting(key: string, value: string) {
  try {
    localStorage.setItem(`haven.audio.${key}`, value);
  } catch {
    /* storage can be blocked; the setting just won't be remembered */
  }
}
/** The shared audio context, once the player has tapped something. */
export const audioContext = () => ctx;

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.15, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(start: number, dur: number, vol = 0.12, freq = 1200) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}

export function sfx(name: Sfx) {
  if (!ctx || muted) return;
  if (ctx.state === 'suspended') void ctx.resume();
  switch (name) {
    case 'chat':
      tone(520, 0, 0.07, 'sine', 0.07, 200);
      tone(780, 0.07, 0.09, 'sine', 0.06, 160);
      break;
    case 'click':
      tone(660, 0, 0.06, 'triangle', 0.08);
      break;
    case 'coin':
      tone(1320, 0, 0.08, 'square', 0.05);
      tone(1760, 0.07, 0.14, 'square', 0.05);
      break;
    case 'build':
      tone(140, 0, 0.18, 'triangle', 0.25, -60);
      noise(0, 0.25, 0.15, 500);
      tone(523, 0.12, 0.1, 'triangle', 0.08);
      tone(784, 0.2, 0.16, 'triangle', 0.08);
      break;
    case 'arrow': {
      const now = performance.now();
      if (now - lastArrow < 120) return;
      lastArrow = now;
      noise(0, 0.12, 0.08, 2600);
      break;
    }
    case 'poof':
      noise(0, 0.3, 0.12, 800);
      break;
    case 'sad':
      tone(392, 0, 0.18, 'triangle', 0.08);
      tone(330, 0.16, 0.3, 'triangle', 0.08);
      break;
    case 'bell':
      tone(880, 0, 0.6, 'sine', 0.12);
      tone(1320, 0, 0.4, 'sine', 0.05);
      break;
    case 'horn':
      tone(220, 0, 0.5, 'sawtooth', 0.06);
      tone(165, 0.45, 0.7, 'sawtooth', 0.06);
      break;
    case 'quest':
      [523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.18, 'triangle', 0.09));
      break;
    case 'cheer':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle', 0.1));
      break;
  }
}
