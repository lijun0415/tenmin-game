import type { GameEntry } from '../registry';
import cover from './cover.svg?raw';

/** 製作中：完成後加上 load 就會開放遊玩 */
export default {
  cover,
  meta: {
    id: 'snake', title: '貪食蛇', category: '街機', minutes: [2, 5],
    howToPlay: '吃糖果變長，別撞到牆和自己。',
    controls: { touch: '滑動轉彎', keyboard: '方向鍵轉彎' },
    score: { unit: '分', better: 'higher' }, color: '#1C6F63', startLabel: '開始',
  },
} satisfies GameEntry;
