import { describe, expect, it } from 'vitest';
import { seeded } from '../../core/rng';
import { FEVER_SECONDS, ROUND_SECONDS, laneTarget, manLane, multiplier, newGame, restore, step, tap, type HitEvent, type HitState } from './rules';

const rnd = () => 0.5;
const playing = (patch: Partial<HitState> = {}): HitState => ({ ...newGame(), phase: 'play', phaseLeft: ROUND_SECONDS, ...patch });
const settled = { from: 1, lane: 1, hop: 1, hopTime: 0.4, dwell: 5, taken: 0, taunt: 0 } as HitState['man'];
/** 以固定步長推進，回傳過程中所有事件 */
function run(s: HitState, seconds: number, r = rnd, dt = 1 / 60): { state: HitState; events: HitEvent[] } {
  const events: HitEvent[] = [];
  for (let t = 0; t < seconds; t += dt) { const o = step(s, dt, r); s = o.state; events.push(...o.events); }
  return { state: s, events };
}

describe('拍擊計分', () => {
  it('拍中得 10 分並累積連拍', () => {
    const o = tap(playing({ man: settled }), 'man', rnd);
    expect(o.state).toMatchObject({ score: 10, combo: 1, hits: 1 });
    expect(o.events[0]).toMatchObject({ type: 'hit', points: 10, crit: false, air: false });
  });
  it('每 10 連拍加 0.5 倍，最高 3 倍', () => {
    expect([0, 9, 10, 20, 39, 40, 200].map(multiplier)).toEqual([1, 1, 1.5, 2, 2.5, 3, 3]);
  });
  it('做鬼臉時 2 倍、半空中 1.5 倍、火力全開再 2 倍', () => {
    expect(tap(playing({ man: { ...settled, taunt: 0.5 } }), 'man', rnd).state.score).toBe(20);
    expect(tap(playing({ man: { ...settled, hop: 0.5 } }), 'man', rnd).state.score).toBe(15);
    expect(tap(playing({ man: settled, fever: 3 }), 'man', rnd).state.score).toBe(20);
  });
  it('揮空中斷連拍，但火力全開時不會', () => {
    expect(tap(playing({ combo: 12 }), 'none', rnd).state).toMatchObject({ combo: 0, misses: 1 });
    expect(tap(playing({ combo: 12, fever: 2 }), 'none', rnd).state.combo).toBe(12);
  });
  it('1.6 秒沒拍中，連拍中斷', () => {
    let s = tap(playing({ man: settled, combo: 5 }), 'man', rnd).state;
    s = run(s, 1.5).state; expect(s.combo).toBe(6);
    s = run(s, 0.2).state; expect(s.combo).toBe(0);
  });
  it('同一瞬間的重複觸發只算一下，也不算揮空', () => {
    const a = tap(playing({ man: settled }), 'man', rnd).state;
    const b = tap(a, 'none', rnd);
    expect(b.state).toEqual(a); expect(b.events).toEqual([]);
  });
  it('不修改傳入的狀態', () => {
    const s = playing({ man: settled }); const copy = structuredClone(s);
    tap(s, 'man', rnd); step(s, 0.1, rnd);
    expect(s).toEqual(copy);
  });
});

