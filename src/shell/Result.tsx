import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameResult } from '../core/types';
import type { GameEntry } from '../games/registry';
import { fmt } from './format';

export interface Outcome { result: GameResult; previous: number | null; isBest: boolean; plays: number }

export function Result({ game, outcome, onAgain, onOther }: { game: GameEntry; outcome: Outcome; onAgain(): void; onOther(): void }) {
  const { result, previous, isBest, plays } = outcome, { unit } = game.meta.score, target = result.score;
  const [shown, setShown] = useState(0), again = useRef<HTMLButtonElement>(null);
  const max = Math.max(1, ...(result.parts ?? []).map((p) => p.value));
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(target); return; }
    let raf = 0; const t0 = performance.now() + 380;
    const f = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 850)); setShown(Math.round(target * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [target]);
  // 玩家可能還在連點，稍等再把焦點與點擊交給按鈕
  const [armed, setArmed] = useState(false);
  useEffect(() => { const t = setTimeout(() => { setArmed(true); again.current?.focus({ preventScroll: true }); }, 700); return () => clearTimeout(t); }, []);

  return (
    <section class="result" aria-label="結算" inert={!armed}>
      <div class="top">
        <p>{result.headline}</p>
        <h2 aria-label={`${fmt(target)} ${unit}`}>{fmt(shown)}<small>{unit}</small></h2>
      </div>
      <div class="mid">
        <div class="best">
          {isBest && <svg class="stamp" viewBox="0 0 200 200" role="img" aria-label="新紀錄"><path d="M100 4l19 12 22-7 13 18 23 1 5 22 20 11-3 22 14 18-11 20 6 22-19 13-2 23-23 4-12 20-22-5-19 14-18-14-22 5-12-20-23-4-2-23-19-13 6-22L-1 101l14-18-3-22 20-11 5-22 23-1L71 9l22 7Z" /><circle cx="101" cy="102" r="72" /><text x="101" y="122" text-anchor="middle">新紀錄</text></svg>}
          <div><strong>個人最佳 {fmt(isBest ? target : previous!)} {unit}</strong>
            <span>{previous === null ? '第一筆紀錄' : isBest ? `比上次紀錄多 ${fmt(Math.abs(target - previous))} ${unit}` : `還差 ${fmt(Math.abs(previous - target))} ${unit}`}</span></div>
        </div>
        {result.parts && <ul>{result.parts.map((p, i) => <li key={p.label}><span>{p.label}</span><i><b class={p.value === max ? 'top1' : ''} style={{ width: `${(p.value / max) * 100}%`, animationDelay: `${420 + i * 110}ms` }} /></i><em>{fmt(p.value)}</em></li>)}</ul>}
        <p class="notes">{[...(result.notes ?? []), `玩過 ${plays} 次`].map((n) => <span key={n}>{n}</span>)}</p>
      </div>
      <div class="acts"><button class="big red" ref={again} onClick={onAgain}>再玩一次</button><button class="big" onClick={onOther}>換一款</button></div>
    </section>
  );
}
