import { BitmapFont, BitmapText, Container, FillGradient, Graphics, Sprite } from 'pixi.js';
import { backOut, clamp, easeIn, easeOut } from '../../engine/spring';
import { C, FONT } from './art';
import type { Call, Tex } from './textures';

const NUM = 'hit-num';
let installed = false;
export function installNumbers(scale: number) {
  installed = true;
  BitmapFont.install({ name: NUM, chars: '0123456789+-×.,連拍', resolution: Math.min(4, scale), padding: 10, style: { fontFamily: FONT, fontSize: 60, fill: new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: 1 }, colorStops: [{ offset: 0.1, color: '#ffffff' }, { offset: 0.52, color: '#f1e6d2' }, { offset: 0.56, color: '#cdbb9c' }, { offset: 0.95, color: '#fff6e4' }], textureSpace: 'local' }), stroke: { color: C.ink, width: 9, join: 'round' }, dropShadow: { color: '#000000', alpha: 0.5, blur: 5, distance: 4, angle: Math.PI / 2 } } });
}
export const uninstallNumbers = () => { if (installed) BitmapFont.uninstall(NUM); installed = false; };
const number = (size: number) => { const b = new BitmapText({ text: '0', style: { fontFamily: NUM, fontSize: size } }); b.anchor.set(0.5); b.visible = false; return b; };

/** 揮擊：落點先到、慢慢收回 */
export class Slippers extends Container {
  private pool: { s: Sprite; w: Sprite; d: Sprite; t: number; x: number; y: number; side: number; hit: (() => void) | null; size: number }[] = []; private i = 0;
  static readonly REACH = 0.042;
  constructor(tex: Tex, n = 5) {
    super();
    for (let k = 0; k < n; k++) {
      const w = new Sprite(tex('swoosh')), s = new Sprite(tex('slipper')), d = new Sprite(tex('slipper'));
      d.anchor.copyFrom(tex('slipper').defaultAnchor!); d.pivot.set(0, -30); d.tint = 0; d.visible = false; w.blendMode = 'add';
      w.anchor.copyFrom(tex('swoosh').defaultAnchor!); s.anchor.copyFrom(tex('slipper').defaultAnchor!); s.pivot.set(0, -30);
      s.visible = w.visible = false; this.addChild(d, w, s); this.pool.push({ s, w, d, t: 9, x: 0, y: 0, side: 1, hit: null, size: 1 });
    }
  }
  swing(x: number, y: number, side: number, size: number, hit: () => void) {
    const p = this.pool[this.i]!; this.i = (this.i + 1) % this.pool.length;
    p.hit?.(); Object.assign(p, { t: 0, x, y, side, size, hit });
    this.addChild(p.d, p.w, p.s); p.s.visible = p.w.visible = p.d.visible = true; this.pose(p);
  }
  private pose(p: (typeof this.pool)[number]) {
    const { s, w, t, side, size } = p, R = Slippers.REACH, HOLD = 0.055, BACK = 0.2;
    let away = 0, turn = 0, z = 1, a = 1;
    if (t < R) { const k = 1 - easeIn(clamp(t / R)); away = 88 * k; turn = 1.25 * k; z = 1 + 0.3 * k; a = 0.6 + 0.4 * (1 - k); }
    else if (t > R + HOLD) { const k = easeOut(clamp((t - R - HOLD) / BACK)); away = 104 * k; turn = 0.85 * k; z = 1 + 0.16 * k; a = 1 - clamp((k - 0.45) / 0.55); }
    s.position.set(p.x + side * away, p.y + away * 0.34); s.rotation = side * (-0.82 + turn); s.scale.set(z * size); s.alpha = a;
    // 影子隨高度散開，貼近時最實
    p.d.position.set(s.x + 5 + away * 0.22, s.y + 8 + away * 0.42); p.d.rotation = s.rotation; p.d.scale.set(z * size * 1.03); p.d.alpha = a * 0.34 * (1 - away / 130);
    const f = clamp((t - R * 0.4) / 0.13);
    w.position.set(p.x + side * 26, p.y - 34); w.scale.set(-side * 0.8 * size, 0.8 * size); w.rotation = side * 0.35; w.alpha = f < 1 ? 0.75 * (1 - f) : 0;
  }
  update(dt: number) {
    for (const p of this.pool) {
      if (!p.s.visible) continue;
      p.t += dt; if (p.t >= Slippers.REACH && p.hit) { const h = p.hit; p.hit = null; h(); }
      this.pose(p); if (p.t > 0.31) p.s.visible = p.w.visible = p.d.visible = false;
    }
  }
}

