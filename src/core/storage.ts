export interface Backend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export interface Stats { best: number | null; plays: number; last: number }
export interface Settings { sound: boolean; theme: 'auto' | 'light' | 'dark' }
export interface SavedGame { game: string; answer: string; label: string; state: unknown }
interface Data { v: 1; games: Record<string, Stats>; settings: Settings; saved: SavedGame | null }

const KEY = 'tenmin';
const VERSION = 1;
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const fresh = (): Data => ({ v: VERSION, games: {}, settings: { sound: true, theme: 'auto' }, saved: null });

/** 逐欄檢查，壞掉的欄位各自回到預設，不影響其他資料 */
function parse(raw: string | null): Data {
  const d = fresh();
  if (!raw) return d;
  let x: unknown;
  try { x = JSON.parse(raw); } catch { return d; }
  if (!isObj(x) || x.v !== VERSION) return d;
  if (isObj(x.games)) for (const [id, g] of Object.entries(x.games)) {
    if (isObj(g) && (g.best === null || num(g.best)) && num(g.plays) && g.plays >= 0) d.games[id] = { best: g.best, plays: g.plays, last: num(g.last) ? g.last : 0 };
  }
  if (isObj(x.settings)) {
    if (typeof x.settings.sound === 'boolean') d.settings.sound = x.settings.sound;
    if (x.settings.theme === 'light' || x.settings.theme === 'dark') d.settings.theme = x.settings.theme;
  }
  const s = x.saved;
  if (isObj(s) && typeof s.game === 'string' && typeof s.answer === 'string' && typeof s.label === 'string') d.saved = { game: s.game, answer: s.answer, label: s.label, state: s.state };
  return d;
}

export function createStore(backend: Backend | null) {
  let data: Data;
  try { data = parse(backend?.getItem(KEY) ?? null); } catch { data = fresh(); }
  const write = () => { try { backend?.setItem(KEY, JSON.stringify(data)); } catch { /* 無痕模式或空間不足：只留在記憶體 */ } };
  return {
    stats: (id: string): Stats => data.games[id] ?? { best: null, plays: 0, last: 0 },
    record(id: string, score: number, better: 'higher' | 'lower') {
      const g = data.games[id] ?? { best: null, plays: 0, last: 0 };
      const previous = g.best;
      const isBest = previous === null || (better === 'higher' ? score > previous : score < previous);
      data.games[id] = { best: isBest ? score : previous, plays: g.plays + 1, last: Date.now() };
      write();
      return { previous, isBest };
    },
    settings: (): Settings => ({ ...data.settings }),
    setSettings(patch: Partial<Settings>) { data.settings = { ...data.settings, ...patch }; write(); },
    saved: () => data.saved,
    save(s: SavedGame | null) { data.saved = s; write(); },
    clearRecords() { data.games = {}; data.saved = null; write(); },
  };
}
export type Store = ReturnType<typeof createStore>;

function browserBackend(): Backend | null {
  try { return window.localStorage; } catch { return null; }
}
export const openStore = () => createStore(browserBackend());
export { browserBackend };
