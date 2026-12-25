import { Container, Graphics, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { Particles } from '../../engine/particles';
import { Spring, damp, lerp } from '../../engine/spring';
import { C } from './art';
import type { Tex } from './textures';

const mix = (a: number, b: number, t: number) => {
  const c = (s: number) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)) << s;
  return c(16) | c(8) | c(0);
};
const PAD = 60;

/** 場景：放射光、網點、燈籠、供桌。back 在角色後方，table 緊接其上 */
export class Backdrop {
  readonly back = new Container(); readonly table = new Container();
  private base = new Sprite(Texture.WHITE); private rays = new Graphics(); private halo: Sprite;
  private dotsTop: TilingSprite; private dotsLow: TilingSprite; private awning: TilingSprite;
  private lanterns: { s: Sprite; swing: Spring; phase: number }[] = [];
  private top = new Graphics(); private cloth: TilingSprite; private fringe: TilingSprite;
  private mats: Sprite[] = []; private candles: { body: Sprite; flame: Sprite; glow: Sprite; seed: number }[] = [];
  private heat = 0; private t = 0; private w = 390; private floor = 600; private spit = 0;

  constructor(private tex: Tex) {
    const n = 16; for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, h = Math.PI / n / 2;
      this.rays.moveTo(0, 0).lineTo(1500 * Math.sin(a - h), -1500 * Math.cos(a - h)).lineTo(1500 * Math.sin(a + h), -1500 * Math.cos(a + h)).closePath();
    }
    this.rays.fill(0xffffff);
    this.halo = new Sprite(tex('glow')); this.halo.anchor.set(0.5);
    this.dotsTop = new TilingSprite({ texture: tex('dots'), width: 10, height: 222 }); this.dotsLow = new TilingSprite({ texture: tex('dots'), width: 10, height: 222 }); this.dotsLow.scale.y = -1;
    this.awning = new TilingSprite({ texture: tex('awning'), width: 10, height: 26 });
    this.back.addChild(this.base, this.rays, this.halo, this.dotsTop, this.dotsLow);
    ['lanternA', 'lanternB'].forEach((k, i) => { const s = new Sprite(tex(k)); s.anchor.set(0.5, 0.02); this.back.addChild(s); this.lanterns.push({ s, swing: new Spring(0, 26, 1.1), phase: i * 1.7 }); });
    this.back.addChild(this.awning);
    this.cloth = new TilingSprite({ texture: tex('cloth'), width: 10, height: 400 }); this.fringe = new TilingSprite({ texture: tex('fringe'), width: 10, height: 40 });
    this.table.addChild(this.cloth, this.top, this.fringe);
    for (let i = 0; i < 2; i++) {
      const body = new Sprite(tex('candle')), flame = new Sprite(tex('flame')), glow = new Sprite(tex('glow'));
      for (const [s, k] of [[body, 'candle'], [flame, 'flame'], [glow, 'glow']] as const) s.anchor.copyFrom(tex(k).defaultAnchor!);
      glow.blendMode = 'add'; this.table.addChild(glow, body, flame); this.candles.push({ body, flame, glow, seed: i * 9 });
    }
    for (let i = 0; i < 3; i++) { const m = new Sprite(tex('mat')); m.anchor.copyFrom(tex('mat').defaultAnchor!); this.mats.push(m); this.table.addChild(m); }
  }

  layout(w: number, h: number, top: number, floor: number, lanes: readonly number[]) {
    this.w = w; this.floor = floor;
    const L = -w / 2 - PAD, W = w + PAD * 2;
    this.base.position.set(L, -PAD); this.base.setSize(W, h + PAD * 2);
    this.rays.position.set(0, floor - 170); this.halo.position.set(0, floor - 170); this.halo.scale.set(Math.max(w, 420) / 100);
    this.dotsTop.position.set(L, top); this.dotsTop.width = W; this.dotsLow.position.set(L, floor - 30); this.dotsLow.width = W;
    this.awning.position.set(L, top - 1); this.awning.width = W; this.awning.tilePosition.x = -L - 20;
    const lx = Math.min(w / 2 - 44, 330);
    this.lanterns.forEach((l, i) => { l.s.position.set(i ? lx : -lx, top - 14); l.s.scale.set(h < 700 ? 0.86 : 1); });
    this.top.clear().rect(L, floor - 40, W, 72).fill(0xe5492f).rect(L, floor - 40, W, 9).fill(0xf2705a).rect(L, floor - 41.5, W, 3.4).fill(C.ink).rect(L, floor + 30, W, 3.4).fill(C.ink);
    this.cloth.position.set(L, floor + 30); this.cloth.width = W; this.cloth.height = Math.max(120, h - floor + PAD); this.cloth.tilePosition.x = -L - 36;
    this.fringe.position.set(L, floor + 32); this.fringe.width = W; this.fringe.tilePosition.x = -L;
    this.mats.forEach((m, i) => m.position.set(lanes[i]!, floor));
    const cx = Math.min(w / 2 - 21, lanes[2]! + 130);
    this.candles.forEach((c, i) => { const x = i ? cx : -cx; c.body.position.set(x, floor - 26); c.flame.position.set(x, floor - 90); c.glow.position.set(x, floor - 100); });
  }
  jolt(f: number) { for (const l of this.lanterns) l.swing.v += (Math.random() - 0.35) * f * (l.phase ? 1 : -1); }

  update(dt: number, fever: boolean, still: boolean, fx: Particles) {
    this.t += dt; this.heat = damp(this.heat, fever ? 1 : 0, 7, dt); const h = this.heat;
    this.base.tint = mix(0xf6be1b, 0xe8452a, h); this.rays.tint = mix(0xfbd869, 0xff9d2e, h);
    if (!still) this.rays.rotation += dt * lerp(0.05, 0.42, h);
    this.halo.alpha = 0.75; this.dotsTop.alpha = this.dotsLow.alpha = 0.9 - h * 0.35; this.dotsTop.tint = this.dotsLow.tint = mix(0xffffff, 0xff7a4a, h);
    for (const l of this.lanterns) { l.swing.target = still ? 0 : Math.sin(this.t * 1.1 + l.phase) * 0.05; l.s.rotation = l.swing.step(dt); }
    for (const c of this.candles) {
      const n = Math.sin(this.t * 17 + c.seed) * 0.5 + Math.sin(this.t * 29 + c.seed * 2) * 0.5, z = (still ? 1 : 1 + n * 0.09) * lerp(1, 1.55, h);
      c.flame.scale.set(z * (1 - n * 0.05), z); c.flame.rotation = still ? 0 : n * 0.05; c.glow.scale.set(z * 0.85); c.glow.alpha = 0.55;
    }
    if (h > 0.3 && !still && (this.spit += dt) > 0.028) {
      this.spit = 0;
      fx.shoot({ tex: this.tex('flame'), x: (Math.random() - 0.5) * (this.w + 40), y: this.floor - 26, vx: (Math.random() - 0.5) * 24, vy: -110 - Math.random() * 190, life: 0.55 + Math.random() * 0.4, from: 1.2 + Math.random() * 1.1, to: 0.15, alpha: 0.85 });
    }
  }
}
