import '@fontsource/lxgw-wenkai-tc/700.css';
import '@fontsource/wdxl-lubrifont-tc/index.css';
import type { GameContext, GameInstance, GameModule } from '../../core/types';
import { createStage, type Stage } from '../../engine/stage';
import { installNumbers, uninstallNumbers } from './effects';
import './hit.css';
import { SIZE } from './puppet';
import { newGame, restore, type Lane } from './rules';
import { Scene, type Hud } from './scene';
import { Sfx } from './sfx';
import { loadTextures, type Tex } from './textures';

const KEYS: Record<string, Lane | null> = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 1, ArrowRight: 2, a: 0, s: 1, d: 2, ' ': null, Enter: null };

async function mount(el: HTMLElement, ctx: GameContext): Promise<GameInstance> {
  const box = document.createElement('div'); box.className = 'hit';
  box.innerHTML = '<div class="hit-hud"><div class="row"><div><small>分數</small><b>0</b></div><div class="time"><small></small><b></b></div></div><i><span></span></i></div>';
  el.append(box);
  const q = (s: string) => box.querySelector<HTMLElement>(s)!;
  const hud: Hud = { root: q('.hit-hud'), score: q('.row > div:first-child b'), timeBox: q('.time'), time: q('.time b'), round: q('.time small'), bar: q('i span') };

  let scene: Scene | null = null, stage: Stage | null = null, tex: Tex | null = null, running = true, dead = false;
  const off = new AbortController();
  const save = () => { const s = scene?.state; if (s && s.phase !== 'done' && s.phase !== 'slam') ctx.save(s, `第 ${s.round} 回合，${s.score.toLocaleString('en-US')} 分`); };
  const instance: GameInstance = {
    pause() { running = false; stage?.stop(); save(); },
    resume() { if (dead) return; running = true; if (scene) stage?.start(); },
    destroy() {
      if (dead) return; dead = true; running = false; off.abort();
      stage?.destroy(); scene?.dispose(); tex?.dispose(); uninstallNumbers(); box.remove();
    },
  };
  stage = await createStage(box, { background: '#14211f', label: '打小人遊戲畫面', minW: 390, minH: 700, onFrame: (dt) => scene?.frame(dt), onResize: () => scene?.layout() });
  // 載入途中玩家可能已經離開：容器不在頁面上就收掉，不再產生貼圖
  const left = () => { if (!box.isConnected) instance.destroy(); return dead; };
  if (left()) return instance;
  const px = Math.min(box.clientWidth / 390, box.clientHeight / 700) * stage.resolution;
  tex = await loadTextures(px, SIZE, ctx.answer, ctx.photo);
  if (left()) return instance;
  installNumbers(px);
  scene = new Scene(stage, tex, new Sfx(ctx.audio), ctx, hud, restore(ctx.load()) ?? newGame());
  scene.layout(); hud.score.textContent = scene.state.score.toLocaleString('en-US'); scene.frame(1e-4);

  const on = { signal: off.signal, passive: false } as const;
  box.addEventListener('pointerdown', (e) => {
    if (!running || !scene || !stage || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault(); const r = box.getBoundingClientRect();
    scene.pointer((e.clientX - r.left - r.width / 2) / stage.scale, (e.clientY - r.top) / stage.scale);
  }, on);
  // iOS：阻止雙擊縮放、長按選單
  for (const t of ['touchstart', 'touchmove', 'contextmenu', 'dblclick', 'gesturestart'] as const) box.addEventListener(t as 'touchstart', (e) => e.preventDefault(), on);
  window.addEventListener('keydown', (e) => {
    if (!running || !scene || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k === undefined) return;
    e.preventDefault(); scene.key(k);
  }, on);
  if (running) stage.start();
  if (import.meta.env.DEV || import.meta.env.MODE === 'e2e') Object.assign(window, { __hit: { scene, stage } });
  return instance;
}
export default { mount } satisfies GameModule;
