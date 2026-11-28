// Make the kingdom yours: a ruler name, an army colour and a crest.

import { useState } from 'react';
import { COLOURS, CRESTS, DEFAULT_PROFILE, Profile, cleanName, hexCss } from '../game/profile';
import { Crest } from './Crest';
import './setup.css';

const KEY = 'haven.profile';

export function savedProfile(): Profile {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Profile) } : DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function Setup({ onStart, onBack }: { onStart: (p: Profile) => void; onBack: () => void }) {
  const [p, setP] = useState<Profile>(savedProfile);
  const [name, setName] = useState(p.name === DEFAULT_PROFILE.name ? '' : p.name);

  const start = () => {
    const profile = { ...p, name: cleanName(name) };
    try {
      localStorage.setItem(KEY, JSON.stringify(profile));
    } catch {
      /* fine without it */
    }
    onStart(profile);
  };

  return (
    <div className="setup">
      <form
        className="setup-card"
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        <h2>Your kingdom</h2>
        <div className="setup-preview">
          <Crest crest={p.crest} color={p.color} size={64} />
          <b>{cleanName(name)}</b>
        </div>
        <label className="field">
          <span>Ruler's name</span>
          <input type="text" value={name} maxLength={14} placeholder="A nickname" onChange={(e) => setName(e.target.value)} autoFocus />
          <small>Use a nickname. It stays on this device.</small>
        </label>
        <div className="field">
          <span>Army colour</span>
          <div className="swatches" role="radiogroup" aria-label="Army colour">
            {COLOURS.map((c) => (
              <button
                key={c.hex}
                type="button"
                role="radio"
                aria-checked={p.color === c.hex}
                aria-label={c.name}
                className={`swatch ${p.color === c.hex ? 'on' : ''}`}
                style={{ background: hexCss(c.hex) }}
                onClick={() => setP({ ...p, color: c.hex })}
              />
            ))}
          </div>
        </div>
        <div className="field">
          <span>Crest</span>
          <div className="crests" role="radiogroup" aria-label="Crest">
            {CRESTS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={p.crest === c} aria-label={c} className={`crest-btn ${p.crest === c ? 'on' : ''}`} onClick={() => setP({ ...p, crest: c })}>
                <Crest crest={c} color={p.color} size={44} />
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <button type="button" className="btn" onClick={onBack}>
            Back
          </button>
          <button type="submit" className="btn primary big">
            Start ruling
          </button>
        </div>
      </form>
    </div>
  );
}
