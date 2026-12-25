import type { AudioBus } from './types';

/** 柔性限幅：0.6 以下原樣通過，更大聲時平滑收在 0.98 以內，避免破音。輸入範圍 ±2 */
const softClip = () => {
  const n = 2049, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 4 - 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)); }
  return c;
};

/** 全站共用一個 AudioContext；必須在使用者點擊時呼叫 unlock（iOS 規定） */
export class Audio implements AudioBus {
  private ac: AudioContext | null = null; private master: GainNode | null = null; private on = true;
  get ctx() { return this.on && this.ac?.state === 'running' ? this.ac : null; }
  get out() { return this.master; }
  unlock = () => {
    if (!this.on) return;
    if (!this.ac) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      try {
        this.ac = new AC({ latencyHint: 'interactive' });
        this.master = this.ac.createGain(); this.master.gain.value = 0.8;
        const comp = this.ac.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.12;
        // WaveShaper 只接受 ±1，所以先減半，曲線內再還原
        const half = this.ac.createGain(); half.gain.value = 0.5;
        const clip = this.ac.createWaveShaper(); clip.curve = softClip();
        this.master.connect(comp).connect(half).connect(clip).connect(this.ac.destination);
      } catch { this.ac = null; return; }
    }
    if (this.ac.state !== 'running') void this.ac.resume().catch(() => 0);
  };
  setEnabled(on: boolean) { this.on = on; if (on) { if (this.ac) this.unlock(); } else void this.ac?.suspend().catch(() => 0); }
  suspend() { void this.ac?.suspend().catch(() => 0); }
}
