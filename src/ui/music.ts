// Background music, made in code with Web Audio (no files): a gentle
// pentatonic tune by day, and war drums with horn stabs during battles.
// Quiet on purpose, so speech and sound effects stay clear.

import { readSetting, saveSetting } from './sound';

type Mood = 'off' | 'day' | 'battle';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let mood: Mood = 'off';
let musicOn = readSetting('music') !== 'off';
let timer = 0;
let step = 0;
let nextAt = 0;

const DAY = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C major pentatonic
const DAY_TUNE = [0, 2, 4, 2, 3, 1, 2, -1, 0, 2, 4, 5, 4, 2, 3, -1];
const CHORDS = [
  [130.81, 196.0, 261.63],
  [110.0, 164.81, 220.0],
  [146.83, 220.0, 293.66],
  [98.0, 146.83, 196.0],
];

function note(freq: number, at: number, dur: number, type: OscillatorType, vol: number, slide = 0) {
  if (!ctx || !master) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(master);
  o.start(at);
  o.stop(at + dur + 0.05);
}

function snare(at: number, vol: number) {
  if (!ctx || !master) return;
  const len = Math.floor(ctx.sampleRate * 0.12);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 1500;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(at);
}

/** Schedule a little ahead of time so the beat stays steady. */
function schedule() {
  if (!ctx) return;
  const beat = mood === 'battle' ? 0.2 : 0.32;
  while (nextAt < ctx.currentTime + 0.3) {
    const at = nextAt;
    if (mood === 'day') {
      const n = DAY_TUNE[step % DAY_TUNE.length];
      if (n >= 0) note(DAY[n], at, beat * 1.8, 'triangle', 0.05);
      if (step % 8 === 0) for (const f of CHORDS[(step / 8) % CHORDS.length]) note(f, at, beat * 8, 'sine', 0.025);
    } else if (mood === 'battle') {
      const s = step % 16;
      if (s % 4 === 0) note(90, at, 0.3, 'sine', 0.14, -45); // low drum
      if (s === 6 || s === 14) note(120, at, 0.2, 'sine', 0.09, -50);
      if (s % 4 === 2) snare(at, 0.05);
      if (s === 0 || s === 8) for (const f of [196, 246.94, 293.66]) note(f, at, 0.35, 'sawtooth', 0.015);
    }
    nextAt += beat;
    step++;
  }
}

export function setMusic(next: Mood, audio: AudioContext | null) {
  if (!audio) return;
  if (!ctx) {
    ctx = audio;
    master = ctx.createGain();
    master.gain.value = musicOn ? 1 : 0;
    master.connect(ctx.destination);
  }
  if (next === mood) return;
  mood = next;
  step = 0;
  nextAt = ctx.currentTime + 0.1;
  window.clearInterval(timer);
  if (mood !== 'off') timer = window.setInterval(schedule, 100);
}

export const isMusicOn = () => musicOn;
export function setMusicOn(on: boolean) {
  musicOn = on;
  saveSetting('music', on ? 'on' : 'off');
  if (master && ctx) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.1);
}
