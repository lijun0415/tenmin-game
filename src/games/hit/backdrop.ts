import { Container, Sprite, TilingSprite } from 'pixi.js';
import type { Particles } from '../../engine/particles';
import { Spring, damp, lerp } from '../../engine/spring';
import type { Tex } from './textures';

const mix = (a: number, b: number, t: number) => { const c = (s: number) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)) << s; return c(16) | c(8) | c(0); };
const PAD = 60;

/** 場景：失焦的老廟牆、燈籠、供桌與燭火。back 在角色後方，table 緊接其上，front 蓋在最上層壓暗四角 */
export class Backdrop {
  readonly back = new Container(); readonly table = new Container(); readonly front = new Container();
  private wall: Sprite; private pool: Sprite; private blaze: Sprite; private vignette: Sprite;
  private lanterns: { s: Container; glow: Sprite; swing: Spring; phase: number }[] = [];
  private top: TilingSprite; private apron: TilingSprite;
  private mats: { s: Sprite; shade: Sprite }[] = []; private candles: { body: Sprite; flame: Sprite; glow: Sprite; spill: Sprite; seed: number }[] = [];
  private heat = 0; private t = 0; private w = 390; private floor = 600; private spit = 0; private wisp = 0; private kick = 0;

  constructor(private tex: Tex) {
    const sp = (n: string, add = false) => { const s = new Sprite(tex(n)); s.anchor.copyFrom(tex(n).defaultAnchor!); if (add) s.blendMode = 'add'; return s; };
    this.wall = sp('wall'); this.pool = sp('glow', true); this.blaze = sp('glow', true); this.vignette = sp('vignette');
    this.back.addChild(this.wall, this.pool, this.blaze); this.front.addChild(this.vignette);
    ['lanternA', 'lanternB'].forEach((k, i) => { const s = new Container(), glow = sp('glow', true); glow.scale.set(1.5); glow.alpha = 0.32; glow.tint = 0xff7a50; glow.y = 38; s.addChild(sp(k), glow); this.back.addChild(s); this.lanterns.push({ s, glow, swing: new Spring(0, 26, 1.1), phase: i * 1.7 }); });
    this.top = new TilingSprite({ texture: tex('table'), width: 10, height: 10 }); this.apron = new TilingSprite({ texture: tex('apron'), width: 10, height: 10 });
    this.table.addChild(this.apron, this.top);
    for (let i = 0; i < 2; i++) {
      const spill = sp('glow', true), glow = sp('glow', true), body = sp('candle'), flame = sp('flame' + i); flame.blendMode = 'screen';
      spill.scale.set(1.5, 0.34); this.table.addChild(spill, body, flame, glow); this.candles.push({ body, flame, glow, spill, seed: i * 9 });
    }
    for (let i = 0; i < 3; i++) { const shade = sp('shadow'), s = sp('mat'); shade.scale.set(1.12, 1.15); shade.alpha = 0.95; this.mats.push({ s, shade }); this.table.addChild(shade, s); }
  }

