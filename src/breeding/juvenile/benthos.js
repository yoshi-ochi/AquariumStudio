import { Mesh, both, lerp, mix, rand } from './kit.js';

const TAU = Math.PI * 2;

/** 着底したばかりのヒトデ。arms 腕の数・r0 くびれの半径（1に近いほど丸い）・w 腕の太さ・h 厚み / c [背, 縁, 腹]・spine とげ [数, 長さ, 色]・d 粒 [数, 半径, 色] */
export function star(c, S) {
  const m = new Mesh();
  const [top, edge = top, under = edge] = [S.c].flat();
  const n = S.arms ?? 5;
  const [r0, h, tip] = [S.r0 ?? 0.17, S.h ?? 0.1, S.w ?? 0.07];
  const outline = (k, y) => Array.from({ length: n * 4 }, (_, i) => {
    const a = (i / (n * 4)) * TAU;
    const q = i % 4;
    if (q === 2) return [Math.cos(a) * r0 * k, y, Math.sin(a) * r0 * k];
    const c0 = Math.round(i / 4) * (TAU / n);
    if (q === 0) return [Math.cos(c0) * 0.5 * lerp(k, 1, 0.55), y, Math.sin(c0) * 0.5 * lerp(k, 1, 0.55)];
    const s = q === 1 ? 1 : -1;
    const [R, w] = [0.38 * lerp(k, 1, 0.4), tip * k];
    return [Math.cos(c0) * R - Math.sin(c0) * w * s, y, Math.sin(c0) * R + Math.cos(c0) * w * s];
  });
  const rings = [outline(0.4, h), outline(0.8, h * 0.8), outline(1, h * 0.32), outline(0.86, 0.004)];
  m.loft(rings, (j) => [top, top, edge][j]);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; m.strip([[0.02, 0.002, 0], [0.4 * Math.cos(a), 0.002, 0.4 * Math.sin(a)]], [[0.0, 0.002, 0.02], [0.4 * Math.cos(a + 0.06), 0.002, 0.4 * Math.sin(a + 0.06)]], under); }
  if (S.d) for (let i = 0; i < S.d[0]; i++) { const a = Math.floor(i % n) * (TAU / n) + (rand(i) - 0.5) * 0.16; const r = 0.06 + ((i * 0.618) % 1) * 0.34; m.ball([Math.cos(a) * r, h * (r < 0.2 ? 0.98 : 0.86), Math.sin(a) * r], [S.d[1], S.d[1] * 0.6, S.d[1]], S.d[2], { n: 5, m: 2 }); }
  if (S.spine) for (let i = 0; i < S.spine[0]; i++) { const a = Math.floor(i % n) * (TAU / n) + (rand(i) - 0.5) * 0.3; const r = 0.05 + ((i * 0.618) % 1) * 0.4; const o = [Math.cos(a) * r, h * 0.75, Math.sin(a) * r]; m.cone(o, [o[0] * 1.12, o[1] + S.spine[1], o[2] * 1.12], 0.015, S.spine[2], 3); }
  return { parts: [m.build()], mode: 3 };
}

/** 稚ウニ：小さな殻と、白黒の横縞のとげ。r 殻の半径・spine [数, 長さ, 色, 縞の色] */
export function urchin(c, S) {
  const m = new Mesh();
  const [n, len, a, b] = S.spine;
  const y = S.r * 0.8 + 0.1;
  m.ball([0, y, 0], [S.r, S.r * 0.75, S.r], S.c[0], { n: 8, m: 5 });
  for (let i = 0; i < n; i++) {
    const u = 1 - (2 * (i + 0.5)) / n;
    const w = i * 2.39996;
    const s = Math.sqrt(1 - u * u);
    const d = [Math.cos(w) * s, u, Math.sin(w) * s];
    const L = Math.min(len * (0.85 + rand(i) * 0.3), d[1] < -0.05 ? (y - S.r * 0.6) / -d[1] - S.r * 0.75 : 9);
    if (L < 0.03) continue;
    const at = (q) => [d[0] * (S.r * 0.9 + q), y + d[1] * (S.r * 0.68 + q), d[2] * (S.r * 0.9 + q)];
    m.tube([0, 0.25, 0.5, 0.75, 1].map((q) => at(q * L)), [0.013, 0.011, 0.009, 0.006, 0.002], (j) => (j % 2 ? b : a), { n: 3, cap0: false });
  }
  return { parts: [m.build()], mode: 3 };
}

