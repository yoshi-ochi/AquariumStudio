import { Unit, V, at, rgb, mix, tube, blob, stick } from './floraKit.js';
import { clamp, lump, scatter, foot, mound, rock } from './slugHostParts.js';

/**
 * ウミウシが乗る海藻（slugHosts.js の KINDS に登録）。単位はウミウシの体長＝1、原点が足の裏。
 *   codium ミル：スポンジ質の太い枝が二叉に分かれて茂る。ウミウシは倒れた枝の上を這う
 *   grape  海ぶどう・センナリヅタ（イワヅタ類）：這う茎から、粒を房のように付けた枝が立つ
 *   plume  ハネモ：細い軸の両わきに、羽のように細い枝が並ぶ
 * 値 c：[暗い所, 明るい所, 先（または粒の光る所）]
 */
const swing = (v) => 0.05 * clamp(v.y / 1.1) ** 2;

export function codium(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.2 });
  const [a, b, tip] = o.c.map((h) => rgb(h));
  const skin = (n, g, v) => mix(mix(a, b, clamp(0.35 + v.y * 0.6 + (r() - 0.5) * 0.35)), tip, r() > 0.86 ? 0.5 : 0);
  const w = o.w ?? 0.13;
  // 足の下に倒れた枝：前から後ろへ1本、太く
  u.add(tube([V(-1.25, -0.24, 0.06), V(-0.7, -0.135, 0.02), V(0, -0.13, 0), V(0.65, -0.135, -0.02), V(1.15, -0.05, -0.1)], (t) => 0.135 * (t < 0.01 || t > 0.99 ? 0.4 : 1 - 0.15 * Math.abs(t - 0.5)), 9), skin);
  const grow = (p, d, len, depth) => {
    const q = p.clone().addScaledVector(d, len);
    const k = w * (0.72 + 0.12 * depth);
    u.add(tube([p, p.clone().lerp(q, 0.5).add(V((r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.05)), q], (t) => k * (1 - 0.08 * t), 7), skin, null, swing);
    u.add(blob(1), skin, at(q, d, [k * 0.95, k * (depth ? 0.8 : 1.15), k * 0.95]), swing);
    if (!depth) return;
    const side = V(-d.z + (r() - 0.5) * 0.8, 0, d.x + (r() - 0.5) * 0.8).normalize();
    for (const s of [-1, 1]) grow(q, d.clone().addScaledVector(side, s * 0.52).add(V(0, 0.14, 0)).normalize(), len * (0.72 + r() * 0.2), depth - 1);
  };
  for (const [x, z] of scatter(r, o.n ?? 7, 0.55, 1.05, 0.42)) grow(V(x, -0.16, z), V(x * 0.3, 1, z * 0.35).normalize(), (z > 0.15 ? 0.16 : 0.3) * (0.85 + r() * 0.3), 2);
  return { unit: u, seat: { y: 0 } };
}

export function grape(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.12 });
  const [a, b, tip] = o.c.map((h) => rgb(h));
  const R = o.r ?? 0.062; // 粒の半径
  const ball = (p, d, k = 1) => u.add(blob(1), (n, g, v) => mix(mix(a, b, clamp(0.4 + (v.y - p.y) / (R * 2) + (r() - 0.5) * 0.25)), tip, v.y > p.y + R * 0.62 ? 0.55 : 0), at(p, d, [R * k, R * k * 1.12, R * k]), swing);
  // 這う茎と、足の下に敷きつめた粒
  for (const z of [-0.5, 0, 0.45]) u.add(tube([V(-1.3, -0.14, z * 0.8), V(-0.5, -0.1, z), V(0.4, -0.1, z * 0.9 + 0.06), V(1.25, -0.16, z * 1.1)], (t) => (t < 0.01 || t > 0.99 ? 0.004 : 0.03), 5), b);
  for (let i = 0; i < 11; i++) for (let j = -2; j <= 2; j++) { const [x, z] = [-0.62 + 0.124 * (i + 0.5 * (j & 1)), 0.115 * j]; ball(V(x + (r() - 0.5) * 0.02, -R * 1.08 - 0.02 * r(), z), V(0, 1, 0)); }
  for (const [x, z] of scatter(r, o.n ?? 13, 0.46, 1.08, 0.24)) {
    const L = (z > 0.15 ? 0.26 : 0.55) * (0.8 + r() * 0.45);
    const d = V(x * 0.35, 1, z * 0.35).normalize();
    const p = V(x, -0.1, z);
    u.add(tube([p, p.clone().addScaledVector(d, L)], 0.022, 5), b, null, swing);
    const n = Math.round(L / 0.03);
    const e = V(d.y, -d.x, 0).normalize();
    const f = d.clone().cross(e);
    for (let k = 1; k <= n; k++) { const t = k * 2.39996; const n2 = e.clone().multiplyScalar(Math.cos(t)).addScaledVector(f, Math.sin(t)); ball(p.clone().addScaledVector(d, (L * k) / n).addScaledVector(n2, 0.07), n2, 0.9 + r() * 0.2); }
    ball(p.clone().addScaledVector(d, L + 0.03), d, 0.95);
  }
  return { unit: u, seat: { y: 0 } };
}

export function plume(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.06 });
  const [a, b, tip] = o.c.map((h) => rgb(h));
  // 足の下：短い藻が敷きつめた面
  const g = mound(1.05, (x, z) => 0.03 * lump(x * 2, z * 2, 4) * foot(x, z), { seg: 30, rings: 9, k: 3 });
  u.addFaces(g, () => mix(a, b, r() * 0.8));
  g.dispose();
  for (const [x, z] of scatter(r, o.n ?? 17, 0.44, 1.1, 0.2)) {
    const L = (z > 0.15 ? 0.32 : 0.78) * (0.75 + r() * 0.45);
    const d = V(x * 0.4 + (r() - 0.5) * 0.3, 1, z * 0.4 + (r() - 0.5) * 0.3).normalize();
    const p = V(x, -0.05, z);
    const pt = (t) => p.clone().addScaledVector(d, L * t).add(V(0.1 * L * t * t * Math.sign(x || 1), 0, 0));
    u.add(tube([pt(0), pt(0.5), pt(1)], (t) => 0.016 * (1 - 0.6 * t), 4), a, null, swing);
    const s = V(-d.z + (r() - 0.5), 0, d.x + (r() - 0.5)).normalize();
    for (let k = 0; k < 15; k++) {
      const t = 0.24 + (0.74 * k) / 14;
      const l = L * 0.3 * Math.sin(Math.PI * (0.35 + 0.6 * ((k + 1) / 16)));
      for (const e of [-1, 1]) { const w = stick(0.0085, 0.003, l, 3); u.add(w, (i, q, v) => mix(b, tip, clamp(v.distanceTo(pt(t)) / l)), at(pt(t), s.clone().multiplyScalar(e).addScaledVector(d, 0.75).normalize()), swing); w.dispose(); }
    }
  }
  return { unit: u, seat: { y: 0 } };
}
