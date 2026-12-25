/**
 * 打小人的規則。純函式：輸入狀態，回傳新狀態與發生的事件，不碰畫面與聲音。
 * 時間單位一律為秒。
 */
export type Lane = 0 | 1 | 2;
export type Phase = 'intro' | 'play' | 'break' | 'finisher' | 'slam' | 'done';
export type Target = 'man' | 'noble' | 'none';

export const ROUNDS = 3;
export const ROUND_SECONDS = 60;
export const FEVER_SECONDS = 7;
export const COMBO_SECONDS = 1.6;
export const PHASE_SECONDS: Record<Exclude<Phase, 'done'>, number> = { intro: 1.7, play: ROUND_SECONDS, break: 2.4, finisher: 4, slam: 3.4 };
/** 兩下之間的最短間隔，避免手掌誤觸或同時多指被重複計算 */
const COOLDOWN = 0.055;
const NOBLE_STAY = 1.9;

/** 各回合節奏：停留秒數範圍、跳躍秒數、連挨幾下會逃、做鬼臉機率 */
const PACE = [
  { dwell: [1.5, 2.2], hop: 0.44, flee: 9, taunt: 0.42 },
  { dwell: [1.1, 1.7], hop: 0.38, flee: 7, taunt: 0.4 },
  { dwell: [0.8, 1.35], hop: 0.33, flee: 6, taunt: 0.36 },
] as const;

export interface HitState {
  phase: Phase;
  phaseLeft: number;
  round: number;
  score: number;
  rounds: [number, number, number];
  bonus: number;
  combo: number;
  bestCombo: number;
  comboLeft: number;
  hits: number;
  misses: number;
  /** 火力 0 到 1 */
  charge: number;
  /** 火力全開剩餘秒數 */
  fever: number;
  /** 最後一擊蓄力 0 到 1 */
  power: number;
  cool: number;
  /** hop 0 到 1，1 表示已落地；taunt 為鬼臉剩餘秒數 */
  man: { from: Lane; lane: Lane; hop: number; hopTime: number; dwell: number; taken: number; taunt: number };
  noble: { lane: Lane; left: number } | null;
  nobleIn: number;
}

export type HitEvent =
  | { type: 'phase'; phase: Phase; round: number }
  | { type: 'hit'; points: number; combo: number; crit: boolean; air: boolean; fever: boolean }
  | { type: 'miss' }
  | { type: 'comboBreak'; combo: number }
  | { type: 'hop'; from: Lane; to: Lane; time: number }
  | { type: 'land' }
  | { type: 'taunt' }
  | { type: 'nobleIn'; lane: Lane }
  | { type: 'nobleHit'; points: number }
  | { type: 'nobleThanks'; points: number }
  | { type: 'feverOn' }
  | { type: 'feverOff' }
  | { type: 'power'; power: number };

export interface Outcome { state: HitState; events: HitEvent[] }
type Rnd = () => number;

export function newGame(): HitState {
  return {
    phase: 'intro', phaseLeft: PHASE_SECONDS.intro, round: 1, score: 0, rounds: [0, 0, 0], bonus: 0,
    combo: 0, bestCombo: 0, comboLeft: 0, hits: 0, misses: 0, charge: 0, fever: 0, power: 0, cool: 0,
    man: { from: 1, lane: 1, hop: 1, hopTime: PACE[0].hop, dwell: 1.4, taken: 0, taunt: 0 },
    noble: null, nobleIn: 6,
  };
}

export const multiplier = (combo: number): number => 1 + Math.min(4, Math.floor(combo / 10)) * 0.5;
export const manLane = (m: HitState['man']): Lane => (m.hop < 0.5 ? m.from : m.lane);
export function laneTarget(s: HitState, lane: Lane): Target {
  if (s.noble?.lane === lane) return 'noble';
  return manLane(s.man) === lane ? 'man' : 'none';
}

const clone = (s: HitState): HitState => ({ ...s, rounds: [...s.rounds], man: { ...s.man }, noble: s.noble && { ...s.noble } });
const pace = (s: HitState) => PACE[s.round - 1]!;

