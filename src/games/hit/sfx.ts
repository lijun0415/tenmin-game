import type { AudioBus } from '../../core/types';

/** 全部即時合成，不載入音檔。節拍以遊戲時間推進，暫停時自然停止。 */
export class Sfx {
  private noise: AudioBuffer | null = null; private nextBeat = 0; private step = 0; private from: AudioContext | null = null;
  constructor(private bus: AudioBus) {}

  private env(g: number, t: number, attack: number, decay: number, to?: AudioNode) {
    const ac = this.bus.ctx!, n = ac.createGain();
    n.gain.setValueAtTime(0.0001, t); n.gain.exponentialRampToValueAtTime(g, t + attack); n.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    n.connect(to ?? this.bus.out!); return n;
  }
  private hiss(t: number, g: number, decay: number, freq: number, q = 0.8, type: BiquadFilterType = 'bandpass', sweep = 1, attack = 0.001) {
    const ac = this.bus.ctx!;
    if (!this.noise || this.from !== ac) {
      this.from = ac; this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + attack + decay); f.Q.value = q;
    s.connect(f).connect(this.env(g, t, attack, decay)); s.start(t, Math.random() * 0.4); s.stop(t + attack + decay + 0.03);
  }
  private tone(t: number, g: number, f0: number, f1: number, decay: number, type: OscillatorType = 'sine', attack = 0.002) {
    const o = this.bus.ctx!.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + attack + decay);
    o.connect(this.env(g, t, attack, decay)); o.start(t); o.stop(t + attack + decay + 0.03);
  }
  private play(fn: (t: number) => void) { const ac = this.bus.ctx; if (ac && this.bus.out) fn(ac.currentTime + 0.001); }

  /** 拖鞋打在紙板上：脆的一聲加上低頻厚度，連拍越高音越亮 */
  slap(combo: number, crit: boolean) {
    this.play((t) => {
      const k = (1 + Math.min(combo, 50) * 0.007) * (0.94 + Math.random() * 0.12);
      this.hiss(t, 0.85, 0.055, 2300 * k, 0.6); this.hiss(t, 0.4, 0.02, 5200 * k, 0.7, 'highpass'); this.hiss(t + 0.012, 0.3, 0.11, 900 * k, 1.1, 'bandpass', 0.5);
      this.tone(t, 0.75, 210 * k, 70, 0.09);
      if (crit) { this.tone(t, 0.2, 1318, 1318, 0.3, 'triangle'); this.tone(t + 0.045, 0.2, 1976, 1976, 0.36, 'triangle'); }
    });
  }
  whiff() { this.play((t) => this.hiss(t, 0.3, 0.13, 700, 1.2, 'bandpass', 2.6, 0.03)); }
  hop() { this.play((t) => this.tone(t, 0.14, 300, 620, 0.13, 'triangle')); }
  land() { this.play((t) => { this.tone(t, 0.24, 150, 70, 0.07); this.hiss(t, 0.1, 0.05, 500, 0.8); }); }
  /** 得意的「嘿嘿嘿」 */
  taunt() { this.play((t) => { for (let i = 0; i < 4; i++) this.tone(t + i * 0.1, 0.09, 560 - i * 34, 430 - i * 30, 0.07, 'square', 0.006); }); }
  nobleIn() { this.play((t) => [784, 988, 1175, 1568].forEach((f, i) => this.tone(t + i * 0.07, 0.13, f, f, 0.42, 'triangle'))); }
  thanks() { this.play((t) => [1175, 1568, 1976].forEach((f, i) => this.tone(t + i * 0.08, 0.13, f, f, 0.5, 'triangle'))); }
  nobleHit() { this.play((t) => { this.gongAt(t, 0.4, 0.8); this.tone(t, 0.26, 330, 110, 0.5, 'sawtooth'); }); }
  break() { this.play((t) => this.tone(t, 0.12, 420, 170, 0.22, 'triangle')); }
  fever() { this.play((t) => { this.hiss(t, 0.45, 0.6, 400, 0.7, 'bandpass', 8, 0.12); [392, 523, 659, 784].forEach((f, i) => this.tone(t + i * 0.055, 0.14, f, f, 0.36, 'sawtooth')); this.gongAt(t + 0.2, 0.3, 1.1); }); }
  gong() { this.play((t) => this.gongAt(t, 0.42, 1.7)); }
  charge(p: number) { this.play((t) => { this.tone(t, 0.26, 180 + p * 520, 240 + p * 700, 0.07, 'square'); this.hiss(t, 0.2, 0.03, 2600, 0.8); }); }
  slam() { this.play((t) => { this.hiss(t, 1, 0.16, 1700, 0.45); this.hiss(t, 0.7, 0.6, 420, 0.6, 'lowpass', 0.3); this.tone(t, 1, 170, 32, 0.75); this.gongAt(t, 0.5, 2.4); }); }
  fly() { this.play((t) => this.tone(t, 0.15, 480, 1750, 0.95, 'sine', 0.05)); }
  twinkle() { this.play((t) => { this.tone(t, 0.22, 2637, 2637, 0.55, 'triangle'); this.tone(t + 0.07, 0.15, 3520, 3520, 0.7, 'sine'); }); }
  tick() { this.play((t) => this.tone(t, 0.16, 1200, 900, 0.045, 'square')); }
  private gongAt(t: number, g: number, d: number) { [1, 1.48, 2.02, 2.76, 3.41].forEach((k, i) => this.tone(t, (g * 0.4) / (i + 1), 186 * k, 180 * k, d / (1 + i * 0.3), 'sine')); this.hiss(t, g * 0.22, 0.12, 3800, 0.7); }

  /** 太鼓與木魚的背景節奏 */
  music(bpm: number, intensity: number) {
    const ac = this.bus.ctx; if (!ac || !this.bus.out) { this.nextBeat = 0; return; }
    if (this.nextBeat < ac.currentTime) this.nextBeat = ac.currentTime + 0.03;
    const sixteenth = 15 / bpm;
    while (this.nextBeat < ac.currentTime + 0.13) {
      const t = this.nextBeat, i = this.step % 32, b = i % 16;
      if (b === 0 || b === 6 || b === 10) this.tone(t, b === 0 ? 0.34 : 0.22, 105, 46, 0.19);
      if (b === 4 || b === 12) { this.tone(t, 0.1, 340, 210, 0.07, 'triangle'); this.hiss(t, 0.07, 0.05, 1900, 0.8); }
      if (b % 4 === 2) this.tone(t, 0.055, 930, 880, 0.045, 'triangle');
      if (i === 27 || i === 29 || i === 30) this.tone(t, 0.08, 1160, 1080, 0.045, 'triangle');
      if (intensity > 0) { if (b % 2 === 0) this.hiss(t, 0.045, 0.03, 7200, 0.7, 'highpass'); if (b === 3 || b === 11 || b === 14) this.tone(t, 0.2, 130, 58, 0.13); }
      this.nextBeat += sixteenth; this.step++;
    }
  }
}