/** 稚ナマコ。c [体, 腹, 触手] / wart いぼ足 [数, 長さ, 色] / tent 触手の数 / legs 管足 [対, 長さ]（センジュナマコ） / horn 背の長い突起 [数, 長さ] */
export function cucumber(c, S) {
  const m = new Mesh();
  const [top, under, tent] = S.c;
  const y0 = (S.legs?.[1] ?? 0) + (S.h ?? 0.13);
  const [h, w] = [S.h ?? 0.13, S.w ?? 0.14];
  const us = [0, 0.1, 0.3, 0.55, 0.8, 0.94, 1];
  const k = (u) => Math.max(0.12, Math.sin(Math.PI * (0.06 + u * 0.88)) ** 0.5);
  m.loft(us.map((u) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return [0.42 - u * 0.86, y0 + Math.cos(a) * h * k(u) * (Math.cos(a) < 0 ? 0.92 : 1), Math.sin(a) * w * k(u)]; })), (j, i) => (i === 3 || i === 4 ? under : (i + j) % 3 === 0 && S.blotch ? S.blotch : top));
  for (let i = 0; i < (S.tent ?? 5); i++) { const a = (i / (S.tent ?? 5)) * TAU + 0.3; const o = [0.41, y0 - h * 0.25 + Math.cos(a) * 0.03, Math.sin(a) * 0.035]; const e = [0.5, o[1] + Math.cos(a) * 0.07, Math.sin(a) * 0.11]; m.tube([o, e], [0.016, 0.011], tent, { n: 3 }); for (const q of [-0.5, 0, 0.5]) m.cone(e, [e[0] + 0.035, e[1] + Math.cos(a + q) * 0.035, e[2] + Math.sin(a + q) * 0.035], 0.008, tent, 3); }
  if (S.wart) for (let i = 0; i < S.wart[0]; i++) { const u = 0.12 + ((i * 0.5) % S.wart[0]) / S.wart[0] * 1.5 % 0.8; const a = (i % 2 ? 1 : -1) * (i % 4 < 2 ? 0.45 : 1.15); const o = [0.42 - u * 0.86, y0 + Math.cos(a) * h * k(u) * 0.92, Math.sin(a) * w * k(u) * 0.92]; m.cone(o, [o[0] + 0.02, o[1] + S.wart[1] * Math.cos(a * 0.8), o[2] + S.wart[1] * Math.sin(a)], 0.026, S.wart[2], 4); }
  if (S.legs) for (let i = 0; i < S.legs[0]; i++) both((s) => { const x = 0.3 - (i / (S.legs[0] - 1)) * 0.62; m.tube([[x, y0 - h * 0.45, s * w * 0.6], [x + 0.01, S.legs[1] * 0.55, s * w * 1.05], [x, 0, s * w * 0.95]], [0.032, 0.028, 0.022], top, { n: 4 }); });
  if (S.horn) for (let i = 0; i < S.horn[0]; i++) both((s) => { const x = 0.2 - i * 0.42; m.tube([[x, y0 + h * 0.8, s * w * 0.4], [x - 0.03, y0 + h + S.horn[1] * 0.6, s * w * 0.6], [x - 0.1, y0 + h + S.horn[1], s * w * 0.75]], [0.026, 0.02, 0.006], top, { n: 4 }); });
  return { parts: [m.build()], mode: 3, opacity: S.op ?? 1 };
}

/**
 * 巻貝の稚貝。turns 巻き数・tall 殻の高さ・r 殻の太さ・cone イモガイ形 / c [殻, 帯, 軟体] / canal 水管溝の長さ / spine とげ [列, 長さ] / rib 縦肋の色
 * 殻の先が後ろ（-X）上、口が前下
 */