function addScore(s: HitState, points: number): number {
  const before = s.score;
  s.score = Math.max(0, s.score + points);
  s.rounds[s.round - 1]! += s.score - before;
  return s.score - before;
}
function breakCombo(s: HitState, ev: HitEvent[]) {
  if (s.combo >= 5) ev.push({ type: 'comboBreak', combo: s.combo });
  s.combo = 0; s.comboLeft = 0;
}

export function tap(prev: HitState, target: Target, _rnd: Rnd): Outcome {
  if (prev.cool > 0) return { state: prev, events: [] };
  const s = clone(prev), ev: HitEvent[] = [];
  if (s.phase === 'finisher') {
    s.power = Math.min(1, s.power + 1 / 22); s.cool = COOLDOWN;
    return { state: s, events: [{ type: 'power', power: s.power }] };
  }
  if (s.phase !== 'play') return { state: prev, events: [] };
  s.cool = COOLDOWN;
  if (target === 'man') {
    const crit = s.man.taunt > 0, air = s.man.hop < 1, fever = s.fever > 0;
    const points = Math.round(10 * multiplier(s.combo) * (crit ? 2 : 1) * (air ? 1.5 : 1) * (fever ? 2 : 1));
    addScore(s, points);
    s.combo++; s.hits++; s.man.taken++; s.man.taunt = 0;
    s.bestCombo = Math.max(s.bestCombo, s.combo); s.comboLeft = COMBO_SECONDS;
    ev.push({ type: 'hit', points, combo: s.combo, crit, air, fever });
    if (!fever) {
      s.charge += crit ? 2 / 34 : 1 / 34;
      if (s.charge >= 1) { s.charge = 0; s.fever = FEVER_SECONDS; ev.push({ type: 'feverOn' }); }
    }
  } else if (target === 'noble' && s.noble) {
    breakCombo(s, ev);
    s.charge = 0; s.noble = null; s.nobleIn = 7;
    ev.push({ type: 'nobleHit', points: addScore(s, -200) });
  } else {
    s.misses++; ev.push({ type: 'miss' });
    if (s.fever <= 0) { breakCombo(s, ev); s.charge = Math.max(0, s.charge - 0.1); }
  }
  return { state: s, events: ev };
}

function enter(s: HitState, phase: Phase, ev: HitEvent[]) {
  s.phase = phase;
  s.phaseLeft = phase === 'done' ? 0 : s.phaseLeft + PHASE_SECONDS[phase];
  ev.push({ type: 'phase', phase, round: s.round });
}

function nextPhase(s: HitState, ev: HitEvent[]) {
  switch (s.phase) {
    case 'intro': s.man.dwell = 0.9; return enter(s, 'play', ev);
    case 'play':
      s.noble = null; s.comboLeft = 0; s.man.taunt = 0;
      if (s.fever > 0) { s.fever = 0; ev.push({ type: 'feverOff' }); }
      if (s.round < ROUNDS) return enter(s, 'break', ev);
      s.man = { ...s.man, from: s.man.lane, lane: 1, hop: s.man.lane === 1 ? 1 : 0, taken: 0 };
      return enter(s, 'finisher', ev);
    case 'break':
      s.round++; s.combo = 0; s.nobleIn = 3.5;
      s.man = { ...s.man, from: s.man.lane, lane: 1, hop: s.man.lane === 1 ? 1 : 0, hopTime: pace(s).hop, taken: 0 };
      return enter(s, 'intro', ev);
    case 'finisher': s.bonus = Math.round(500 + 1500 * s.power); s.score += s.bonus; return enter(s, 'slam', ev);
    case 'slam': return enter(s, 'done', ev);
  }
}

