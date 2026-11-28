// The Healer's House exam. The patient looks fine until you X-ray them.
// Then you explore: tap an organ to zoom in and learn what it does and what
// vaping does to it, and find the cause of each symptom. Then follow one
// cloud through the body, and choose how to help.

import { useEffect, useRef, useState } from 'react';
import { CARE, CarePlan, ORGANS, Organ, SYMPTOMS } from '../game/clinic';
import type { Game } from '../game/game';
import { BodyView } from '../scene/BodyView';
import { portrait } from '../scene/thumbs';
import { sfx } from './sound';
import { canSpeak, speak } from './speech';
import { useGame } from './useGame';
import { Icon } from './icons';
import { DOSE_STEPS } from '../game/content';

const STEPS = DOSE_STEPS.map((text) => ({ text }));

const BRAM_SAYS = ['Probably just a cold, ruler. Nothing to do with the clouds.', "They're fine. Everyone's a bit tired this week.", 'Honestly, ruler, they just need a nap.'];

type Stage = 'intro' | 'scan' | 'find' | 'watch' | 'care' | 'done';

export function Exam({ game, patientId, onClose }: { game: Game; patientId: number; onClose: () => void }) {
  const s = useGame(game);
  const p = s.clinic.patients.find((x) => x.id === patientId);
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<BodyView | null>(null);
  const [stage, setStage] = useState<Stage>('intro');
  const [focus, setFocus] = useState<Organ | null>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [step, setStep] = useState(-1);
  const [plan, setPlan] = useState<CarePlan | null>(null);
  const tol = s.dep.s.tol;
  const current = p?.symptoms.find((x) => !p.found.includes(x));

  useEffect(() => {
    if (!host.current || !p) return;
    const v = new BodyView(host.current);
    v.setTolerance(tol);
    v.setIrritation(Math.min(1, tol * 1.2));
    // Body symptoms show on the X-ray. Brain ones (moods, cravings) don't.
    v.setSore(p.symptoms.map((x) => SYMPTOMS[x].organ).filter((o) => o !== 'brain'));
    view.current = v;
    return () => v.dispose();
    // The view is made once per exam.
  }, []);

  const scan = async () => {
    setStage('scan');
    sfx('build');
    await view.current?.scan();
    setStage('find');
  };

  const pick = (organ: Organ) => {
    if (!p || stage !== 'find') return;
    setFocus(organ);
    view.current?.zoomTo(organ);
    if (!current) return;
    const ok = game.diagnose(p.id, current, organ);
    view.current?.flashOrgan(organ, ok);
    const sym = SYMPTOMS[current];
    setResult(ok ? { ok, text: `Found it: ${sym.label.toLowerCase()}. ${sym.why}` } : { ok, text: `Not the cause of ${sym.label.toLowerCase()}. ${sym.hint}` });
    sfx(ok ? 'quest' : 'click');
  };

  useEffect(() => {
    if (view.current) view.current.onOrgan = pick;
  });

  const allFound = !!p && p.symptoms.every((x) => p.found.includes(x));
  // The cloud's journey is offered first on your first patient only. After that
  // it's optional, and you go straight to choosing how to help.
  const firstPatient = s.clinic.helped === 0 && s.clinic.ward.length === 0 && s.clinic.cured === 0;
  const toCare = () => {
    setFocus(null);
    setResult(null);
    setStage('care');
  };

  const watch = async () => {
    setFocus(null);
    setResult(null);
    setStage('watch');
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
  const bram = portrait('bram');
  const healer = portrait('healer');
  const read = () => {
    if (stage === 'intro') speak(`${p.name} has come in. ${BRAM_SAYS[p.id % BRAM_SAYS.length]}`);
    else if (focus) speak(`${ORGANS[focus].label}. ${ORGANS[focus].info}`);
    else if (stage === 'watch' && step >= 0) speak(STEPS[step].text);
    else if (plan) speak(plan.why);
  };

  return (
    <div className="modal-wrap">
      <div className="exam" role="dialog" aria-label={`Examine ${p.name}`}>
        <div className="exam-h">
          <div className="exam-who">
            {healer ? <img className="exam-face-img" src={healer} alt="" /> : <span className="exam-face"><Icon name="medic" size={36} /></span>}
            <div>
              <div className="who">Healer's House</div>
              <h2>{p.name}</h2>
            </div>
          </div>
          <div className="syms">
            {p.symptoms.map((x) => (
              <span key={x} className={`sym ${p.found.includes(x) ? 'found' : x === current && stage === 'find' ? 'now' : ''}`}>
                <span aria-hidden>{SYMPTOMS[x].icon}</span> {SYMPTOMS[x].label} {p.found.includes(x) && <b aria-label="found">✓ {ORGANS[SYMPTOMS[x].organ].icon}</b>}
              </span>
            ))}
          </div>
          {canSpeak() && (
            <button className="icon-btn small" onClick={read} aria-label="Read aloud">
              <Icon name="speak" />
            </button>
          )}
          <button className="icon-btn small" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>

        <div className="exam-body">
          <div className={`body-wrap ${stage === 'intro' || stage === 'scan' ? 'skin' : 'xray'}`}>
            <div className="body-canvas" ref={host} />
            {stage === 'find' && <div className="xray-tag">X-RAY · tap an organ</div>}
            {stage === 'watch' && step >= 0 && (
              <div className="caption" key={step}>
                <span className="step-n">{step + 1}</span> {STEPS[step].text}
                {step === 3 && tol > 0.2 && <div className="cap-sub">Regular use makes the brain build extra nicotine receptors. The same cloud lights up a smaller share, so it feels like less.</div>}
              </div>
            )}
          </div>

          <div className="exam-side">
            {stage === 'intro' && (
              <>
                <div className="bram-says">
                  {bram && <img src={bram} alt="" />}
                  <p>
                    <b>Bram:</b> {BRAM_SAYS[p.id % BRAM_SAYS.length]}
                  </p>
                </div>
                <p className="ask">{p.name} doesn't look ill. Let's look inside.</p>
                <button className="btn primary big xray-btn" onClick={scan}>
                  <Icon name="eye" /> X-ray scan
                </button>
              </>
            )}
            {stage === 'scan' && <p className="ask scanning">Scanning…</p>}
            {stage === 'find' && (
              <>
                {current ? (
                  <p className="ask">
                    What's causing <b>{SYMPTOMS[current].icon} {SYMPTOMS[current].label.toLowerCase()}</b>? Red glow means something's wrong there.
                  </p>
                ) : (
                  <p className="ask">You found both causes. Explore more, or carry on.</p>
                )}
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
                {result && <p className={`fb ${result.ok ? 'ok' : 'no'}`}>{result.ok ? '✓ ' : '↻ '}{result.text}</p>}
                {allFound && (
                  <div className="exam-next">
                    <button className={`btn big ${firstPatient ? 'primary' : ''}`} onClick={watch}>
                      <Icon name="play" size={18} /> Follow one cloud through the body
                    </button>
                    <button className={`btn big ${firstPatient ? '' : 'primary'}`} onClick={toCare}>
                      {firstPatient ? 'Skip to treatment' : 'Choose how to help'}
                    </button>
                  </div>
                )}
              </>
            )}
            {stage === 'watch' && (
              <button className="btn" onClick={toCare}>
                Skip to treatment
              </button>
            )}
            {stage === 'watch' && (
              <ol className="steps">
                {STEPS.map((st, i) => (
                  <li key={st.text} className={i <= step ? 'on' : ''}>
                    <span className="step-n">{i + 1}</span> {st.text}
                  </li>
                ))}
              </ol>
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
          </div>
        </div>
      </div>
    </div>
  );
}
