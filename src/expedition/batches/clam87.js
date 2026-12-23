import { Faces, V, hash3, mix, noise, peg, TAU, smooth, settle, finish } from './kit87.js';
import { bivalve, lay, FLAT, HANG, tentacle, siphon, ball, sheet } from './bivalve87.js';

/** 第87弾：砂地の二枚貝（ホタテガイ・ハマグリ・アサリ）。参照なし型。値と出典は docs/model/batches/87.md */

const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

export function hotategai(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const RIBS = 20;
  const A = (125 * Math.PI) / 180;
  const margin = (u) => { const t = (u * 2 - 1) * A; return [0.495 * Math.sin(t), 0.47 + 0.47 * Math.cos(t)]; };
  const wave = (u) => Math.cos(u * RIBS * TAU);
  const M = bivalve({
    margin, gape: 0.18, theta: 0.45, side: { [-1]: { theta: 0.78 } }, thick: 0.022, round: 0.1, edge: 0.05, // 右殻（下）はふくらみ、左殻（上）は平たい
    bump: (u, s, side) => [0.012 * -wave(u) * s, 0.0125 * -wave(u) * smooth(0.05, 0.6, s) * (side > 0 ? 1 : 1.2)],
  });
  const plum = mix(body, 0x7a4a48, 0.6);
  const white = mix(belly, 0xf4ece0, 0.7);
  const ring = (s) => [0.36, 0.55, 0.74, 0.89].some((k) => Math.abs(s - k) < 0.055);
  const Mf = bivalve({ margin, gape: 0.18, theta: 0.45, side: { [-1]: { theta: 0.78 } }, round: 0.1, edge: 0.05 }); // 肋のない面：膜の奥のふちに使う
  for (const side of [1, -1]) {
    M.shell(f, side, {
      nu: RIBS * 2, ss: [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1], inner: [1, 0.72, 0.2],
      hex: (u, s) => { const top = Math.cos(u * RIBS * TAU) < 0; const h = hash3(Math.floor(u * 40), Math.floor(s * 7), side); return side > 0 ? mix(mix(plum, top ? 0xb88a7c : 0x5c3438, 0.45), 0xd8b8a8, (ring(s) ? 0.26 : 0) + 0.12 * h) : mix(white, fin, (top ? 0.1 : 0.28) + 0.12 * h); },
      inHex: (u, s) => mix(0xf8f2ea, 0xd8b8b0, s > 0.86 ? 0.45 : 0.05),
    });
    // 耳：殻頂の両わきの三角の板
    for (const e of [-1, 1]) {
      const p = (x, y, z) => { const g = 0.09 * side; return V(e * x, y * Math.cos(g), z * side + y * Math.sin(g)); };
      const hexE = side > 0 ? [mix(plum, 0xb88a7c, 0.3), mix(plum, 0x5c3438, 0.3)] : [white, mix(white, fin, 0.5)];
      const q = [p(0, 0, 0.028), p(0.14, -0.004, 0.02), p(0.27, 0, 0.008), p(0.285, 0.1, 0.004), p(0.31, 0.205, 0.02), p(0.17, 0.11, 0.052)];
      [[0, 1, 5], [1, 2, 3], [1, 3, 5], [3, 4, 5]].forEach(([a, b, d], k) => { f.tri(q[a], q[b], q[d], hexE[k % 2], V(0, 0, side)); const lo = (v) => v.clone().add(V(0, 0, -0.012 * side)); f.tri(lo(q[a]), lo(q[b]), lo(q[d]), 0xf0e6dc, V(0, 0, -side)); });
    }
    // 外套膜のふち（ひも）と触手、目
    const us = steps(0.03, 0.97, 36);
    const veil = (u, k) => M.point(u, 0.965, side, 0.028).lerp(Mf.point(u, 0.95, side, 0.03).lerp(Mf.point(u, 0.95, -side, 0.03), 0.19 * k), Math.min(1, k * 1.4)); // 上下の殻に1枚ずつの幕。まん中は開いている
    sheet(f, [0, 1, 2].map((k) => us.map((u) => veil(u, k))), (k, i, q) => mix(k ? 0x9a6c50 : i % 4 ? 0xd8b08a : 0x8a5c44, 0xf0d8b8, q * 0.15), (m) => m.sub(V(0, 0.4, 0)));
    us.forEach((u, i) => {
      const p = veil(u, 0.15);
      const m = margin(u);
      const d = V(m[0], m[1] - 0.47, side * 0.3).normalize();
      const L = 0.05 + 0.06 * hash3(i, side, 3);
      tentacle(f, p, d, L, 0.0075, (t) => mix(0xe8cfae, 0x9a6a50, t * 0.6), { bend: V(0.2 * (hash3(i, 2, side) - 0.5), 0, -side * 0.35), seg: 2 });
      if (i < us.length - 1) { const q = veil((u + us[i + 1]) / 2, 0.5).addScaledVector(d, 0.006); ball(f, q, 0.0095, (o) => (o.dot(d) > 0.55 ? 0x0e1626 : 0x3a5a78), 0); }
    });
  }
  // 身：幕の奥をふさぐ、暗い色の面（上下の殻の内側のあいだ）
  sheet(f, [-1, -0.4, 0.4, 1].map((w) => steps(0, 1, 26).map((u) => Mf.point(u, 0.91, -1, 0.045).lerp(Mf.point(u, 0.91, 1, 0.045), (w + 1) / 2))), (j, i) => mix(0x2c1a1a, 0x4a2c28, 0.6 * hash3(i, j, 1)), (m) => m.sub(V(0, 0.4, 0)));
  const g = lay([f.build(true)], FLAT, [0, 0, 0], [0, 0, 0.05]);
  return finish(settle(g, { len: 1, axis: 'x' }), []);
}