/** 「啪！」等擬聲大字 */
export class Bursts extends Container {
  private pool: { s: Sprite; t: number; life: number; size: number; rot: number; follow: boolean }[] = []; private i = 0;
  /** 畫面的一半寬；字整個留在畫面內 */
  half = 195;
  constructor(private tex: Tex) { super(); for (let k = 0; k < 6; k++) { const s = new Sprite(tex('crit')); s.visible = false; this.addChild(s); this.pool.push({ s, t: 0, life: 1, size: 1, rot: 0, follow: false }); } }
  show(name: string, x: number, y: number, size: number, life = 0.36, follow = false) {
    // 新的擬聲字出現時，前一個立刻退場，不會疊在一起
    if (follow) for (const o of this.pool) if (o.follow && o.s.visible) o.life = Math.min(o.life, o.t / 0.72 + 0.05);
    const p = this.pool[this.i]!; this.i = (this.i + 1) % this.pool.length; const t = this.tex(name);
    p.s.texture = t; p.s.anchor.copyFrom(t.defaultAnchor!); p.s.position.set(x, y); this.addChild(p.s);
    p.t = 0; p.life = life; p.follow = follow; p.size = size; p.rot = (Math.random() - 0.5) * 0.36; p.s.visible = true; p.s.scale.set(size * 0.5); p.s.alpha = 1;
  }
  /** dx, dy 是小人這一格的位移：騰空時擬聲字跟著走，不會被小人追上而蓋住臉 */
  update(dt: number, dx = 0, dy = 0) {
    for (const p of this.pool) {
      if (!p.s.visible) continue; p.t += dt; const k = p.t / p.life;
      if (k >= 1) { p.s.visible = false; continue; }
      if (p.follow) { p.s.x += dx; p.s.y += dy; }
      p.s.scale.set(p.size * (k < 0.3 ? 0.5 + 0.5 * backOut(k / 0.3, 2.6) : 1 + (k - 0.3) * 0.07)); p.s.rotation = p.rot * (1 - k * 0.4);
      const room = Math.max(0, this.half - (p.s.texture.orig.width * p.size) / 2 - 4); p.s.x = Math.min(room, Math.max(-room, p.s.x)); p.s.alpha = k > 0.72 ? (1 - k) / 0.28 : 1;
    }
  }
}

export class Popups extends Container {
  private pool: { b: BitmapText; t: number; vx: number; y: number; size: number; life: number; solo: boolean }[] = []; private i = 0;
  constructor() { super(); for (let k = 0; k < 10; k++) { const b = number(40); this.addChild(b); this.pool.push({ b, t: 0, vx: 0, y: 0, size: 1, life: 0.7, solo: false }); } }
  show(text: string, x: number, y: number, color: number, size = 1, life = 0.7, solo = false) {
    // 連打時只留最新的得分，前一個加速淡出，畫面才不會被數字蓋滿
    if (solo) for (const o of this.pool) if (o.b.visible && o.solo) o.life = Math.min(o.life, o.t + 0.13);
    const p = this.pool[this.i]!; this.i = (this.i + 1) % this.pool.length;
    p.b.text = text; p.b.tint = color; p.b.position.set(x, y); p.b.visible = true; p.b.scale.set(0.3); this.addChild(p.b);
    p.t = 0; p.vx = (Math.random() - 0.5) * 50; p.y = y; p.size = size; p.life = life; p.solo = solo;
  }
  update(dt: number) {
    for (const p of this.pool) {
      if (!p.b.visible) continue; p.t += dt; const k = p.t / p.life;
      if (k >= 1) { p.b.visible = false; continue; }
      p.b.x += p.vx * dt; p.b.y = p.y - 74 * easeOut(k); p.b.scale.set(p.size * (k < 0.2 ? 0.3 + 0.7 * backOut(k / 0.2) : 1)); p.b.alpha = k > 0.6 ? (1 - k) / 0.4 : 1;
    }
  }
}

export class ComboMeter extends Container {
  private n = number(86); private word = number(34); private mult = number(34); private chip = new Graphics(); private pop = 0; private shown = 0;
  constructor() { super(); this.word.text = '連拍'; this.addChild(this.chip, this.n, this.word, this.mult); this.chip.roundRect(-42, -16, 84, 32, 16).fill({ color: C.char, alpha: 0.86 }).stroke({ color: C.gold, width: 1.5, alpha: 0.85 }); this.alpha = 0; for (const c of [this.n, this.word, this.mult]) c.visible = true; }
  show(combo: number, mult: number, fever: boolean) {
    this.n.text = String(combo); this.n.tint = fever ? 0xffe27a : combo >= 40 ? 0xff9d8c : combo >= 20 ? 0xffe27a : 0xffffff;
    this.mult.text = '×' + mult * (fever ? 2 : 1); this.mult.tint = 0xffe27a;
    this.word.position.set(this.n.width / 2 + 34, 17); this.chip.position.set(0, 66); this.mult.position.set(0, 65); this.mult.scale.set(0.9);
    this.chip.visible = this.mult.visible = mult > 1 || fever; this.pop = 1;
  }
  update(dt: number, combo: number, left: number) {
    const want = combo >= 3 ? clamp(0.35 + left * 1.3) : 0; this.shown += (want - this.shown) * Math.min(1, dt * 16); this.alpha = this.shown;
    this.pop = Math.max(0, this.pop - dt * 6.5); this.n.scale.set(1 + this.pop ** 2 * 0.34); this.n.rotation = -0.07 + this.pop * 0.07;
  }
}

