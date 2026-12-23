import { Unit, V, at, rgb, mix, tube, disc, blob, bead, stick } from './floraKit.js';
import { TAU, clamp, smooth, lump, scatter, foot, mound, rock } from './slugHostParts.js';

/**
 * ウミウシが乗る刺胞動物・群体ボヤ（slugHosts.js の KINDS に登録）。単位はウミウシの体長＝1、原点が足の裏。
 *   feather  羽状のヒドロ虫（シロガヤ・Aglaophenia・Plumularia）：軸の両わきに小枝が羽のように並ぶ。c：[軸, 小枝, 先]
 *   tree     樹枝状のヒドロ虫（Solanderia・Eudendrium）：太い軸が扇のように枝分かれし、枝先にポリプ。c：[軸, 細い枝, ポリプ]
 *   cup      イボヤギ類のサンゴ：短い筒の口から、花のような触手。c：[筒, 口, 触手]
 *   anemone  イソギンチャク：筒の体と、細長い触手。c：[体, 口盤, 触手]
 *   gorgon   ヤギ類：扇形に枝分かれし、枝に小さなポリプの点。c：[枝, 明るい所, ポリプ]
 *   tunicate こぶ状の群体ボヤ：小さな頭が柄の先に集まる。c：[体, 明るい所, ふち]
 *   soft     ウミキノコ・ウネタケの仲間：太い柄の上に、ひだの寄った肉厚の傘。面に細かなポリプ。c：[傘, 明るい所, ポリプ]
 *   vase     ホヤ（Rhopalaea・Clavelina）：透ける筒が1つずつ立ち、先に2つの口。c：[体, 明るい所, 口のふち]
 */
const sway = (k) => (v) => k * clamp(v.y / 1.2) ** 2;

export function feather(r, o) {
  const u = new Unit();
  rock(u, r, { top: 0 });
  const [stem, twig, tip] = o.c.map((h) => rgb(h));
  const s0 = sway(0.05);
  for (const [x, z] of scatter(r, o.n ?? 15, 0.44, 1.08, 0.22)) {
    const L = (z > 0.15 ? 0.36 : 0.95) * (0.72 + r() * 0.45) * (o.h ?? 1);
    const p = V(x, -0.07, z);
    const d = V(x * 0.35, 1, z * 0.35).normalize();
    const bow = V(Math.sign(x || 1) * 0.22, 0, (r() - 0.5) * 0.2);
    const pt = (t) => p.clone().addScaledVector(d, L * t).addScaledVector(bow, L * t * t);
    u.add(tube([pt(0), pt(0.4), pt(0.75), pt(1)], (t) => 0.017 * (1 - 0.65 * t), 4), stem, null, s0);
    const side = V(-d.z + (r() - 0.5) * 1.4, 0, d.x * 0.4 + (r() - 0.5) * 1.4 + 0.3).normalize();
    const n = Math.round(24 * clamp(L, 0.4, 1));
    for (let k = 0; k < n; k++) {
      const t = 0.16 + (0.83 * k) / (n - 1);
      const l = (o.w ?? 0.16) * Math.sin(Math.PI * (0.28 + 0.66 * (k / n))) * (0.7 + 0.3 * clamp(L));
      const g = stick(0.0105, 0.005, l, 3);
      for (const e of [-1, 1]) { const q = pt(t); u.add(g, (i, m, v) => mix(twig, tip, clamp(v.distanceTo(q) / l)), at(q, side.clone().multiplyScalar(e).addScaledVector(d, 0.62).normalize()), s0); }
      g.dispose();
    }
  }
  return { unit: u, seat: { y: 0 } };
}