/** 立てた二枚貝（ハマグリ・アサリ）：殻頂を上、水管を +X、足を下の前へ出す */
function clam(T) {
  const f = new Faces();
  const M = bivalve(T.form);
  for (const side of [1, -1]) M.shell(f, side, { nu: T.nu, ss: T.ss, hex: T.hex, inHex: (u, s) => (s > 0.8 ? T.lip : 0xf6f0e6), inner: [1, 0.7, 0.2], us: T.us });
  sheet(f, [-1, 0, 1].map((w) => steps(0.03, 0.97, 24).map((u) => M.point(u, 0.95, -1, 0.015).lerp(M.point(u, 0.95, 1, 0.015), (w + 1) / 2))), (j, i) => mix(0xd8b890, 0xa88460, 0.5 * hash3(i, j, 1)), (m) => m.sub(V(0, 0.4, 0))); // すき間をふさぐ外套膜
  return { f, M };
}

/** 楕円に近いふち：rows [[角度, 半径の倍率]]。中心 (cx, cy)、半径 rx・ry。角度 0 が真下（腹）、- が前、+ が後ろ */
const oval = (cx, cy, rx, ry, from, to, bulge = () => 1) => (u) => { const t = from + (to - from) * u; const k = bulge(t); return [cx + rx * k * Math.sin(t), cy + ry * k * Math.cos(t)]; };

export function hamaguri(c) {
  const { body, belly, fin } = c.colors;
  const tan = mix(body, 0xd0a878, 0.45);
  const cream = mix(belly, 0xe8d4b0, 0.45);
  const brown = mix(fin, 0x6a4228, 0.4);
  const margin = oval(0.03, 0.42, 0.5, 0.36, -2.15, 2.15, (t) => 1 + 0.05 * Math.exp(-(((t - 1.2) / 0.45) ** 2)) + 0.02 * Math.exp(-(((t + 1.25) / 0.45) ** 2)) - 0.07 * Math.exp(-(((Math.abs(t) - 2.05) / 0.4) ** 2)));
  const { f, M } = clam({
    form: { margin, beak: -0.055, theta: 1.02, gape: 0.09, thick: 0.02, round: 0.22, edge: 0.07 },
    nu: 26, ss: [0, 0.07, 0.17, 0.29, 0.42, 0.55, 0.67, 0.78, 0.88, 0.95, 1], lip: 0xe0ccb4,
    hex: (u, s, side) => {
      const band = 0.5 + 0.5 * Math.sin(s * 26 + 1.5 * noise(u * 4, s * 3, 2)); // なめらかな輪の帯
      const ray = Math.max(0, 1 - Math.abs(u - 0.34) / 0.035) + Math.max(0, 1 - Math.abs(u - 0.63) / 0.045); // 殻頂からの2本の放射帯
      const base = mix(mix(tan, cream, 0.25 + 0.5 * band), 0xf8eedc, 0.6 * (1 - smooth(0.05, 0.4, s)));
      return mix(base, brown, Math.min(0.75, 0.6 * ray * smooth(0.1, 0.35, s) * (0.5 + 0.5 * band)) + (s > 0.28 && u > 0.76 && side ? 0.3 : 0));
    },
  });
  // 山形にとぎれる褐色の細い線（輪の向きに3段）
  for (const side of [1, -1]) [0.44, 0.64, 0.82].forEach((s0, r) => {
    const n = 22 + r * 6;
    const P = Array.from({ length: n + 1 }, (_, i) => [0.12 + (0.76 * i) / n, s0 + (i % 2 ? 0.045 : -0.02) + 0.02 * hash3(i, r, side)]);
    for (let i = 0; i < n; i++) { if (hash3(i >> 1, r, side + 5) < 0.3) continue; const w = 0.009; sheet(f, [-w, w].map((d) => [0, 0.5, 1].map((t) => M.at(P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t + d, side, 0.004).p)), () => mix(brown, tan, 0.25), () => M.at(P[i][0], s0, side).n); }
  });
  siphon(f, [[0.36, 0.42, 0], [0.5, 0.47, 0], [0.585, 0.49, 0]], [0.05, 0.047, 0.04], { skin: 0xf0dcc0, tip: 0xb87850, fringe: 12 });
  siphon(f, [[0.36, 0.33, 0], [0.49, 0.34, 0], [0.56, 0.335, 0]], [0.042, 0.038, 0.03], { skin: 0xf0dcc0, tip: 0xb87850, fringe: 8 });
  foot(f, [[-0.12, 0.66, 0], [-0.24, 0.79, 0], [-0.36, 0.85, 0], [-0.46, 0.85, 0]], 0xf4e2c8);
  return finish(settle(lay([f.build(true)], HANG, [0, 0, 0], [0.1, 0, 0.12]), { len: 1.08, axis: 'x' }), []);
}

