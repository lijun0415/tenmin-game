const WINDOW = 90, SLOW = 21, FLOOR = 1.25, STEP = 0.75;

/** 依實際每格時間調整繪圖解析度。frame() 回傳新的解析度，null 表示維持不變 */
export function createAdapter(full: number) {
  let now = full, last = full, sum = 0, n = 0, before = 0, done = full <= FLOOR;
  return {
    frame(ms: number): number | null {
      // 超過 100ms 是切換分頁或系統停頓，不是繪圖慢
      if (done || ms > 100) return null;
      sum += ms; if (++n < WINDOW) return null;
      const avg = sum / n; sum = n = 0;
      if (before && avg > before * 0.88) { done = true; now = last; return now; }
      if (avg <= SLOW || now <= FLOOR) { if (now < full) done = true; before = 0; return null; }
      before = avg; last = now; now = Math.max(FLOOR, now * STEP); return now;
    },
  };
}
