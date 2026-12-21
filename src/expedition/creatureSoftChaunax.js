import { body, mix, rod, smooth } from './creatureKit.js';
import { curve, finish, hash3 } from './creatureHerpKit.js';
import { Faces, V, line, onSurf, oval, zoned } from './creatureZone.js';
import { pipe, eyeRings } from './creatureCephKit.js';
import { FIN, tagFin } from './finTag.js';

/**
 * ミドリフサアンコウ（Chaunax abei）。参照なし型（2026-12-21、第38弾）：写真を使わず、文献の計測表と記載から作る。
 * 全長を1、+X が頭、原点は体軸（底からの高さ CHAUNAX_GROUND）。s は口の先からの距離、角度は背の正中 0°〜腹の正中 180°。
 * 表の計測値は標準体長比（ホロタイプ／平均（範囲））。尾びれが 32.0% なので、全長 = 1.32 × 標準体長とした。
 *
 * | 項目 | 値（標準体長の %） | モデル | 出典 |
 * |---|---|---|---|
 * | 頭長 | 37.2／39.3（36.9〜41.8） | 39 | Ho & Ma 2022（Zootaxa 5189: 146–179）表4 |
 * | 背びれの前・後ろ | 48.5／49.7・18.0／18.1 | 50・18 | 同上 |
 * | 尻びれの後ろ・肛門の後ろ | 15.0／16.0・31.2／30.7 | 16・31 | 同上 |
 * | 鰓孔の前 | 61.3／62.9（60.4〜64.6） | 62 | 同上 |
 * | 誘引突起・くぼみの長さ | 3.9／4.1・6.9／7.8 | 4.1・7.6 | 同上 |
 * | 眼径 | 7.8／8.3（7.5〜9.6） | 8.3 | 同上 |
 * | 上あご | 19.4／20.4 | 20 | 同上 |
 * | 尾柄の高さ・尾びれ | 7.6／8.2・32.3／32.0 | 8.4・32 | 同上 |
 * | 条の数 | 胸びれ 12〜13・尻びれ 7 | 12・7（背びれ 12・尾びれ 9） | 同上（背びれと尾びれは Gemini の調査・未確認） |
 * | 頭の形 | 立方体〜球形。両目の間は広く平ら。口は大きく、ほぼ垂直に開く | 同じ | 同上（属の記載） |
 * | 皮膚 | ゆるく柔らかい。細かい小棘。体のふちに平たい皮弁、頭の上には無い | 同じ | 同上 |
 * | くぼみと擬餌 | くぼみは浅く体と同じ色、擬餌は茶・緑・灰の房 | 同じ | 同上 |
 * | 模様 | 背側に、黄色で縁取られた大きな緑の斑 | 片側8個 | 同上（黄色い斑だけの個体もいる） |
 * | 口の中 | 淡い | 同じ | 同上 |
 * | 地の色 | 橙赤〜薔薇色 | 同じ | Gemini の調査・未確認 |
 *
 * 推定：体高（標準体長の約 40%）と幅（約 38%）、断面の角ばり、斑の位置、感覚管の列の通り道、胸びれと腹びれの長さ。
 */
const SL = 0.757;
export const CHAUNAX_GROUND = 0.166;
const X = (s) => 0.5 - s;
const TOP = curve([[0, 0.044], [0.012, 0.078], [0.035, 0.106], [0.07, 0.127], [0.12, 0.143], [0.19, 0.15], [0.27, 0.147], [0.35, 0.132], [0.43, 0.109], [0.51, 0.083], [0.59, 0.058], [0.66, 0.04], [0.71, 0.033], [SL, 0.033]]);
const BOT = curve([[0, -0.052], [0.012, -0.085], [0.035, -0.112], [0.07, -0.132], [0.12, -0.146], [0.2, -0.152], [0.3, -0.148], [0.39, -0.13], [0.47, -0.103], [0.55, -0.075], [0.62, -0.05], [0.68, -0.035], [0.72, -0.031], [SL, -0.031]]);
const WID = curve([[0, 0.066], [0.012, 0.098], [0.035, 0.12], [0.07, 0.136], [0.12, 0.145], [0.2, 0.146], [0.29, 0.134], [0.37, 0.114], [0.45, 0.089], [0.53, 0.064], [0.61, 0.042], [0.68, 0.026], [0.73, 0.018], [SL, 0.014]]);
const POW = curve([[0, 0.8], [0.1, 0.72], [0.25, 0.74], [0.45, 0.88], [0.6, 1], [SL, 1]]); // 頭は角ばり、尾はだ円
const D = Math.PI / 180;
const spow = (v, p) => Math.sign(v) * Math.abs(v) ** p;
function S(x, deg, side = 1) {
  const s = Math.min(SL, Math.max(0, 0.5 - x));
  const [t, b, w, p] = [TOP(s), BOT(s), WID(s), POW(s)];
  const c = spow(Math.cos(deg * D), p);
  const flat = s > 0.05 && s < 0.2 && deg < 40 ? 0.004 : 0; // 両目の間は平ら
  const sag = 0.006 * Math.sin(s * 40 + deg * 0.05) * smooth(100, 150, deg) * smooth(0.12, 0.2, s) * smooth(0.5, 0.4, s); // ゆるい皮膚のたるみ
  return V(x, (t + b) / 2 + ((t - b) / 2) * c - flat - sag, side * w * spow(Math.sin(deg * D), p));
}
// 口の合わせ目：正中（背の側）から両脇へ下がる。体の面の上の [s, 角度]
const GAPE = [[0.012, 0], [0.013, 22], [0.018, 44], [0.03, 63], [0.047, 80], [0.066, 95], [0.08, 106]];

