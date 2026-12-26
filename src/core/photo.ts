import type { Backend } from './storage';

/** 玩家替遊戲角色換上的圖片。只存在這台裝置，與紀錄分開放，存不下也不影響紀錄 */
const PREFIX = 'tenmin:photo:';
const ok = (x: string | null | undefined): x is string => !!x && /^data:image\/(jpeg|png|webp);base64,/.test(x);

export function createPhotos(backend: Backend | null) {
  const memory = new Map<string, string | null>();
  return {
    get(id: string): string | null {
      if (memory.has(id)) return memory.get(id)!;
      let v: string | null = null; try { v = backend?.getItem(PREFIX + id) ?? null; } catch { /* 讀不到就當沒有 */ }
      return ok(v) ? v : null;
    },
    /** 回傳是否真的存進裝置；沒存成時這次開著網頁仍可使用 */
    set(id: string, data: string | null): boolean {
      memory.set(id, data);
      try { if (!backend) return false; if (data === null) backend.removeItem(PREFIX + id); else backend.setItem(PREFIX + id, data); return true; }
      catch { try { backend?.removeItem(PREFIX + id); } catch { /* 忽略 */ } return false; }
    },
  };
}
export type Photos = ReturnType<typeof createPhotos>;
