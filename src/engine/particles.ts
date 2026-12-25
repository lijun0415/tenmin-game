import { Container, Sprite, type Texture } from 'pixi.js';

export interface Shot {
  tex: Texture; x: number; y: number; vx?: number; vy?: number; g?: number; drag?: number;
  life: number; from?: number; to?: number; rot?: number; spin?: number; flip?: number; tint?: number; alpha?: number; additive?: boolean;
}
interface P { s: Sprite; vx: number; vy: number; g: number; drag: number; t: number; life: number; from: number; to: number; spin: number; flip: number; phase: number; alpha: number }

/** 固定數量的粒子池，遊戲中不再配置物件 */
export class Particles extends Container {
  private pool: P[] = []; private next = 0;
  constructor(size: number, tex: Texture) {
    super();
    for (let i = 0; i < size; i++) {
      const s = new Sprite(tex); s.visible = false; this.addChild(s);
      this.pool.push({ s, vx: 0, vy: 0, g: 0, drag: 0, t: 0, life: 0, from: 1, to: 1, spin: 0, flip: 0, phase: 0, alpha: 1 });
    }
  }
  shoot(o: Shot) {
    const p = this.pool[this.next]!; this.next = (this.next + 1) % this.pool.length;
    p.vx = o.vx ?? 0; p.vy = o.vy ?? 0; p.g = o.g ?? 0; p.drag = o.drag ?? 0; p.t = 0; p.life = o.life;
    p.from = o.from ?? 1; p.to = o.to ?? p.from; p.spin = o.spin ?? 0; p.flip = o.flip ?? 0; p.phase = Math.random() * 6.28; p.alpha = o.alpha ?? 1;
    const s = p.s;
    s.texture = o.tex; s.anchor.copyFrom(o.tex.defaultAnchor ?? { x: 0.5, y: 0.5 }); s.position.set(o.x, o.y); s.rotation = o.rot ?? 0; s.scale.set(p.from);
    s.tint = o.tint ?? 0xffffff; s.alpha = p.alpha; s.blendMode = o.additive ? 'add' : 'normal'; s.visible = true;
  }
  step(dt: number) {
    for (const p of this.pool) {
      const s = p.s; if (!s.visible) continue;
      p.t += dt; const k = p.t / p.life;
      if (k >= 1) { s.visible = false; continue; }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy = p.vy * d + p.g * dt;
      s.x += p.vx * dt; s.y += p.vy * dt; s.rotation += p.spin * dt;
      const z = p.from + (p.to - p.from) * (1 - (1 - k) ** 2);
      // flip：紙片在空中翻面
      s.scale.set(z, p.flip ? z * Math.cos(p.phase + p.t * p.flip) : z);
      s.alpha = p.alpha * (k > 0.65 ? (1 - k) / 0.35 : 1);
    }
  }
}
