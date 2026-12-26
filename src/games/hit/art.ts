import type { Box, Paint } from '../../engine/raster';

export const C = { ink: '#1a0b07', red: '#a8170d', gold: '#f2c25a', ivory: '#fff3dc', char: '#241009' };
export const FONT = '"Lubri UI","WDXL Lubrifont TC","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
/** 頭心相對於脖子的高度 */
export const HEAD_Y = -23;
export const faceNames = ['smug', 'blink', 'taunt', 'hurt', 'shock', 'dizzy', 'cry', 'scared'] as const;
export type Face = (typeof faceNames)[number];

export const box = (w: number, h: number): Box => ({ x: -w / 2, y: -h / 2, w, h });

/** 烙金大字：深色底襯、金屬漸層、上緣反光 */
export const gilded = (text: string, size: number, tilt = -0.09): Paint => (g) => {
  g.rotate(tilt); g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = size * 0.5; g.shadowOffsetY = size * 0.3;
  g.lineWidth = size * 0.2; g.strokeStyle = '#2a0906'; g.strokeText(text, 0, size * 0.06); g.shadowColor = 'transparent';
  g.lineWidth = size * 0.07; g.strokeStyle = '#8a5a14'; g.strokeText(text, 0, size * 0.02);
  const f = g.createLinearGradient(0, -size * 0.5, 0, size * 0.5); f.addColorStop(0, '#fff2c4'); f.addColorStop(0.45, '#f4c45c'); f.addColorStop(0.55, '#d99a30'); f.addColorStop(1, '#f7d584');
  g.fillStyle = f; g.fillText(text, 0, 0);
};

/** 用硃砂寫在胸前符紙上的字：依字數與長短自動排版。用楷體，小字也讀得清楚 */
export const BRUSH = '"LXGW WenKai TC","BiauKai","DFKai-SB",' + FONT;
export const wordPaint = (word: string): Paint => (g) => {
  const chars = Array.from(word.trim()).slice(0, 4); if (!chars.length) return;
  g.fillStyle = g.strokeStyle = '#7d1108'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.translate(0, 9);
  const at = (t: string, x: number, y: number, size: number, max: number, tall = 1) => { g.save(); g.translate(x, y); g.scale(1, tall); g.font = `700 ${size}px ${BRUSH}`; g.lineWidth = size * 0.035; g.strokeText(t, 0, 0, max); g.fillText(t, 0, 0, max); g.restore(); };
  if (/^[\x21-\x7e]+$/.test(chars.join('')) && chars.length > 1) at(chars.join(''), 0, 0, chars.length > 2 ? 21 : 27, 30);
  else if (chars.length === 1) at(chars[0]!, 0, 0, 33, 32, 1.12);
  else if (chars.length === 2) chars.forEach((c, i) => at(c, 0, -11 + i * 22.5, 23.5, 30));
  else if (chars.length === 3) chars.forEach((c, i) => at(c, 0, -15.5 + i * 15.8, 18, 30, 0.9));
  else chars.forEach((c, i) => at(c, i < 2 ? 7.4 : -7.4, i % 2 ? 11 : -10.5, 15.5, 15.5, 1.25));
  // 墨色濃淡與乾筆
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${0.1 + ((i * 37) % 10) / 28})`; g.fillRect(((i * 73) % 97) / 97 * 40 - 20, ((i * 131) % 101) / 101 * 52 - 26, 0.5 + (i % 3) * 0.35, 1 + (i % 5) * 0.7); }
  g.globalCompositeOperation = 'source-over';
};

/** 玩家的圖片印成一塊布，用棉線縫在小人臉上。cloth 是布偶頭部的圖，拿它的明暗當布料與光影 */
export const PHOTO: Box = box(58, 58);
export const photoPaint = (photo: CanvasImageSource, cloth: (g: CanvasRenderingContext2D) => void): Paint => (g) => {
  const { width: W, height: H } = g.canvas, k = W / PHOTO.w;
  const shade = document.createElement('canvas'); shade.width = W; shade.height = H;
  const s = shade.getContext('2d', { willReadFrequently: true })!; s.scale(k, k); s.translate(-PHOTO.x, -PHOTO.y); cloth(s);
  // 手剪的不規則圓邊
  const R = (a: number) => 24.6 + 0.35 * Math.sin(a * 5 + 1) + 0.25 * Math.sin(a * 11);
  const outline = (d: number) => { g.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 2; g.lineTo(Math.cos(a) * (R(a) + d), Math.sin(a) * (R(a) + d)); } g.closePath(); };
  g.save(); outline(0); g.clip(); g.fillStyle = '#e9dcc0'; g.fillRect(-30, -30, 60, 60); g.drawImage(photo, -25.6, -25.6, 51.2, 51.2); g.restore();
  const px = g.getImageData(0, 0, W, H), sh = s.getImageData(0, 0, W, H).data, d = px.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const l = (sh[i]! * 0.35 + sh[i + 1]! * 0.5 + sh[i + 2]! * 0.15) / 150, m = 0.34 + 0.66 * Math.min(1.35, l);
    d[i] = d[i]! * m * 1.03; d[i + 1] = d[i + 1]! * m; d[i + 2] = d[i + 2]! * m * 0.93;
  }
  g.putImageData(px, 0, 0);
  g.lineCap = 'round'; outline(-0.4); g.strokeStyle = 'rgba(40,20,8,.45)'; g.lineWidth = 1; g.stroke();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, r = R(a), t = a + 0.025, x0 = Math.cos(a) * (r - 1.5), y0 = Math.sin(a) * (r - 1.5), x1 = Math.cos(t) * (r + 1.1), y1 = Math.sin(t) * (r + 1.1);
    for (const [c, w, o] of [['rgba(20,8,2,.5)', 1.1, 0.4], ['#8e1a10', 0.8, 0], ['#e0604a', 0.28, -0.16]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0 + o * 0.5, y0 + o); g.lineTo(x1 + o * 0.5, y1 + o); g.stroke(); }
  }
};
