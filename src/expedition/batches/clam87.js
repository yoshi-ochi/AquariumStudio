import { Faces, V, hash3, mix, noise, peg, TAU, smooth, settle, finish } from './kit87.js';
import { bivalve, lay, HANG, siphon, sheet } from './bivalve87.js';

/** 第87弾：砂地の二枚貝（ハマグリ・アサリ）。参照なし型。値と出典は docs/model/batches/87.md */

const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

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
