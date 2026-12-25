import { describe, expect, it } from 'vitest';
import { createStore, type Backend } from './storage';

function memory(initial: Record<string, string> = {}): Backend & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k] };
}
const KEY = 'tenmin';

describe('儲存', () => {
  it('越高越好：只在更高時更新最佳', () => {
    const s = createStore(memory());
    expect(s.record('hit', 100, 'higher')).toEqual({ previous: null, isBest: true });
    expect(s.record('hit', 80, 'higher')).toEqual({ previous: 100, isBest: false });
    expect(s.record('hit', 120, 'higher')).toEqual({ previous: 100, isBest: true });
    expect(s.stats('hit')).toMatchObject({ best: 120, plays: 3 });
  });
  it('越低越好：只在更低時更新最佳', () => {
    const s = createStore(memory());
    s.record('react', 300, 'lower');
    expect(s.record('react', 250, 'lower').isBest).toBe(true);
    expect(s.record('react', 260, 'lower').isBest).toBe(false);
    expect(s.stats('react').best).toBe(250);
  });
  it('重新開啟後紀錄還在', () => {
    const m = memory();
    createStore(m).record('hit', 5, 'higher');
    expect(createStore(m).stats('hit').best).toBe(5);
  });
  it.each(['{壞掉', 'null', '[]', '"x"', '{"v":99,"games":{}}', '{"v":1}', '{"v":1,"games":{"hit":{"best":"很多","plays":-3}},"settings":5}'])(
    '資料損壞或版本不符時回到預設：%s', (raw) => {
      const s = createStore(memory({ [KEY]: raw }));
      expect(s.stats('hit')).toEqual({ best: null, plays: 0, last: 0 });
      expect(s.settings()).toEqual({ sound: true, theme: 'auto' });
      expect(s.saved()).toBeNull();
      s.record('hit', 1, 'higher');
      expect(s.stats('hit').best).toBe(1);
    });
  it('瀏覽器禁止儲存時仍可使用', () => {
    const broken: Backend = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('full'); }, removeItem() { throw new Error('denied'); } };
    const s = createStore(broken);
    expect(() => s.record('hit', 10, 'higher')).not.toThrow();
    expect(s.stats('hit').best).toBe(10);
  });
  it('清除紀錄會清掉成績與進行中的局，保留設定', () => {
    const s = createStore(memory());
    s.record('hit', 10, 'higher');
    s.save({ game: 'hit', answer: '加班', label: '第 2 回合', state: { a: 1 } });
    s.setSettings({ sound: false });
    s.clearRecords();
    expect(s.stats('hit').plays).toBe(0);
    expect(s.saved()).toBeNull();
    expect(s.settings().sound).toBe(false);
  });
});
