/** 半隱式彈簧，固定細步長，任何更新率下動態一致 */
export class Spring {
  v = 0; target: number;
  constructor(public x: number, public k: number, public c: number) { this.target = x; }
  step(dt: number) {
    for (let left = dt; left > 1e-6; left -= 1 / 180) {
      const h = Math.min(left, 1 / 180);
      this.v += ((this.target - this.x) * this.k - this.v * this.c) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 與更新率無關的趨近 */
export const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeIn = (t: number) => t * t * t;
export const backOut = (t: number, s = 1.9) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
