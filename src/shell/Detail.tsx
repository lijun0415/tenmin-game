import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Photos } from '../core/photo';
import type { Stats } from '../core/storage';
import type { GameEntry } from '../games/registry';
import { Crop, readPicture, type Picture } from './Crop';
import { fmt } from './format';
import { TEETH } from './teeth';

interface Props { game: GameEntry; from: DOMRect | null; stats: Stats; photos: Photos; leaving: boolean; onBack(): void; onStart(answer: string): void; onGone(): void }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 點卡片後，紙牌從原位飛到中央並翻面；開始時再甩出畫面，露出底下已備妥的遊戲 */
export function Detail({ game, from, stats, photos, leaving, onBack, onStart, onGone }: Props) {
  const root = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), bg = useRef<HTMLDivElement>(null), ui = useRef<HTMLDivElement>(null);
  const m = game.meta;
  const [answer, setAnswer] = useState(m.ask ? m.ask.suggestions[0]! : '');
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(m.photo ? photos.get(m.id) : null), [picture, setPicture] = useState<Picture | null>(null), [note, setNote] = useState('');
  const pick = async (input: HTMLInputElement) => {
    const file = input.files?.[0]; input.value = ''; if (!file) return; setNote('');
    try { setPicture(await readPicture(file)); } catch { setNote('這張圖讀不出來，換一張 JPG 或 PNG 試試。'); }
  };
  const wear = (data: string | null) => { const kept = photos.set(m.id, data); setPhoto(data); setPicture(null); setNote(data && !kept ? '這台裝置存不下圖片，關掉網頁後要重新上傳。' : ''); };

  useLayoutEffect(() => {
    const c = card.current!, to = c.getBoundingClientRect();
    if (!from || calm()) { root.current!.animate([{ opacity: 0 }, { opacity: 1 }], 160); return; }
    const dx = from.x + from.width / 2 - to.x - to.width / 2, dy = from.y + from.width / 2 - to.y - to.width / 2, k = from.width / to.width;
    c.animate([
      { transform: `translate(${dx}px,${dy}px) scale(${k}) rotateY(-180deg) rotateZ(0deg)`, easing: 'cubic-bezier(.3,0,.3,1)' },
      { transform: `translate(${dx * 0.4}px,${dy * 0.4 - 40}px) scale(${(k + 1.12) / 2 + 0.12}) rotateY(-80deg) rotateZ(-7deg)`, offset: 0.5, easing: 'cubic-bezier(.2,.6,.3,1)' },
      { transform: 'translate(0,0) scale(1.03) rotateY(8deg) rotateZ(2deg)', offset: 0.82, easing: 'ease-out' },
      { transform: 'none' },
    ], { duration: 560 });
    const x = from.x + from.width / 2, y = from.y + from.width / 2, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    bg.current!.animate([{ clipPath: `circle(${from.width * 0.42}px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: 440, easing: 'cubic-bezier(.4,0,.2,1)' });
    ui.current!.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 260, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
  }, []);
  // 看玩法的同時先在背景下載遊戲
  useEffect(() => { void game.load?.().catch(() => 0); }, [game]);

  useEffect(() => {
    if (!leaving) return;
    let gone = false; const end = () => { if (!gone) { gone = true; onGone(); } };
    const go = () => {
      if (calm()) { root.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.then(end, end); return; }
      card.current?.animate([{ transform: 'none' }, { transform: 'translateY(26px) scale(.94)', offset: 0.24, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: `translateY(-${innerHeight}px) scale(.8) rotateZ(38deg) rotateY(-220deg)` }], { duration: 460, fill: 'forwards' });
      ui.current?.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(50px)' }], { duration: 170, fill: 'forwards' });
      bg.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 170, fill: 'both' });
      setTimeout(end, 470);
    };
    window.addEventListener('game-ready', go, { once: true });
    return () => window.removeEventListener('game-ready', go);
  }, [leaving]);

  return (
    <div class="detail" ref={root} role="dialog" aria-label={m.title} style={{ '--field': m.color }}>
      <div class="field" ref={bg} />
      <div class="col">
        <button class="back" onClick={onBack}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>全部遊戲</button>
        <div class="stagebox"><div class="flip" ref={card}>
          <div class="face front" dangerouslySetInnerHTML={{ __html: game.cover }} />
          <div class="face rear">
            <svg viewBox="0 0 200 208" aria-hidden="true"><path d={TEETH} fill="#8F7448" transform="translate(0 8)" /><path d={TEETH} fill="#C9AE7C" transform="translate(0 4)" /><path d={TEETH} fill="#FFFDF6" /><circle cx="100" cy="100" r="88" fill="none" stroke="#1667A8" stroke-width="1.600" /><circle cx="100" cy="100" r="85.400" fill="none" stroke="#1667A8" stroke-width=".7" /></svg>
            <div class="copy">
              <h2>{m.title}</h2><p class="how">{m.howToPlay}</p>
              <p class="ctl"><span>手機：{m.controls.touch}</span><span>鍵盤：{m.controls.keyboard}</span></p>
              <dl><div><dd>{stats.best === null ? '–' : fmt(stats.best)}</dd><dt>最佳{m.score.unit === '分' ? '分數' : '成績'}</dt></div><div><dd>{stats.plays}</dd><dt>玩過次數</dt></div></dl>
            </div>
          </div>
        </div></div>
        <div class="form" ref={ui}>
          {m.photo && <div class="who">
            <span class="thumb">{photo ? <img src={photo} alt="你上傳的圖片" /> : <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="17" cy="21" r="2.600" /><circle cx="31" cy="21" r="2.600" /><path d="M16 31c5 4 11 3.500 16-1" /></svg>}</span>
            <div><strong>{m.photo.label}</strong><p role="status">{note || (photo ? '' : m.photo.hint)}</p>{photo && <button type="button" class="undo" onClick={() => wear(null)}>用原本的</button>}</div>
            <label class="pickfile"><input type="file" accept="image/*" onChange={(e) => void pick(e.currentTarget)} /><span>{photo ? '換一張' : '上傳圖片'}</span></label>
          </div>}
          {m.ask && <>
            <label for="answer">{m.ask.label}</label>
            <div class="chips">{m.ask.suggestions.map((s) => <button key={s} type="button" aria-pressed={answer === s} onClick={() => setAnswer(s)}>{s}</button>)}</div>
            <input id="answer" type="text" value={answer} autocomplete="off" enterkeyhint="done" placeholder="自己寫" onInput={(e) => setAnswer(Array.from(e.currentTarget.value).slice(0, 12).join(''))} onBlur={() => setAnswer((a) => Array.from(a.trim()).slice(0, m.ask!.maxLength).join(''))} />
            <p>{m.ask.hint}</p>
          </>}
          <button class="big red start" disabled={busy} onClick={() => { setBusy(true); onStart(Array.from(answer.trim()).slice(0, m.ask?.maxLength ?? 0).join('')); }}>{busy ? '準備中' : m.startLabel}</button>
        </div>
      </div>
      {picture && <Crop picture={picture} onDone={wear} onCancel={() => setPicture(null)} />}
    </div>
  );
}
