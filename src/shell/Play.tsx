import { forwardRef } from 'preact/compat';
import { useEffect, useImperativeHandle, useRef, useState } from 'preact/hooks';
import type { Audio } from '../core/audio';
import type { Store } from '../core/storage';
import type { GameInstance, GameResult } from '../core/types';
import type { GameEntry } from '../games/registry';

export interface PlayHandle { pause(): void; resume(): void }
interface Props {
  game: GameEntry; answer: string; photo: string | null; state: unknown; audio: Audio; store: Store; reducedMotion: boolean; covered: boolean;
  onReady(): void; onPause(): void; onFinish(game: GameEntry, r: GameResult): void; onHome(): void;
}

export const Play = forwardRef<PlayHandle, Props>(function Play({ game, answer, photo, state, audio, store, reducedMotion, covered, onPause, onFinish, onHome }, ref) {
  const box = useRef<HTMLDivElement>(null), inst = useRef<GameInstance | null>(null), paused = useRef(false);
  const [failed, setFailed] = useState(false), [ready, setReady] = useState(false), [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let dead = false; const id = game.meta.id;
    (async () => {
      const mod = await game.load!(); if (dead) return;
      const g = await mod.default.mount(box.current!, {
        random: Math.random, answer, photo, reducedMotion, audio,
        load: () => state,
        save: (s, label) => { if (!dead) store.save(s === null ? null : { game: id, answer, label: label ?? '', state: s }); },
        finish: (r) => { if (!dead) onFinish(game, r); },
      });
      // 載入途中已離開：直接收掉，不留畫面與聲音
      if (dead) { g.destroy(); return; }
      inst.current = g; if (paused.current) g.pause();
      setReady(true); requestAnimationFrame(() => window.dispatchEvent(new Event('game-ready')));
    })().catch((e: unknown) => { console.error(e); if (!dead) { setFailed(true); window.dispatchEvent(new Event('game-ready')); } });
    return () => { dead = true; inst.current?.destroy(); inst.current = null; };
  }, [attempt]);
  useImperativeHandle(ref, () => ({
    pause() { paused.current = true; inst.current?.pause(); },
    resume() { paused.current = false; inst.current?.resume(); },
  }), []);

  return (
    <div class="play" style={{ background: game.meta.color }}>
      <div class="host" ref={box} />
      {ready && !failed && <div class="bar"><button class="pause" aria-label="暫停" inert={covered} onClick={onPause}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v18H5ZM14 3h5v18h-5Z" /></svg></button></div>}
      {failed && <div class="fail" role="alert"><h2>遊戲沒有載入成功</h2><p>請確認網路連線後再試一次。</p><button class="big red" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>重試</button><button class="big" onClick={onHome}>回首頁</button></div>}
    </div>
  );
});
