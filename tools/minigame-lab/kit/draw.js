export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, k) => a + (b - a) * k;
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const ease = { out: (k) => 1 - (1 - k) ** 3, inOut: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 };
export const FONT = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Yu Gothic UI",sans-serif';

export function txt(c, s, x, y, { size = 16, color = '#fff', align = 'center', base = 'alphabetic', weight = 700, stroke, sw = 4, maxW } = {}) {
  s = String(s);
  c.font = `${weight} ${size}px ${FONT}`;
  if (maxW) { const w = c.measureText(s).width; if (w > maxW) c.font = `${weight} ${size * maxW / w}px ${FONT}`; }
  c.textAlign = align; c.textBaseline = base;
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = color; c.fillText(s, x, y);
}
/** 折り返して書く。書いた行数を返す（日本語なので1文字ずつ） */
export function para(c, s, x, y, w, { size = 14, lh = 1.5, ...o } = {}) {
  c.font = `${o.weight ?? 700} ${size}px ${FONT}`;
  const lines = []; let line = '';
  for (const ch of String(s)) { if (ch === '\n' || c.measureText(line + ch).width > w) { lines.push(line); line = ch === '\n' ? '' : ch; } else line += ch; }
  if (line) lines.push(line);
  lines.forEach((l, i) => txt(c, l, x, y + i * size * lh, { size, ...o }));
  return lines.length;
}
/** 角丸の四角。色を渡すと塗る */
export function rr(c, x, y, w, h, r, fill, stroke, sw = 2) {
  c.beginPath(); c.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2)));
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw; c.stroke(); }
}
export function circ(c, x, y, r, fill, stroke, sw = 2) {
  c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw; c.stroke(); }
}
export function line(c, pts, color, w = 3, { close = false, dash, cap = 'round' } = {}) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath();
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; if (dash) c.setLineDash(dash); c.stroke(); if (dash) c.setLineDash([]);
}
export function poly(c, pts, fill) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); }
export function grad(c, y0, y1, stops) { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }

const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** 海の中の背景：濃淡・光の筋・遠い岩・砂地・泡。cam は横に流れる量 */
export function sea(c, g, { top = '#4fc0d8', mid, bottom = '#0d4a72', rays = 0.13, floor = '#e3cf9f', floorH = 70, far = 'rgba(8,58,92,.35)', bubbles = 14, cam = 0 } = {}) {
  const { W, H, t } = g;
  c.fillStyle = grad(c, 0, H, mid ? [top, mid, bottom] : [top, bottom]); c.fillRect(-20, -20, W + 40, H + 40);
  if (rays) for (let i = 0; i < 6; i++) {
    const x = ((i * 97 + Math.sin(t * 0.17 + i * 2.1) * 34) % (W + 80)) - 20, w = 26 + 20 * hash(i + 3), a = rays * (0.55 + 0.45 * Math.sin(t * 0.5 + i * 1.7));
    c.fillStyle = `rgba(255,255,255,${Math.max(0, a).toFixed(3)})`; c.beginPath(); c.moveTo(x, -20); c.lineTo(x + w, -20); c.lineTo(x + w - 90, H * 0.8); c.lineTo(x - 150, H * 0.8); c.fill();
  }
  if (far) for (const [k, dy, sp] of [[0.5, 60, 0.25], [1, 26, 0.5]]) {
    c.fillStyle = far; c.beginPath(); c.moveTo(-20, H + 20);
    for (let x = -20; x <= W + 20; x += 26) { const u = (x + cam * sp) / 74 + k * 9; c.lineTo(x, H - floorH - dy * (0.45 + 0.55 * (Math.sin(u) * 0.5 + Math.sin(u * 2.3) * 0.3 + 0.5))); }
    c.lineTo(W + 20, H + 20); c.fill();
  }
  if (floor) {
    c.fillStyle = floor; c.beginPath(); c.moveTo(-20, H + 20);
    for (let x = -20; x <= W + 20; x += 20) c.lineTo(x, H - floorH + Math.sin((x + cam) / 58) * 7);
    c.lineTo(W + 20, H + 20); c.fill();
    c.strokeStyle = 'rgba(120,88,40,.16)'; c.lineWidth = 3;
    for (let r = 0; r < 3; r++) { c.beginPath(); for (let x = -20; x <= W + 20; x += 14) c.lineTo(x, H - floorH + 22 + r * 17 + Math.sin((x + cam) / 34 + r * 2) * 3); c.stroke(); }
  }
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.4;
  for (let i = 0; i < bubbles; i++) { const v = 18 + 30 * hash(i), y = H - ((t * v + hash(i + 40) * H) % (H + 30)), x = ((hash(i + 80) * W - cam * 0.6 + Math.sin(t + i) * 7) % W + W) % W; c.beginPath(); c.arc(x, y, 1.6 + 3.4 * hash(i + 9), 0, 7); c.stroke(); }
}
/** ゆれる海藻 */
export function weed(c, x, y, h, t, color = '#2f8f5b', n = 3) {
  c.strokeStyle = color; c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 11, hh = h * (0.7 + 0.3 * hash(i + x)); c.lineWidth = 7 - i % 2 * 2; c.beginPath(); c.moveTo(px, y); const s = Math.sin(t * 1.3 + x * 0.05 + i) * 13; c.bezierCurveTo(px - s, y - hh * 0.35, px + s, y - hh * 0.7, px + s * 1.4, y - hh); c.stroke(); }
}
/** 面で割った岩（生き物の絵とそろえてローポリ） */
export function rock(c, x, y, w, h, seed = 1, base = [92, 104, 118]) {
  const n = 9, pts = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI, r = 0.82 + 0.26 * hash(seed * 7 + i); pts.push([x + Math.cos(a) * w / 2 * r, y - Math.sin(a) * h * r]); }
  const cx = x + (hash(seed) - 0.5) * w * 0.3, cy = y - h * 0.42;
  const col = (k) => `rgb(${base.map((v) => Math.round(v * k)).join()})`;
  for (let i = 0; i < n; i++) poly(c, [[cx, cy], pts[i], pts[i + 1]], col(0.72 + 0.5 * (1 - i / n) + 0.12 * hash(seed + i * 3)));
  poly(c, [[cx, cy], pts[n], [x + w / 2 * 0.9, y + 2], [x - w / 2 * 0.9, y + 2], pts[0]], col(0.68));
}
/** 枝サンゴ */
export function coral(c, x, y, h, color = '#f0788c', seed = 1) {
  c.strokeStyle = color; c.lineCap = 'round';
  const br = (px, py, a, l, w, d) => { const nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); if (d) { br(nx, ny, a - 0.35 - 0.3 * hash(seed + d), l * 0.74, w * 0.78, d - 1); br(nx, ny, a + 0.35 + 0.3 * hash(seed + d * 5), l * 0.74, w * 0.78, d - 1); } };
  br(x, y, -Math.PI / 2, h * 0.36, h * 0.15, 3);
}