export function snail(c, S) {
  const m = new Mesh();
  const [shell, band, flesh] = S.c;
  if (S.cone) {
    // イモガイ：前が細い逆円すいと、低い螺塔
    const prof = [[0.46, 0.02], [0.34, 0.075], [0.1, 0.145], [-0.18, 0.185], [-0.3, 0.17], [-0.36, 0.1], [-0.43, 0.045], [-0.47, 0.004]];
    m.loft(prof.map(([x, r]) => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU; return [x, 0.185 + Math.cos(a) * r, Math.sin(a) * r]; })), (j, i) => (j === 1 || j === 3 ? ((i + j) % 2 ? band : shell) : j > 4 ? mix(shell, band, 0.35) : shell));
  } else {
    // らせん階段の面：巻きの継ぎ目（縫合）がくぼむ。s は殻の先から数えた巻きの数
    const n = 8;
    const steps = Math.round(S.turns * n);
    const max = S.turns + 1;
    const [L, R, tilt] = [S.tall, S.r, S.tilt ?? 0.5];
    const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
    const O = [0.2, 0.05 + R * 0.62];
    const at = (k, q) => {
      const s = Math.max(0.02, k / n + q);
      const a = (k / n) * TAU + 1.2;
      const r = R * (s / max) ** (S.pow ?? 1.25) * (0.8 + 0.28 * Math.sin(Math.PI * Math.min(1, q * 0.9 + 0.1)) ** 0.8);
      const x = -L * (1 - (s / max) ** 1.15);
      const y = Math.cos(a) * r;
      return [O[0] + x * ct + y * st, O[1] - x * st + y * ct, Math.sin(a) * r];
    };
    const Q = [0, 0.3, 0.68, 1];
    for (let k = 0; k < steps; k++) for (let j = 0; j < 3; j++) {
      const [p, q, r, u] = [at(k, Q[j]), at(k, Q[j + 1]), at(k + 1, Q[j]), at(k + 1, Q[j + 1])];
      const sx = -L * (1 - ((k / n + 0.5) / max) ** 1.15);
      const o = [O[0] + sx * ct, O[1] - sx * st, 0];
      const hex = S.rib && k % 2 ? S.rib : j === 1 && k % 3 === 0 ? band : j === 2 ? mix(shell, band, 0.25) : shell;
      m.out(o, p, r, q, hex);
      m.out(o, q, r, u, hex);
    }
    const lip = Q.map((q) => at(steps, q));
    for (let j = 0; j < 3; j++) m.sheet(lip[j], lip[j + 1], [O[0] - 0.05, O[1] - R * 0.2, 0], mix(shell, 0xffffff, 0.35));
    const front = at(steps, 1);
    if (S.canal) m.tube([[front[0] - 0.05, front[1] - R * 0.3, front[2] * 0.4], [0.2 + S.canal * 0.5, 0.1, 0], [0.2 + S.canal, 0.08, 0]], [0.06, 0.03, 0.01], shell, { n: 5 });
    if (S.spine) for (let k = n; k < steps; k += Math.max(1, Math.round((steps - n) / S.spine[0]))) { const [p, q] = [at(k, 0.45), at(k, 0.45)]; const sx = -L * (1 - ((k / n + 0.45) / max) ** 1.15); const o = [O[0] + sx * ct, O[1] - sx * st, 0]; m.cone(p, q.map((v, i) => v + (v - o[i]) * S.spine[1]), 0.02, band, 3); }
    if (S.canal && S.spine) for (let i = 0; i < 4; i++) both((s) => m.cone([0.22 + i * S.canal * 0.2, 0.1, s * 0.015], [0.23 + i * S.canal * 0.2, 0.12, s * (0.13 - i * 0.02)], 0.012, band, 3));
  }
  // 殻のいちばん低い所を足に付ける
  let low = 9;
  for (let i = 1; i < m.pos.length; i += 3) low = Math.min(low, m.pos[i]);
  for (let i = 1; i < m.pos.length; i += 3) m.pos[i] += 0.005 - low;
  // 足・頭・触角
  m.loft([[-0.2, 0.012, 0.03], [-0.05, 0.05, 0.1], [0.2, 0.055, 0.1], [0.34, 0.045, 0.06], [0.39, 0.02, 0.02]].map(([x, h, w]) => [[x, h * 1.6, 0], [x, h, w * 0.8], [x, 0.002, w], [x, 0.002, -w], [x, h, -w * 0.8]]), flesh);
  both((s) => { m.cone([0.32, 0.07, s * 0.03], [0.45, 0.13, s * 0.09], 0.014, flesh, 4); m.ball([0.355, 0.088, s * 0.052], [0.013, 0.013, 0.013], 0x101014, { n: 5, m: 3 }); });
  if (S.siphon) m.tube([[0.3, 0.1, 0], [0.42, 0.16, 0], [0.5, 0.2, 0]], [0.02, 0.022, 0.026], S.siphon, { n: 5, cap1: false });
  return { parts: [m.build()], mode: 3 };
}

