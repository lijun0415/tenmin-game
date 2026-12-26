import { Container, Graphics, Sprite } from 'pixi.js';
import type { GameContext } from '../../core/types';
import { Particles } from '../../engine/particles';
import { backOut, clamp, damp, easeIn, easeOut, lerp } from '../../engine/spring';
import type { Stage } from '../../engine/stage';
import type { Face } from './art';
import { Backdrop } from './backdrop';
import { Banner, Bursts, ComboMeter, Gauge, Popups, Slippers } from './effects';
import { Puppet, SIZE as MAN } from './puppet';
import { COMBO_SECONDS, FEVER_SECONDS, PHASE_SECONDS, ROUND_SECONDS, laneTarget, manLane, multiplier, step, tap, type HitEvent, type HitState, type Lane, type Target } from './rules';
import type { Sfx } from './sfx';
import { BURSTS, type Tex } from './textures';

const SCRAPS = ['scrap0', 'scrap0', 'scrap1', 'scrap2', 'scrap3', 'scrap3'];
const PUFFS = ['puff0', 'puff1', 'puff2'];
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]!;
const spread = (n: number) => (Math.random() - 0.5) * 2 * n;

export interface Hud { score: HTMLElement; time: HTMLElement; timeBox: HTMLElement; round: HTMLElement; bar: HTMLElement; root: HTMLElement }

export class Scene {
  private lanes: [number, number, number] = [-104, 0, 104]; private floor = 640; private top = 80;
  private backdrop: Backdrop; private puppet: Puppet; private noble = new Container(); private nobleBody: Sprite; private halo: Sprite;
  private shadow: Sprite; private nobleShadow: Sprite; private slippers: Slippers; private bursts: Bursts; private fx: Particles; private under: Particles;
  private popups = new Popups(); private combo = new ComboMeter(); private banner: Banner; private gauge: Gauge; private flash = new Graphics(); private giant: Sprite; private finalBurst: Sprite;
  private actors = new Container();
  private trauma = 0; private freeze = 0; private t = 0; private beat = 0; private shownScore = 0; private lastTime = -1; private lastRound = 0; private flashA = 0;
  private nobleT = 0; private nobleState: 'none' | 'in' | 'out' | 'hurt' = 'none'; private nobleLane: Lane = 0; private slam = { hit: false, star: false, bye: false };
  private lastSide = 1; private lastWord = -1; private laugh = 0; private over = false; private still: boolean; private bonusShown = false;

  constructor(private stage: Stage, private tex: Tex, private sfx: Sfx, private ctx: GameContext, private hud: Hud, public state: HitState) {
    this.still = ctx.reducedMotion;
    const { world } = stage;
    this.backdrop = new Backdrop(tex); this.puppet = new Puppet(tex, Math.min(5, stage.scale * stage.resolution * MAN));
    this.slippers = new Slippers(tex); this.bursts = new Bursts(tex); this.fx = new Particles(230, tex('scrap0')); this.under = new Particles(80, tex('ember')); this.banner = new Banner(tex); this.gauge = new Gauge(tex);
    const sp = (n: string) => { const s = new Sprite(tex(n)); s.anchor.copyFrom(tex(n).defaultAnchor!); return s; };
    this.shadow = sp('shadow'); this.nobleShadow = sp('shadow'); this.nobleBody = sp('noble'); this.halo = sp('glow'); this.giant = sp('slipper'); this.finalBurst = sp('final');
    this.halo.position.set(0, -128); this.nobleBody.pivot.set(0, 70);
    this.halo.blendMode = 'add'; this.halo.scale.set(2.1); this.noble.addChild(this.halo, this.nobleBody); this.noble.visible = this.nobleShadow.visible = false;
    this.giant.visible = this.finalBurst.visible = false; this.giant.pivot.set(0, -30);
    this.actors.addChild(this.shadow, this.nobleShadow, this.noble, this.puppet);
    world.addChild(this.backdrop.back, this.under, this.backdrop.table, this.gauge, this.actors, this.finalBurst, this.giant, this.slippers, this.bursts, this.fx, this.backdrop.front, this.combo, this.popups, this.flash, this.banner);
    this.puppet.setDamage(state.hits); this.shownScore = state.score; this.nobleState = state.noble ? 'in' : 'none'; if (state.noble) this.nobleLane = state.noble.lane;
    this.layout(); this.announce(state.phase === 'intro' ? 'intro' : null);
  }