function moveMan(s: HitState, dt: number, rnd: Rnd, ev: HitEvent[]) {
  const m = s.man, p = pace(s);
  if (m.hop < 1) {
    m.hop = Math.min(1, m.hop + dt / m.hopTime);
    if (m.hop >= 1) {
      m.from = m.lane; m.taken = 0; ev.push({ type: 'land' });
      m.dwell = p.dwell[0] + rnd() * (p.dwell[1] - p.dwell[0]);
      if (s.phase === 'play' && rnd() < p.taunt) { m.taunt = 0.95; m.dwell = Math.max(m.dwell, 1.15); ev.push({ type: 'taunt' }); }
    }
    return;
  }
  if (s.phase !== 'play') return;
  m.taunt = Math.max(0, m.taunt - dt);
  m.dwell -= dt;
  if (m.dwell > 0 && m.taken < p.flee) return;
  const open = ([0, 1, 2] as Lane[]).filter((l) => l !== m.lane && l !== s.noble?.lane);
  const to = open[Math.min(open.length - 1, Math.floor(rnd() * open.length))]!;
  m.from = m.lane; m.lane = to; m.hop = 0; m.taunt = 0;
  m.hopTime = p.hop * (Math.abs(to - m.from) === 2 ? 1.25 : 1);
  ev.push({ type: 'hop', from: m.from, to, time: m.hopTime });
}

function moveNoble(s: HitState, dt: number, rnd: Rnd, ev: HitEvent[]) {
  if (s.noble) {
    s.noble.left -= dt;
    if (s.noble.left <= 0) { s.noble = null; s.nobleIn = 6 + rnd() * 4; ev.push({ type: 'nobleThanks', points: addScore(s, 150) }); }
    return;
  }
  if (s.round < 2) return;
  s.nobleIn -= dt;
  if (s.nobleIn > 0 || s.phaseLeft < NOBLE_STAY + 0.5 || s.man.hop < 1) return;
  const open = ([0, 1, 2] as Lane[]).filter((l) => l !== s.man.lane);
  const lane = open[Math.min(1, Math.floor(rnd() * 2))]!;
  s.noble = { lane, left: NOBLE_STAY };
  ev.push({ type: 'nobleIn', lane });
}

export function step(prev: HitState, dt: number, rnd: Rnd): Outcome {
  if (prev.phase === 'done' || dt <= 0) return { state: prev, events: [] };
  const s = clone(prev), ev: HitEvent[] = [];
  s.cool = Math.max(0, s.cool - dt);
  if (s.phase === 'play') {
    if (s.combo > 0 && (s.comboLeft -= dt) <= 0) breakCombo(s, ev);
    if (s.fever > 0 && (s.fever -= dt) <= 0) { s.fever = 0; ev.push({ type: 'feverOff' }); }
    moveNoble(s, dt, rnd, ev);
  }
  moveMan(s, dt, rnd, ev);
  s.phaseLeft -= dt;
  if (s.phaseLeft <= 0) nextPhase(s, ev);
  return { state: s, events: ev };
}

/** 檢查存檔格式；任何一欄不對就放棄，避免壞資料讓遊戲卡死 */
export function restore(x: unknown): HitState | null {
  const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
  const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const lane = (v: unknown): v is Lane => v === 0 || v === 1 || v === 2;
  if (!obj(x)) return null;
  const base = newGame() as unknown as Record<string, unknown>;
  for (const k of Object.keys(base)) if (typeof base[k] === 'number' && !num(x[k])) return null;
  if (typeof x.phase !== 'string' || !(x.phase in PHASE_SECONDS)) return null;
  if (x.round !== 1 && x.round !== 2 && x.round !== 3) return null;
  if (!Array.isArray(x.rounds) || x.rounds.length !== 3 || !x.rounds.every(num)) return null;
  const m = x.man, n = x.noble;
  if (!obj(m) || !lane(m.from) || !lane(m.lane) || ![m.hop, m.hopTime, m.dwell, m.taken, m.taunt].every(num) || (m.hopTime as number) <= 0) return null;
  if (n !== null && (!obj(n) || !lane(n.lane) || !num(n.left))) return null;
  return structuredClone(x) as unknown as HitState;
}
