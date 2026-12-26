import { TEETH } from '../../shell/teeth';
import photo from './img/cover.jpg';

const edge = (y: number, c: string) => `<path d="${TEETH}" fill="${c}" transform="translate(0 ${y})"/>`;
/** 封面：實際的遊戲畫面裁成圓形，印在尪仔標上 */
const NAME = '打小人';
export default `<svg viewBox="0 0 200 208" aria-hidden="true"><defs><clipPath id="c-hit"><circle cx="100" cy="100" r="86"/></clipPath></defs>${edge(8, '#8F7448')}${edge(4, '#C9AE7C')}${edge(0, '#FFFDF6')}<image href="${photo}" x="14" y="14" width="172" height="172" preserveAspectRatio="xMidYMid slice" clip-path="url(#c-hit)"/><g clip-path="url(#c-hit)"><path d="M0 136H200V200H0Z" fill="#8C150C"/><path d="M0 136H200" stroke="#F2C25A" stroke-width="4"/><text x="100" y="168" text-anchor="middle" font-size="32" fill="#FFFDF6" class="t">${NAME}</text></g><circle cx="100" cy="100" r="86" fill="none" stroke="#1B2440" stroke-width="3"/></svg>`;