export function chaunax(c, { solid }) {
  const { body: rose, belly, fin } = c.colors;
  const red = mix(rose, 0xc23c34, 0.42);
  const pale = mix(belly, 0xfff2ea, 0.3);
  const green = c.mark ?? 0x7a9a48;
  const yellow = 0xe8c050;
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    const under = smooth(112, 158, deg) * smooth(0.012, 0.07, s);
    const mot = Math.sin(s * 34 + deg * 0.05) * Math.cos(deg * 0.09 - s * 17);
    const k = mix(mix(red, rose, 0.38 + 0.34 * h + 0.2 * mot), pale, under * 0.78 + 0.06);
    return h > 0.92 ? mix(k, 0xffe0d0, 0.28) : k;
  };
  const parts = [];
  const fins = [];
  const us = [0.0004, 0.006, 0.018, 0.038, 0.066, 0.1, 0.138, 0.178, 0.22, 0.264, 0.31, 0.358, 0.408, 0.46, 0.514, 0.57, 0.63, 0.695, SL].map(X);
  parts.push(zoned(S, us, [{ n: 11, hex: skin }]));

  // ---- 口：幅の広い受け口。上下のくちびるの間に、淡い口の中が細く見える ----
  const path = [...GAPE.slice(1).reverse().map(([s, d]) => [s, d, -1]), ...GAPE.map(([s, d]) => [s, d, 1])];
  const along = (ds, lift) => path.map(([s, d, side]) => onSurf(S, X(Math.max(0.002, s + ds)), d, side, lift).p.toArray());
  const thin = (r) => path.map((_, i) => r * (0.35 + 0.65 * Math.sin((Math.PI * (i + 0.6)) / (path.length + 0.2)) ** 0.5));
  const lips = [[0.0125, 0.0015, 0.0085, mix(red, rose, 0.25)], [-0.0085, 0.001, 0.0095, mix(red, pale, 0.24)]];
  for (const [ds, lift, r, hex] of lips) parts.push(body(pipe(along(ds, lift), thin(r), 15, [1, 0, 0]), (j, i) => mix(hex, pale, 0.18 * hash3(j, i, 2)), 4));
  for (const side of [-1, 1]) {
    parts.push(line(S, GAPE.map(([s, d]) => [X(s + 0.002), d]), [0.011, 0.0115, 0.012, 0.0115, 0.0105, 0.0085, 0.004], { hex: (i) => mix(0xf2b8a6, 0x8a2c28, i % 2 ? 0.62 : 0.74), side, lift: 0.0034 }));
  }

  for (const side of [-1, 1]) {
    // ---- 目：頭の上の角、前寄り。横上を向く ----
    const { p, n } = onSurf(S, X(0.118), 50, side);
    n.add(V(0.22, 0.05, side * 0.35)).normalize();
    parts.push(eyeRings(p, n, [[0.043, -0.009, (i) => mix(red, rose, 0.3 + 0.3 * hash3(i, 1, 1))], [0.0365, 0.0075, mix(red, 0x8a2a22, 0.25)], [0.0315, 0.012, yellow], [0.0275, 0.0145, mix(green, yellow, 0.45)], [0.0195, 0.017, 0x0c1614]], { k: 10, glint: 0.0045 }));
    // ---- 緑の斑：黄色の輪で縁取る ----
    for (const [s, d, r] of [[0.2, 22, 0.026], [0.215, 66, 0.024], [0.285, 40, 0.028], [0.3, 88, 0.021], [0.36, 14, 0.02], [0.375, 60, 0.026], [0.46, 52, 0.021], [0.545, 58, 0.016]]) {
      const w = (TOP(s) - BOT(s)) / 2;
      const at = { u: X(s + 0.006 * (hash3(s, d, side) - 0.5)), deg: d + 5 * (hash3(d, s, side + 2) - 0.5), side, wob: 0.12, seed: s * 90 + side };
      parts.push(oval(S, { ...at, ru: r, rd: r / w / D, hex: yellow, n: 8, hole: 0.66, lift: 0.0018 }));
      parts.push(oval(S, { ...at, ru: r * 0.7, rd: (r * 0.7) / w / D, hex: (k) => mix(green, 0x4a7034, k ? 0.1 : 0.4), n: 8, lift: 0.0022 }));
    }
    // ---- 感覚管の列：頭の網目と、鰓孔の上から尾びれへつづく体側の1本 ----
    const canal = mix(red, 0x7a2a28, 0.35);
    const L = (pts, w) => parts.push(line(S, pts.map(([s, d]) => [X(s), d]), w, { hex: (i) => mix(canal, pale, i % 2 ? 0.42 : 0.1), side, lift: 0.0014 }));
    L([[0.155, 76], [0.21, 82], [0.27, 78], [0.33, 80], [0.39, 72], [0.45, 74], [0.52, 80], [0.59, 84], [0.66, 88], [0.73, 90]], 0.0052);
    L([[0.155, 76], [0.13, 92], [0.095, 104], [0.09, 118]], 0.0048);
    L([[0.21, 82], [0.215, 104], [0.19, 124], [0.13, 134], [0.07, 136]], 0.0048);
    // ---- 鰓孔：胸びれの付け根の後ろ上 ----
    parts.push(oval(S, { u: X(0.47), deg: 92, ru: 0.013, rd: 9, hex: mix(red, rose, 0.2), side, n: 8, lift: 0.004 }));
    parts.push(oval(S, { u: X(0.474), deg: 92, ru: 0.0075, rd: 5.5, hex: 0x5a2020, side, n: 7, lift: 0.0062 }));

    // ---- 平たい皮弁：下あごから体側のふち、尾までに並ぶ ----
    const flaps = new Faces();
    const flap = (s, deg, l) => {
      const e = onSurf(S, X(s), deg, side, -0.001);
      const t = V(1, 0, 0).addScaledVector(e.n, -e.n.x).normalize();
      const up = e.n.clone().cross(t);
      const tip = e.p.clone().addScaledVector(e.n, l).addScaledVector(t, -l * 0.45);
      const [a, b] = [e.p.clone().addScaledVector(t, l * 0.42), e.p.clone().addScaledVector(t, -l * 0.42)];
      const m = tip.clone().addScaledVector(t, l * 0.3);
      flaps.tri(a, b, tip, mix(rose, pale, 0.35), up);
      flaps.tri(a, tip, m, mix(rose, pale, 0.5), up);
    };
    for (let k = 0; k < 9; k++) flap(0.03 + 0.036 * k, 124 + 5 * Math.sin(k * 1.4), 0.013 + 0.004 * hash3(k, 1, 5));
    for (let k = 0; k < 9; k++) flap(0.41 + 0.036 * k, 101 + 3 * Math.sin(k * 2), 0.012 + 0.004 * hash3(k, 4, 5));
    // 小棘：全身に散る、ごく小さなとげ
    for (let k = 0; k < 26; k++) {
      const [s, deg] = [0.13 + 0.55 * hash3(k, 3, 1), 8 + 118 * hash3(k, 7, 2)];
      const e = onSurf(S, X(s), deg, side, 0.0002);
      const t = V(1, 0, 0).addScaledVector(e.n, -e.n.x).normalize().multiplyScalar(0.0032);
      flaps.tri(e.p.clone().add(t), e.p.clone().sub(t), e.p.clone().addScaledVector(e.n, 0.0068).addScaledVector(t, -1.4), mix(pale, rose, 0.3), e.n.clone().cross(t));
    }
    parts.push(flaps.build(true));
  }

  // ---- 誘引突起：目の前の浅いくぼみに、短い竿と房 ----
  parts.push(oval(S, { u: X(0.058), deg: 0.01, ru: 0.029, rd: 9, hex: mix(red, 0x8a3430, 0.28), n: 10, lift: 0.002 }), oval(S, { u: X(0.058), deg: 0.01, ru: 0.029, rd: 9, hex: mix(red, 0x8a3430, 0.28), n: 10, lift: 0.002, side: -1 }));
  const il = onSurf(S, X(0.078), 0.01, 1, 0).p;
  const esca = il.clone().add(V(0.026, 0.0165, 0));
  parts.push(rod(solid, 0.0034, 0.0026, il.toArray(), esca.toArray(), mix(red, rose, 0.4), 5));
  const tuft = new Faces();
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    const [cy, sz] = [Math.cos(a), Math.sin(a)];
    const q = esca.clone().add(V(0.0085 + 0.004 * (k % 2), cy * 0.0115 - 0.002, sz * 0.0115));
    tuft.tri(esca.clone().add(V(-0.002, -sz * 0.003, cy * 0.003)), esca.clone().add(V(-0.002, sz * 0.003, -cy * 0.003)), q, [0x8a6a48, 0x6f8a52, 0x9a9488][k % 3], V(0, cy, sz));
  }
  parts.push(tuft.build(true));

  /** 条のあるひれ：付け根から先へ、条の間ごとに色を変える。先は条の所が少し出る */
  const ray = (base, tips, n, hex, out, kind, bulge = null) => {
    const g = new Faces();
    const pick = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
    const col = Array.from({ length: 2 * n - 1 }, (_, i) => {
      const u = i / (2 * n - 2);
      const a = pick(base, u);
      const b = pick(tips, u).sub(a).multiplyScalar(i % 2 ? 0.92 : 1).add(a);
      const m = a.clone().lerp(b, 0.52);
      if (bulge) m.add(V(...bulge));
      return [a, m, b];
    });
    for (let i = 0; i < col.length - 1; i++) for (let r = 0; r < 2; r++) {
      const h = hex(i % 2, r);
      g.tri(col[i][r], col[i + 1][r], col[i][r + 1], h, out);
      g.tri(col[i + 1][r], col[i + 1][r + 1], col[i][r + 1], h, out);
    }
    const part = g.build(true);
    parts.push(part);
    fins.push([part, kind, base]);
  };
  const tone = (i, r) => mix(mix(fin, red, 0.35), pale, (i ? 0.3 : 0.08) + r * 0.16);
  const up = (list, P) => list.map(([s, h, back = 0]) => [X(s + back), P(s) + h, 0]);
  ray(up([[0.377, -0.008], [0.45, -0.008], [0.54, -0.007], [0.62, -0.006]], TOP), up([[0.377, 0.036, 0.018], [0.45, 0.072, 0.038], [0.54, 0.076, 0.05], [0.62, 0.036, 0.05]], TOP), 12, tone, V(0, 0, 1), FIN.DORSAL);
  ray(up([[0.545, 0.007], [0.59, 0.007], [0.636, 0.006]], BOT), up([[0.545, -0.03, 0.03], [0.59, -0.058, 0.058], [0.636, -0.034, 0.066]], BOT), 7, tone, V(0, 0, 1), FIN.ANAL);
  const tail = [[X(SL - 0.006), 0.031, 0], [X(SL - 0.004), 0, 0], [X(SL - 0.006), -0.029, 0]];
  ray(tail, [[X(0.915), 0.092, 0], [X(0.972), 0.062, 0], [X(0.998), 0, 0], [X(0.972), -0.06, 0], [X(0.915), -0.088, 0]], 9, tone, V(0, 0, 1), FIN.CAUDAL);
  for (const s of [-1, 1]) {
    // 胸びれ：短い腕の先に、12条の手のひら。底について体を支える
    const root = onSurf(S, X(0.415), 116, s, -0.02).p;
    const palm = V(X(0.468), -0.1, s * 0.158);
    parts.push(body(pipe([root.toArray(), [X(0.445), -0.084, s * 0.128], palm.toArray()], [[0.031, 0.025], [0.026, 0.017], [0.024, 0.01]], 4, [1, 0, 0]), (j, i) => mix(mix(red, rose, 0.4 + 0.3 * hash3(j, i, 6)), pale, i > 3 ? 0.35 : 0.05), 7));
    const y = -CHAUNAX_GROUND + 0.004;
    ray([[X(0.443), -0.106, s * 0.15], [X(0.466), -0.103, s * 0.161], [X(0.49), -0.095, s * 0.158]],
      [[X(0.418), y, s * 0.186], [X(0.468), y, s * 0.222], [X(0.532), y, s * 0.226], [X(0.578), y + 0.012, s * 0.196]], 12, tone, V(0, 1, s), FIN.PAIRED, [0, 0.008, s * 0.006]);
    // 腹びれ：のどの下の、短く肉厚な足
    const foot = onSurf(S, X(0.2), 152, s, -0.012).p;
    parts.push(body(pipe([foot.toArray(), [X(0.208), -0.153, s * 0.088]], [[0.018, 0.014], [0.015, 0.009]], 3, [1, 0, 0]), () => mix(rose, pale, 0.45), 6));
    ray([[X(0.193), -0.15, s * 0.086], [X(0.223), -0.15, s * 0.088]], [[X(0.178), y - 0.002, s * 0.105], [X(0.215), y - 0.002, s * 0.122], [X(0.252), y - 0.002, s * 0.11]], 5, (i, r) => mix(tone(i, r), pale, 0.3), V(0, 1, s), FIN.PELVIC);
  }
  finish(parts);
  for (const [g, kind, base] of fins) tagFin(g, kind, base);
  for (const g of parts) g.userData.photo = true;
  return { parts, mode: 0 };
}