export function tree(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.16 });
  const [stem, twig, polyp] = o.c.map((h) => rgb(h));
  const s0 = sway(0.035);
  const w0 = o.w ?? 0.05;
  const head = (p, d) => {
    u.add(bead(), polyp, at(p, d, [0.022, 0.03, 0.022]), s0);
    const arms = o.arms ?? 5;
    for (let k = 0; k < arms; k++) { const g = stick(0.006, 0.003, 0.055, 3).rotateZ(-0.95).translate(0.012, 0, 0).rotateY((k / arms) * TAU); u.add(g, polyp, at(p, d), s0); g.dispose(); }
  };
  // 足の下の、横に寝た太い枝
  u.add(tube([V(-1.2, -0.16, 0.05), V(-0.5, -0.078, 0.01), V(0.3, -0.078, 0), V(1.1, -0.04, -0.08)], (t) => (0.08 - 0.02 * t) * (t < 0.01 || t > 0.99 ? 0.15 : 1), 7), stem);
  // 扇の面の中で枝分かれする（face：面の向き）
  const grow = (p, a, len, depth, face, z) => {
    const d = V(Math.sin(a) * face.x, Math.cos(a), Math.sin(a) * face.z);
    const q = p.clone().addScaledVector(d, len);
    const w = w0 * 0.62 ** ((o.depth ?? 4) - depth);
    u.add(tube([p, p.clone().lerp(q, 0.5).add(V((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.03)), q], (t) => w * (1 - 0.3 * t), 5), (i, m) => mix(stem, twig, clamp(1 - depth / 4 + r() * 0.15)), null, s0);
    if (depth < 3) for (const t of [0.35, 0.75]) { const n = V((r() - 0.5) * 1.4, 0.6, (r() - 0.5) * 1.4).normalize(); head(p.clone().lerp(q, t).addScaledVector(n, w + 0.012), n); }
    if (!depth) return head(q, d);
    for (const s of [-1, 1]) grow(q, a + s * (0.3 + r() * 0.28), len * (0.7 + r() * 0.16), depth - 1, face, z);
  };
  for (const [x, z] of scatter(r, o.n ?? 6, 0.5, 0.95, 0.42)) { const t = r() * 0.9 - 0.45; grow(V(x, -0.14, z), x * 0.25, (z > 0.15 ? 0.13 : 0.27) * (o.h ?? 1), o.depth ?? 4, V(Math.cos(t), 0, Math.sin(t)), z); }
  return { unit: u, seat: { y: 0 } };
}

export function cup(r, o) {
  const u = new Unit();
  const [wall, mouth, tent] = o.c.map((h) => rgb(h));
  // 群体の基部：筒と同じ色の肉。足の下は低く平ら
  const H = (x, z) => (0.05 * lump(x, z, 3) + 0.03) * foot(x, z);
  rock(u, r, { top: -0.12 });
  const g = mound(1.15, H, { seg: 26, rings: 9, k: 4 });
  u.addFaces(g, (m) => mix(wall, mouth, clamp(0.2 + lump(m.x, m.z, 6) * 0.3 + r() * 0.2)));
  g.dispose();
  for (const [x, z] of scatter(r, o.n ?? 15, 0.46, 1.02, 0.29)) {
    const L = (z > 0.15 ? 0.13 : 0.3) * (0.8 + r() * 0.5);
    const d = V(x * 0.55, 1, z * 0.55).normalize();
    const p = V(x, H(x, z) - 0.05, z);
    const q = p.clone().addScaledVector(d, L);
    const w = 0.1 + r() * 0.025;
    u.add(tube([p, p.clone().lerp(q, 0.55), q], (t) => w * (0.88 + 0.16 * t), 10), (i, m, v) => mix(wall, mouth, (i % 2 ? 0.12 : 0.34) + r() * 0.1));
    u.add(disc(w * 1.02, 10, 2, (t) => -0.03 * (1 - t)), mouth, at(q, d));
    u.add(disc(w * 0.34, 7, 1, (t) => 0.025 * (1 - t)), tent, at(q.clone().addScaledVector(d, -0.012), d));
    const n = o.tents ?? 18;
    for (let k = 0; k < n; k++) {
      const e = 0.12 + r() * 0.05;
      const t = tube([V(w * 0.82, 0, 0), V(w * 1.15, e * 0.6, 0), V(w * 1.15 + e * 0.6, e * (0.75 + 0.3 * (k % 2)), 0)], (s) => 0.017 * (1 - s * 0.55), 4).rotateY((k / n) * TAU);
      u.add(t, (i, m, v) => mix(tent, mouth, r() * 0.25), at(q, d), sway(0.02));
      t.dispose();
    }
  }
  return { unit: u, seat: { y: 0 } };
}

export function anemone(r, o) {
  const u = new Unit();
  rock(u, r, { top: 0 });
  const [wall, disk, tent] = o.c.map((h) => rgb(h));
  const s0 = sway(0.06);
  for (const [x, z] of scatter(r, o.n ?? 7, 0.55, 1.05, 0.44)) {
    const L = (z > 0.15 ? 0.16 : 0.38) * (0.75 + r() * 0.5);
    const w = 0.085 + r() * 0.03;
    const d = V(x * 0.35, 1, z * 0.35).normalize();
    const p = V(x, -0.07, z);
    const q = p.clone().addScaledVector(d, L);
    u.add(tube([p, p.clone().lerp(q, 0.3), p.clone().lerp(q, 0.75), q], (t) => w * (1.15 - 0.55 * Math.sin(t * 2.4) + 0.38 * t), 9), (i) => mix(wall, tent, (i % 3) * 0.12 + r() * 0.12), null, s0);
    u.add(disc(w * 1.12, 12, 2, (t) => 0.02 * (1 - t)), disk, at(q, d), s0);
    for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 15; k++) {
      const e = 0.2 + r() * 0.12 - ring * 0.03;
      const lean = 0.95 - ring * 0.38;
      const b = w * (1.05 - ring * 0.26);
      const g = tube([V(b, 0, 0), V(b + e * 0.45 * lean, e * 0.6, 0), V(b + e * lean, e * (0.62 + r() * 0.35), (r() - 0.5) * 0.1)], (t) => 0.0135 * (1 - t * 0.65), 3).rotateY(((k + ring * 0.33) / 15) * TAU);
      u.add(g, (i, m, v) => mix(tent, disk, r() * 0.3), at(q, d), s0);
      g.dispose();
    }
  }
  return { unit: u, seat: { y: 0 } };
}

