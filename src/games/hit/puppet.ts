import { Container, MeshPlane, RenderTexture, Sprite, type Renderer } from 'pixi.js';
import { Spring, clamp } from '../../engine/spring';
import { HEAD_Y, type Face } from './art';
import type { Tex } from './textures';

export type Pose = 'idle' | 'taunt' | 'hop' | 'dizzy' | 'scared' | 'flat';
/** 布偶在自己的畫布上的範圍；原點在兩腳之間的地面 */
const BOX = { x: -92, y: -226, w: 184, h: 240 };
const NX = 10, NY = 13;
const FEET = 82;
export const SIZE = 1.42;

const sprite = (tex: Tex, name: string, x = 0, y = 0) => { const t = tex(name), s = new Sprite(t); s.anchor.copyFrom(t.defaultAnchor!); s.position.set(x, y); return s; };

/**
 * 小人：塞棉花的麻布偶，手腳與頭各自是彈簧。
 * 先畫到一張貼圖，再貼上可變形的網格，挨打時布面會凹陷並產生波紋。
 */
export class Puppet extends Container {
  pose: Pose = 'idle'; face: Face = 'smug';
  /** 彈飛時的額外縮放與旋轉 */
  extra = { z: 1, rot: 0 };
  readonly squash = new Spring(1, 420, 17);
  readonly lean = new Spring(0, 150, 9);
  private rig = new Container(); private torso = new Container(); private skull = new Container();
  private arms: Container[] = []; private legs: Container[] = [];
  private jArm = [new Spring(0.5, 170, 9), new Spring(0.5, 170, 9)];
  private jLeg = [new Spring(0.06, 240, 13), new Spring(0.06, 240, 13)];
  private jHead = new Spring(0, 200, 8); private jTuft = new Spring(0, 150, 5); private bob = new Spring(0, 300, 14);
  private tuft: Sprite; private faceSprite: Sprite; private photo: Sprite | null = null; private marks: { s: Sprite; age: number }[] = []; private nextMark = 0;
  private wounds: { at: number; s: Sprite }[] = [];
  private rt: RenderTexture; private mesh: MeshPlane;
  private rest: Float32Array; private bend: Float32Array; private vel: Float32Array;
  private t = 0; private blink = 2; private hurt = 0; private hurtFace: Face = 'hurt';

  constructor(private tex: Tex, res: number) {
    super();
    const { rig, torso, skull } = this;
    rig.position.set(-BOX.x, -BOX.y - FEET);
    for (const side of [-1, 1]) {
      const leg = new Container(); leg.position.set(side * 14, 37); const l = sprite(tex, 'leg'); l.scale.x = side; leg.addChild(l); this.legs.push(leg); rig.addChild(leg);
    }
    rig.addChild(torso);
    for (const side of [-1, 1]) {
      const arm = new Container(); arm.position.set(side * 24, -22); const a = sprite(tex, 'arm'); a.scale.x = side; arm.addChild(a); this.arms.push(arm); torso.addChild(arm);
    }
    torso.addChild(sprite(tex, 'body'), sprite(tex, 'word'));
    const crease = sprite(tex, 'crease'), patch = sprite(tex, 'patch', -17, 27);
    torso.addChild(crease, patch);
    skull.position.set(0, -31);
    this.tuft = sprite(tex, 'tuft', 0, -49);
    const lump = sprite(tex, 'lump', 16, -47), lump2 = sprite(tex, 'lump', -17, -46), plaster = sprite(tex, 'plaster', 19, -34);
    lump.rotation = 0.35; lump2.rotation = -0.4; lump2.scale.set(0.8);
    this.faceSprite = sprite(tex, 'face:smug', 0, HEAD_Y);
    skull.addChild(this.tuft, lump, lump2, sprite(tex, 'head'), this.faceSprite, plaster);
    if (tex.hasPhoto) { this.photo = sprite(tex, 'photo', 0, HEAD_Y); skull.addChildAt(this.photo, skull.getChildIndex(this.faceSprite)); this.faceSprite.visible = false; }
    for (let i = 0; i < 7; i++) { const s = sprite(tex, 'print'); s.scale.set(0.3); s.visible = false; this.marks.push({ s, age: 9 }); }
    torso.addChild(skull);
    this.wounds = [{ at: 22, s: lump }, { at: 55, s: plaster }, { at: 95, s: patch }, { at: 140, s: lump2 }, { at: 190, s: crease }];

    this.rt = RenderTexture.create({ width: BOX.w, height: BOX.h, resolution: res, antialias: true });
    this.mesh = new MeshPlane({ texture: this.rt, verticesX: NX, verticesY: NY });
    this.mesh.autoResize = false;
    this.mesh.position.set(BOX.x, BOX.y);
    this.addChild(this.mesh);
    this.rest = new Float32Array(this.verts.data as Float32Array);
    this.bend = new Float32Array(this.rest.length); this.vel = new Float32Array(this.rest.length);
  }
  private get verts() { return this.mesh.geometry.getAttribute('aPosition').buffer; }

