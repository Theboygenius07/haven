import { useEffect, useRef, useState } from 'react';
import { gateZ, plotById } from './game/config';
import { Game, Mode } from './game/game';
import { preload } from './scene/assets';
import { World } from './scene/World';
import { Chronicle } from './ui/Chronicle';
import { EndBanner, Hud, Quests, Steward } from './ui/Hud';
import { Offer, setAutoSpeak } from './ui/Offer';
import { Overlays } from './ui/Overlays';
import { Restock } from './ui/Restock';
import { Sheet } from './ui/Sheet';
import { Title } from './ui/Title';
import { hush, speak } from './ui/speech';
import { useGame } from './ui/useGame';
import { renderPortraits, renderThumbs } from './scene/thumbs';
import { audioContext, readSetting, saveSetting, sfx, unlockAudio } from './ui/sound';
import { Exam } from './ui/Exam';
import { Chatter } from './ui/Chatter';
import { Boosts, Shop } from './ui/Shop';
import { CheckUp } from './ui/CheckUp';
import { BattleBanner, BattleReportCard, MeetEnemy, ScoutReport } from './ui/Battle';
import { KingdomReport } from './ui/Report';
import { Drill } from './ui/Drill';
import { Inspect } from './ui/Inspect';
import { setMusic } from './ui/music';
import { Setup } from './ui/Setup';
import { Abilities } from './ui/Abilities';
import { confetti, popText } from './ui/juice';
import { Icon } from './ui/icons';
import { Hub, HubChoice } from './ui/Hub';
import { BodyExplorer } from './ui/BodyExplorer';
import { VapeCard } from './ui/VapeCard';

const game = new Game();
// Handy for testing in the browser console.
(window as unknown as { game: Game }).game = game;
let selectPlot: (plot: string | null) => void = () => {};
(window as unknown as { select: (p: string | null) => void }).select = (p) => selectPlot(p);

