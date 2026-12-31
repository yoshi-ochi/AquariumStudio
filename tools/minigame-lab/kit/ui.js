import { txt, rr, circ, clamp } from './draw.js';

/** 別アプリの試作で使う、画面の部品 */
/** コインの数 */
export function coins(c, n, x, y, o = {}) { const { size = 17, align = 'left', color = '#fff' } = o, s = Math.floor(n).toLocaleString('ja-JP'), w = s.length * size * 0.62 + size * 1.2, x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2; circ(c, x0 + size * 0.5, y, size * 0.5, '#ffd44f', '#c98a12', 2); circ(c, x0 + size * 0.5, y, size * 0.22, '#f0b429'); txt(c, s, x0 + size * 1.2, y + 1, { size, align: 'left', base: 'middle', weight: 800, color }); }
/** 帯の目盛り */
export function bar(c, x, y, w, h, k, color, back = 'rgba(4,20,32,.5)') { rr(c, x, y, w, h, h / 2, back); const v = w * clamp(k, 0, 1); if (v > h * 0.6) rr(c, x, y, Math.max(h, v), h, h / 2, color); }
/** 面。題と本文を置く土台 */
export function panel(c, x, y, w, h, o = {}) { const { color = '#0d3a52', r = 20, edge } = o; rr(c, x, y, w, h, r, color, edge, edge ? 3 : 0); }
/** 薄い幕 */
export function veil(c, g, k = 0.6, color = '4,20,34') { c.fillStyle = `rgba(${color},${k})`; c.fillRect(-20, -20, g.W + 40, g.H + 40); }
/** 進み具合の保存。const save = saver(g, 's01', {…初期値}) → save.d を書き換えて save() */
export function saver(g, key, init) { const f = () => g.store.set(key, f.d); f.d = { ...structuredClone(init), ...g.store.get(key, {}) }; return f; }
/** 枠に収まる幅（縦長の絵がはみ出さない） */
export const fitW = (g, id, w, h) => Math.min(w, h / g.ratio(id));
