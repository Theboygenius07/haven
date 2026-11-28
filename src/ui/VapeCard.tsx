// "What is Flavoured Air?" An illustrated vape to explore by tapping its parts,
// then the key facts. Assumes the pupil has never seen one.

import { useEffect, useRef, useState } from 'react';
import { VAPE } from '../game/content';
import { sfx } from './sound';
import { canSpeak, speak } from './speech';
import { VapePart, VapeView } from '../scene/VapeView';
import './vape3d.css';
import { EmojiIcon, Icon, Real } from './icons';

export function VapeArt({ active, onPart }: { active?: string | null; onPart?: (id: string) => void }) {
  const hot = (id: string) => `vp ${active === id ? 'on' : ''} ${onPart ? 'tap' : ''}`;
  const tap = (id: string) => () => onPart?.(id);
  return (
    <svg className="vape-art" viewBox="0 0 220 400" role="img" aria-label="A vape and its parts">
      {/* vapour */}
      <g className="vapour">
        <circle cx="110" cy="26" r="12" />
        <circle cx="96" cy="14" r="9" />
        <circle cx="124" cy="10" r="8" />
      </g>
      {/* mouthpiece */}
      <g className={hot('mouth')} onClick={tap('mouth')}>
        <rect x="88" y="40" width="44" height="46" rx="12" fill="#1D2A20" />
        <rect x="102" y="44" width="16" height="8" rx="4" fill="#5A6B5D" />
      </g>
      {/* tank */}
      <g className={hot('tank')} onClick={tap('tank')}>
        <rect x="66" y="84" width="88" height="120" rx="14" fill="#FFFFFF" stroke="#1D2A20" strokeWidth="5" />
        <rect x="74" y="120" width="72" height="76" rx="8" fill="#F8E1EE" />
        <circle cx="92" cy="150" r="4" fill="#FFFFFF" opacity=".8" />
        <circle cx="120" cy="170" r="3" fill="#FFFFFF" opacity=".8" />
        <circle cx="132" cy="140" r="2.5" fill="#FFFFFF" opacity=".8" />
      </g>
      {/* coil */}
      <g className={hot('coil')} onClick={tap('coil')}>
        <rect x="66" y="204" width="88" height="34" rx="6" fill="#5A6B5D" />
        <path d="M78 221 l8 -8 l8 16 l8 -16 l8 16 l8 -16 l8 16 l8 -16 l8 8" fill="none" stroke="#B9483B" strokeWidth="4" strokeLinejoin="round" />
      </g>
      {/* battery */}
      <g className={hot('battery')} onClick={tap('battery')}>
        <rect x="60" y="236" width="100" height="140" rx="22" fill="#D9479F" stroke="#1D2A20" strokeWidth="5" />
        <text x="110" y="300" textAnchor="middle" fill="#FFFFFF" fontFamily="Lilita One, sans-serif" fontSize="26">VYBE</text>
        <circle cx="110" cy="342" r="8" fill="#DCEEDF" className="led" />
      </g>
      {/* numbered hotspots */}
      {[
        ['mouth', 160, 62],
        ['tank', 176, 140],
        ['coil', 176, 222],
        ['battery', 182, 310],
      ].map(([id, x, y], i) => (
        <g key={id as string} className={`dot ${active === id ? 'on' : ''}`} onClick={tap(id as string)}>
          <circle cx={x as number} cy={y as number} r="15" />
          <text x={x as number} y={(y as number) + 6} textAnchor="middle">
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function VapeCard({ onDone, onClose }: { onDone: () => void; onClose?: () => void }) {
  const [seen, setSeen] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const part = VAPE.parts.find((p) => p.id === active);
  const all = seen.length >= VAPE.parts.length;

  const pick = (id: string) => {
    setActive(id);
    if (!seen.includes(id)) setSeen([...seen, id]);
    sfx('chat');
  };

  return (
    <div className="vape-card" role="dialog" aria-label="What is Flavoured Air?">
      <div className="vc-head">
        <div className="panel-title">
          <div className="who">The royal tester explains</div>
          <h2>What is Flavoured Air?</h2>
        </div>
        {canSpeak() && (
          <button className="icon-btn small" onClick={() => speak([VAPE.realName, ...(part ? [part.label, part.text] : [])])} aria-label="Read aloud">
            <Icon name="speak" />
          </button>
        )}
        {onClose && (
          <button className="icon-btn small" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        )}
      </div>
      <p className="real vc-real"><Real /> {VAPE.realName}</p>
      <div className="vc-body">
        <Vape3D active={active as VapePart | null} onPart={pick} onReset={() => setActive(null)} />
        <div className="vc-side">
          {!all && (
            <p className="ask">
              Tap each part to see what it does <span className="vc-count">{seen.length}/4</span>
            </p>
          )}
          <div className="vc-parts">
            {VAPE.parts.map((p, i) => (
              <button key={p.id} className={`vc-part ${active === p.id ? 'on' : ''} ${seen.includes(p.id) ? 'seen' : ''}`} onClick={() => pick(p.id)}>
                <b>{i + 1}</b> {p.label}
              </button>
            ))}
          </div>
          {part && (
            <div className="vc-info" key={part.id}>
              <b>{part.label}</b>
              <p>{part.text}</p>
            </div>
          )}
          {all && (
            <ul className="vc-facts">
              {VAPE.facts.map((f) => (
                <li key={f.text}>
                  <EmojiIcon emoji={f.icon} size={18} /> {f.text}
                </li>
              ))}
            </ul>
          )}
          <button className="btn primary big" disabled={!all} onClick={onDone}>
            {all ? 'Got it' : 'Explore all 4 parts'}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The 3D vape: turn it, tap a part to take it apart and zoom in. */
function Vape3D({ active, onPart, onReset }: { active: VapePart | null; onPart: (id: string) => void; onReset: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<VapeView | null>(null);
  const [apart, setApart] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    const v = new VapeView(host.current);
    view.current = v;
    return () => v.dispose();
  }, []);
  useEffect(() => {
    if (view.current) view.current.onPart = (p) => onPart(p);
  });
  useEffect(() => {
    view.current?.setActive(active);
    if (active) setApart(true);
  }, [active]);
  const toggle = () => {
    const next = !apart;
    setApart(next);
    if (!next) onReset();
    view.current?.setApart(next);
  };
  return (
    <div className="vape-3d">
      <div className="vape-3d-canvas" ref={host} />
      <div className="vape-3d-actions">
        <button type="button" className="btn small" onClick={toggle}>
          {apart ? 'Put back together' : 'Take apart'}
        </button>
        <button type="button" className="btn small" onClick={() => view.current?.puff()}>
          Puff
        </button>
        {active && (
          <button type="button" className="btn small" onClick={onReset}>
            Zoom out
          </button>
        )}
      </div>
    </div>
  );
}
