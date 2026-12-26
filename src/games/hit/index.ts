import type { GameEntry } from '../registry';
import cover from './cover';

export default {
  cover,
  load: () => import('./game'),
  meta: {
    id: 'hit', title: '打小人', category: '發洩', minutes: [3, 5],
    howToPlay: '拿藍白拖拍小人，連拍不失手分數加倍。看到貴人要收手。',
    controls: { touch: '直接拍小人', keyboard: '← ↓ → 對準左中右' },
    score: { unit: '分', better: 'higher' }, color: '#8DBDB2', startLabel: '開始打',
    ask: { label: '今天想打掉什麼？', hint: '會寫在小人胸前的符紙上，最多 4 個字，只留在這一局。', suggestions: ['加班', '塞車', '早起', '壞運氣'], maxLength: 4 },
    photo: { label: '小人的臉', hint: '圖片只留在這台裝置，不會傳到網路。' },
  },
} satisfies GameEntry;
