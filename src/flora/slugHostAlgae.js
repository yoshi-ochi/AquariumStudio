import { Unit, V, at, rgb, mix, tube, blob, stick } from './floraKit.js';
import { TAU, clamp, smooth, lump, scatter, foot, mound, rock } from './slugHostParts.js';

/**
 * ウミウシが乗る海藻（slugHosts.js の KINDS に登録）。単位はウミウシの体長＝1、原点が足の裏。
 *   codium ミル：スポンジ質の太い枝が二叉に分かれて茂る。ウミウシは倒れた枝の上を這う
 *   grape  海ぶどう・センナリヅタ（イワヅタ類）：這う茎から、粒を房のように付けた枝が立つ
 *   plume  ハネモ：細い軸の両わきに、羽のように細い枝が並ぶ
 *   disks  サボテングサ（Halimeda）：石灰質の平たい節が、鎖のようにつながって枝分かれする
 *   laurel ソゾなどの紅藻：丸い枝に、こぶのような短い小枝がらせんに付く
 *   grass  アマモ：根元から細長いリボンの葉が立つ
 *   kelp   オオウキモ（Macrocystis）などのコンブの葉：しわのある長い葉の面。付け根に気胞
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
  const ball = (p, d, k = 1) => u.add(blob(o.ball ?? 1), (n, g, v) => mix(mix(a, b, clamp(0.4 + (v.y - p.y) / (R * 2) + (r() - 0.5) * 0.25)), tip, v.y > p.y + R * 0.62 ? 0.55 : 0), at(p, d, [R * k, R * k * 1.12, R * k]), swing);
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

export function disks(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.08 });
  const [a, b, tip] = o.c.map((h) => rgb(h));
  const W = o.w ?? 0.085; // 節の半径
  const seg = (p, d, k, t) => u.add(blob(o.ball ?? 1), (i, g, v) => mix(mix(a, b, clamp(0.35 + (v.y - p.y) / (W * 2) + (r() - 0.5) * 0.3)), tip, t), at(p, d, [W * k, W * k * 0.82, W * k * 0.3]), swing);
  // 足の下：倒れて重なった節
  for (let i = 0; i < 11; i++) for (let j = -2; j <= 2; j++) {
    const p = V(-0.66 + 0.132 * (i + 0.5 * (j & 1)), -0.045 - 0.015 * r(), 0.12 * j);
    u.add(blob(o.ball ?? 1), () => mix(a, b, 0.3 + r() * 0.5), at(p, V((r() - 0.5) * 0.25, 1, (r() - 0.5) * 0.25), [W, W * 0.36, W * 0.92]));
  }
  const grow = (p, d, n) => {
    const q = p.clone().addScaledVector(d, W * 1.42);
    seg(p.clone().addScaledVector(d, W * 0.7), d, 0.85 + r() * 0.25, n < 1 ? 0.55 : 0.1);
    if (n <= 0) return;
    const fork = r() < 0.42 ? [-0.55, 0.55] : [(r() - 0.5) * 0.6];
    for (const e of fork) grow(q, d.clone().add(V(e + (r() - 0.5) * 0.2, 0.12, (r() - 0.5) * 0.5)).normalize(), n - 1);
  };
  for (const [x, z] of scatter(r, o.n ?? 17, 0.46, 1.1, 0.24)) grow(V(x, -0.07, z), V(x * 0.4, 1, z * 0.4).normalize(), z > 0.15 ? 1 : 4);
  return { unit: u, seat: { y: 0 } };
}

export function laurel(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.06 });
  const [a, b, tip] = o.c.map((h) => rgb(h));
  const g = mound(1.05, (x, z) => 0.03 * lump(x * 2, z * 2, 4) * foot(x, z), { seg: 30, rings: 9, k: 3, edge: 0.08 });
  u.addFaces(g, () => mix(a, b, r() * 0.7));
  g.dispose();
  const twig = (p, d, L, w, depth) => {
    const q = p.clone().addScaledVector(d, L);
    u.add(tube([p, p.clone().lerp(q, 0.5).add(V((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.04)), q], (t) => w * (1 - 0.3 * t), 5), () => mix(a, b, 0.2 + r() * 0.5), null, swing);
    const n = Math.round(L / 0.028);
    for (let k = 1; k <= n; k++) {
      const an = k * 2.39996;
      const e = V(Math.cos(an), 0.55, Math.sin(an)).normalize();
      const c = p.clone().lerp(q, k / n);
      if (depth && k % 4 === 0) twig(c, e.clone().add(V(0, 0.45, 0)).normalize(), L * 0.42 * (1.1 - (k / n) * 0.5), w * 0.7, depth - 1);
      else u.add(stick(0.013, 0.017, 0.042, 4), (i, m, v) => mix(b, tip, clamp(v.distanceTo(c) / 0.045)), at(c, e), swing);
    }
  };
  for (const [x, z] of scatter(r, o.n ?? 24, 0.44, 1.1, 0.16)) twig(V(x, -0.06, z), V(x * 0.4, 1, z * 0.4).normalize(), (z > 0.15 ? 0.2 : 0.5) * (0.7 + r() * 0.45), 0.021, 1);
  return { unit: u, seat: { y: 0 } };
}

/** 細長い葉の面を1枚。pt(t) 中心線、wide(t) 半幅、side 幅の向き */
function strap(u, pt, wide, side, n, color, { cross = 2, wave = () => 0, back = true, sw = swing } = {}) {
  const row = (t) => Array.from({ length: cross + 1 }, (_, j) => { const e = (j / cross) * 2 - 1; return pt(t).addScaledVector(side, wide(t) * e).add(V(0, wave(t, e), 0)); });
  let prev = row(0);
  for (let i = 1; i <= n; i++) {
    const cur = row(i / n);
    for (let j = 0; j < cross; j++) for (const f of [[prev[j], cur[j], cur[j + 1]], [prev[j], cur[j + 1], prev[j + 1]]]) {
      const c = color(i / n, (j + 0.5) / cross);
      for (const t of back ? [f, [f[0], f[2], f[1]]] : [f]) for (const v of t) { u.pos.push(v.x, v.y, v.z); u.col.push(...c); u.sway.push(sw(v)); }
    }
    prev = cur;
  }
}

