// Citizens talk. Tap anyone for a line that fits how they're doing, and every
// few seconds someone says something on their own. What they say follows the
// same path as Josh: fun at first, then "just one more", then "I'm fine".

import { useEffect, useRef, useState } from 'react';
import { NAMES } from '../game/clinic';
import type { UnitKind } from '../game/battle';
import { CHATTER } from '../game/content';
import type { Game } from '../game/game';
import type { World } from '../scene/World';
import { sfx } from './sound';
import { Icon } from './icons';

/** What each side shouts in battle: VYBE's tactics, and the skills that beat them. */
const SHOUTS: Partial<Record<UnitKind, string[]>> = {
  sampler: ['Free sample!', 'Just try one!', "First one's on us!"],
  flavour: ['Mango Ice! So sweet!', 'Bubblegum flavour!', "It's only flavoured air!"],
  bard: ["Everyone's doing it!", "Don't be left out!", '#cloudlife'],
  spear: ["No thanks, I'm good!", 'Not today!'],
  archer: ["It's got nicotine in it!", 'Read the label!'],
  rider: ["Most people don't vape!", 'Check the real numbers!'],
};

interface Bubble {
  key: number;
  /** A citizen, or a unit in battle (one of VYBE's, or one of yours). */
  peddler?: boolean;
  battle?: boolean;
  ours?: boolean;
  id: number;
  text: string;
  until: number;
  tapped: boolean;
}

function lineFor(game: Game, id: number): string {
  const s = game.state;
  const c = s.citizens[id];
  const d = s.dep;
  let mood = 'normal';
  if (c?.hooked && d.active) {
    if (d.closedAtH !== null) mood = d.s.tol < 0.08 ? 'recovered' : 'withdrawal';
    else if (d.s.craving > 25) mood = 'grumpy';
    else if (s.signs.auto !== null && Math.random() < 0.6) mood = 'denial';
    else if (d.s.tol > 0.3) mood = 'more';
    else mood = 'buzz';
  } else if (d.closedAtH !== null && d.s.tol < 0.08) mood = Math.random() < 0.5 ? 'recovered' : 'normal';
  const pool = CHATTER[mood];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function Chatter({ game, world }: { game: Game; world: World | null }) {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const refs = useRef(new Map<number, HTMLDivElement>());
  const list = useRef<Bubble[]>([]);
  list.current = bubbles;
  const n = useRef(0);

  const add = (id: number, tapped: boolean) => {
    const b: Bubble = { key: ++n.current, id, text: lineFor(game, id), until: performance.now() + (tapped ? 5200 : 2800), tapped };
    // One passing remark at a time; tapped people always get to answer.
    setBubbles((bs) => [...bs.filter((x) => x.battle || (x.id !== id && (tapped || x.tapped))).slice(-2), b]);
  };

  useEffect(() => {
    if (!world) return;
    world.onCitizen = (id) => {
      sfx('chat');
      add(id, true);
    };
    const off = world.addFrameListener(() => {
      // Place each bubble over its speaker, then nudge any that would overlap upwards.
      const placed: { x: number; y: number; w: number; h: number }[] = [];
      const shown: { el: HTMLDivElement; x: number; y: number }[] = [];
      for (const b of list.current) {
        const el = refs.current.get(b.key);
        const pos = b.battle ? world.unitPos(b.id) : world.citizenPos(b.id);
        if (!el) continue;
        const p = pos && world.project(pos[0], pos[1], pos[2]);
        if (!p || !p.on) {
          el.style.visibility = 'hidden';
          continue;
        }
        shown.push({ el, x: p.x, y: p.y });
      }
      shown.sort((a, b) => b.y - a.y);
      for (const it of shown) {
        const w = it.el.offsetWidth;
        const h = it.el.offsetHeight + 6;
        let y = it.y;
        for (let tries = 0; tries < 6; tries++) {
          const hit = placed.find((o) => Math.abs(o.x - it.x) < (o.w + w) / 2 && y > o.y - o.h && y - h < o.y);
          if (!hit) break;
          y = hit.y - hit.h;
        }
        placed.push({ x: it.x, y, w, h });
        it.el.style.transform = `translate(${it.x}px, ${y}px) translate(-50%, -100%)`;
        it.el.style.visibility = 'visible';
      }
    });
    // Someone says something every few seconds.
    const tick = window.setInterval(() => {
      const now = performance.now();
      setBubbles((bs) => bs.filter((b) => b.until > now));
      const s = game.state;
      if (s.paused || (s.phase !== 'play' && s.phase !== 'build')) return;
      const fighting = s.battle?.units.filter((u) => (u.state === 'move' || u.state === 'fight') && SHOUTS[u.kind]) ?? [];
      if (fighting.length) {
        const u = fighting[Math.floor(Math.random() * fighting.length)];
        const lines = SHOUTS[u.kind]!;
        const b: Bubble = { key: ++n.current, peddler: !u.ours, ours: u.ours, battle: true, id: u.id, text: lines[Math.floor(Math.random() * lines.length)], until: performance.now() + 2000, tapped: false };
        setBubbles((bs) => [...bs.slice(-4), b]);
        return;
      }
      const ids = world.visibleCitizens();
      if (ids.length && Math.random() < 0.55) add(ids[Math.floor(Math.random() * ids.length)], false);
    }, 2200);
    return () => {
      off();
      window.clearInterval(tick);
    };
  }, [world]);

  return (
    <div className="overlays chatter">
      {bubbles.map((b) => (
        <div
          key={b.key}
          ref={(el) => {
            if (el) refs.current.set(b.key, el);
            else refs.current.delete(b.key);
          }}
          className={`bubble ${b.tapped ? 'tapped' : ''} ${b.peddler ? 'vybe' : ''} ${b.ours ? 'ours' : ''}`}
        >
          {b.tapped && <b>{NAMES[b.id % NAMES.length]}</b>}
          {b.text}
          {b.tapped && !b.peddler && game.canRefer(b.id) && (
            <button
              className="refer"
              onClick={() => {
                game.refer(b.id);
                sfx('quest');
                setBubbles((bs) => bs.filter((x) => x.key !== b.key));
              }}
            >
              <Icon name="medic" size={16} /> Send to the Healer
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
