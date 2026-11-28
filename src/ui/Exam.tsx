// The Healer's House exam: find what's causing each symptom, follow one
// cloud through the body, then choose how to help.

import { useEffect, useRef, useState } from 'react';
import { CARE, CarePlan, ORGANS, Organ, SYMPTOMS } from '../game/clinic';
import type { Game } from '../game/game';
import { BodyView } from '../scene/BodyView';
import { sfx } from './sound';
import { canSpeak, speak } from './speech';
import { useGame } from './useGame';

const STEPS = [
  { icon: '🌬️', text: 'Breathed in. The vapour goes deep into the lungs.' },
  { icon: '🩸', text: 'Nicotine passes into the blood.' },
  { icon: '⚡', text: 'It reaches the brain in seconds.' },
  { icon: '✨', text: 'Nicotine makes the brain release dopamine. That is the buzz.' },
  { icon: '🕳️', text: 'It fades fast, and the brain wants another. That is a craving.' },
];

export function Exam({ game, patientId, onClose }: { game: Game; patientId: number; onClose: () => void }) {
  const s = useGame(game);
  const p = s.clinic.patients.find((x) => x.id === patientId);
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<BodyView | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [stage, setStage] = useState<'find' | 'watch' | 'care' | 'done'>('find');
  const [step, setStep] = useState(-1);
  const [plan, setPlan] = useState<CarePlan | null>(null);
  const tol = s.dep.s.tol;

  const current = p?.symptoms.find((x) => !p.found.includes(x));

  useEffect(() => {
    if (!host.current) return;
    const v = new BodyView(host.current);
    v.setTolerance(tol);
    v.setIrritation(Math.min(1, tol * 1.2));
    view.current = v;
    return () => v.dispose();
    // The view is made once per exam; tolerance is read at that moment.
  }, []);

  const pick = (organ: Organ) => {
    if (!p || !current || stage !== 'find') return;
    const ok = game.diagnose(p.id, current, organ);
    view.current?.flashOrgan(organ, ok);
    const sym = SYMPTOMS[current];
    setFeedback(ok ? { ok, text: sym.why } : { ok, text: sym.hint });
    sfx(ok ? 'quest' : 'sad');
    if (ok && p.symptoms.every((x) => x === current || p.found.includes(x))) window.setTimeout(() => setStage('watch'), 900);
  };

  useEffect(() => {
    if (view.current) view.current.onOrgan = pick;
  });

  const watch = async () => {
    setFeedback(null);
    await view.current?.playDose((i) => setStep(i));
    setStage('care');
  };

  const choose = (id: string) => {
    if (!p) return;
    const pl = game.treat(p.id, id);
    if (!pl) return;
    setPlan(pl);
    sfx(pl.best ? 'cheer' : 'sad');
    if (pl.best) setStage('done');
  };

  if (!p) return null;
  const read = () => {
    if (stage === 'find' && current) speak(`Tap where ${SYMPTOMS[current].label} comes from.`);
    else if (step >= 0) speak(STEPS[step].text);
    else if (plan) speak(plan.why);
  };

  return (
    <div className="modal-wrap">
      <div className="exam" role="dialog" aria-label={`Examine ${p.name}`}>
        <div className="exam-h">
          <div className="exam-who">
            <span className="exam-face" aria-hidden>🧑</span>
            <div>
              <div className="who">Healer's House · Patient</div>
              <h2>{p.name}</h2>
            </div>
          </div>
          <div className="syms">
            {p.symptoms.map((x) => (
              <span key={x} className={`sym ${p.found.includes(x) ? 'found' : x === current ? 'now' : ''}`}>
                <span aria-hidden>{SYMPTOMS[x].icon}</span> {SYMPTOMS[x].label} {p.found.includes(x) && <b aria-label="found">✓ {ORGANS[SYMPTOMS[x].organ].icon}</b>}
              </span>
            ))}
          </div>
          {canSpeak() && (
            <button className="icon-btn small" onClick={read} aria-label="Read aloud">
              🔊
            </button>
          )}
          <button className="icon-btn small" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="exam-body">
          <div className="body-wrap">
            <div className="body-canvas" ref={host} />
            {stage === 'watch' && step >= 0 && (
              <div className="caption" key={step}>
                <span aria-hidden>{STEPS[step].icon}</span> {STEPS[step].text}
                {step === 3 && tol > 0.2 && <div className="cap-sub">Regular use makes the brain build extra nicotine receptors. The same cloud lights up a smaller share, so it feels like less.</div>}
              </div>
            )}
          </div>

          <div className="exam-side">
            {stage === 'find' && current && (
              <>
                <p className="ask">
                  Tap where <b>{SYMPTOMS[current].icon} {SYMPTOMS[current].label.toLowerCase()}</b> comes from
                </p>
                <div className="organs">
                  {(Object.keys(ORGANS) as Organ[]).map((o) => (
                    <button key={o} className="organ" onClick={() => pick(o)}>
                      <span aria-hidden>{ORGANS[o].icon}</span>
                      {ORGANS[o].label}
                    </button>
                  ))}
                </div>
              </>
            )}
            {stage === 'watch' && (
              <>
                <p className="ask">Now follow one cloud through the body.</p>
                <button className="btn primary big" onClick={watch} disabled={step >= 0}>
                  ▶ Watch one cloud
                </button>
                <ol className="steps">
                  {STEPS.map((st, i) => (
                    <li key={st.text} className={i <= step ? 'on' : ''}>
                      <span aria-hidden>{st.icon}</span> {st.text}
                    </li>
                  ))}
                </ol>
              </>
            )}
            {(stage === 'care' || stage === 'done') && (
              <>
                <p className="ask">How will you help {p.name}?</p>
                <div className="care">
                  {CARE.map((c) => (
                    <button key={c.id} className={`care-btn ${plan?.id === c.id ? (c.best ? 'right' : 'wrong') : ''}`} onClick={() => choose(c.id)} disabled={stage === 'done'}>
                      <span aria-hidden>{c.icon}</span> {c.label}
                    </button>
                  ))}
                </div>
                {plan && <p className={`fb ${plan.best ? 'ok' : 'no'}`}>{plan.best ? '✓ ' : '✗ '}{plan.why}{!plan.best && ' Try another.'}</p>}
                {stage === 'done' && (
                  <button className="btn primary big" onClick={onClose}>
                    Done
                  </button>
                )}
              </>
            )}
            {feedback && stage === 'find' && <p className={`fb ${feedback.ok ? 'ok' : 'no'}`}>{feedback.ok ? '✓ ' : '✗ Not quite. '}{feedback.text}</p>}
            {feedback && stage === 'watch' && step < 0 && <p className="fb ok">✓ {feedback.text}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