  layout(w: number, h: number, top: number, floor: number, lanes: readonly number[]) {
    this.w = w; this.floor = floor;
    const L = -w / 2 - PAD, W = w + PAD * 2, wall = this.tex('wall').orig;
    // 牆面上緣對齊畫面，下緣藏在桌後；寬螢幕改以寬度為準
    const z = Math.max(W / wall.width, (floor + PAD) / (wall.height * 0.87)); this.wall.scale.set(z); this.wall.anchor.set(0.5, 0); this.wall.position.set(0, floor - wall.height * 0.87 * z);
    this.pool.position.set(0, floor - 150); this.pool.scale.set(4.4, 3.4); this.blaze.position.set(0, floor - 60); this.blaze.scale.set(Math.max(w, 420) / 62, 6.5);
    const lx = Math.min(w / 2 - 46, 330), lz = h < 700 ? 0.86 : 1;
    this.lanterns.forEach((l, i) => { l.s.position.set(i ? lx : -lx, top - 6); l.s.scale.set(lz); });
    const tw = this.tex('table').orig, aw = this.tex('apron').orig;
    this.top.position.set(L, floor - 32); this.top.width = W; this.top.height = tw.height * 1.36; this.top.tileScale.set(1, 1.36); this.top.tilePosition.x = -L - tw.width / 2;
    const az = Math.max(1.15, (h - floor - 40 + PAD) / aw.height); this.apron.position.set(L, floor + 46); this.apron.width = W; this.apron.height = aw.height * az; this.apron.tileScale.set(az); this.apron.tilePosition.x = -L - 5 * az;
    this.mats.forEach((m, i) => { m.s.position.set(lanes[i]!, floor); m.shade.position.set(lanes[i]! + 5, floor + 14); });
    const cx = Math.min(w / 2 - 22, lanes[2]! + 134);
    this.candles.forEach((c, i) => { const x = i ? cx : -cx, y = floor - 22; c.body.position.set(x, y); c.flame.position.set(x + 1, y - 62); c.glow.position.set(x, y - 82); c.spill.position.set(x, y + 18); });
    this.vignette.position.set(0, h / 2); this.vignette.setSize(W, h + PAD * 2);
  }
  jolt(f: number) { for (const l of this.lanterns) l.swing.v += (Math.random() - 0.35) * f * (l.phase ? 1 : -1); this.kick = Math.min(1, this.kick + f * 0.3); }

  update(dt: number, fever: boolean, still: boolean, fx: Particles) {
    this.t += dt; this.heat = damp(this.heat, fever ? 1 : 0, 7, dt); this.kick = damp(this.kick, 0, 9, dt); const h = this.heat, t = this.t;
    const flick = still ? 0 : Math.sin(t * 11) * 0.5 + Math.sin(t * 23.7) * 0.5;
    this.wall.tint = mix(0xffffff, 0xff9a72, h); this.pool.alpha = 0.2 + flick * 0.015; this.pool.tint = mix(0xffe0b0, 0xff8a4a, h);
    this.blaze.alpha = h * (0.62 + flick * 0.06); this.blaze.tint = 0xff5a26; this.blaze.visible = h > 0.01;
    this.top.tint = this.apron.tint = mix(0xffffff, 0xffc9a8, h);
    for (const l of this.lanterns) { l.swing.target = still ? 0 : Math.sin(t * 1.1 + l.phase) * 0.05; l.s.rotation = l.swing.step(dt); l.glow.alpha = 0.3 + h * 0.3 + flick * 0.02; }
    for (const c of this.candles) {
      // 燭火：高低閃動，被掌風吹歪再彈回
      const n = still ? 0 : Math.sin(t * 13 + c.seed) * 0.4 + Math.sin(t * 21 + c.seed * 2) * 0.35 + Math.sin(t * 37 + c.seed) * 0.25, z = lerp(0.92, 1.6, h) * (1 + n * 0.07 - this.kick * 0.3);
      c.flame.scale.set(lerp(0.9, 1.25, h) * (1 - n * 0.05), z); c.flame.skew.x = n * 0.05 + (c.seed ? -1 : 1) * this.kick * 0.55;
      c.glow.scale.set((1.25 + h * 0.8) * (1 + n * 0.05)); c.glow.alpha = 0.46 + n * 0.04; c.spill.alpha = 0.5 + n * 0.05;
    }
    if (still) return;
    if ((this.wisp += dt) > 0.4) { this.wisp = 0; const c = this.candles[Math.random() < 0.5 ? 0 : 1]!; fx.shoot({ tex: this.tex('puff' + Math.floor(Math.random() * 3)), x: c.body.x, y: c.body.y - 112, vx: (Math.random() - 0.5) * 16, vy: -46, life: 2.6, from: 0.35, to: 2.6, spin: (Math.random() - 0.5) * 0.7, alpha: 0.11, additive: true }); }
    if (h > 0.3 && (this.spit += dt) > 0.03) {
      this.spit = 0;
      fx.shoot({ tex: this.tex('ember'), x: (Math.random() - 0.5) * (this.w + 40), y: this.floor + 30, vx: (Math.random() - 0.5) * 70, vy: -170 - Math.random() * 330, drag: 0.6, life: 0.8 + Math.random() * 0.8, from: 0.25 + Math.random() * 0.75, to: 0.08, additive: true });
    }
  }
}