/** 管にすむゴカイの稚体。c [管, 鰓, 蓋] / pairs 鰓糸の対・plume 房の形（spiral らせんになる前の小さな冠 / red ハオリムシの房） / len 管の高さ */
export function tubeworm(c, S) {
  const m = new Mesh();
  const [tube, plume, lid] = S.c;
  const H = S.tubeH ?? 0.6;
  const b = S.bend ?? 0.1;
  const pts = [0, 0.3, 0.6, 1].map((u) => [Math.sin(u * 3) * b, u * H, Math.sin(u * 2 + 1) * b * 0.4]);
  m.tube(pts, [0.075, 0.062, 0.06, 0.07], (j) => (j % 2 ? mix(tube, 0x000000, 0.07) : tube), { n: 7, cap1: false });
  const o = pts.at(-1);
  if (S.plume === 'red') {
    m.tube([[o[0], o[1] - 0.03, o[2]], [o[0] + 0.01, o[1] + 0.1, o[2]]], [0.045, 0.04], lid, { n: 6 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const p = (r, y) => [o[0] + 0.01 + Math.cos(a) * r, o[1] + y, o[2] + Math.sin(a) * r]; m.strip([p(0.035, 0.08), p(0.07, 0.2), p(0.05, 0.33)], [p(0.05, 0.07), p(0.115, 0.2), p(0.06, 0.34)], i % 2 ? plume : mix(plume, 0xffffff, 0.18)); }
  } else {
    both((s) => { for (let i = 0; i < S.pairs; i++) { const a = lerp(-1.25, 1.25, i / (S.pairs - 1)); const dir = [Math.sin(a), 0, s * Math.cos(a)]; const p = [0, 0.4, 0.75, 1].map((u) => [o[0] + dir[0] * 0.19 * Math.sin(u * 1.5), o[1] + 0.03 + u * 0.27, o[2] + dir[2] * 0.19 * Math.sin(u * 1.5)]); m.tube(p, [0.012, 0.011, 0.008, 0.002], i % 2 ? plume : mix(plume, 0xffffff, 0.3), { n: 3 }); for (let q = 1; q < 4; q++) both((e) => m.sheet(p[q], [p[q][0], p[q][1] - 0.035, p[q][2]], [p[q][0] + dir[2] * e * 0.05, p[q][1] + 0.02, p[q][2] - dir[0] * e * 0.05], plume)); } });
    m.tube([[o[0], o[1], o[2]], [o[0] + 0.05, o[1] + 0.14, o[2]], [o[0] + 0.06, o[1] + 0.17, o[2]]], [0.018, 0.022, 0.055], lid, { n: 6 });
  }
  return { parts: [m.build()], mode: 3 };
}

/** ガラス海綿の幼体：格子の入った短い筒。c [骨格, 内側] */
export function sponge(c, S) {
  const m = new Mesh();
  const [bone, inner] = S.c;
  const N = 10;
  const prof = [[0.1, 0], [0.17, 0.14], [0.23, 0.36], [0.24, 0.6], [0.2, 0.82]];
  m.loft(prof.map(([r, y]) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; return [Math.cos(a) * r * 0.93, y + 0.1, Math.sin(a) * r * 0.93]; })), inner, { cap1: false });
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU; m.tube(prof.map(([r, y]) => [Math.cos(a) * r, y + 0.1, Math.sin(a) * r]), [0.012, 0.012, 0.012, 0.012, 0.012], bone, { n: 3 }); }
  for (const [r, y] of [prof[1], [0.21, 0.25], prof[2], [0.24, 0.48], prof[3], [0.225, 0.71], prof[4]]) for (let i = 0; i < N; i++) { const p = (q) => [Math.cos((q / N) * TAU) * r, y + 0.1, Math.sin((q / N) * TAU) * r]; m.tube([p(i), p(i + 1)], [0.009, 0.009], bone, { n: 3, cap0: false, cap1: false }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; m.cone([Math.cos(a) * 0.09, 0.12, Math.sin(a) * 0.09], [Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15], 0.012, bone, 3); }
  return { parts: [m.build()], mode: 3 };
}
