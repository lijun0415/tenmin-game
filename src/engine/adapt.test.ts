import { expect, test } from 'vitest';
import { createAdapter } from './adapt';

/** 以固定的每格毫秒數跑 n 格，回傳期間所有解析度變更 */
const run = (a: ReturnType<typeof createAdapter>, n: number, ms: () => number) => { const out: number[] = []; for (let i = 0; i < n; i++) { const r = a.frame(ms()); if (r !== null) out.push(r); } return out; };

test('60fps 不調整', () => { expect(run(createAdapter(2.5), 1200, () => 16.7)).toEqual([]); });
test('120fps 不調整', () => { expect(run(createAdapter(2.5), 2400, () => 8.3)).toEqual([]); });
test('跑不動就降一階，順了就停在那一階', () => {
  let res = 2.5; const a = createAdapter(2.5);
  const seen: number[] = [];
  for (let i = 0; i < 1200; i++) { const r = a.frame(res > 2 ? 30 : 16.7); if (r !== null) { res = r; seen.push(r); } }
  expect(seen).toHaveLength(1); expect(res).toBeCloseTo(1.875);
});
test('持續跑不動會一路降，但不低於 1.25', () => {
  let res = 2.5; const a = createAdapter(2.5); const seen: number[] = [];
  for (let i = 0; i < 2000; i++) { const r = a.frame(12 * res ** 1.2); if (r !== null) { res = r; seen.push(r); } }
  expect(Math.min(...seen)).toBeGreaterThanOrEqual(1.25); expect(res).toBeLessThan(2.5);
});
test('省電模式鎖 30fps：降了沒幫助就還原，之後不再嘗試', () => {
  const seen = run(createAdapter(2.5), 3000, () => 33.3);
  expect(seen).toHaveLength(2); expect(seen.at(-1)).toBe(2.5);
});
test('切回分頁的一次長停頓不算', () => { let i = 0; expect(run(createAdapter(2.5), 600, () => (i++ % 100 === 5 ? 900 : 16.7))).toEqual([]); });
test('本來就是低解析度時不動', () => { expect(run(createAdapter(1), 1200, () => 40)).toEqual([]); });