  /** 依累計挨打次數顯示傷勢（讀檔時也用） */
  setDamage(hits: number) { for (const w of this.wounds) w.s.visible = hits >= w.at; }

  /** x, y 為布偶自身座標（腳底為原點）；dir 為 -1 或 1，表示被往哪邊拍 */
  hit(x: number, y: number, dir: number, force: number, face: Face, mark: boolean) {
    this.hurt = 0.34; this.hurtFace = face;
    this.squash.v -= 5.5 * force; this.lean.v += dir * 3.4 * force;
    const high = clamp((-y - 60) / 90);
    this.jHead.v += dir * (6 + 15 * high) * force; this.bob.v += 130 * force;
    this.jArm[0]!.v += (9 + Math.random() * 14) * force; this.jArm[1]!.v += (9 + Math.random() * 14) * force;
    this.jLeg[0]!.v += (Math.random() * 7 - 1) * force; this.jLeg[1]!.v += (Math.random() * 7 - 1) * force;
    const { rest, vel } = this, px = x - BOX.x, py = y - BOX.y;
    for (let i = 0; i < rest.length; i += 2) {
      const dx = rest[i]! - px, dy = rest[i + 1]! - py, g = Math.exp(-(dx * dx + dy * dy) / 2600);
      vel[i]! += (dir * 520 + dx * 9) * g * force; vel[i + 1]! += (130 + dy * 9) * g * force;
    }
    if (mark) {
      const m = this.marks[this.nextMark]!; this.nextMark = (this.nextMark + 1) % this.marks.length;
      const onHead = y < -112, host = onHead ? this.skull : this.torso;
      const my = y + FEET + (onHead ? 31 : 0);
      host.addChildAt(m.s, Math.min(host.children.length, onHead ? 5 : 4));
      m.s.position.set(clamp(x, onHead ? -13 : -14, onHead ? 13 : 14), onHead ? clamp(my, -34, -12) : clamp(my, -12, 24));
      m.s.rotation = -dir * (0.5 + Math.random() * 0.5); m.s.visible = true; m.age = 0;
    }
  }
  flinch() { this.jHead.v += (Math.random() - 0.5) * 9; this.squash.v += 1.4; }

