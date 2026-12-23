import { V, rgb, mix, tube, disc } from './floraKit.js';

/** ウミウシの乗る台（slugHosts.js）に共通の部品：台の岩、でこぼこの面、点の散らし方、枝分かれ。単位はウミウシの体長＝1 */
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** ウミウシの下からの離れ具合：0 足の下 〜 1 離れた所 */
export const foot = (x, z) => smooth(0.8, 1.35, Math.hypot(x / 0.62, z / 0.3));
export const lump = (x, z, k) => Math.sin(x * 4.1 + k) * Math.cos(z * 3.7 - k * 1.3) * 0.6 + Math.sin(x * 9.3 - z * 7.1 + k * 2.1) * 0.4;
const ROCK = [0x5f5a50, 0x746b5c, 0x66633f]; // 岩と、短い藻の付いた所。石灰藻は入れない（着底する相手ではないことが多い。ユーザーの指示）

/** 足の下を避けて散らした点（半径 r0〜r1） */
export function scatter(r, n, r0, r1, gap) {
  const out = [];
  for (let k = 0; k < n * 14 && out.length < n; k++) {
    const a = r() * TAU;
    const d = Math.sqrt(r0 * r0 + r() * (r1 * r1 - r0 * r0));
    const p = [Math.cos(a) * d, Math.sin(a) * d];
    if (foot(...p) > 0.85 && out.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > gap)) out.push(p);
  }
  return out;
}

/** でこぼこの円い面。h(x, z) が高さ、輪郭は edge だけ不ぞろい。縁は drop まで落とす */
export function mound(R, h, { seg = 22, rings = 8, edge = 0.14, drop = 0.16, k = 0 } = {}) {
  const g = disc(1, seg, rings);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const t = Math.hypot(p.getX(i), p.getZ(i));
    const q = R * t * (1 + edge * t * (Math.sin(a * 3 + k) * 0.6 + Math.sin(a * 5 - k * 2) * 0.4));
    const x = Math.cos(a) * q;
    const z = Math.sin(a) * q;
    p.setXYZ(i, x, h(x, z) - drop * smooth(0.8, 1, t), z);
  }
  return g;
}

/** 台になる岩（いちばん下）。上面は top */
export function rock(u, r, { R = 1.5, top = -0.07, k = 1 } = {}) {
  const c = ROCK.map((h) => rgb(h));
  const g = mound(R, (x, z) => top + lump(x, z, k) * 0.06 * foot(x, z) - 0.1 * smooth(0.7, R, Math.hypot(x, z)), { seg: 18, rings: 5, edge: 0.2, drop: 0.45, k });
  u.addFaces(g, (m) => { const s = r(); return mix(mix(c[0], c[1], s), c[2], lump(m.x, m.z, 5) > 0.35 ? 0.7 : 0); });
  g.dispose();
}

/** 枝分かれする軸。tip(位置, 向き) を枝先ごとに呼ぶ */
export function branch(u, r, p, dir, len, w, depth, o, tip) {
  const q = p.clone().addScaledVector(dir, len);
  const mid = p.clone().lerp(q, 0.5).add(V((r() - 0.5) * 0.12 * len, 0, (r() - 0.5) * 0.12 * len));
  u.add(tube([p, mid, q], (t) => w * (1 - 0.35 * t), 4), o.stem, null, (v) => 0.05 * clamp(v.y / 1.2) ** 2);
  if (!depth) return tip(q, dir);
  for (let k = 0; k < o.fork; k++) {
    const a = (k / o.fork) * TAU + r() * 2;
    branch(u, r, q, dir.clone().multiplyScalar(1).add(V(Math.cos(a) * o.open, 0.18, Math.sin(a) * o.open)).normalize(), len * (0.68 + r() * 0.2), w * 0.68, depth - 1, o, tip);
  }
}
