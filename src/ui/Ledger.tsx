// "How your people feel": mood over time against what "normal" feels like.
// The dashed normal line sinking is tolerance, shown rather than explained.

import type { Sample } from '../game/game';
import { SIGNS, SignId } from '../game/content';

interface Props {
  samples: Sample[];
  signs?: Partial<Record<SignId, number | null>>;
  closedAt?: number | null;
  width?: number;
  height?: number;
}

export function Ledger({ samples, signs, closedAt, width = 320, height = 120 }: Props) {
  const W = width;
  const H = height;
  if (samples.length < 2) return <div className="ledger-empty">The ledger fills in as the days go by.</div>;
  const h0 = samples[0].h;
  const h1 = samples[samples.length - 1].h;
  const x = (h: number) => ((h - h0) / Math.max(1, h1 - h0)) * (W - 8) + 4;
  const y = (m: number) => H - 6 - (m / 100) * (H - 12);
  const line = (key: 'mood' | 'normal') => samples.map((s, i) => `${i ? 'L' : 'M'}${x(s.h).toFixed(1)},${y(s[key]).toFixed(1)}`).join(' ');
  const days: number[] = [];
  for (let h = Math.ceil(h0 / 24) * 24; h <= h1; h += 24) days.push(h);
  return (
    <svg className="ledger" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="How your people feel over time">
      {days.map((h) => (
        <g key={h}>
          <line x1={x(h)} x2={x(h)} y1={4} y2={H - 4} className="lg-day" />
          <text x={x(h) + 3} y={12} className="lg-label">Day {h / 24 + 1}</text>
        </g>
      ))}
      <path d={line('normal')} className="lg-normal" />
      <path d={line('mood')} className="lg-mood" />
      {closedAt != null && closedAt >= h0 && <line x1={x(closedAt)} x2={x(closedAt)} y1={4} y2={H - 4} className="lg-closed" />}
      {signs &&
        (Object.keys(signs) as SignId[]).map((k) => {
          const h = signs[k];
          if (h == null || h < h0) return null;
          const near = samples.reduce((a, b) => (Math.abs(b.h - h) < Math.abs(a.h - h) ? b : a));
          return (
            <text key={k} x={x(h)} y={y(near.mood) - 6} className="lg-sign" textAnchor="middle">
              {SIGNS[k].icon}
            </text>
          );
        })}
    </svg>
  );
}
