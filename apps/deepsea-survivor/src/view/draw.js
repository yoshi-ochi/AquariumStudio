import { clamp, TAU } from '../core/math.js';

export const FONT = '"Hiragino Maru Gothic ProN","M PLUS Rounded 1c","Yu Gothic UI",system-ui,sans-serif';
export function txt(c, s, x, y, { size = 16, color = '#fff', align = 'center', base = 'alphabetic', weight = 800, stroke, sw = 4, maxW } = {}) {
  c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = base;
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw; c.lineJoin = 'round'; c.strokeText(s, x, y, maxW); }
  c.fillStyle = color; c.fillText(s, x, y, maxW);
}
export function rr(c, x, y, w, h, r, fill, stroke, sw = 2) {
  c.beginPath(); c.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2)));
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw; c.stroke(); }
}
export function circ(c, x, y, r, fill, stroke, sw = 2) {
  c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw; c.stroke(); }
}
export function bar(c, x, y, w, h, k, color, back = 'rgba(4,20,32,.6)') {
  rr(c, x, y, w, h, h / 2, back);
  const v = w * clamp(k, 0, 1);
  if (v > h * 0.6) rr(c, x, y, Math.max(h, v), h, h / 2, color);
}
const glows = new Map();
/** 中心が明るく、外へ消える光の玉（作り置き）。stops：[位置, 色] の並び */
export function glow(c, key, stops, x, y, r, alpha = 1) {
  let k = glows.get(key);
  if (!k) {
    k = document.createElement('canvas'); k.width = k.height = 128;
    const g = k.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [p, col] of stops) q.addColorStop(p, col);
    g.fillStyle = q; g.fillRect(0, 0, 128, 128); glows.set(key, k);
  }
  if (alpha !== 1) c.globalAlpha = alpha;
  c.drawImage(k, x - r, y - r, r * 2, r * 2);
  if (alpha !== 1) c.globalAlpha = 1;
}