/** 足：殻のすき間から前へ出る、斧の形の白い足 */
function foot(f, pts, hex) {
  const P = pts.map((p) => V(...p));
  peg(f, P, [0.05, 0.06, 0.045, 0.012], (j, i) => mix(hex, 0xe0b48c, 0.25 * hash3(i, j, 1) + (j === 3 ? 0.2 : 0)), 8);
}

export function asari(c) {
  const { body, belly, fin } = c.colors;
  const gray = mix(body, 0xb8a888, 0.4);
  const cream = mix(belly, 0xe8dcc0, 0.4);
  const dark = mix(fin, 0x3a3434, 0.4);
  const RIB = 34;
  const margin = oval(0.06, 0.335, 0.5, 0.335, -2.2, 2.25, (t) => 1 + 0.05 * Math.exp(-(((t - 1.45) / 0.45) ** 2)));
  /** 面の値：山形の暗い斑。殻ごとに違う模様なので、左右でもずらす */
  const patch = (u, s, side) => noise(u * 9 + side * 3 + 4, s * 5 - Math.abs(((u * 6) % 1) - 0.5) * 2.2, 3 + side) - 0.55;
  const { f } = clam({
    form: { margin, beak: -0.17, theta: 1.08, gape: 0.16, thick: 0.02, round: 0.2, edge: 0.06, bump: (u, s) => [0, 0.0055 * (Math.cos(u * RIB * TAU) + 0.2) * smooth(0.05, 0.4, s) + 0.004 * (Math.round(s * 11) % 2 ? 1 : -1) * s] },
    nu: RIB * 2, ss: [0, 0.1, 0.22, 0.34, 0.46, 0.57, 0.68, 0.79, 0.9, 1], lip: 0xd0c4b8,
    hex: (u, s, side) => {
      const p = patch(u, s, side);
      const rib = Math.cos(u * RIB * TAU) > 0;
      const base = mix(mix(gray, cream, rib ? 0.55 : 0.1), 0x8a7c68, Math.round(s * 11) % 2 ? 0.22 : 0);
      const ray = Math.abs(u - 0.66) < 0.05 && s > 0.2 ? 0.45 : 0;
      return mix(base, dark, p > 0.06 ? 0.85 : p > 0 ? 0.55 : ray);
    },
  });
  // 水管2本：付け根でつながり、先で分かれる
  siphon(f, [[0.38, 0.3, 0], [0.54, 0.31, 0], [0.7, 0.27, 0.01], [0.83, 0.2, 0.02]], [0.062, 0.05, 0.043, 0.036], { skin: 0xf0e0c8, tip: 0xa87848, fringe: 12, steps: 9 });
  siphon(f, [[0.38, 0.23, 0], [0.54, 0.22, 0], [0.67, 0.14, -0.01], [0.76, 0.03, -0.02]], [0.052, 0.042, 0.034, 0.026], { skin: 0xf0e0c8, tip: 0xa87848, fringe: 8, steps: 9 });
  foot(f, [[-0.18, 0.56, 0], [-0.29, 0.68, 0], [-0.4, 0.73, 0], [-0.5, 0.73, 0]], 0xf4e6d0);
  return finish(settle(lay([f.build(true)], HANG, [0, 0, 0], [0.12, 0, 0.14]), { len: 1.3, axis: 'x' }), []);
}
