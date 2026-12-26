/** 中心與遊戲之間唯一的約定。遊戲不需要認識中心，中心也不需要認識遊戲。 */
export interface GameMeta {
  id: string;
  title: string;
  category: string;
  /** 一局大約幾分鐘 */
  minutes: [min: number, max: number];
  /** 一句話玩法 */
  howToPlay: string;
  controls: { touch: string; keyboard: string };
  score: { unit: string; better: 'higher' | 'lower' };
  /** 翻面畫面的底色，與遊戲開場底色一致，轉場才不會閃 */
  color: string;
  startLabel: string;
  /** 開始前要玩家填的一小段文字（可省略） */
  ask?: { label: string; hint: string; suggestions: string[]; maxLength: number };
  /** 角色可以換成玩家自己的圖片（可省略） */
  photo?: { label: string; hint: string };
}

export interface GameResult {
  score: number;
  headline: string;
  /** 分段成績，畫成長條 */
  parts?: { label: string; value: number }[];
  notes?: string[];
}

export interface GameContext {
  /** 0 到 1，可指定種子以便重現 */
  random(): number;
  answer: string;
  /** 玩家裁好的正方形圖片（data URL），沒有就是 null */
  photo: string | null;
  reducedMotion: boolean;
  audio: AudioBus;
  /** 保存進行中的局；label 是給玩家看的進度說明。傳 null 清除 */
  save(state: unknown, label?: string): void;
  load(): unknown;
  finish(result: GameResult): void;
}

export interface GameInstance {
  pause(): void;
  resume(): void;
  destroy(): void;
}

export interface GameModule {
  mount(el: HTMLElement, ctx: GameContext): Promise<GameInstance>;
}

export interface AudioBus {
  /** 尚未解鎖或已靜音時為 null */
  readonly ctx: AudioContext | null;
  readonly out: AudioNode | null;
}
