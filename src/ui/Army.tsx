// Training your army: one card per troop, with what it beats and the
// real-life skill it stands for. Used in the Barracks panel and the shop.

import { ENEMIES, TROOPS, Troop } from '../game/battle';
import { TUNE } from '../game/config';
import type { Game } from '../game/game';
import { Coin } from './Coin';
import { sfx } from './sound';
import { useGame } from './useGame';
import { DrillButton } from './Drill';
import './army.css';
import { ENEMY_ICON, Icon, TROOP_ICON, type IconName } from './icons';

const UPGRADES: { kind: 'spears' | 'bows' | 'shields'; icon: IconName; name: string; desc: string }[] = [
  { kind: 'spears', icon: 'spear', name: 'Iron spears', desc: 'Spear guards and Riders hit harder.' },
  { kind: 'bows', icon: 'target', name: 'Longbows', desc: 'Archers and towers hit harder and reach further.' },
  { kind: 'shields', icon: 'shield', name: 'Shields', desc: 'All your troops can take more hits.' },
];

export function Army({ game, onDrill }: { game: Game; onDrill?: () => void }) {
  const s = useGame(game);
  if (!s.buildings.barracks) return <p className="hint">Build a Barracks to train an army.</p>;
  const size = game.armySize();
  const cap = game.armyCap();
  const space = game.armySpace();
  return (
    <div className="army">
      {onDrill && <DrillButton onOpen={onDrill} />}
      <div className="army-cap">
        <span>Army</span>
        <div className="rec-bar">
          <i style={{ width: `${(size / Math.max(1, cap)) * 100}%` }} />
        </div>
        <b>
          {size}/{cap}
        </b>
      </div>
      <p className="army-why">
        Space: {space.citizens} from citizens + {space.castle} from your castle + {space.barracks} from the barracks
        {space.wellbeing < 0.95 ? `, cut because your people aren't well` : space.wellbeing > 1.05 ? `, boosted because your people are happy` : ''}. Grow Haven for a bigger army.
      </p>
      <div className="troops">
        {(Object.keys(TROOPS) as Troop[]).map((k) => {
          const t = TROOPS[k];
          const locked = s.buildings.castle.level < t.castle;
          return (
            <div key={k} className="troop">
              <span className="troop-icon" aria-hidden>
                <Icon name={TROOP_ICON[k]} size={30} />
              </span>
              <b>
                {t.name} <small>×{s.army[k]}</small>
              </b>
              <p>
                Beats <Icon name={ENEMY_ICON[t.beats]} size={15} /> {ENEMIES[t.beats].name}s
              </p>
              <p className="skill">{t.skill}</p>
              {locked ? (
                <span className="sold">Castle level {t.castle} needed</span>
              ) : (
                <button className="btn primary small" disabled={!game.canTrain(k)} onClick={() => sfx(game.train(k) ? 'build' : 'sad')}>
                  Train · <Coin /> {t.cost}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="upgrades">
        {UPGRADES.map((u) => {
          const have = s.upgrades[u.kind] > 0;
          const cost = TUNE.upgradeCost[u.kind];
          return (
            <div key={u.kind} className="upgrade">
              <div>
                <b>
                  <Icon name={u.icon} size={18} /> {u.name}
                </b>
                <span>{u.desc}</span>
              </div>
              <button className="btn" disabled={have || s.coins < cost || s.phase !== 'play'} onClick={() => game.buyUpgrade(u.kind)}>
                {have ? 'Done ✓' : (
                  <>
                    <Coin /> {cost}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
