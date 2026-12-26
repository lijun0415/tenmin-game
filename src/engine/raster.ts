import { ImageSource, Rectangle, Texture } from 'pixi.js';

/** 貼圖在世界座標中的範圍；座標原點就是轉軸 */
export interface Box { x: number; y: number; w: number; h: number }
export type Paint = (g: CanvasRenderingContext2D) => void;

const anchor = (b: Box) => ({ x: -b.x / b.w, y: -b.y / b.h });

export async function loadImage(url: string): Promise<HTMLImageElement> {
  const img = new Image(); img.decoding = 'async';
  // 嵌在沙箱框架時來源不同，沒有這個標記 WebGL 會拒收圖片
  if (!url.startsWith('data:')) img.crossOrigin = 'anonymous';
  await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(new Error('圖片無法載入')); img.src = url; });
  return img;
}
/** 整張圖的來源；mirror 供左右鏡射延伸 */
export const imageSource = (img: HTMLImageElement, mirror = false) =>
  new ImageSource({ resource: img, autoGenerateMipmaps: !mirror, scaleMode: 'linear', addressModeU: mirror ? 'mirror-repeat' : 'clamp-to-edge' });

/** 圖集中的一格：f 是像素範圍，box 是世界座標範圍 */
export function cut(source: ImageSource, f: readonly number[], box: Box): Texture {
  const [x, y, w, h] = f as [number, number, number, number];
  return new Texture({ source, frame: new Rectangle(x, y, w, h), orig: new Rectangle(0, 0, box.w, box.h), defaultAnchor: anchor(box) });
}

/** 用 Canvas 2D 畫一張貼圖（文字、玩家的照片） */
export function painted(b: Box, scale: number, paint: Paint): Texture {
  const c = document.createElement('canvas'); c.width = Math.ceil(b.w * scale); c.height = Math.ceil(b.h * scale);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.scale(scale, scale); g.translate(-b.x, -b.y); paint(g);
  // ImageSource 而非 CanvasSource：後者會因小數捨入重設畫布尺寸，內容會被清空
  return new Texture({ source: new ImageSource({ resource: c, resolution: scale, autoGenerateMipmaps: true, scaleMode: 'linear' }), defaultAnchor: anchor(b) });
}