export default function App() {
  const s = useGame(game);
  const host = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [readAloud, setReadAloud] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [exam, setExam] = useState<number | null>(null);
  const [shop, setShop] = useState(false);
  const [check, setCheck] = useState<number | null>(null);
  const [report, setReport] = useState(false);
  const [drill, setDrill] = useState(false);
  const [inspect, setInspect] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const [setup, setSetup] = useState<Mode | null>(null);
  const [hub, setHub] = useState(false);
  // Presenter mode (open the game with ?demo, or press Shift+D) adds story
  // jumps to the pause menu, for demos.
  const [presenter, setPresenter] = useState(() => new URLSearchParams(location.search).has('demo') || readSetting('presenter') === 'on');
  const [learn, setLearn] = useState<HubChoice | null>(null);
  const lastSuper = useRef(0);
  selectPlot = setSel;

  useEffect(() => {
    preload((d, t) => setProgress(Math.min(0.99, d / t)))
      .then(() => {
        renderThumbs(['castle', 'farm', 'house', 'market', 'tower', 'barracks', 'healer', 'field', 'well', 'stall']);
        renderPortraits();
        setProgress(1);
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    if (progress < 1 || !host.current) return;
    let w: World;
    try {
      w = new World(host.current, game);
    } catch {
      setFailed(true);
      return;
    }
    if (import.meta.env.DEV) {
      // Development only: export every 3D model as .glb (see src/dev/exportModels.ts).
      (window as unknown as { exportModels: () => Promise<Record<string, string>> }).exportModels = () => import('./dev/exportModels').then((m) => m.exportAll(w));
    }
    w.onPick = (plot) => {
      sfx('click');
      setSel(plot);
    };
    w.onFx = (e) => {
      if (e.type === 'built') sfx('build');
      if (e.type === 'coins') sfx('coin');
      if (e.type === 'arrow') sfx('arrow');
      if (e.type === 'ko') sfx('poof');
      if (e.type === 'super') {
        const now = performance.now();
        if (now - lastSuper.current > 450) {
          lastSuper.current = now;
          const p = w.project(e.at[0], 1.4, e.at[1]);
          popText(p.x, p.y, 'Super effective!', 'super-pop');
        }
      }
      if (e.type === 'fog') sfx('sad');
      if (e.type === 'built' && e.plot === 'castle') confetti();
      if (e.type === 'cured') {
        confetti(40);
        sfx('cheer');
      }
      if (e.type === 'quest') {
        confetti(24);
        sfx('quest');
        setToast(e.text);
        window.setTimeout(() => setToast(null), 2200);
      }
    };
    w.start();
    setWorld(w);
    return () => w.dispose();
  }, [progress]);

  // Read the steward's lines aloud if the player turned it on.
  useEffect(() => {
    if (readAloud && s.steward) speak(s.steward.text);
    if (s.steward?.key === 'raid') sfx('horn');
    if (s.steward?.key === 'clear') {
      sfx('cheer');
      confetti(90);
    }
  }, [s.steward?.n, readAloud]);

  // Sound can only start after the first tap; every button clicks.
  useEffect(() => {
    const unlock = () => {
      unlockAudio();
      setAudioReady(true);
    };
    const click = (e: Event) => {
      if ((e.target as HTMLElement).closest('button:not(.coin-bubble)')) sfx('click');
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('click', click);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('click', click);
    };
  }, []);
  useEffect(() => setAutoSpeak(readAloud), [readAloud]);

  // Save every few seconds and when the page is hidden or closed, so a reload carries on.
  useEffect(() => {
    const save = () => game.save();
    const id = window.setInterval(save, 3000);
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', save);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', save);
    };
  }, []);

  // Music: calm by day, drums when the Cloud Legion attacks.
  const inGame = s.phase === 'build' || s.phase === 'play' || s.phase === 'offer';
  const battling = !!s.battle;
  useEffect(() => {
    setMusic(!inGame ? 'off' : battling ? 'battle' : 'day', audioContext());
  }, [inGame, battling, audioReady]);

  // When a battle starts, look at the gate.
  const fighting = !!s.battle;
  useEffect(() => {
    if (fighting && world) world.focus(0, gateZ(s.wall) + 3, 24);
  }, [fighting, world]);

  // Close the panel when the phase changes; the camera visits VYBE's wagon during the offer.
  useEffect(() => {
    setSel(null);
    if (!world) return;
    if (s.phase === 'offer') world.focus(1.6, gateZ(s.wall) + 1.5, 22);
    else if (s.phase === 'play') world.focus(0, 0.8, 40 + (s.wall - 1) * 10);
  }, [s.phase, world]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSel(null);
      // Presenter shortcuts: Shift+T skips the tutorial, ] jumps ahead 6 hours.
      if (e.key === 'T' && e.shiftKey) game.skipTutorial();
      if (e.key === 'D' && e.shiftKey)
        setPresenter((on) => {
          saveSetting('presenter', on ? 'off' : 'on');
          return !on;
        });
      if (e.key === ']') game.fastForward(6);
      if (e.key === ' ' && (s.phase === 'build' || s.phase === 'play')) {
        e.preventDefault();
        game.togglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s.phase]);

  const focus = (plot: string) => {
    const p = plotById(plot);
    world?.focus(p.x, p.z);
  };

  const inWorld = s.phase === 'build' || s.phase === 'play';

  /** Open a full-screen moment: close the building panel and pause the day. */
  const openPaused = (open: () => void) => {
    setSel(null);
    game.state.paused = true;
    open();
  };
  const closePaused = (close: () => void, reopen?: string) => {
    close();
    game.state.paused = false;
    if (reopen) setSel(reopen);
  };

  const openHub = () => {
    setSel(null);
    game.state.paused = true;
    setHub(true);
  };
  const closeHub = () => {
    setHub(false);
    setLearn(null);
    game.state.paused = false;
  };
  const backToHub = () => setLearn(null);

  // Only one story moment on screen at a time, most urgent first.
  const modal = learn === 'vape' ? (
    <div className="modal-wrap">
      <VapeCard onDone={backToHub} onClose={backToHub} />
    </div>
  ) : learn === 'body' ? (
    <BodyExplorer onClose={backToHub} />
  ) : learn === 'drill' ? (
    <Drill game={game} onClose={backToHub} />
  ) : learn === 'inspect' ? (
    <Inspect game={game} onClose={backToHub} />
  ) : hub ? (
    <Hub
      game={game}
      presenter={presenter}
      onClose={closeHub}
      onPick={(c) => {
        if (c === 'inspect') game.practiceCrates();
        setLearn(c);
      }}
      onJump={(j) => {
        setHub(false);
        setLearn(null);
        setExam(null);
        setCheck(null);
        setShop(false);
        setReport(false);
        setDrill(false);
        setInspect(false);
        game.demoJump(j);
        // After the phase change has settled (it closes panels and moves the camera).
        if (j === 'hospital')
          window.setTimeout(() => {
            focus('healer');
            setSel('healer');
          }, 150);
      }}
    />
  ) : s.meet ? (
    <MeetEnemy game={game} />
  ) : s.report ? (
    <BattleReportCard game={game} onInspect={() => openPaused(() => setInspect(true))} />
  ) : inspect ? (
    <Inspect game={game} onClose={() => closePaused(() => setInspect(false))} />
  ) : exam !== null ? (
    <Exam game={game} patientId={exam} onClose={() => closePaused(() => setExam(null), 'healer')} />
  ) : check !== null ? (
    <CheckUp game={game} citizenId={check} onClose={() => closePaused(() => setCheck(null), 'healer')} />
  ) : drill ? (
    <Drill game={game} onClose={() => closePaused(() => setDrill(false), 'barracks')} />
  ) : shop ? (
    <Shop
      game={game}
      onClose={() => setShop(false)}
      onBuilt={(plot) => {
        setShop(false);
        focus(plot);
      }}
    />
  ) : report ? (
    <KingdomReport game={game} onClose={() => setReport(false)} />
  ) : s.dep.pending ? (
    <Restock game={game} />
  ) : s.ending ? (
    <EndBanner game={game} />
  ) : null;

  return (
    <div className="app">
      <div className="stage" ref={host} />
      {s.phase === 'title' && !setup && <Title game={game} progress={progress} failed={failed} onChoose={setSetup} />}
      {s.phase === 'title' && setup && (
        <Setup
          onBack={() => setSetup(null)}
          onStart={(profile) => {
            game.start(setup, profile);
            setSetup(null);
          }}
        />
      )}
      {inWorld && (
        <>
          <Overlays game={game} world={world} onPick={setSel} />
          <Chatter game={game} world={world} />
          <Hud
            game={game}
            onMenu={openHub}
            readAloud={readAloud}
            onReadAloud={() => {
              if (readAloud) hush();
              setReadAloud(!readAloud);
            }}
          />
          {!modal && (
            <>
              <Quests game={game} onFocus={focus} />
              <Abilities game={game} />
              {!s.battle && <Steward game={game} />}
              {/* Bottom-right stack. The building sheet covers this corner, so it steps aside while a sheet is open. */}
              {!sel && (
                <div className="corner">
                  <Boosts game={game} />
                  {s.phase === 'play' && s.dep.active && (
                    <button className="report-btn" onClick={() => setReport(true)} aria-label="Kingdom report">
                      <Icon name="chart" size={26} />
                      <b>Report</b>
                    </button>
                  )}
                  {s.phase === 'play' && (
                    <button className="shop-btn" onClick={() => setShop(true)} aria-label="Open the shop">
                      <Icon name="bag" size={30} />
                      <b>Shop</b>
                    </button>
                  )}
                </div>
              )}
              {sel && (
                <Sheet
                  game={game}
                  plot={sel}
                  onClose={() => setSel(null)}
                  onExamine={(id) => openPaused(() => setExam(id))}
                  onDrill={() => openPaused(() => setDrill(true))}
                  onCheckUp={(cid) => openPaused(() => setCheck(cid))}
                />
              )}
            </>
          )}
          {/* Everything under the top bar between the quests and the right edge, stacked so nothing overlaps. */}
          <div className="hud-centre">
            {!modal && s.paused && <div className="paused">Paused</div>}
            {toast && (
              <div className="toast" role="status">
                <Icon name="star" size={18} /> Quest complete: {toast}
              </div>
            )}
            {!modal && <BattleBanner game={game} />}
            {!modal && <ScoutReport game={game} onTrain={() => setSel('barracks')} />}
          </div>
          {modal}
        </>
      )}
      {s.phase === 'offer' && <Offer game={game} />}
      {s.phase === 'end' && <Chronicle game={game} />}
    </div>
  );
}
