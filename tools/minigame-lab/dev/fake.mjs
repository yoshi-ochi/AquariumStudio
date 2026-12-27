/** 画面なしで Stage を動かすための、何も描かない canvas と画像 */
import { SPRITES } from '../data/sprites.js';
const g = { addColorStop() {} };
export class FakeCtx {
  constructor() { this.depth = 0; this.globalAlpha = 1; }
  save() { this.depth++; } restore() { if (--this.depth < 0) throw new Error('restore が多い'); }
  measureText(s) { return { width: String(s).length * 12 }; }
  createLinearGradient(...a) { chk(a); return g; } createRadialGradient(...a) { chk(a); return g; } createPattern() { return g; }
  arc(...a) { chk(a); if (a[2] < 0) throw new Error('半径が負'); } ellipse(...a) { chk(a); if (a[2] < 0 || a[3] < 0) throw new Error('半径が負'); } roundRect(...a) { chk(a.slice(0, 5)); }
  drawImage(...a) { chk(a.slice(1)); }
}
const chk = (a) => { for (const v of a) if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`描く値が数でない: ${a}`); };
for (const k of ['translate', 'rotate', 'scale', 'moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'fillRect', 'strokeRect', 'clearRect', 'rect']) FakeCtx.prototype[k] = (...a) => chk(a);
for (const k of ['beginPath', 'closePath', 'fill', 'stroke', 'clip', 'setLineDash', 'strokeText', 'fillText', 'arcTo', 'setTransform', 'resetTransform']) FakeCtx.prototype[k] = () => {};
export const used = new Set();
export function fakeEnv(seed, H = 760) {
  const mem = new Map();
  return {
    seed, H, sfx: new Proxy({}, { get: () => () => {} }),
    store: { get: (k, d) => (mem.has(k) ? structuredClone(mem.get(k)) : d), set: (k, v) => mem.set(k, structuredClone(v)) },
    sprite: (id) => { const m = SPRITES[id]; if (!m) throw new Error(`画像が無い: ${id}`); used.add(id); return { src: {}, x: m[0], y: m[1], w: m[2], h: m[3] }; },
    silhouette: () => ({}), layer: (w, h) => ({ canvas: {}, ctx: new FakeCtx(), w, h }), cache: (k, w, h, fn) => { fn(new FakeCtx(), w, h); return {}; },
  };
}
