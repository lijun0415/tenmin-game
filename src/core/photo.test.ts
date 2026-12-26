import { expect, test } from 'vitest';
import { createPhotos } from './photo';

const JPG = 'data:image/jpeg;base64,AAAA';
const fake = (full = false) => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error('QuotaExceeded'); m.set(k, v); }, removeItem: (k: string) => void m.delete(k) }; };

test('存下的圖片重新開啟後還在，移除後就沒有', () => {
  const b = fake(); expect(createPhotos(b).set('hit', JPG)).toBe(true);
  const again = createPhotos(b); expect(again.get('hit')).toBe(JPG); expect(again.get('snake')).toBeNull();
  again.set('hit', null); expect(again.get('hit')).toBeNull(); expect(createPhotos(b).get('hit')).toBeNull();
});
test('空間不足時這次仍可使用，也不留下舊圖', () => {
  const b = fake(true); b.m.set('tenmin:photo:hit', 'data:image/png;base64,OLD'); const p = createPhotos(b);
  expect(p.set('hit', JPG)).toBe(false); expect(p.get('hit')).toBe(JPG); expect(createPhotos(b).get('hit')).toBeNull();
});
test('內容損壞或不是圖片時忽略', () => {
  for (const bad of ['x', 'data:text/html;base64,AAAA', 'javascript:alert(1)', 'data:image/svg+xml;base64,AAAA']) { const b = fake(); b.m.set('tenmin:photo:hit', bad); expect(createPhotos(b).get('hit')).toBeNull(); }
});
test('沒有儲存空間時不會壞掉', () => { const p = createPhotos(null); expect(p.get('hit')).toBeNull(); expect(p.set('hit', JPG)).toBe(false); expect(p.get('hit')).toBe(JPG); });
