// Buttons that float over the 3D world: build pads, coins to collect,
// and the arrow pointing at the current quest. Real buttons, so they work
// with touch, mouse and keyboard.

import { Coin } from './Coin';
import { useEffect, useRef } from 'react';
import { KINDS, PLOTS } from '../game/config';
import type { Game } from '../game/game';
import type { World } from '../scene/World';
import { useGame } from './useGame';
import { BIcon } from './BIcon';
import { flyCoins } from './juice';
import { sfx } from './sound';
import { Icon } from './icons';

interface Item {
  key: string;
  x: number;
  y: number;
  z: number;
}

export function Overlays({ game, world, onPick }: { game: Game; world: World | null; onPick: (plot: string) => void }) {
  const s = useGame(game);
  const refs = useRef(new Map<string, HTMLElement>());
  const items = useRef<Item[]>([]);
  const quest = game.currentQuest();
  const questPlot = quest?.plot ? PLOTS.find((p) => p.id === quest.plot) : undefined;

  const pads = PLOTS.filter((p) => !s.buildings[p.id] && game.available(p.id));
  const coins = PLOTS.filter((p) => (s.buildings[p.id]?.stored ?? 0) >= 1);
  const healer = PLOTS.find((p) => p.id === 'healer')!;
  const waiting = s.buildings.healer ? game.waiting().length + game.dueChecks().length : 0;
  const due = s.buildings.healer ? game.dueChecks().length : 0;
  items.current = [
    ...pads.map((p) => ({ key: `pad-${p.id}`, x: p.x, y: 0.4, z: p.z })),
    ...coins.map((p) => ({ key: `coin-${p.id}`, x: p.x, y: 3.2, z: p.z })),
    ...(waiting ? [{ key: 'patients', x: healer.x, y: 3.4, z: healer.z }] : []),
    ...(questPlot ? [{ key: 'arrow', x: questPlot.x, y: s.buildings[questPlot.id] ? 3.4 : 1.6, z: questPlot.z }] : []),
  ];

  useEffect(() => {
    if (!world) return;
    return world.addFrameListener(() => {
      for (const it of items.current) {
        const el = refs.current.get(it.key);
        if (!el) continue;
        const p = world.project(it.x, it.y, it.z);
        el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
        el.style.visibility = p.on ? 'visible' : 'hidden';
      }
    });
  }, [world]);

  const set = (key: string) => (el: HTMLElement | null) => {
    if (el) refs.current.set(key, el);
    else refs.current.delete(key);
  };

  return (
    <div className="overlays">
      {pads.map((p) => {
        const cost = game.costOf(p.id) ?? 0;
        const k = KINDS[p.kind];
        return (
          <button key={p.id} ref={set(`pad-${p.id}`)} className={`pad ${quest?.plot === p.id ? 'hot' : ''} ${s.coins < cost ? 'poor' : ''}`} onClick={() => (s.phase === 'build' && quest?.plot === p.id && game.build(p.id) ? undefined : onPick(p.id))} aria-label={`Build ${k.name}, ${cost} coins`}>
            <BIcon kind={p.kind} size={44} />
            <small>{cost ? <><Coin />{cost}</> : 'Free'}</small>
          </button>
        );
      })}
      {coins.map((p) => (
        <button key={p.id} ref={set(`coin-${p.id}`)} className="coin-bubble" onClick={(e) => {
            const amount = Math.floor(s.buildings[p.id].stored);
            flyCoins(e.currentTarget, amount);
            sfx('coin');
            game.collect(p.id);
          }} aria-label={`Collect ${Math.floor(s.buildings[p.id].stored)} coins`}>
          <Coin /> <b>{Math.floor(s.buildings[p.id].stored)}</b>
        </button>
      ))}
      {waiting > 0 && (
        <button ref={set('patients')} className="patient-badge" onClick={() => onPick('healer')} aria-label={`${waiting} patients waiting`}>
          <Icon name={due ? 'alert' : 'medic'} /> <b>{waiting}</b>
        </button>
      )}
      {quest?.plot && (
        <div ref={set('arrow')} className="quest-arrow" aria-hidden>
          <Icon name="arrowDown" size={40} />
        </div>
      )}
    </div>
  );
}
