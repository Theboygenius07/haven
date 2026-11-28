// One speaker button with two switches: music and sound effects, each on or off.

import { useEffect, useRef, useState } from 'react';
import { isMusicOn, setMusicOn } from './music';
import { isMuted, setMuted } from './sound';
import './audio.css';

function Speaker({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none" />
      {off ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}
    </svg>
  );
}

export function AudioSettings() {
  const [open, setOpen] = useState(false);
  const [music, setMusic] = useState(isMusicOn());
  const [sfx, setSfx] = useState(!isMuted());
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);

  return (
    <div className="audio" ref={box}>
      <button className="icon-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Sound settings">
        <Speaker off={!music && !sfx} />
      </button>
      {open && (
        <div className="audio-menu" role="dialog" aria-label="Sound settings">
          <label className="switch">
            <span>Music</span>
            <input
              type="checkbox"
              checked={music}
              onChange={(e) => {
                setMusic(e.target.checked);
                setMusicOn(e.target.checked);
              }}
            />
            <i aria-hidden />
          </label>
          <label className="switch">
            <span>Sound effects</span>
            <input
              type="checkbox"
              checked={sfx}
              onChange={(e) => {
                setSfx(e.target.checked);
                setMuted(!e.target.checked);
              }}
            />
            <i aria-hidden />
          </label>
        </div>
      )}
    </div>
  );
}