export function gorgon(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.24 });
  const [a, b, polyp] = o.c.map((h) => rgb(h));
  const skin = () => mix(a, b, r());
  const dots = (p, q, w, n) => {
    const d = q.clone().sub(p).normalize();
    const e = V(-d.z + 0.01, 0.3, d.x).cross(d).normalize();
    const f = d.clone().cross(e);
    for (let k = 0; k < n; k++) { const t = r() * TAU; const m = e.clone().multiplyScalar(Math.cos(t)).addScaledVector(f, Math.sin(t)); const c = p.clone().lerp(q, (k + r()) / n).addScaledVector(m, w * 0.92); if (Math.abs(c.z) < 0.16 && c.y > -0.03) continue; u.add(bead(), polyp, at(c, m, [0.017, 0.02, 0.017])); }
  };
  // 足の下に寝た太い枝
  const main = [V(-1.25, -0.2, 0.08), V(-0.55, -0.1, 0.02), V(0.2, -0.1, 0), V(0.85, -0.09, -0.04), V(1.3, 0.02, -0.12)];
  u.add(tube(main, (t) => (0.105 - 0.02 * t) * (t < 0.01 || t > 0.99 ? 0.3 : 1), 8), skin);
  for (let i = 0; i < 4; i++) dots(main[i], main[i + 1], 0.1, 12);
  const grow = (p, ang, len, w, depth) => {
    const d = V(Math.sin(ang), Math.cos(ang), 0.1 * (r() - 0.5));
    const q = p.clone().addScaledVector(d, len);
    u.add(tube([p, p.clone().lerp(q, 0.5).add(V((r() - 0.5) * 0.05, 0, 0)), q], (t) => w * (1 - 0.18 * t), 6), skin, null, sway(0.015));
    dots(p, q, w, Math.round(len * 26));
    if (!depth) return u.add(blob(0), skin, at(q, d, w * 0.85));
    for (const s of [-1, 1]) grow(q, ang + s * (0.24 + r() * 0.28), len * (0.72 + r() * 0.2), w * 0.8, depth - 1);
  };
  // 後ろに立つ扇（ウミウシの向こう側）と、手前の短い枝
  for (const x of [-0.75, -0.1, 0.55]) grow(V(x, -0.16, -0.4 + 0.1 * r()), x * 0.35, 0.34, 0.066, 3);
  for (const x of [-0.5, 0.4]) grow(V(x, -0.2, 0.52), x * 0.5, 0.14, 0.05, 1);
  return { unit: u, seat: { y: 0 } };
}

export function tunicate(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.12 });
  const [a, b, rim] = o.c.map((h) => rgb(h));
  const lobe = (p, d, w, l) => {
    u.add(tube([p, p.clone().addScaledVector(d, l)], (t) => w * (0.6 + 0.35 * t), 7), a);
    const q = p.clone().addScaledVector(d, l);
    u.add(blob(1), (i, m, v) => mix(a, b, clamp(0.25 + (v.y - q.y) / (w * 2) + (r() - 0.5) * 0.3)), at(q, d, [w, w * 0.78, w]));
    // 個虫の口：頭の上に並ぶ小さな穴。ふちが明るい
    for (let k = 0; k < 6; k++) { const t = (k / 5) * TAU; const f = k === 5 ? 0 : 0.62; const n = d.clone().add(V(Math.cos(t) * f, 0, Math.sin(t) * f)).normalize(); const c = q.clone().add(V(n.x * w, n.y * w * 0.8, n.z * w)); u.add(disc(w * 0.2, 6, 1), rim, at(c, n)); u.add(disc(w * 0.1, 5, 1), a, at(c.clone().addScaledVector(n, 0.003), n)); }
  };
  // 足の下：低い頭がすきまなく並ぶ
  for (let i = 0; i < 7; i++) for (let j = -1; j <= 1; j++) lobe(V(-0.6 + 0.2 * (i + 0.5 * (j & 1)), -0.16, 0.18 * j), V(0, 1, 0), 0.115, 0.07);
  for (const [x, z] of scatter(r, o.n ?? 26, 0.44, 1.08, 0.18)) lobe(V(x, -0.14, z), V(x * 0.5, 1, z * 0.5).normalize(), 0.09 + r() * 0.04, (z > 0.15 ? 0.08 : 0.2) * (0.7 + r() * 0.6));
  return { unit: u, seat: { y: 0 } };
}

