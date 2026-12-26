import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Audio } from '../core/audio';
import { createPhotos } from '../core/photo';
import { browserBackend, openStore, type Settings } from '../core/storage';
import type { GameResult } from '../core/types';
import { games, type GameEntry } from '../games/registry';
import { Detail } from './Detail';
import { Dialog } from './Dialog';
import { Home } from './Home';
import { Play, type PlayHandle } from './Play';
import { Result, type Outcome } from './Result';
import { fmt } from './format';

type Screen =
  | { name: 'home' }
  | { name: 'detail'; game: GameEntry; from: DOMRect | null }
  | { name: 'play'; game: GameEntry; answer: string; state: unknown; run: number };

const store = openStore();
const photos = createPhotos(browserBackend());
const audio = new Audio();
let runs = 0;

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [curtain, setCurtain] = useState<{ game: GameEntry; from: DOMRect | null } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [dialog, setDialog] = useState<'settings' | 'records' | 'pause' | null>(null);
  const [settings, setSettings] = useState<Settings>(store.settings());
  const [, refresh] = useState(0);
  const play = useRef<PlayHandle>(null);
  const live = useRef({ screen, outcome }); live.current = { screen, outcome };

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'auto') delete root.dataset.theme; else root.dataset.theme = settings.theme;
    audio.setEnabled(settings.sound);
  }, [settings]);
  const change = (patch: Partial<Settings>) => { store.setSettings(patch); setSettings(store.settings()); };

  const pause = useCallback(() => {
    if (live.current.screen.name !== 'play' || live.current.outcome) return;
    play.current?.pause(); setDialog('pause');
  }, []);
  const resume = () => { audio.unlock(); setDialog(null); play.current?.resume(); };
  const home = useCallback(() => { setDialog(null); setOutcome(null); setCurtain(null); setScreen({ name: 'home' }); }, []);

  // 切到背景、鎖定螢幕、來電：立即暫停並存檔
  useEffect(() => {
    const hide = () => { if (document.hidden) { pause(); audio.suspend(); } else audio.unlock(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) { if (live.current.screen.name === 'play') pause(); else if (live.current.screen.name === 'detail') history.back(); } };
    document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', pause); window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', audio.unlock);
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', pause); window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', audio.unlock); };
  }, [pause]);

  // 手機返回鍵：回首頁，進行中的局會先存檔
  useEffect(() => {
    const back = () => { if (live.current.screen.name === 'play' && !live.current.outcome) play.current?.pause(); home(); };
    window.addEventListener('popstate', back); return () => window.removeEventListener('popstate', back);
  }, [home]);
  const push = () => { if (history.state !== 'in') history.pushState('in', ''); };
  const leave = () => {
    if (history.state !== 'in') { home(); return; }
    history.back();
    // 嵌在框架或 App 內時，返回不一定會觸發 popstate
    const at = live.current.screen; setTimeout(() => { if (live.current.screen === at) { play.current?.pause(); home(); } }, 300);
  };

  const open = (game: GameEntry, from: DOMRect | null) => { push(); setScreen({ name: 'detail', game, from }); };
  const start = (game: GameEntry, answer: string, state: unknown, withCurtain: boolean) => {
    audio.unlock(); push(); if (state === null) store.save(null);
    setCurtain(withCurtain && screen.name === 'detail' ? { game, from: screen.from } : null);
    setOutcome(null); setDialog(null); setScreen({ name: 'play', game, answer, state, run: ++runs });
  };
  const finish = useCallback((game: GameEntry, result: GameResult) => {
    const { previous, isBest } = store.record(game.meta.id, result.score, game.meta.score.better);
    setOutcome({ result, previous, isBest, plays: store.stats(game.meta.id).plays });
  }, []);

  const saved = store.saved(), savedGame = saved && games.find((g) => g.meta.id === saved.game && g.load);
  const reducedMotion = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const detail = screen.name === 'detail' ? screen : curtain;

  return (
    <>
      {screen.name !== 'play' && (
        <Home store={store} hidden={screen.name === 'detail'} onOpen={open} onRecords={() => setDialog('records')} onSettings={() => setDialog('settings')}
          resume={saved && savedGame ? { game: savedGame, label: saved.label, go: () => start(savedGame, saved.answer, saved.state, false) } : null} />
      )}
      {screen.name === 'play' && (
        <Play key={screen.run} ref={play} game={screen.game} answer={screen.answer} state={screen.state} audio={audio} store={store} photo={screen.game.meta.photo ? photos.get(screen.game.meta.id) : null} reducedMotion={reducedMotion}
          covered={!!curtain || dialog === 'pause'} onReady={() => 0} onPause={pause} onFinish={finish} onHome={leave} />
      )}
      {detail && (
        <Detail key={detail.game.meta.id} game={detail.game} from={detail.from} stats={store.stats(detail.game.meta.id)} photos={photos} leaving={screen.name === 'play'}
          onBack={leave} onStart={(answer) => start(detail.game, answer, null, true)} onGone={() => setCurtain(null)} />
      )}
      {outcome && screen.name === 'play' && (
        <Result game={screen.game} outcome={outcome} onAgain={() => start(screen.game, screen.answer, null, false)} onOther={leave} />
      )}

      {dialog === 'pause' && screen.name === 'play' && (
        <Dialog title="暫停中" onClose={resume}>
          <button class="big red" onClick={resume} autofocus>繼續</button>
          <button class="big" onClick={() => start(screen.game, screen.answer, null, false)}>重新開始</button>
          <button class="big" onClick={leave}>回首頁，保留進度</button>
          <label class="switch"><span>音效</span><input type="checkbox" checked={settings.sound} onChange={(e) => change({ sound: e.currentTarget.checked })} /></label>
        </Dialog>
      )}
      {dialog === 'records' && (
        <Dialog title="我的紀錄" onClose={() => setDialog(null)}>
          {games.some((g) => store.stats(g.meta.id).plays) ? (
            <table><thead><tr><th>遊戲</th><th>最佳</th><th>次數</th></tr></thead><tbody>
              {games.map((g) => ({ g, s: store.stats(g.meta.id) })).filter((x) => x.s.plays).sort((a, b) => b.s.last - a.s.last)
                .map(({ g, s }) => <tr key={g.meta.id}><td>{g.meta.title}</td><td><b>{fmt(s.best ?? 0)}</b> {g.meta.score.unit}</td><td>{s.plays}</td></tr>)}
            </tbody></table>
          ) : <p>玩完一局，成績就會出現在這裡。</p>}
          <button class="big" onClick={() => setDialog(null)} autofocus>關閉</button>
        </Dialog>
      )}
      {dialog === 'settings' && <SettingsDialog settings={settings} change={change} onClose={() => setDialog(null)} onClear={() => { store.clearRecords(); for (const g of games) if (g.meta.photo) photos.set(g.meta.id, null); refresh((n) => n + 1); }} />}
    </>
  );
}