  layout() {
    const { w, h, scale } = this.stage; if (!w) return;
    this.top = this.hud.root.offsetHeight / scale;
    const gap = clamp(w * 0.27, 100, 178); this.lanes = [-gap, 0, gap];
    this.floor = h - clamp(h * 0.19, 128, 190);
    this.bursts.half = this.stage.w / 2; this.backdrop.layout(w, h, this.top, this.floor, this.lanes); this.banner.layout(w); this.banner.position.set(0, this.top + (this.floor - this.top) * 0.33);
    this.combo.position.set(0, this.top + 66); this.gauge.layout(Math.min(w - 72, 360)); this.gauge.position.set(0, this.floor + Math.min(104, (h - this.floor) * 0.7));
    this.flash.clear().rect(-w, -100, w * 2, h + 200).fill(0xfff0d8); this.flash.alpha = this.flashA;
  }

  /* ---------- 輸入 ---------- */
  pointer(x: number, y: number) {
    const s = this.state; let target: Target = 'none';
    if (s.noble && Math.abs(x - this.lanes[s.noble.lane]) < 62 && y > this.floor - 230 && y < this.floor + 22) target = 'noble';
    if (this.puppet.contains((x - this.puppet.x) / MAN, (y - this.puppet.y) / MAN)) target = 'man';
    this.strike(target, x, y);
  }
  key(lane: Lane | null) {
    const s = this.state;
    if (s.phase === 'finisher') { this.strike('man', this.puppet.x, this.floor - 190); return; }
    if (lane === null) return;
    const target = laneTarget(s, lane);
    if (target === 'man') this.strike('man', this.puppet.x + spread(26), this.puppet.y - (Math.random() < 0.6 ? 190 : 100) + spread(18));
    else this.strike(target, this.lanes[lane] + spread(12), this.floor - 130 + spread(20));
  }
  private strike(target: Target, x: number, y: number) {
    const o = tap(this.state, target, this.ctx.random); this.state = o.state;
    if (!o.events.length) return;
    const side = Math.abs(x - this.puppet.x) < 16 ? -this.lastSide : x > this.puppet.x ? 1 : -1; this.lastSide = side;
    this.handle(o.events, x, y, side);
  }

