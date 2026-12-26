import { useEffect, useRef, useState } from 'preact/hooks';
import { Dialog } from './Dialog';

const VIEW = 280, OUT = 360, MAX = 1400;
export type Picture = HTMLCanvasElement;

/** 讀取使用者選的檔案；會依照片方向轉正並縮到合理大小 */
export async function readPicture(file: File): Promise<Picture> {
  let src: ImageBitmap | HTMLImageElement, done = () => { /* 無 */ };
  try { const b = await createImageBitmap(file); src = b; done = () => b.close(); }
  catch {
    const url = URL.createObjectURL(file), img = new Image(); done = () => URL.revokeObjectURL(url);
    try { await new Promise<void>((ok, no) => { img.onload = () => ok(); img.onerror = () => no(new Error('讀不出圖片')); img.src = url; }); } catch (e) { done(); throw e; }
    src = img;
  }
  const w = 'naturalWidth' in src ? src.naturalWidth || 600 : src.width, h = 'naturalHeight' in src ? src.naturalHeight || 600 : src.height;
  if (!w || !h) { done(); throw new Error('空白圖片'); }
  const k = Math.min(1, MAX / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d')!; g.fillStyle = '#f1e6cf'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height); done(); return c;
}

/** 在圓框裡拖曳、縮放，選出要縫在小人臉上的範圍 */
export function Crop({ picture, onDone, onCancel }: { picture: Picture; onDone(data: string): void; onCancel(): void }) {
  const cv = useRef<HTMLCanvasElement>(null), fit = VIEW / Math.min(picture.width, picture.height);
  const [v, setV] = useState({ zoom: 1, x: 0, y: picture.height > picture.width ? (picture.height * fit - VIEW) * 0.18 : 0 });
  const hold = (zoom: number, x: number, y: number) => {
    const z = Math.min(5, Math.max(1, zoom)), mx = (picture.width * fit * z - VIEW) / 2, my = (picture.height * fit * z - VIEW) / 2;
    return { zoom: z, x: Math.min(mx, Math.max(-mx, x)), y: Math.min(my, Math.max(-my, y)) };
  };
  const draw = (g: CanvasRenderingContext2D, size: number) => { const k = size / VIEW, z = fit * v.zoom * k; g.imageSmoothingQuality = 'high'; g.drawImage(picture, size / 2 - (picture.width * z) / 2 + v.x * k, size / 2 - (picture.height * z) / 2 + v.y * k, picture.width * z, picture.height * z); };
  useEffect(() => {
    const c = cv.current!, d = Math.min(3, devicePixelRatio || 1), s = Math.round(VIEW * d); if (c.width !== s) c.width = c.height = s;
    const g = c.getContext('2d')!; g.clearRect(0, 0, s, s); draw(g, s);
    g.fillStyle = 'rgb(20 10 6 / .62)'; g.beginPath(); g.rect(0, 0, s, s); g.moveTo(s * 0.985, s / 2); g.arc(s / 2, s / 2, s * 0.485, 0, Math.PI * 2); g.closePath(); g.fill('evenodd');
    g.setLineDash([7 * d, 6 * d]); g.lineWidth = 2.5 * d; g.strokeStyle = '#ffdf9a'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.475, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  }, [v]);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const move = (e: PointerEvent) => {
    const f = fingers.current, was = f.get(e.pointerId); if (!was) return;
    const k = VIEW / cv.current!.getBoundingClientRect().width, now = { x: e.clientX, y: e.clientY }, other = [...f].find(([id]) => id !== e.pointerId)?.[1];
    f.set(e.pointerId, now); const n = other ? 0.5 : 1;
    const grow = other ? Math.hypot(now.x - other.x, now.y - other.y) / Math.max(20, Math.hypot(was.x - other.x, was.y - other.y)) : 1;
    setV((o) => { const h = hold(o.zoom * grow, o.x, o.y), r = h.zoom / o.zoom; return hold(h.zoom, o.x * r + (now.x - was.x) * k * n, o.y * r + (now.y - was.y) * k * n); });
  };
  const zoomTo = (z: number) => setV((o) => { const r = Math.min(5, Math.max(1, z)) / o.zoom; return hold(o.zoom * r, o.x * r, o.y * r); });
  const key = (e: KeyboardEvent) => { const d = ({ ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] } as Record<string, [number, number]>)[e.key]; if (d) { e.preventDefault(); setV((o) => hold(o.zoom, o.x + d[0], o.y + d[1])); } };
  const finish = () => { const c = document.createElement('canvas'); c.width = c.height = OUT; draw(c.getContext('2d')!, OUT); onDone(c.toDataURL('image/jpeg', 0.86)); };
  const up = (e: PointerEvent) => fingers.current.delete(e.pointerId);
  return (
    <Dialog title="對準臉" onClose={onCancel}>
      <canvas class="crop" ref={cv} tabIndex={0} role="img" aria-label="拖曳調整位置，也可以用方向鍵" onKeyDown={key}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onWheel={(e) => { e.preventDefault(); zoomTo(v.zoom * Math.exp(-e.deltaY * 0.0016)); }} />
      <label class="zoom"><span>縮放</span><input type="range" min="1" max="5" step="0.01" value={v.zoom} onInput={(e) => zoomTo(+e.currentTarget.value)} /></label>
      <button class="big red" onClick={finish} autofocus>用這張</button>
      <button class="big" onClick={onCancel}>取消</button>
    </Dialog>
  );
}
