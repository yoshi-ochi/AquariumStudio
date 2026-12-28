import { circ, bar, glow } from './draw.js';
import { ARMS } from '../data/powers.js';
import { HEROES } from '../data/heroes.js';
import { orbs } from '../game/arms.js';
import { clamp, TAU } from '../core/math.js';

const RED = [[0, 'rgba(255,110,90,.42)'], [0.55, 'rgba(255,110,90,.2)'], [1, 'rgba(255,110,90,0)']];
const WARM = [[0, 'rgba(255,240,200,.34)'], [1, 'rgba(255,240,200,0)']];
const SHOT = [[0, '#fffbe6'], [0.3, 'rgba(255,226,122,.8)'], [1, 'rgba(255,226,122,0)']];
/** 光の粒（大きいほど多い） */
const GEMS = [[4, 'g3', 15, '#fff6cf', '255,212,90'], [1, 'g2', 12, '#e2ffe9', '120,240,180'], [0, 'g1', 9.5, '#e4fbff', '110,224,245']]
  .map(([min, key, r, core, rgb]) => ({ min, key, r, stops: [[0, core], [0.26, core], [0.38, `rgba(${rgb},.75)`], [1, `rgba(${rgb},0)`]] }));

/** 海の中（主人公を中心に、海の座標で描く）。明かりの外は最後に暗くする */
export function drawWorld(c, w, sprites, t, H) {
  const seen = (x, y, m) => Math.abs(x - w.x) < 195 + m && Math.abs(y - w.y) < H / 2 + m;
  for (const q of w.inks) circ(c, q.x, q.y, q.r * Math.min(1, q.t * 2), 'rgba(14,12,44,.66)', 'rgba(138,154,216,.45)', 2);
  if (w.arms.glow) { const R = ARMS.glow.radius(w.arms.glow) + Math.sin(w.T * 8) * 2; circ(c, w.x, w.y, R, 'rgba(127,224,240,.12)', 'rgba(127,224,240,.45)', 2); }
  for (const q of w.gems) if (seen(q.x, q.y, 16)) { const k = GEMS.find((g) => q.xp > g.min) ?? GEMS[2]; glow(c, k.key, k.stops, q.x, q.y, k.r * (1 + 0.12 * Math.sin(t * 5 + q.x))); }
  for (const f of w.foes) if (seen(f.x, f.y, f.w)) foe(c, f, sprites, t);
  arms(c, w, sprites);
  hero(c, w, sprites, t);
}
function foe(c, f, sprites, t) {
  glow(c, 'foe', RED, f.x, f.y, f.r * 1.7 + 6);
  const o = { flip: f.flip, rot: Math.sin(t * 6 + f.n) * 0.08 };
  sprites.draw(c, f.spr, f.x, f.y, f.w, o);
  if (f.hit > 0) sprites.draw(c, f.spr, f.x, f.y, f.w, { ...o, white: true, alpha: 0.75 });
  if (f.boss) bar(c, f.x - 50, f.y - f.r - 22, 100, 8, f.hp / f.max, '#ff8d6a');
}
function arms(c, w, sprites) {
  for (const v of w.waves) { c.strokeStyle = `rgba(255,178,154,${clamp(v.t * 1.6, 0, 1)})`; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(v.x, v.y, v.r, v.a - 0.95, v.a + 0.95); c.stroke(); }
  for (const s of w.shots) glow(c, 'shot', SHOT, s.x, s.y, 13);
  for (const b of w.bolts) bolt(c, b);
  for (const o of orbs(w)) sprites.draw(c, 'harisenbon', o.x, o.y, 38, { rot: o.a });
}
function bolt(c, b) {
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(...b.pts[0]);
  for (let i = 1; i < b.pts.length; i++) {
    const [x0, y0] = b.pts[i - 1], [x1, y1] = b.pts[i];
    c.lineTo((x0 + x1) / 2 + Math.sin(i * 9 + b.t * 90) * 12, (y0 + y1) / 2 + Math.cos(i * 5 + b.t * 80) * 12); c.lineTo(x1, y1);
  }
  c.strokeStyle = 'rgba(201,179,255,.55)'; c.lineWidth = 8; c.stroke();
  c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.stroke();
}
/** 主人公。体力は下の帯、次のレベルまでの光は体のまわりの輪で見せる */
function hero(c, w, sprites, t) {
  const h = HEROES[w.hero], k = w.hp / w.hpMax;
  glow(c, 'hero', WARM, w.x, w.y, 62);
  if (w.inv <= 0 || w.ended || Math.sin(w.inv * 50) > 0) sprites.draw(c, w.hero, w.x, w.y, h.w, { flip: w.face < 0, rot: w.moving ? Math.sin(t * 12) * 0.1 : Math.sin(t * 2) * 0.04 });
  c.lineWidth = 3.5; c.lineCap = 'round';
  c.strokeStyle = 'rgba(127,224,240,.16)'; c.beginPath(); c.arc(w.x, w.y, 39, 0, TAU); c.stroke();
  const p = clamp(w.xp / w.need, 0, 1);
  if (p > 0.01) { c.strokeStyle = '#7fe0f0'; c.beginPath(); c.arc(w.x, w.y, 39, -Math.PI / 2, -Math.PI / 2 + p * TAU); c.stroke(); }
  bar(c, w.x - 26, w.y + 47, 52, 6, k, k < 0.35 ? '#ff8d6a' : '#8fe29a');
}
/** 明かりの届かない所を暗くする。r：見える半径 */
export function drawDark(c, W, H, r) {
  const x = W / 2, y = H / 2, S = Math.hypot(W, H) / 2 + 30;
  glow(c, 'dark', [[0, 'rgba(1,6,16,0)'], [0.42, 'rgba(1,6,16,0)'], [0.8, 'rgba(1,6,16,.62)'], [1, 'rgba(1,6,16,.8)']], x, y, r);
  if (r >= S) return;
  c.fillStyle = 'rgba(1,6,16,.8)'; c.beginPath(); c.rect(-30, -30, W + 60, H + 60); c.rect(x - r, y - r, r * 2, r * 2); c.fill('evenodd');
}