export function soft(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.3 });
  const [a, b, polyp] = o.c.map((h) => rgb(h));
  // 傘：足の下は平ら、縁へ向かって指のようなひだが大きくなる
  const cap = (c, R, k, flat) => {
    const H = (x, z) => { const t = Math.hypot(x, z) / R; const an = Math.atan2(z, x); return (0.12 * Math.sin(an * 7 + k) + 0.05 * Math.sin(an * 13 - k)) * smooth(0.5, 1, t) - 0.12 * smooth(0.75, 1, t); };
    const g = disc(1, 56, 9);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = Math.hypot(p.getX(i), p.getZ(i));
      const an = Math.atan2(p.getZ(i), p.getX(i));
      const q = R * t * (1 + 0.09 * Math.sin(an * 7 + k + 1.2) * t);
      const [x, z] = [Math.cos(an) * q, Math.sin(an) * q];
      p.setXYZ(i, x + c.x, c.y + H(x, z) * (flat ? foot(x, z) : 1), z + c.z);
    }
    u.addFaces(g, (m) => mix(a, b, clamp(0.45 + (m.y - c.y) * 3 + (r() - 0.5) * 0.3)));
    g.dispose();
    // 傘の裏と柄
    u.add(tube([c.clone().add(V(0, -0.45, 0)), c.clone().add(V(0, -0.26, 0)), c.clone().add(V(0, -0.1, 0))], (t) => R * (0.42 + 0.5 * t * t), 18), (i, m, v) => mix(a, b, 0.15 + r() * 0.2));
    const n = Math.round(230 * R * R);
    for (let i = 0; i < n; i++) {
      const [d, an] = [Math.sqrt(r()) * R * 0.93, r() * TAU];
      const [x, z] = [Math.cos(an) * d, Math.sin(an) * d];
      if (flat && foot(x, z) < 0.8) continue;
      const q = c.clone().add(V(x, H(x, z), z));
      u.add(stick(0.006, 0.009, 0.045 + r() * 0.02, 3), polyp, at(q, V(x * 0.3, 1, z * 0.3)), sway(0.02));
      u.add(bead(), polyp, at(q.clone().add(V(x * 0.015, 0.06, z * 0.015)), [0, r() * 3, 0], [0.022, 0.009, 0.022]), sway(0.02));
    }
  };
  cap(V(0, 0, 0), o.R ?? 1.0, o.k ?? 1, true);
  cap(V(-0.75, -0.1, -0.95), 0.5, 3, false);
  cap(V(0.9, -0.14, -0.8), 0.42, 5, false);
  return { unit: u, seat: { y: 0 } };
}

export function vase(r, o) {
  const u = new Unit();
  rock(u, r, { top: 0 });
  const [a, b, rim] = o.c.map((h) => rgb(h));
  for (const [x, z] of scatter(r, o.n ?? 15, 0.48, 1.08, 0.27)) {
    const L = (z > 0.15 ? 0.2 : 0.46) * (0.7 + r() * 0.5);
    const d = V(x * 0.35 + (r() - 0.5) * 0.3, 1, z * 0.35).normalize();
    const p = V(x, -0.07, z);
    const q = p.clone().addScaledVector(d, L);
    const w = 0.082 + r() * 0.02;
    u.add(tube([p, p.clone().lerp(q, 0.3), p.clone().lerp(q, 0.65), q], (t) => w * (0.62 + 0.75 * Math.sin(0.5 + t * 1.9) - 0.3 * t), 9), (i, m, v) => mix(a, b, clamp(v.distanceTo(p) / L - 0.15 + (r() - 0.5) * 0.25)), null, sway(0.02));
    // 先の入水口（上）と、わきの出水口
    const e = V(Math.cos(x * 9), 0.7, Math.sin(x * 9)).normalize();
    for (const [c, n, k] of [[q, d, 0.62], [p.clone().lerp(q, 0.8).add(V(e.x * w * 0.6, 0, e.z * w * 0.6)), e, 0.48]]) {
      const t = c.clone().addScaledVector(n, 0.055);
      u.add(tube([c.clone().addScaledVector(n, -0.02), t], (s) => w * k * (1.15 - 0.2 * s), 8), b, null, sway(0.02));
      u.add(disc(w * k, 8, 2, (s) => -0.02 * (1 - s)), (i, m, v) => (v.distanceTo(t) > w * k * 0.62 ? rim : mix(a, rim, 0.1)), at(t, n), sway(0.02));
    }
  }
  return { unit: u, seat: { y: 0 } };
}