  update(dt: number, renderer: Renderer, beat: number) {
    this.t += dt; this.hurt = Math.max(0, this.hurt - dt);
    const { pose, t, jArm, jLeg } = this, w = Math.sin(t * 26), sway = Math.sin(beat * Math.PI);
    let a0 = 0.62, a1 = 0.62, leg = 0.07, headT = sway * 0.07, bobT = Math.abs(Math.sin(beat * Math.PI)) * -2.6;
    if (pose === 'taunt') { a0 = 2.42 + w * 0.2; a1 = 2.42 - w * 0.2; headT = Math.sin(t * 13) * 0.2; leg = 0.2; bobT = -Math.abs(Math.sin(t * 13)) * 5; }
    else if (pose === 'hop') { a0 = a1 = 1.9; leg = 0.5; headT = 0; bobT = 0; }
    else if (pose === 'dizzy') { a0 = a1 = 0.16 + Math.sin(t * 5) * 0.09; headT = Math.sin(t * 5) * 0.32; bobT = 3; }
    else if (pose === 'scared') { a0 = 2.72 + w * 0.07; a1 = 2.72 - w * 0.07; headT = Math.sin(t * 44) * 0.035; leg = 0.14; bobT = 4; }
    else if (pose === 'flat') { a0 = a1 = 1.35; leg = 0.7; headT = 0; bobT = 0; }
    jArm[0]!.target = a0; jArm[1]!.target = a1; jLeg[0]!.target = jLeg[1]!.target = leg; this.jHead.target = headT; this.bob.target = bobT;
    this.lean.target = pose === 'taunt' ? Math.sin(t * 6.5) * 0.09 : pose === 'idle' ? sway * 0.025 : 0;
    for (const s of [...jArm, ...jLeg, this.jHead, this.bob, this.squash, this.lean]) s.step(dt);
    this.jTuft.target = -this.jHead.v * 0.05 - this.lean.v * 0.05; this.jTuft.step(dt);

    this.arms[0]!.rotation = clamp(jArm[0]!.x, -0.35, 3); this.arms[1]!.rotation = -clamp(jArm[1]!.x, -0.35, 3);
    this.legs[0]!.rotation = clamp(jLeg[0]!.x, -0.3, 1.1); this.legs[1]!.rotation = -clamp(jLeg[1]!.x, -0.3, 1.1);
    this.torso.y = clamp(this.bob.x, -8, 9);
    this.skull.rotation = clamp(this.jHead.x, -0.75, 0.75); this.skull.y = -31 + clamp(this.bob.x * 0.35, -2, 4);
    this.tuft.rotation = clamp(this.jTuft.x, -0.9, 0.9);

    this.blink -= dt; if (this.blink < -0.11) this.blink = 1.4 + Math.random() * 2.6;
    const f: Face = this.hurt > 0 ? this.hurtFace : this.face === 'smug' && this.blink < 0 ? 'blink' : this.face;
    this.faceSprite.texture = this.tex('face:' + f);
    for (const m of this.marks) if (m.s.visible) { m.age += dt; m.s.alpha = clamp(1 - (m.age - 3) / 2) * 0.95; if (m.age > 5) m.s.visible = false; }

    this.ripple(dt);
    const sy = clamp(this.squash.x, 0.16, 1.5);
    const z = SIZE * this.extra.z;
    this.scale.set(z * Math.min(1.42, 1 / Math.sqrt(sy)), z * sy); this.rotation = clamp(this.lean.x, -0.6, 0.6) + this.extra.rot;
    renderer.render({ container: this.rig, target: this.rt, clear: true, clearColor: [0, 0, 0, 0] });
  }

  private ripple(dt: number) {
    const { bend: off, vel, rest } = this;
    let busy = false;
    for (let i = 0; i < vel.length; i++) if (Math.abs(vel[i]!) > 0.4 || Math.abs(off[i]!) > 0.04) { busy = true; break; }
    if (!busy) return;
    const steps = Math.max(1, Math.ceil(dt * 150)), h = dt / steps, row = NX * 2;
    for (let n = 0; n < steps; n++) {
      for (let i = 0; i < off.length; i++) {
        const v = (i >> 1), cx = v % NX, cy = (v / NX) | 0; let sum = 0, c = 0;
        if (cx > 0) { sum += off[i - 2]!; c++; } if (cx < NX - 1) { sum += off[i + 2]!; c++; }
        if (cy > 0) { sum += off[i - row]!; c++; } if (cy < NY - 1) { sum += off[i + row]!; c++; }
        vel[i]! += ((sum / c - off[i]!) * 2100 - off[i]! * 360 - vel[i]! * 13) * h;
      }
      for (let i = 0; i < off.length; i++) off[i] = clamp(off[i]! + vel[i]! * h, -26, 26);
    }
    const buf = this.verts, d = buf.data as Float32Array;
    for (let i = 0; i < d.length; i++) d[i] = rest[i]! + off[i]!;
    buf.update();
  }

  /** 觸控判定：比外形寬鬆一點；px, py 為腳底座標 */
  contains(px: number, py: number) {
    return (px * px) / (44 * 44) + ((py + 136) * (py + 136)) / (44 * 44) < 1 || (Math.abs(px) < 46 && py > -122 && py < 10) || (Math.abs(px) < 66 && py > -112 && py < -52);
  }
  /** 舞台銷毀後才呼叫：繪圖器還在時，共用的網格著色器仍綁著這張貼圖 */
  dispose() { this.rig.destroy({ children: true }); this.rt.destroy(true); }
}