  /* ---------- 事件轉成畫面與聲音 ---------- */
  private handle(events: HitEvent[], x = 0, y = 0, side = 1) {
    const { sfx, state: s } = this;
    for (const e of events) switch (e.type) {
      case 'hit': {
        sfx.slap(e.combo, e.crit); this.vibrate(e.crit ? 22 : 10);
        this.combo.show(e.combo, multiplier(e.combo), e.fever); this.puppet.setDamage(s.hits);
        const big = e.crit || e.air || e.combo % 10 === 0;
        this.slippers.swing(x, y, side, 0.92, () => this.impact(x, y, side, e, big));
        if (e.fever) this.slippers.swing(x - side * 34, y + 66, -side, 0.72, () => 0);
        break;
      }
      case 'miss': sfx.whiff(); this.slippers.swing(x, y, side, 0.86, () => {
        for (let i = 0; i < 5; i++) this.fx.shoot({ tex: this.tex(pick(PUFFS)), rot: Math.random() * 6.28, x, y, vx: spread(120), vy: spread(90), drag: 5, life: 0.4, from: 0.4, to: 1.1, alpha: 0.4 });
        this.bursts.show('call:miss', x, y - 46, 1, 0.5);
      }); this.laugh = 0.7; break;
      case 'comboBreak': sfx.break(); if (e.combo >= 10) this.bursts.show('call:broke', 0, this.top + 70, 1.1, 0.6); break;
      case 'hop': sfx.hop(); this.puppet.squash.v += 6; this.puppet.lean.v += Math.sign(e.to - e.from) * 2.4; this.dust(this.lanes[e.from], 4); break;
      case 'land': sfx.land(); this.puppet.squash.v -= 5; this.dust(this.lanes[s.man.lane], 7); this.shake(0.06); break;
      case 'taunt': sfx.taunt(); break;
      case 'nobleIn': sfx.nobleIn(); this.nobleState = 'in'; this.nobleT = 0; this.nobleLane = e.lane; this.dust(this.lanes[e.lane], 8); break;
      case 'nobleThanks': sfx.thanks(); this.nobleState = 'out'; this.nobleT = 0; this.popups.show('+' + e.points, this.lanes[this.nobleLane], this.floor - 214, 0xffcf70, 1.05, 1.05); this.bursts.show('call:thanks', clamp(this.lanes[this.nobleLane], -this.stage.w / 2 + 128, this.stage.w / 2 - 128), this.floor - 336, 0.9, 0.95); this.sparkle(this.lanes[this.nobleLane], this.floor - 110, 16); break;
      case 'nobleHit': sfx.slap(0, false); sfx.nobleHit(); this.vibrate(60); this.slippers.swing(x, y, side, 0.9, () => {
        this.nobleState = 'hurt'; this.nobleT = 0; this.shake(0.55); this.bursts.show('call:oops', clamp(x, -this.stage.w / 2 + 165, this.stage.w / 2 - 165), this.floor - 265, 1, 1.1);
        if (e.points) this.popups.show(String(e.points), x, y - 30, 0xff9d8c, 1.35, 1.1); this.puff(this.lanes[this.nobleLane], this.floor - 90, 14); this.laugh = 1.2;
      }); break;
      case 'feverOn': sfx.fever(); this.shake(0.5); this.flashes(0.55); this.banner.show('fever', 0.8, false); break;
      case 'feverOff': break;
      case 'power': sfx.charge(e.power); this.vibrate(8); this.shake(0.05 + e.power * 0.1); this.giantPop = 1; this.sparkle(spread(90), this.floor - 330, 3); break;
      case 'phase': this.announce(e.phase); break;
    }
  }
  private giantPop = 0;
  private announce(phase: HitState['phase'] | null) {
    const { sfx, banner, state: s } = this;
    if (phase === 'intro') { banner.show(('round' + s.round) as 'round1', 1.35, true); sfx.gong(); }
    else if (phase === 'play') { banner.show('go', 0.6, false); sfx.slap(20, true); }
    else if (phase === 'break') { banner.show('timeup', 1.5, true); sfx.gong(); this.combo.show(0, 1, false); }
    else if (phase === 'finisher') { banner.show('timeup', 0.7, true); banner.show('charge', 1, true, false); sfx.gong(); }
    else if (phase === 'slam') { this.slam = { hit: false, star: false, bye: false }; }
    else if (phase === 'done' && !this.over) { this.over = true; this.finish(); }
  }
  private impact(x: number, y: number, side: number, e: Extract<HitEvent, { type: 'hit' }>, big: boolean) {
    const p = this.puppet, f = e.crit ? 1.35 : e.fever ? 1.1 : 0.92, hit = this.state.man.taken;
    const face: Face = e.crit ? 'shock' : hit >= 6 ? 'cry' : hit >= 3 ? pick(['hurt', 'dizzy', 'cry'] as const) : 'hurt';
    p.hit((x - p.x) / MAN, (y - p.y) / MAN, -side, f, face, Math.random() < 0.55);
    this.freeze = e.crit ? 0.075 : 0.034; this.shake(e.crit ? 0.42 : 0.17); this.backdrop.jolt(e.crit ? 1.5 : 0.5);
    let w = Math.floor(Math.random() * BURSTS.length); if (w === this.lastWord) w = (w + 1) % BURSTS.length; this.lastWord = w;
    const name = e.crit ? 'crit' : e.air ? 'air' : 'burst' + w, W = this.stage.w / 2 - 84;
    // 擬聲字放在頭頂外側，挨打的表情一定看得到
    this.bursts.show(name, clamp(p.x - side * (big ? 62 : 74) + spread(12), -W, W), Math.max(this.top + 128, p.y - (big ? 292 : 262) + spread(10)), big ? 0.92 : 0.6, big ? 0.5 : 0.28, true);
    this.popups.show('+' + e.points, clamp(p.x + side * 104, -W - 34, W + 34), Math.min(y - 40, p.y - 176), e.crit || e.fever ? 0xffcf70 : 0xffffff, clamp(0.62 + e.points / 150, 0.62, 1.1), 0.62, true);
    const n = this.still ? 4 : e.crit ? 20 : e.fever ? 10 : 8;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 150 + Math.random() * (e.crit ? 470 : 300); this.fx.shoot({ tex: this.tex(pick(SCRAPS)), x, y, vx: Math.cos(a) * v - side * 90, vy: Math.sin(a) * v - 150, g: 900, drag: 1.7, life: 0.6 + Math.random() * 0.5, from: 0.6 + Math.random() * 0.6, spin: spread(9), flip: 7 + Math.random() * 13 }); }
    for (let i = 0; i < (e.crit ? 9 : 5); i++) { const a = Math.random() * 6.28; this.fx.shoot({ tex: this.tex('streak'), x: x + Math.cos(a) * 34, y: y + Math.sin(a) * 34, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, drag: 7, life: 0.2, from: 0.9, to: 0.3, additive: true, alpha: 0.8, rot: a + Math.PI / 2 }); }
    this.fx.shoot({ tex: this.tex('ring'), x, y, life: 0.22, from: 0.32, to: e.crit ? 1.7 : 1.05, alpha: 0.5, additive: true });
    if (e.crit) { this.sparkle(x, y, 9); this.flashes(0.2); }
    if (hit >= 3 && Math.random() < 0.6) for (let i = 0; i < 3; i++) this.fx.shoot({ tex: this.tex('drop'), x: p.x + spread(24), y: p.y - 205, vx: spread(170), vy: -170 - Math.random() * 130, g: 950, life: 0.6, from: 0.85, to: 0.6 });
  }

  /* ---------- 小工具 ---------- */
  private shake(n: number) { if (!this.still) this.trauma = Math.min(1, this.trauma + n); }
  private flashes(n: number) { if (!this.still) this.flashA = Math.max(this.flashA, n); }
  private vibrate(ms: number) { if (!this.still) try { navigator.vibrate?.(ms); } catch { /* 不支援 */ } }
  private dust(x: number, n: number) { for (let i = 0; i < n; i++) this.fx.shoot({ tex: this.tex(pick(PUFFS)), rot: Math.random() * 6.28, x: x + spread(26), y: this.floor + 2, vx: spread(150), vy: -20 - Math.random() * 55, drag: 5, life: 0.6 + Math.random() * 0.4, from: 0.35 + Math.random() * 0.3, to: 1.3 + Math.random() * 0.7, alpha: 0.42 }); }
  private puff(x: number, y: number, n: number) { for (let i = 0; i < n; i++) this.fx.shoot({ tex: this.tex(pick(PUFFS)), rot: Math.random() * 6.28, x: x + spread(34), y: y + spread(60), vx: spread(170), vy: spread(130) - 40, drag: 4, life: 0.6 + Math.random() * 0.4, from: 0.8 + Math.random() * 0.9, to: 2.4, alpha: 0.55 }); }
  private sparkle(x: number, y: number, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 80 + Math.random() * 260; this.fx.shoot({ tex: this.tex('spark'), x: x + spread(20), y: y + spread(20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3.2, life: 0.4 + Math.random() * 0.45, from: 0.4 + Math.random() * 0.8, to: 0, spin: spread(1), additive: true, tint: pick([0xffd98a, 0xffffff]) }); } }

  /* ---------- 每一格 ---------- */
  frame(dt: number) {
    const before = this.state.phaseLeft;
    // 規則以小步推進，掉格時也不會漏事件
    for (let left = dt; left > 1e-6; left -= 1 / 60) { const o = step(this.state, Math.min(left, 1 / 60), this.ctx.random); this.state = o.state; if (o.events.length) this.handle(o.events); }
    const s = this.state; this.t += dt;
    const bpm = s.phase === 'finisher' ? 168 : [120, 132, 146][s.round - 1]! + (s.fever > 0 ? 14 : 0);
    this.beat += (dt * bpm) / 60; if (s.phase === 'play' || s.phase === 'finisher') this.sfx.music(bpm, s.fever > 0 || s.phase === 'finisher' ? 1 : 0);
    if ((s.phase === 'play' || s.phase === 'finisher') && s.phaseLeft < 5 && Math.ceil(before) !== Math.ceil(s.phaseLeft) && s.phase === 'play') this.sfx.tick();
    this.freeze = Math.max(0, this.freeze - dt); this.laugh = Math.max(0, this.laugh - dt);
    let vdt = this.freeze > 0 ? dt * 0.06 : dt; const px = this.puppet.x, py = this.puppet.y;
    if (s.phase === 'slam') vdt = this.slamFrame(vdt, dt); else this.manFrame(s);
    this.puppet.update(vdt, this.stage.app.renderer as never, this.beat);
    this.nobleFrame(dt); this.giantFrame(dt, s);
    this.backdrop.update(dt, s.fever > 0 || s.phase === 'finisher', this.still, this.under);
    this.slippers.update(dt); this.bursts.update(dt, this.puppet.x - px, this.puppet.y - py); this.popups.update(dt); this.fx.step(vdt < dt * 0.5 ? dt * 0.35 : dt); this.under.step(dt); this.banner.update(dt);
    this.combo.update(dt, s.phase === 'play' ? s.combo : 0, s.comboLeft / COMBO_SECONDS);
    this.gauge.update(dt, s.phase === 'finisher' ? s.power : s.phase === 'slam' ? 0 : s.fever > 0 ? s.fever / FEVER_SECONDS : s.charge, s.fever > 0 || s.power >= 1);
    this.trauma = Math.max(0, this.trauma - dt * 2.3); const q = this.trauma ** 2 * 20, k = this.stage.scale;
    this.stage.world.position.set(this.stage.w * k / 2 + Math.sin(this.t * 71) * q * k, Math.cos(this.t * 83) * q * k); this.stage.world.rotation = Math.sin(this.t * 63) * this.trauma ** 2 * 0.012;
    this.flashA = Math.max(0, this.flashA - dt * 4.5); this.flash.alpha = this.flashA; this.flash.visible = this.flashA > 0.01;
    this.hudFrame(dt, s);
  }
  private manFrame(s: HitState) {
    const m = s.man, p = this.puppet, k = m.hop < 1 ? m.hop : 1, e = k * k * (3 - 2 * k), arc = 4 * k * (1 - k);
    p.position.set(lerp(this.lanes[m.from], this.lanes[m.lane], e) + (s.phase === 'finisher' && !this.still ? Math.sin(this.t * 60) * (1 + s.power * 2.6) : 0), this.floor + 2 - arc * 104);
    p.alpha = 1; this.shadow.position.set(p.x, this.floor + 5); this.shadow.scale.set(1.12 - arc * 0.42); this.shadow.alpha = 0.72 - arc * 0.4; this.shadow.visible = true;
    p.pose = s.phase === 'finisher' ? 'scared' : s.phase === 'break' ? 'dizzy' : k < 1 ? 'hop' : m.taunt > 0 || this.laugh > 0 ? 'taunt' : 'idle';
    p.face = s.phase === 'finisher' ? 'scared' : s.phase === 'break' ? 'dizzy' : k < 1 ? (s.fever > 0 ? 'cry' : 'smug') : m.taunt > 0 || this.laugh > 0 ? 'taunt' : s.fever > 0 ? 'scared' : 'smug';
    if (s.phase === 'intro' && s.phaseLeft > PHASE_SECONDS.intro - 0.55 && s.round === 1) { const u = 1 - (s.phaseLeft - PHASE_SECONDS.intro + 0.55) / 0.55; p.y -= (1 - u * u) * this.floor; p.pose = 'hop'; this.dropped = false; this.shadow.alpha = u * 0.72; }
    else if (!this.dropped) { this.dropped = true; p.squash.v -= 11; this.dust(p.x, 14); this.shake(0.35); this.sfx.land(); }
  }
  private dropped = true;

  private nobleFrame(dt: number) {
    const n = this.noble, st = this.nobleState; n.visible = this.nobleShadow.visible = st !== 'none'; if (st === 'none') return;
    this.nobleT += dt; const t = this.nobleT, x = this.lanes[this.nobleLane]; 
    let y = 0, z = 1, a = 1, tilt = Math.sin(t * 4) * 0.045, h = clamp(t / 0.35);
    if (st === 'in') { z = 0.35 + 0.65 * backOut(clamp(t / 0.3), 2.4); y = -Math.abs(Math.sin(t * 4)) * 5; if (!this.state.noble) { this.nobleState = 'out'; this.nobleT = 0; } }
    else if (st === 'out') { const k = clamp(t / 0.5); y = -170 * easeIn(k); a = 1 - easeIn(k); if (k >= 1) this.nobleState = 'none'; }
    else { const k = clamp(t / 0.62); tilt = this.lastSide * -1.5 * easeOut(k); y = -90 * Math.sin(k * Math.PI) + 30 * k; a = 1 - clamp((k - 0.6) / 0.4); h = 0; if (k >= 1) this.nobleState = 'none'; }
    n.position.set(x, this.floor + 2 + y); this.nobleBody.scale.set(z * 1.12 * (2 - Math.min(1.25, z)), z * 1.12); this.nobleBody.rotation = tilt; n.alpha = a; this.halo.alpha = h * 0.9 * a;
    this.nobleShadow.position.set(x, this.floor + 5); this.nobleShadow.alpha = a; this.nobleShadow.scale.set(1.1 * Math.min(1, z));
  }
  private giantFrame(dt: number, s: HitState) {
    const g = this.giant; this.giantPop = Math.max(0, this.giantPop - dt * 7);
    if (s.phase === 'finisher') {
      const u = PHASE_SECONDS.finisher - s.phaseLeft; g.visible = u > 0.55; if (!g.visible) return;
      const z = (0.85 + s.power * 1.25) * backOut(clamp((u - 0.55) / 0.3)) * (1 + this.giantPop * 0.09); g.scale.set(z); g.alpha = 1;
      const j = this.still ? 0 : s.power * 5; g.position.set(74 + s.power * 16 + Math.sin(this.t * 67) * j, this.top + 128 + s.power * 34 + Math.cos(this.t * 59) * j + Math.sin(this.t * 4) * 5); g.rotation = -0.18 + s.power * 0.55 + Math.sin(this.t * 5) * 0.05;
    } else if (s.phase !== 'slam') g.visible = false;
  }
  /** 最後一擊的分鏡：蓄勢、砸下、壓扁、彈飛、化作星星 */
  private slamFrame(vdt: number, dt: number) {
    const s = this.state, t = PHASE_SECONDS.slam - s.phaseLeft, p = this.puppet, g = this.giant, D = 0.42, FLY = 1.12, STAR = 2.05; const pw = 0.85 + s.power * 1.25;
    g.visible = t < 1.35; this.shadow.visible = t < FLY;
    if (t < D) {
      const k = clamp(t / 0.3), d = easeIn(clamp((t - 0.3) / 0.12)); g.scale.set(pw * (1 + k * 0.2)); g.rotation = lerp(-0.18 + s.power * 0.55, 0.85, easeOut(k)) - d * 1.75;
      g.position.set(lerp(74 + s.power * 16, 118, k) - d * 104, lerp(this.top + 128, this.top + 84, k) + d * (this.floor - 150 - this.top - 84)); p.pose = 'scared'; p.face = 'cry'; p.position.set(0, this.floor + 2); p.squash.target = 1 + k * 0.08;
      return vdt;
    }
    if (!this.slam.hit) {
      this.slam.hit = true; this.sfx.slam(); this.vibrate(160); this.shake(1); this.flashes(0.72); this.backdrop.jolt(5);
      p.squash.x = 0.42; p.squash.v = -6; p.squash.target = 0.3; p.face = 'dizzy'; p.pose = 'flat'; p.hit(0, -110, -1, 1.1, 'dizzy', true); p.lean.v = 0; p.lean.x = 0;
      const y = this.floor - 130; this.fx.shoot({ tex: this.tex('ring'), x: 0, y, life: 0.34, from: 0.6, to: 3.6, alpha: 0.7, additive: true }); this.fx.shoot({ tex: this.tex('ring'), x: 0, y, life: 0.5, from: 0.4, to: 2.4, alpha: 0.4, additive: true });
      for (let i = 0; i < (this.still ? 16 : 90); i++) { const a = Math.random() * 6.28, v = 200 + Math.random() * 780; this.fx.shoot({ tex: this.tex(pick(SCRAPS)), x: spread(30), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, g: 760, drag: 1.5, life: 1 + Math.random() * 1.1, from: 0.8 + Math.random() * 0.9, spin: spread(9), flip: 7 + Math.random() * 12 }); }
      this.dust(0, 22);
    }
    if (!this.bonusShown && t - D > 0.26) { this.bonusShown = true; this.popups.show('+' + s.bonus.toLocaleString('en-US'), 0, Math.max(this.top + 118, this.floor - 402), 0xffcf70, 1.7, 1.5); }
    const u = t - D; this.finalBurst.visible = u < 0.95; this.finalBurst.position.set(-18, this.floor - 292); this.finalBurst.scale.set((u < 0.16 ? 0.4 + backOut(u / 0.16, 2.4) * 0.6 : 1 + u * 0.05)); this.finalBurst.rotation = -0.08; this.finalBurst.alpha = 1 - clamp((u - 0.72) / 0.23);
    g.position.set(14 + easeIn(clamp((u - 0.42) / 0.5)) * 260, this.floor - 118 - easeIn(clamp((u - 0.42) / 0.5)) * 190); g.rotation = -0.9 + clamp((u - 0.42) / 0.5) * 1.1; g.scale.set(pw); g.alpha = 1 - clamp((u - 0.6) / 0.3);
    if (t < FLY) { p.position.set(0, this.floor + 2); return u < 0.35 ? vdt * 0.3 : vdt; }
    const k = clamp((t - FLY) / (STAR - FLY)), e = easeOut(k); if (t - dt < FLY) { this.sfx.fly(); p.squash.target = 1; p.squash.v = 14; this.dust(0, 12); }
    const tx = -this.stage.w * 0.24, ty = this.top + 96; p.pose = 'hop'; p.face = 'dizzy';
    p.position.set(lerp(0, tx, e), lerp(this.floor + 2, ty, e)); p.extra = { z: 1 - 0.965 * e, rot: -k * 15 }; p.alpha = k < 1 ? 1 : 0;
    if (k >= 1 && !this.slam.star) { this.slam.star = true; this.sfx.twinkle(); this.fx.shoot({ tex: this.tex('spark'), x: tx, y: ty, life: 0.75, from: 4.2, to: 0, spin: 0.8, additive: true }); this.sparkle(tx, ty, 12); this.banner.show('bye', 1.32, true); this.sfx.thanks(); }
    return vdt;
  }
  private hudFrame(dt: number, s: HitState) {
    const show = s.phase === 'slam' && !this.bonusShown ? s.score - s.bonus : s.score;
    if (Math.round(this.shownScore) !== show) { const up = show > this.shownScore; this.shownScore = Math.abs(show - this.shownScore) < 1.5 ? show : damp(this.shownScore, show, 16, dt); this.hud.score.textContent = Math.round(this.shownScore).toLocaleString('en-US'); this.hud.score.style.transform = up ? `scale(${1 + clamp((show - this.shownScore) / 260, 0, 0.2)})` : ''; }
    const last = s.phase === 'finisher', left = s.phase === 'play' || last ? s.phaseLeft : s.phase === 'intro' ? ROUND_SECONDS : 0, sec = Math.ceil(left - 1e-6);
    if (sec !== this.lastTime) { this.lastTime = sec; this.hud.time.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; this.hud.timeBox.classList.toggle('late', last || (s.phase === 'play' && sec <= 5)); }
    this.hud.bar.style.transform = `scaleX(${clamp(left / (last ? PHASE_SECONDS.finisher : ROUND_SECONDS)).toFixed(4)})`;
    const r = s.phase === 'finisher' || s.phase === 'slam' ? 4 : s.round; if (r !== this.lastRound) { this.lastRound = r; this.hud.round.textContent = r === 4 ? '最後一擊' : `第 ${r} 回合，共 3 回合`; }
  }
  private finish() {
    const s = this.state, tries = s.hits + s.misses;
    this.ctx.save(null);
    this.ctx.finish({ score: s.score, headline: this.ctx.answer ? `「${this.ctx.answer}」被你打跑了` : '小人被你打跑了', parts: [...s.rounds.map((value, i) => ({ label: `第 ${i + 1} 回合`, value })), { label: '最後一擊', value: s.bonus }], notes: [`最長連拍 ${s.bestCombo} 下`, `命中率 ${tries ? Math.round((s.hits / tries) * 100) : 0}%`] });
  }
  get where() { return { lane: manLane(this.state.man), x: this.puppet.x, y: this.puppet.y }; }
  dispose() { this.puppet.dispose(); }
}
