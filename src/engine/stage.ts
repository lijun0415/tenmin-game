// 讓 Pixi 不必動態產生程式碼，網站可以套用嚴格的內容安全政策
import 'pixi.js/unsafe-eval';
import { Application, Container } from 'pixi.js';
import { createAdapter } from './adapt';

export interface Stage {
  app: Application;
  /** 世界座標：x 以畫面中央為 0，y 由上往下 */
  world: Container;
  w: number; h: number; scale: number; resolution: number;
  start(): void; stop(): void;
  /** 銷毀繪圖器與畫布。貼圖由遊戲在這之後自行釋放 */
  destroy(): void;
}
interface Options { background: string; label: string; minW: number; minH: number; onFrame(dt: number): void; onResize(): void }

export async function createStage(host: HTMLElement, o: Options): Promise<Stage> {
  const app = new Application();
  const resolution = Math.min(window.devicePixelRatio || 1, 2.5);
  await app.init({
    preference: 'webgl', powerPreference: 'high-performance', resolution, autoDensity: true, antialias: true,
    background: o.background, width: Math.max(1, host.clientWidth), height: Math.max(1, host.clientHeight),
    autoStart: false, sharedTicker: false, eventMode: 'none', eventFeatures: { move: false, globalMove: false, click: false, wheel: false },
  });
  const canvas = app.canvas;
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', o.label);
  host.prepend(canvas);
  const world = new Container();
  app.stage.addChild(world);

  let raf = 0, last = 0, dead = false;
  const stage: Stage = {
    app, world, w: 0, h: 0, scale: 1, resolution,
    start() { if (dead || raf) return; last = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    destroy() {
      if (dead) return; dead = true;
      stage.stop(); ro.disconnect();
      app.destroy({ removeView: true }, { children: true });
    },
  };
  const adapter = createAdapter(resolution);
  function frame(t: number) {
    raf = requestAnimationFrame(frame);
    const next = adapter.frame(t - last); if (next !== null) app.renderer.resize(host.clientWidth, host.clientHeight, next);
    // 掉格或切回分頁時最多只算 0.1 秒，不補跑
    const dt = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t;
    if (dt === 0) return;
    o.onFrame(dt);
    app.renderer.render({ container: app.stage });
  }
  function fit() {
    const cw = host.clientWidth, ch = host.clientHeight;
    if (dead || !cw || !ch) return;
    app.renderer.resize(cw, ch);
    stage.scale = Math.min(cw / o.minW, ch / o.minH);
    stage.w = cw / stage.scale; stage.h = ch / stage.scale;
    world.scale.set(stage.scale); world.position.set(cw / 2, 0);
    o.onResize();
    if (!raf) app.renderer.render({ container: app.stage });
  }
  const ro = new ResizeObserver(fit);
  queueMicrotask(() => { if (!dead) { fit(); ro.observe(host); } });
  return stage;
}
