import { t } from '../i18n/i18n.js';
import './shotWait.css';

/** 泳ぐ絵：1コマの大きさと、横に並べたコマの数（tools/thumbs/bakeSwim.js でゲームのモデルから焼く） */
export const SWIM = { w: 216, h: 162, n: 16 };
/** 準備中の画面に出す生き物。sec：1周期を流す秒 */
export const SWIMMERS = [
  { id: 'hakofugu', sec: 1 },
  { id: 'kumanomi', sec: 0.8 },
  { id: 'aoumigame', sec: 2 },
  { id: 'mendako', sec: 0.9 },
  { id: 'mizukurage', sec: 1.5 },
];

const src = (id) => `${import.meta.env.BASE_URL}thumbs/w_${id}.webp`;
let loaded = null;
/** 絵を先に読んでおく（撮影の構図を決めている間に） */
export const preloadWait = () => (loaded ??= SWIMMERS.map(({ id }) => Object.assign(new Image(), { src: src(id) })));

/** 泳ぐ1匹。cls：動き方と大きさ（shotWait.css） */
const swimmer = (id, cls) => `<span class="sw-one ${cls}"><span class="sw-strip" style="--sec:${SWIMMERS.find((s) => s.id === id).sec}s"><img src="${src(id)}" alt=""></span></span>`;

/**
 * 動画を準備している間の画面：ゲームの生き物が横切り、ハコフグが進み具合の先頭を泳ぐ。
 * 書き出しで重い間も動くように、絵（コマの並び）を CSS だけで動かす。進み具合は親の --k（0〜1）
 */
export const waitHtml = () => `
  <div class="shot-wait">
    <div class="sw-sea" aria-hidden="true">
      ${swimmer('aoumigame', 'sw-turtle')}
      ${swimmer('mizukurage', 'sw-jelly')}
      ${swimmer('kumanomi', 'sw-clown a')}
      ${swimmer('kumanomi', 'sw-clown b')}
      ${swimmer('mendako', 'sw-mendako')}
      ${[12, 34, 57, 78, 91].map((x, i) => `<i class="sw-bubble" style="left:${x}%;--s:${5 + ((i * 3) % 7)}px;animation-delay:${-i * 1.3}s"></i>`).join('')}
    </div>
    <div class="sw-track"><div class="shot-bar"><i></i></div>${swimmer('hakofugu', 'sw-lead')}</div>
    <b>${t('準備しています…')}</b>
    <small></small>
  </div>`;
