import type { GameEntry } from '../registry';
import cover from './cover.svg?raw';

/** 製作中：完成後加上 load 就會開放遊玩 */
export default {
  cover,
  meta: {
    id: 'mine', title: '踩地雷', category: '邏輯', minutes: [3, 8],
    howToPlay: '數字是周圍的地雷數，避開地雷翻完全部格子。',
    controls: { touch: '點開格子，長按插旗', keyboard: '方向鍵移動，空白鍵翻開，F 插旗' },
    score: { unit: '秒', better: 'lower' }, color: '#1B2440', startLabel: '開始',
  },
} satisfies GameEntry;
