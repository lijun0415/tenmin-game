import type { AudioBus } from './types';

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
        this.master.connect(comp).connect(this.ac.destination);
      } catch { this.ac = null; return; }
    }
    if (this.ac.state !== 'running') void this.ac.resume().catch(() => 0);
  };
  setEnabled(on: boolean) { this.on = on; if (on) { if (this.ac) this.unlock(); } else void this.ac?.suspend().catch(() => 0); }
  suspend() { void this.ac?.suspend().catch(() => 0); }
}
