import { ImageSource, Texture } from 'pixi.js';

/** 一塊以向量描述的圖：座標原點就是轉軸 */
export interface Piece { x: number; y: number; w: number; h: number; body: string; defs?: string }

export const svgOf = (p: Piece, scale = 1): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${p.w * scale}" height="${p.h * scale}" viewBox="${p.x} ${p.y} ${p.w} ${p.h}"><defs>${p.defs ?? ''}</defs>${p.body}</svg>`;

export type Paint = (g: CanvasRenderingContext2D) => void;

/** 向量圖轉成剛好符合螢幕解析度的貼圖；paint 可在同一座標系追加文字 */
export async function raster(p: Piece, scale: number, paint?: Paint): Promise<Texture> {
  const img = new Image();
  // ImageSource 而非 CanvasSource：後者會因小數捨入重設畫布尺寸，內容會被清空
  await new Promise<void>((ok, fail) => {
    img.onload = () => ok(); img.onerror = () => fail(new Error('圖片無法載入'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgOf(p, scale));
  });
  const c = document.createElement('canvas');
  c.width = Math.ceil(p.w * scale); c.height = Math.ceil(p.h * scale);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, p.w * scale, p.h * scale);
  if (paint) { g.scale(scale, scale); g.translate(-p.x, -p.y); paint(g); }
  const source = new ImageSource({ resource: c, resolution: scale, autoGenerateMipmaps: true, scaleMode: 'linear' });
  const t = new Texture({ source, defaultAnchor: { x: -p.x / p.w, y: -p.y / p.h } });
  return t;
}
