import type { GameEntry } from '../registry';
import cover from './cover.svg?raw';

/** 製作中：完成後加上 load 就會開放遊玩 */
export default {
  cover,
  meta: {
    id: 'n2048', title: '2048', category: '益智', minutes: [5, 10],
    howToPlay: '相同數字撞在一起會合併，湊出 2048。',
    controls: { touch: '滑動推數字', keyboard: '方向鍵推數字' },
    score: { unit: '分', better: 'higher' }, color: '#D8311F', startLabel: '開始',
  },
} satisfies GameEntry;
