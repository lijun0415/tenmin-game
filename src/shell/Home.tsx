import type { Store } from '../core/storage';
import { games, type GameEntry } from '../games/registry';
import { fmt } from './format';

interface Props {
  store: Store; hidden: boolean;
  onOpen(game: GameEntry, from: DOMRect | null): void; onRecords(): void; onSettings(): void;
  resume: { game: GameEntry; label: string; go(): void } | null;
}

export function Home({ store, hidden, onOpen, onRecords, onSettings, resume }: Props) {
  return (
    <div class="home" inert={hidden}>
      <header><div>
        <h1>十分鐘遊戲中心</h1>
        <button class="icon" aria-label="我的紀錄" onClick={onRecords}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0ZM7 6H3v1a4 4 0 0 0 4 4M17 6h4v1a4 4 0 0 1-4 4M12 14v4M8 20h8" /></svg></button>
        <button class="icon" aria-label="設定" onClick={onSettings}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.600" /><circle cx="8" cy="17" r="2.600" /></svg></button>
      </div></header>
      <main>
        {games.map((g) => {
          const { best } = store.stats(g.meta.id), m = g.meta;
          return (
            <button key={m.id} class="card" disabled={!g.load} aria-label={`${m.title}，${m.minutes[0]} 到 ${m.minutes[1]} 分鐘${g.load ? '' : '，製作中'}`} onClick={(e) => onOpen(g, e.currentTarget.querySelector('.pog')!.getBoundingClientRect())}>
              <span class="pog" dangerouslySetInnerHTML={{ __html: g.cover }} />
              <strong>{m.minutes[0]}–{m.minutes[1]} 分鐘</strong>
              <span>{!g.load ? '製作中' : best === null ? '還沒玩過' : `最佳 ${fmt(best)} ${m.score.unit}`}</span>
            </button>
          );
        })}
      </main>
      {resume && (
        <aside><span class="pog" dangerouslySetInnerHTML={{ __html: resume.game.cover }} /><p><strong>{resume.game.meta.title}玩到一半</strong>{resume.label}</p><button onClick={resume.go}>繼續</button></aside>
      )}
    </div>
  );
}
