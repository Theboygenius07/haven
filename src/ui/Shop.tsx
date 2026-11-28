// The shop: buy buildings, power-ups and healer supplies whenever you like.
// Every item says what it does in one short line.

import { useState } from 'react';
import { KINDS, Kind, WALLS } from '../game/config';
import type { Game } from '../game/game';
import { BOOSTS } from '../game/shop';
import { BIcon } from './BIcon';
import { Coin } from './Coin';
import { sfx } from './sound';
import { useGame } from './useGame';
import { Army } from './Army';
import { BOOST_ICON, Icon, type IconName } from './icons';

const BUILDABLE: Kind[] = ['house', 'farm', 'market', 'tower', 'barracks', 'healer', 'field'];
type Tab = 'build' | 'army' | 'power' | 'healer';

export function Shop({ game, onClose, onBuilt }: { game: Game; onClose: () => void; onBuilt: (plot: string) => void }) {
  const s = useGame(game);
  const [tab, setTab] = useState<Tab>('build');
  const buy = (ok: boolean) => sfx(ok ? 'coin' : 'sad');

  return (
    <div className="modal-wrap">
      <div className="shop" role="dialog" aria-label="Shop">
        <div className="shop-h">
          <h2>Shop</h2>
          <div className="pill coins small-pill" aria-label={`${Math.floor(s.coins)} coins`}>
            <Coin /> <b>{Math.floor(s.coins)}</b>
          </div>
          <button className="icon-btn small" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        <div className="tabs" role="tablist">
          {(
            [
              ['build', 'hammer', 'Build'],
              ['army', 'sword', 'Army'],
              ['power', 'bolt', 'Power-ups'],
              ['healer', 'heart', "Healer's shelf"],
            ] as [Tab, IconName, string][]
          ).map(([id, icon, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={`tab ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}>
              <Icon name={icon} size={20} />
              {label}
            </button>
          ))}
        </div>

        {tab === 'army' && <Army game={game} />}
        <div className="shop-grid">
          {tab === 'build' && <Expand game={game} />}
          {tab === 'build' &&
            BUILDABLE.map((kind) => {
              const plot = game.freePlotFor(kind);
              const cost = plot ? game.costOf(plot) ?? 0 : 0;
              const k = KINDS[kind];
              const short = s.coins < cost;
              return (
                <div key={kind} className="item">
                  <BIcon kind={kind} size={84} />
                  <b>{k.name}</b>
                  <p>{k.blurb}</p>
                  {plot ? (
                    <button
                      className="btn primary"
                      disabled={short}
                      onClick={() => {
                        const ok = game.build(plot);
                        buy(ok);
                        if (ok) onBuilt(plot);
                      }}
                    >
                      {cost ? (
                        <>
                          <Coin /> {cost}
                        </>
                      ) : (
                        'Free'
                      )}
                    </button>
                  ) : (
                    <span className="sold">{s.wall < WALLS.length ? 'No room. Expand your land first.' : 'No room left'}</span>
                  )}
                </div>
              );
            })}
          {(tab === 'power' || tab === 'healer') &&
            BOOSTS.filter((b) => b.tab === tab).map((b) => {
              const active = s.boosts.find((x) => x.id === b.id && x.until > s.hour);
              return (
                <div key={b.id} className={`item ${active ? 'active' : ''}`}>
                  <span className="item-icon" aria-hidden>
                    <Icon name={BOOST_ICON[b.id] ?? 'bolt'} size={44} />
                  </span>
                  <b>{b.name}</b>
                  <p>{b.desc}</p>
                  {active ? (
                    <span className="sold">Active · {Math.ceil(active.until - s.hour)}h left</span>
                  ) : (
                    <button className="btn primary" disabled={s.coins < b.cost} onClick={() => buy(game.buyBoost(b.id))}>
                      <Coin /> {b.cost}
                    </button>
                  )}
                </div>
              );
            })}
        </div>
        {tab === 'healer' && <p className="shop-note">These are real ways people make cravings easier: something to chew, keeping busy, and talking to someone who listens.</p>}
      </div>
    </div>
  );
}

/** Active power-ups, shown under the top bar. */
export function Boosts({ game }: { game: Game }) {
  const s = useGame(game);
  const active = s.boosts.filter((b) => b.until > s.hour);
  if (!active.length) return null;
  return (
    <div className="boosts">
      {active.map((a) => {
        const b = BOOSTS.find((x) => x.id === a.id)!;
        return (
          <span key={a.id} className="boost" title={b.desc}>
            <Icon name={BOOST_ICON[b.id] ?? 'bolt'} size={18} /> {Math.ceil(a.until - s.hour)}h
          </span>
        );
      })}
    </div>
  );
}

/** Move the wooden walls out to claim more land. */
function Expand({ game }: { game: Game }) {
  const s = useGame(game);
  const next = WALLS[s.wall];
  return (
    <div className="item expand">
      <span className="item-icon" aria-hidden>
        <Icon name="fence" size={44} />
      </span>
      <b>Expand your land</b>
      <p>Move your wooden walls out. More room for houses, farms and markets.</p>
      {!next ? (
        <span className="sold">As big as it gets ✓</span>
      ) : s.buildings.castle.level <= s.wall ? (
        <span className="sold">Level up your castle first</span>
      ) : (
        <button
          className="btn primary"
          disabled={s.coins < next.cost}
          onClick={() => {
            game.extendWall();
            sfx('build');
          }}
        >
          <Coin /> {next.cost}
        </button>
      )}
    </div>
  );
}