/** 橫幅大字：斜帶掃入，字砸下 */
export class Banner extends Container {
  private band = new Graphics(); private s: Sprite; private t = 9; private life = 0; private wide = 400; private queue: [Call, number, boolean][] = [];
  constructor(private tex: Tex) { super(); this.s = new Sprite(tex('call:go')); this.addChild(this.band, this.s); this.visible = false; }
  layout(w: number) { this.wide = w; const g = new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: 1 }, colorStops: [{ offset: 0, color: '#4a0c07' }, { offset: 0.18, color: '#8c150c' }, { offset: 0.8, color: '#6a0f08' }, { offset: 1, color: '#2e0704' }], textureSpace: 'local' });
    this.band.clear().rect(-w, -52, w * 2, 122).fill({ color: 0, alpha: 0.28 }).rect(-w, -58, w * 2, 116).fill(g).rect(-w, -58, w * 2, 3).fill('#ffe3a0').rect(-w, -55, w * 2, 3).fill('#a8741f').rect(-w, 52, w * 2, 3).fill('#f2c25a').rect(-w, 55, w * 2, 3).fill('#7d5212'); this.band.rotation = -0.07; }
  show(call: Call, life: number, band: boolean, now = true) {
    if (!now && this.visible) { this.queue.push([call, life, band]); return; }
    const t = this.tex('call:' + call); this.s.texture = t; this.s.anchor.copyFrom(t.defaultAnchor!); this.t = 0; this.life = life; this.band.visible = band; this.visible = true; this.update(0);
  }
  update(dt: number) {
    if (!this.visible) return; this.t += dt; const { t, life } = this;
    if (t >= life) { this.visible = false; const q = this.queue.shift(); if (q) this.show(...q); return; }
    const i = clamp(t / 0.2), o = clamp((t - life + 0.18) / 0.18);
    this.band.x = -this.wide * 1.7 * (1 - easeOut(i)) + this.wide * 1.7 * easeIn(o); this.band.scale.y = 1 - o * 0.7;
    this.s.scale.set((2.3 - 1.3 * backOut(clamp((t - 0.05) / 0.22), 1.2)) * (1 + o * 0.25)); this.s.alpha = clamp((t - 0.05) / 0.08) * (1 - o);
  }
}

export class Gauge extends Container {
  private bar = new Graphics(); private fill = new Graphics(); private shine = new Graphics(); private icon: Sprite; private x0 = 0; private shown = 0; private t = 0;
  constructor(tex: Tex) { super(); this.icon = new Sprite(tex('flame2')); this.icon.anchor.set(0.5, 0.72); this.addChild(this.bar, this.fill, this.shine, this.icon); }
  layout(w: number) {
    this.x0 = -w / 2 + 12; const r = 11;
    const lin = (...c: string[]) => new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: 1 }, colorStops: c.map((color, i) => ({ offset: i / (c.length - 1), color })), textureSpace: 'local' });
    // 銅框、凹槽、餘燼
    this.bar.clear().roundRect(-w / 2 - 6, -13, w + 12, 36, 18).fill({ color: 0, alpha: 0.35 }).roundRect(-w / 2 - 5, -16, w + 10, 32, 16).fill(lin('#ffe2a0', '#b98228', '#6d4711', '#d9a445')).roundRect(-w / 2 - 1.5, -12.5, w + 3, 25, 12.5).fill('#3a2208').roundRect(-w / 2, -r, w, r * 2, r).fill(lin('#0c0403', '#2a0d08', '#3d150c'));
    this.fill.clear().roundRect(0, -7.5, w - 16, 15, 7.5).fill(lin('#fff6da', '#ffffff', '#d8b48a', '#8f6a4c')); this.shine.clear().roundRect(4, -5, w - 26, 3.6, 1.8).fill({ color: 0xffffff, alpha: 0.6 });
    this.fill.x = this.shine.x = this.x0 - 4; this.icon.position.set(-w / 2 + 2, 0);
  }
  update(dt: number, value: number, hot: boolean) {
    this.t += dt; this.shown += (value - this.shown) * Math.min(1, dt * 14); const k = clamp(this.shown, 0.001);
    this.fill.scale.x = this.shine.scale.x = k; this.fill.visible = this.shine.visible = k > 0.03;
    this.fill.tint = hot ? (Math.sin(this.t * 22) > 0 ? 0xffd070 : 0xfff0c8) : k > 0.75 ? 0xff8a2a : 0xf0a03a; const z = hot ? 1.12 + Math.sin(this.t * 20) * 0.08 : 0.7 + k * 0.3 + Math.sin(this.t * 13) * 0.02; this.icon.scale.set(z * 1.1, z);
  }
}
