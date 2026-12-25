import type { GameMeta, GameModule } from '../core/types';
import hit from './hit';
import memory from './memory';
import mine from './mine';
import n2048 from './n2048';
import react from './react';
import snake from './snake';

export interface GameEntry {
  meta: GameMeta;
  /** 封面 SVG 原始碼 */
  cover: string;
  /** 沒有 load 表示還在製作中 */
  load?: () => Promise<{ default: GameModule }>;
}

/** 新增遊戲：建立資料夾，在這裡加一行。順序就是首頁順序。 */
export const games: GameEntry[] = [hit, react, memory, snake, mine, n2048];
