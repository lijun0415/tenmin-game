import type { GameEntry } from '../registry';
import cover from './cover.svg?raw';

/** 製作中：完成後加上 load 就會開放遊玩 */
export default {
  cover,
  meta: {
    id: 'react', title: '反應測試', category: '反應', minutes: [1, 2],
    howToPlay: '燈一亮就拍，五次平均越快越好。',
    controls: { touch: '點一下畫面', keyboard: '空白鍵' },
    score: { unit: '毫秒', better: 'lower' }, color: '#1667A8', startLabel: '開始',
  },
} satisfies GameEntry;
