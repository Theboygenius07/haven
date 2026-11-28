// Vaping and your body: the X-ray body to explore at your own pace.
// Tap an organ to zoom in and read what vaping does there, or follow one
// cloud from the lungs to the brain.

import { useEffect, useRef, useState } from 'react';
import { ORGANS, Organ } from '../game/clinic';
import { DOSE_STEPS } from '../game/content';
import { BodyView } from '../scene/BodyView';
import { Icon } from './icons';
import { canSpeak, speak } from './speech';
import './learn.css';

export function BodyExplorer({ onClose }: { onClose: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<BodyView | null>(null);
  const [focus, setFocus] = useState<Organ | null>(null);
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!host.current) return;
    const v = new BodyView(host.current);
    v.setTolerance(0.5);
    v.setSore(['lungs', 'mouth']);
    void v.scan();
    view.current = v;
    return () => v.dispose();
  }, []);

  const pick = (o: Organ) => {
    setFocus(o);
    setStep(-1);
    view.current?.zoomTo(o);
  };
  useEffect(() => {
    if (view.current) view.current.onOrgan = pick;
  });

  const follow = async () => {
    setFocus(null);
    setPlaying(true);
    await view.current?.playDose((i) => setStep(i));
    setPlaying(false);
  };

  return (
    <div className="modal-wrap">
      <div className="explorer" role="dialog" aria-label="Vaping and your body">
        <div className="explorer-head">
          <h2>Vaping and your body</h2>
          {canSpeak() && (
            <button className="icon-btn small" onClick={() => speak(focus ? `${ORGANS[focus].label}. ${ORGANS[focus].info}` : step >= 0 ? DOSE_STEPS[step] : 'Tap a part of the body to learn what vaping does there.')} aria-label="Read aloud">
              <Icon name="speak" />
            </button>
          )}
          <button className="icon-btn small" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        <div className="explorer-body">
          <div className="explorer-canvas">
            <div className="explorer-gl" ref={host} />
            {step >= 0 && <div className="explorer-caption">{DOSE_STEPS[step]}</div>}
          </div>
          <div className="explorer-side">
            <p className="ask">Tap a part of the body, or follow one cloud.</p>
            <div className="organs">
              {(Object.keys(ORGANS) as Organ[]).map((o) => (
                <button key={o} className={`organ ${focus === o ? 'on' : ''}`} onClick={() => pick(o)}>
                  <span aria-hidden>{ORGANS[o].icon}</span>
                  {ORGANS[o].label}
                </button>
              ))}
            </div>
            {focus && (
              <div className="organ-card" key={focus}>
                <div className="oc-sys">{ORGANS[focus].system}</div>
                <p>{ORGANS[focus].info}</p>
              </div>
            )}
            <button className="btn primary big" onClick={follow} disabled={playing}>
              Follow one cloud through the body
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
