import type { GameEntry } from '../registry';
import cover from './cover.svg?raw';

/** 製作中：完成後加上 load 就會開放遊玩 */
export default {
  cover,
  meta: {
    id: 'memory', title: '記憶翻牌', category: '記憶', minutes: [2, 3],
    howToPlay: '翻開兩張一樣的牌就收走，用越少步越好。',
    controls: { touch: '點牌翻開', keyboard: '方向鍵移動，空白鍵翻牌' },
    score: { unit: '步', better: 'lower' }, color: '#F49BAC', startLabel: '開始',
  },
} satisfies GameEntry;