export function grass(r, o) {
  const u = new Unit();
  const [a, b, tip] = o.c.map((h) => rgb(h));
  const sandA = rgb(0xcbb994);
  const sandB = rgb(0xe0d2b2);
  const g = mound(1.3, (x, z) => -0.05 + 0.03 * lump(x, z, 2) * foot(x, z), { seg: 26, rings: 8, edge: 0.08, k: 2 });
  u.addFaces(g, () => mix(sandA, sandB, r()));
  g.dispose();
  const leaf = (p, q, bow, w, side) => strap(u, (t) => p.clone().lerp(q, t).addScaledVector(bow, t * t), (t) => w * (t > 0.96 ? 0.45 : 1), side, 7, (t, e) => mix(mix(a, b, 0.25 + 0.5 * t + (Math.abs(e - 0.5) < 0.2 ? 0.18 : 0) + (r() - 0.5) * 0.12), tip, t > 0.85 ? 0.4 : 0));
  // 足の下に寝た葉
  for (let j = -3; j <= 3; j++) leaf(V(-1.25, -0.035, 0.105 * j), V(1.2 + r() * 0.2, -0.008 - 0.004 * Math.abs(j), 0.12 * j), V(0, 0, 0.05 * j), 0.068, V(0, 0, 1));
  for (const [x, z] of scatter(r, o.n ?? 15, 0.46, 1.1, 0.2)) for (let k = 0; k < 3; k++) {
    const L = (z > 0.15 ? 0.45 : 1.3) * (0.7 + r() * 0.45);
    const an = r() * TAU;
    const p = V(x + Math.cos(an) * 0.02, -0.06, z + Math.sin(an) * 0.02);
    leaf(p, p.clone().add(V(x * 0.12 + Math.cos(an) * 0.08, L, Math.sin(an) * 0.08)), V(0.35 * L, -0.12 * L, 0.05), 0.036, V(Math.cos(an) * 0.4, 0, 1).normalize());
  }
  return { unit: u, seat: { y: 0 } };
}

export function kelp(r, o) {
  const u = new Unit();
  const [a, b, tip] = o.c.map((h) => rgb(h));
  const wide = (t) => 0.52 * Math.sin(Math.PI * clamp(0.06 + 0.92 * t)) ** 0.55;
  const wave = (t, e) => 0.05 * Math.sin(t * 34 + e * 3) * smooth(0.45, 1, Math.abs(e)) - 0.1 * e * e - 0.16 * (2 * t - 1) ** 2 - 0.012;
  const put = (o0, yaw, k, under) => {
    const d = V(Math.cos(yaw), 0, Math.sin(yaw));
    strap(u, (t) => o0.clone().addScaledVector(d, (2.9 * t - 1.45) * k), (t) => wide(t) * k, V(-d.z, 0, d.x), 34, (t, e) => mix(mix(a, b, clamp(0.45 + 0.35 * Math.sin(t * 46 + Math.abs(e - 0.5) * 14) + (r() - 0.5) * 0.08)), tip, Math.abs(e - 0.5) > 0.44 ? 0.5 : 0), { cross: 10, wave, sw: () => under });
    // 葉の付け根の気胞と、茎へつながる柄
    const root = o0.clone().addScaledVector(d, -1.45 * k).add(V(0, -0.19, 0));
    u.add(blob(1), (i, g, v) => mix(b, tip, clamp((v.y - root.y) * 4 + 0.4)), at(root.clone().addScaledVector(d, -0.13 * k), d, [0.09 * k, 0.17 * k, 0.09 * k]));
    u.add(tube([root.clone().addScaledVector(d, -0.27 * k), root.clone().addScaledVector(d, -0.42 * k).add(V(0, -0.06, 0))], 0.026, 5), a);
  };
  put(V(0.1, 0, 0), 0, 1, 0);
  put(V(0.25, -0.3, -0.5), 0.32, 0.86, 0.01);
  put(V(0.15, -0.36, 0.5), -0.28, 0.72, 0.01);
  return { unit: u, seat: { y: 0 } };
}