function SettingsDialog({ settings, change, onClose, onClear }: { settings: Settings; change(p: Partial<Settings>): void; onClose(): void; onClear(): void }) {
  const [step, setStep] = useState<'idle' | 'ask' | 'done'>('idle');
  return (
    <Dialog title="設定" onClose={onClose}>
      <label class="switch"><span>音效</span><input type="checkbox" checked={settings.sound} onChange={(e) => change({ sound: e.currentTarget.checked })} /></label>
      <fieldset class="seg"><legend>外觀</legend>
        {(['auto', 'light', 'dark'] as const).map((t) => <label key={t}><input type="radio" name="theme" checked={settings.theme === t} onChange={() => change({ theme: t })} /><span>{{ auto: '跟隨系統', light: '淺色', dark: '深色' }[t]}</span></label>)}
      </fieldset>
      {step === 'idle' && <button class="big" onClick={() => setStep('ask')}>清除所有紀錄</button>}
      {step === 'ask' && <div class="ask"><p>最佳成績、進行中的局和你上傳的圖片都會刪除，無法復原。</p><button class="big red" onClick={() => { onClear(); setStep('done'); }}>確定清除</button><button class="big" onClick={() => setStep('idle')}>先不要</button></div>}
      {step === 'done' && <p role="status">紀錄已清除。</p>}
      <button class="big ink" onClick={onClose} autofocus>完成</button>
    </Dialog>
  );
}
