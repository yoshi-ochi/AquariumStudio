import { STAR_COUNT, PIECES_PER_STAR } from '../expedition/growth.js';
import { t } from '../i18n/i18n.js';

/**
 * 成長の表示：6つの8角星形。それぞれ8ピースで、埋まったピースを塗る（上から時計回り）。
 * mini はアイコンの上に重ねる小さな版。
 */
const R = 9.5; // 外側の頂点
const r = 4.4; // 内側の頂点
const pt = (deg, rad) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(Math.cos(a) * rad).toFixed(2)},${(Math.sin(a) * rad).toFixed(2)}`;
};
// ピース i：中心・左の内側の頂点・外側の頂点・右の内側の頂点
const PIECE_PATHS = Array.from({ length: PIECES_PER_STAR }, (_, i) => {
  const deg = i * (360 / PIECES_PER_STAR);
  return `M0,0L${pt(deg - 22.5, r)}L${pt(deg, R)}L${pt(deg + 22.5, r)}Z`;
});

function star(filled, k) {
  const parts = PIECE_PATHS.map((d, i) => `<path d="${d}" class="${i < filled ? 'on' : ''}"/>`).join('');
  const done = filled >= PIECES_PER_STAR ? ' done' : '';
  return `<svg class="oct s${k + 1}${done}" viewBox="-10 -10 20 20" aria-hidden="true">${parts}</svg>`;
}

const rows = new Map(); // 同じピース数の HTML は使い回す（一覧では数百マス分を毎回作るため）

/** pieces（0〜48）を6つの星形で表す */
export function octagrams(pieces, { mini = false } = {}) {
  const key = `${mini ? 'm' : ''}${pieces}`;
  if (!rows.has(key)) rows.set(key, row(pieces, mini));
  return rows.get(key);
}

const filledOf = (pieces, k) => Math.max(0, Math.min(PIECES_PER_STAR, pieces - k * PIECES_PER_STAR));

function row(pieces, mini) {
  const label = t('成長 {0}/{1}ピース', [pieces, STAR_COUNT * PIECES_PER_STAR]);
  if (mini) return `<span class="oct-row mini ${miniClass(pieces)}" role="img" aria-label="${label}" title="${label}"></span>`;
  const stars = Array.from({ length: STAR_COUNT }, (_, k) => star(filledOf(pieces, k), k));
  return `<span class="oct-row" role="img" aria-label="${label}" title="${label}">${stars.join('')}</span>`;
}

/**
 * 小さい版は一覧で数百マスに並ぶ。マスごとに SVG を6個（54要素）置くと開くたびに重いので、
 * ピース数ごとに1枚の背景画像にして、マスには要素を1個だけ置く。大きさは style.css の .oct-row.mini（星 9px・間 1px）。
 */
const MINI = { star: 9, gap: 1, on: '#ffd36b', off: 'rgba(255,255,255,.3)' };
const miniDone = new Set();
let miniSheet = null;

function miniClass(pieces) {
  const cls = `m${pieces}`;
  if (miniDone.has(pieces)) return cls;
  miniDone.add(pieces);
  const { star: s, gap, on, off } = MINI;
  const stars = Array.from({ length: STAR_COUNT }, (_, k) => {
    const filled = filledOf(pieces, k);
    const paths = PIECE_PATHS.map((d, i) => `<path d='${d}'${i < filled ? ` fill='${on}'` : ''}/>`).join('');
    return `<g transform='translate(${k * (s + gap) + s / 2} ${s / 2}) scale(${s / 20})'>${paths}</g>`;
  });
  const w = STAR_COUNT * s + (STAR_COUNT - 1) * gap;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${s}' viewBox='0 0 ${w} ${s}' fill='${off}'>${stars.join('')}</svg>`;
  if (!miniSheet) miniSheet = document.head.appendChild(document.createElement('style')).sheet;
  miniSheet.insertRule(`.oct-row.mini.${cls}{background-image:url("data:image/svg+xml,${encodeURIComponent(svg)}")}`, miniSheet.cssRules.length);
  return cls;
}

/** 育成カード用：6つの星形を大きく並べる */
export function octagramsDetail(pieces) {
  const cols = Array.from({ length: STAR_COUNT }, (_, k) => {
    const filled = Math.max(0, Math.min(PIECES_PER_STAR, pieces - k * PIECES_PER_STAR));
    return `<span class="oct-col">${star(filled, k)}</span>`;
  });
  return `<div class="oct-detail" role="img" aria-label="${t('成長 {0}/{1}ピース', [pieces, STAR_COUNT * PIECES_PER_STAR])}">${cols.join('')}</div>`;
}