describe('小人的行動', () => {
  it('停留時間到了就換位置，落地後才開始計算下一次', () => {
    const { events } = run(playing({ man: { ...settled, dwell: 0.1 } }), 0.2);
    expect(events.some((e) => e.type === 'hop')).toBe(true);
  });
  it('連續挨打後會提早逃走', () => {
    let s = playing({ man: { ...settled, dwell: 99 } }); let hopped = false;
    for (let i = 0; i < 12 && !hopped; i++) { const t = tap(s, 'man', rnd); s = t.state; const o = run(s, 0.1); s = o.state; hopped = o.events.some((e) => e.type === 'hop'); }
    expect(hopped).toBe(true);
  });
  it('跳到一半時，鍵盤以接近的那一側判定', () => {
    expect(manLane({ ...settled, from: 0, lane: 2, hop: 0.2 })).toBe(0);
    expect(manLane({ ...settled, from: 0, lane: 2, hop: 0.8 })).toBe(2);
  });
  it('鍵盤對準小人、貴人或空位', () => {
    const s = playing({ man: settled, noble: { lane: 2, left: 1 } });
    expect([0, 1, 2].map((l) => laneTarget(s, l as 0 | 1 | 2))).toEqual(['none', 'man', 'noble']);
  });
  it('永遠不會跳到貴人的位置', () => {
    const r = seeded(7); let s = playing({ round: 3, phaseLeft: 60 }); let seen = 0;
    for (let i = 0; i < 60 * 55; i++) { s = step(s, 1 / 60, r).state; if (s.noble) { seen++; expect(s.man.lane).not.toBe(s.noble.lane); } }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('貴人', () => {
  it('拍到扣 200 分且連拍歸零，分數不會變負', () => {
    const o = tap(playing({ score: 500, combo: 20, noble: { lane: 0, left: 1 } }), 'noble', rnd);
    expect(o.state).toMatchObject({ score: 300, combo: 0, noble: null });
    expect(tap(playing({ score: 50, noble: { lane: 0, left: 1 } }), 'noble', rnd).state.score).toBe(0);
  });
  it('忍住不拍加 150 分', () => {
    const { state, events } = run(playing({ man: { ...settled, dwell: 99 }, noble: { lane: 0, left: 0.1 } }), 0.2);
    expect(state.score).toBe(150); expect(events.some((e) => e.type === 'nobleThanks')).toBe(true);
  });
  it('第 1 回合不出現，第 2 回合會出現', () => {
    const a = run(playing({ round: 1 }), 50, seeded(1)), b = run(playing({ round: 2 }), 50, seeded(1));
    expect(a.events.some((e) => e.type === 'nobleIn')).toBe(false);
    expect(b.events.some((e) => e.type === 'nobleIn')).toBe(true);
  });
});

describe('火力', () => {
  it('集滿後進入火力全開，時間到就結束', () => {
    const o = tap(playing({ man: settled, charge: 0.99 }), 'man', rnd);
    expect(o.state.fever).toBe(FEVER_SECONDS); expect(o.state.charge).toBe(0);
    expect(o.events.some((e) => e.type === 'feverOn')).toBe(true);
    const r = run({ ...o.state, man: { ...settled, dwell: 99 } }, FEVER_SECONDS + 0.1);
    expect(r.state.fever).toBe(0); expect(r.events.some((e) => e.type === 'feverOff')).toBe(true);
  });
});

describe('整局流程', () => {
  it('三回合後進入最後一擊並結束，全長 3 到 5 分鐘', () => {
    const r = seeded(3); let s = newGame(), t = 0; const phases: string[] = [];
    while (s.phase !== 'done' && t < 600) { const o = step(s, 1 / 60, r); s = o.state; t += 1 / 60; for (const e of o.events) if (e.type === 'phase') phases.push(`${e.phase}${s.round}`); }
    expect(phases).toEqual(['play1', 'break1', 'intro2', 'play2', 'break2', 'intro3', 'play3', 'finisher3', 'slam3', 'done3']);
    expect(t).toBeGreaterThan(180); expect(t).toBeLessThan(300);
  });
  it('60Hz、120Hz 與掉格時，時間進度一致', () => {
    const at = (dt: number) => run(newGame(), 20, () => 0.5, dt).state.phaseLeft;
    expect(at(1 / 120)).toBeCloseTo(at(1 / 60), 1); expect(at(1 / 20)).toBeCloseTo(at(1 / 60), 1);
  });
  it('回合分數與最後一擊相加等於總分', () => {
    const r = seeded(9); let s = newGame();
    for (let i = 0; i < 60 * 400 && s.phase !== 'done'; i++) { s = step(s, 1 / 60, r).state; if (i % 13 === 0) s = tap(s, i % 91 === 0 ? 'none' : s.noble && i % 3 === 0 ? 'noble' : 'man', r).state; }
    expect(s.phase).toBe('done'); expect(s.score).toBeGreaterThan(5000);
    expect(s.rounds[0] + s.rounds[1] + s.rounds[2] + s.bonus).toBe(s.score);
  });
  it('最後一擊依蓄力給 500 到 2,000 分', () => {
    const end = (power: number) => run({ ...newGame(), round: 3, phase: 'finisher', phaseLeft: 0.01, power }, 0.05).state.bonus;
    expect(end(0)).toBe(500); expect(end(1)).toBe(2000);
  });
  it('回合之間拍打不計分也不算揮空', () => {
    const o = tap({ ...newGame(), phase: 'break', phaseLeft: 1 }, 'none', rnd);
    expect(o.state.misses).toBe(0); expect(o.state.score).toBe(0);
  });
});

describe('存檔', () => {
  it('存檔後可原樣還原', () => {
    const s = run(newGame(), 30, seeded(2)).state;
    expect(restore(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it.each([null, undefined, 5, 'x', [], {}, { ...newGame(), phase: 'nope' }, { ...newGame(), round: 9 }, { ...newGame(), score: null }, { ...newGame(), man: null }, { ...newGame(), man: { lane: 7 } }, { ...newGame(), rounds: [1] }, { ...newGame(), noble: { lane: 'a' } }, { ...newGame(), phase: 'done' }])(
    '不合格的存檔一律拒絕 %#', (x) => { expect(restore(x)).toBeNull(); });
});
