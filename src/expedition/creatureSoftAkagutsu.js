import { body, mix, smooth } from './creatureKit.js';
import { curve, finish, hash3 } from './creatureHerpKit.js';
import { Faces, V, line, onSurf, zoned } from './creatureZone.js';
import { pipe, eyeRings } from './creatureCephKit.js';
import { FIN, tagFin } from './finTag.js';

/**
 * アカグツ（Halieutaea stellata）。2026-12-21、第39弾・参照なし型：画像をなぞらず、文献の計測表と記載から作った。
 * 全長を1、+X が頭、原点は体軸（底からの高さ AKAGUTSU_GROUND）。s は口の先からの距離、角度は背の正中 0°〜腹の正中 180°。
 * 計測値は標準体長比（10個体の範囲）。尾びれの長さは表に無いので標準体長の 22%（推定）とし、全長 = 1.22 × 標準体長とした。
 *
 * | 項目 | 値（標準体長の %） | モデル | 出典 |
 * |---|---|---|---|
 * | 頭の高さ | 17.0〜19.4 | 18 | Ho, Roberts & Shao 2013（Zootaxa 3626: 188–200） |
 * | 眼径・両眼間 | 10.2〜12.3・9.4〜11.0 | 11・10 | 同上 |
 * | 口の幅 | 31.3〜36.8 | 34 | 同上 |
 * | 背びれの前・背びれの長さ | 70.6〜75.6・8.4〜14.4 | 73・11 | 同上 |
 * | 胸びれ・尻びれの長さ | 22.0〜25.3・10.1〜14.6 | 23・12 | 同上 |
 * | 肛門より後ろ | 36.0〜39.8 | 38 | 同上 |
 * | 条の数 | 背 4〜5・尻 4・胸 12〜14・尾 9・腹 5 | 5・4・13・9・5 | 同上 |
 * | 体盤 | 円く、長さよりわずかに幅が広い | 長さ 0.50・幅 0.52 | 同上（長さは肛門の位置からの推定） |
 * | 擬餌のくぼみ | 鋭い三角。幅は眼より狭い。擬餌は3葉（上は舌状、下の2つは縁に房） | 同じ | 同上 |
 * | 縁の突起 | 大きく、3〜4本の鋭いとげ。間に皮質の突起が密 | 片側 21 個（数は推定） | 同上 |
 * | 背面・腹面 | 背は単純な針状のとげ、腹はざらざら | 同じ | 同上 |
 * | 尾 | 太く、やや平たく、後ろへ細まる | 同じ | 同上 |
 * | 色 | 赤橙色。背に虫食い状の暗い模様、腹は淡い桃色、ひれの縁は黒いことも | 同じ | 同上・Fishes of Australia 5669 |
 */
const SL = 0.82;
export const AKAGUTSU_GROUND = 0.086;
const X = (s) => 0.5 - s;
const TOP = curve([[0, 0.034], [0.012, 0.046], [0.04, 0.062], [0.08, 0.075], [0.13, 0.085], [0.19, 0.088], [0.27, 0.083], [0.35, 0.074], [0.43, 0.062], [0.5, 0.052], [0.58, 0.044], [0.68, 0.034], [0.76, 0.027], [SL, 0.024]]);
const BOT = curve([[0, -0.046], [0.02, -0.055], [0.06, -0.06], [0.2, -0.062], [0.36, -0.06], [0.46, -0.053], [0.54, -0.044], [0.64, -0.034], [0.74, -0.026], [SL, -0.022]]);
const EDGE = curve([[0, -0.016], [0.1, -0.03], [0.3, -0.034], [0.42, -0.028], [0.52, -0.008], [0.65, 0], [SL, 0]]); // 体盤のふちの高さ
const WID = curve([[0, 0.066], [0.006, 0.09], [0.018, 0.118], [0.04, 0.15], [0.075, 0.186], [0.12, 0.219], [0.18, 0.247], [0.24, 0.259], [0.3, 0.256], [0.36, 0.237], [0.41, 0.203], [0.45, 0.157], [0.48, 0.113], [0.51, 0.082], [0.56, 0.063], [0.64, 0.049], [0.73, 0.034], [SL, 0.017]]);
const D = Math.PI / 180;
function S(x, deg, side = 1) {
  const s = Math.min(SL, Math.max(0, 0.5 - x));
  const e = EDGE(s);
  const c = Math.cos(deg * D);
  const flat = smooth(0, 0.06, s) * smooth(0.52, 0.44, s); // 体盤の腹は平らで、ふちは薄い
  const y = c > 0 ? e + (TOP(s) - e) * c ** (1 + 0.12 * flat) : e + (BOT(s) - e) * (-c) ** (1 - 0.35 * flat);
  return V(x, y, side * WID(s) * Math.sin(deg * D));
}

export function akagutsu(c) {
  const { body: red, belly, fin } = c.colors;
  const deep = mix(red, 0xa8281c, 0.55);
  const dark = mix(red, 0x5a1a18, 0.72);
  const pale = mix(belly, 0xffeee4, 0.35);
  const under0 = 0xf2dcdc; // 腹の面は陰影で赤みが増すので、冷たい淡桃色から始める
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    const under = smooth(94, 112, deg);
    const mot = Math.sin(s * 47 + deg * 0.09) * Math.cos(deg * 0.13 - s * 29);
    const k = mix(mix(red, deep, 0.24 + 0.3 * h + 0.24 * mot), under0, under * (0.9 + 0.1 * h));
    return under < 0.4 && h > 0.9 ? mix(k, 0xffb890, 0.35) : k;
  };
  const parts = [];
  const fins = [];
  const us = [0.0002, 0.006, 0.018, 0.04, 0.075, 0.115, 0.16, 0.21, 0.26, 0.31, 0.36, 0.405, 0.445, 0.48, 0.515, 0.56, 0.62, 0.685, 0.755, SL].map(X);
  parts.push(zoned(S, us, [{ n: 9, hex: skin }]));

  // ---- 口：体盤の前のふちに開く、幅の広い口。下くちびるがわずかに前へ出る ----
  const mouth = [0.043, 0.026, 0.012, 0.003];
  const arc = (deg, lift, dy = 0) => { // 口角（両端）では上下のくちびるが寄る
    const half = (side) => mouth.map((s) => { const p = S(X(s), deg, side); const k = 1 + lift / Math.hypot(p.x - 0.25, p.z); return [0.25 + (p.x - 0.25) * k, p.y + (s === mouth[0] ? -0.0095 + dy * 0.25 : dy), p.z * k]; });
    const l = half(-1);
    const r = half(1).reverse();
    const y = (l[3][1] + r[0][1]) / 2;
    return [...l, [0.5 + lift * 1.3, y, -0.03], [0.5 + lift * 1.3, y, 0.03], ...r];
  };
  const thin = (r) => Array.from({ length: 10 }, (_, i) => r * (0.12 + 0.88 * Math.sin((Math.PI * (i + 0.25)) / 9.5) ** 0.6));
  parts.push(body(pipe(arc(90, 0.001, 0.002), thin(0.0085), 13, [0, 1, 0]), (j, i) => mix(mix(red, deep, 0.3), pale, 0.25 * hash3(j, i, 2)), 5));
  parts.push(body(pipe(arc(90, 0.005, -0.021), thin(0.0098), 13, [0, 1, 0]), (j, i) => mix(mix(red, pale, 0.45), pale, 0.3 * hash3(j, i, 4)), 5));
  const gape = new Faces();
  const [ga, gb] = [arc(90, 0.0045, -0.002), arc(90, 0.0055, -0.017)].map((p) => p.map((q, i) => V(q[0], i % 9 ? q[1] : q[1] * 0.5 - 0.013, q[2])));
  for (let i = 0; i < ga.length - 1; i++) {
    const out = V(1, 0, ga[i].z * 6);
    gape.tri(ga[i], ga[i + 1], gb[i], 0x4a1614, out);
    gape.tri(ga[i + 1], gb[i + 1], gb[i], 0x5a1e1a, out);
  }
  // ---- 擬餌のくぼみ：吻の下の、鋭い三角。中に3葉の擬餌 ----
  const F = (y, z, x = 0.5025) => V(x, y, z);
  const fwd = V(1, 0, 0);
  const lip = mix(red, 0xffc0a0, 0.3);
  gape.tri(F(-0.004, -0.031), F(-0.004, 0.031), F(0.036, 0), 0x3c1212, fwd);
  for (const [a, b] of [[[-0.004, -0.031], [0.036, 0]], [[0.036, 0], [-0.004, 0.031]]]) { // くぼみのふち
    const [p, q] = [F(...a, 0.503), F(...b, 0.503)];
    const o = V(0, (a[0] + b[0]) / 2 - 0.006, (a[1] + b[1]) / 2).normalize().multiplyScalar(0.0085);
    gape.tri(p, q, p.clone().add(o), lip, fwd);
    gape.tri(q, q.clone().add(o), p.clone().add(o), lip, fwd);
  }
  const esca = (pts, hex) => pts.slice(1, -1).forEach((_, i) => gape.tri(F(...pts[0], 0.507), F(...pts[i + 1], 0.51), F(...pts[i + 2], 0.51), hex, fwd));
  esca([[0.006, 0], [0.012, -0.0055], [0.022, -0.003], [0.022, 0.003], [0.012, 0.0055]], 0xf2d2b8); // 上の葉：舌のかたち
  for (const s of [-1, 1]) esca([[0.007, 0], [0.01, s * 0.013], [0.004, s * 0.018], [0.003, s * 0.013], [-0.002, s * 0.014], [-0.001, s * 0.008], [-0.004, s * 0.006]], 0xe8b89c); // 下の2つ：ふちに房
  parts.push(gape.build(true));

  /** とげ：3面の細い三角すい */
  const spine = (f, p, dir, len, r, hex) => {
    const a = V(0, 1, 0).cross(dir);
    if (a.lengthSq() < 1e-4) a.set(1, 0, 0);
    a.normalize();
    const b = dir.clone().cross(a);
    const ring = [0, 1, 2].map((k) => p.clone().addScaledVector(a, Math.cos((k * 2 * Math.PI) / 3 + 0.5) * r).addScaledVector(b, Math.sin((k * 2 * Math.PI) / 3 + 0.5) * r));
    const tip = p.clone().addScaledVector(dir, len);
    ring.forEach((q, k) => { const w = ring[(k + 1) % 3]; f.tri(q, w, tip, hex, q.clone().add(w).multiplyScalar(0.5).sub(p)); });
  };
  const bone = mix(red, 0xffe2cc, 0.62);
  const worm = mix(red, dark, 0.95);
  for (const side of [-1, 1]) {
    // ---- 目：背の前寄り。間は眼径より少し狭い。斜め上を向く ----
    const { p, n } = onSurf(S, X(0.118), 24, side, -0.006);
    n.add(V(0.3, 0, side * 0.42)).normalize();
    parts.push(eyeRings(p, n, [[0.05, -0.006, (i) => mix(red, deep, 0.2 + 0.4 * hash3(i, 1, 1))], [0.042, 0.013, mix(red, pale, 0.22)], [0.035, 0.0185, 0xd8b060], [0.0305, 0.02, 0x8a7a3c], [0.0205, 0.0225, 0x0c1218]], { k: 10, stretch: 1.12, glint: 0.0044 }));

    // ---- 背の虫食い模様：体盤と尾に散る、うねる短い線 ----
    const L = (pts, w = 0.0095) => parts.push(line(S, pts.map(([s, d]) => [X(s), d]), pts.map((_, i) => w * (i === 0 || i === pts.length - 1 ? 0.55 : 1)), { hex: (i) => mix(worm, red, 0.12 + 0.2 * hash3(i, pts[0][0], side)), side, lift: 0.0018 }));
    L([[0.2, 6], [0.215, 15], [0.245, 13], [0.262, 23], [0.29, 21]]);
    L([[0.185, 34], [0.205, 43], [0.235, 38], [0.25, 48], [0.285, 45], [0.29, 34]]);
    L([[0.13, 56], [0.155, 63], [0.18, 57], [0.205, 65], [0.232, 60]]);
    L([[0.315, 7], [0.33, 18], [0.36, 15], [0.375, 27], [0.35, 33]]);
    L([[0.27, 62], [0.3, 57], [0.32, 65], [0.35, 58], [0.375, 66]]);
    L([[0.325, 44], [0.345, 50], [0.375, 42], [0.4, 50], [0.425, 42]]);
    L([[0.41, 10], [0.425, 26], [0.46, 22], [0.475, 42], [0.505, 38]]);
    L([[0.52, 14], [0.54, 34], [0.57, 26], [0.59, 48], [0.625, 44]], 0.0075);
    L([[0.66, 26], [0.68, 52], [0.71, 44], [0.74, 66]], 0.0065);
    L([[0.055, 24], [0.066, 42], [0.05, 56], [0.075, 64]], 0.0075);

    const f = new Faces();
    // ---- 体盤と尾のふちの突起：3本の鋭いとげ。間に、やわらかい皮の突起 ----
    const rim = [0.052, 0.075, 0.1, 0.128, 0.158, 0.19, 0.222, 0.254, 0.286, 0.317, 0.346, 0.373, 0.398, 0.485, 0.525, 0.567, 0.61, 0.654, 0.698, 0.742, 0.784];
    rim.forEach((s, k) => {
      const e = onSurf(S, X(s), 88, side, -0.002);
      const out = V(e.n.x, 0, e.n.z).normalize();
      const t = V(-out.z, 0, out.x);
      const z = s < 0.45 ? 1 : 0.72 - 0.5 * (s - 0.45);
      for (const a of [-0.8, 0, 0.8]) spine(f, e.p.clone().addScaledVector(t, a * 0.004 * z), out.clone().addScaledVector(t, a).add(V(0, a ? 0.1 : 0.42, 0)).normalize(), (a ? 0.021 : 0.026) * z, 0.0052 * z, mix(bone, red, a ? 0.2 : 0.05));
      if (k === rim.length - 1 || k === 12) return;
      const m = onSurf(S, X((s + rim[k + 1]) / 2), 98, side, -0.001);
      const o = V(m.n.x, -0.25, m.n.z).normalize();
      const w = V(-o.z, 0, o.x).normalize().multiplyScalar(0.0055 * z);
      f.tri(m.p.clone().add(w), m.p.clone().sub(w), m.p.clone().addScaledVector(o, 0.02 * z), mix(pale, red, 0.25), V(0, 1, 0));
    });
    // ---- 背の針状のとげ：らせん状にずらして、まんべんなく散らす ----
    for (let k = 0; k < 34; k++) {
      const s = 0.05 + 0.4 * ((k * 0.618 + (side > 0 ? 0 : 0.31)) % 1);
      const deg = 5 + 74 * Math.sqrt((k + 0.5) / 34);
      if (Math.hypot(s - 0.118, (deg - 24) * 0.0036) < 0.06) continue; // 目の上は空ける
      const e = onSurf(S, X(s), deg, side, -0.001);
      spine(f, e.p, e.n.add(V(-0.35, 0, 0)).normalize(), 0.0155, 0.0048, mix(bone, red, 0.15 + 0.3 * hash3(k, 2, side)));
    }
    for (let k = 0; k < 8; k++) {
      const e = onSurf(S, X(0.5 + 0.037 * k), k % 2 ? 58 : 20, side, -0.001);
      spine(f, e.p, e.n.add(V(-0.35, 0, 0)).normalize(), 0.013, 0.0042, mix(bone, red, 0.2));
    }
    // 吻のとげ：短く鋭いが、前へは突き出さない
    if (side > 0) spine(f, V(0.488, 0.044, 0), V(0.35, 1, 0).normalize(), 0.016, 0.008, bone);
    // ---- 鰓孔：胸びれの付け根の上 ----
    parts.push(line(S, [[X(0.415), 66], [X(0.428), 71], [X(0.436), 77]], [0.007, 0.011, 0.007], { hex: 0x4a1614, side, lift: 0.0026 }));
    parts.push(f.build(true));
  }

  /** 条のあるひれ：付け根から先へ、条の間ごとに色を変える。先のふちは暗い */
  const ray = (base, tips, n, hex, out, kind, bulge = null) => {
    const g = new Faces();
    const pick = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
    const col = Array.from({ length: 2 * n - 1 }, (_, i) => {
      const u = i / (2 * n - 2);
      const a = pick(base, u);
      const b = pick(tips, u).sub(a).multiplyScalar(i % 2 ? 0.93 : 1).add(a);
      const m = a.clone().lerp(b, 0.7);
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
  const tone = (i, r) => (r ? mix(fin, 0x4a1818, i ? 0.62 : 0.5) : mix(fin, pale, i ? 0.24 : 0.04));
  const up = (list, P) => list.map(([s, h]) => [X(s), P(s) + h, 0]);
  ray(up([[0.598, -0.006], [0.636, -0.006]], TOP), [[X(0.622), 0.098, 0], [X(0.66), 0.112, 0], [X(0.69), 0.082, 0]], 5, tone, V(0, 0, 1), FIN.DORSAL);
  ray(up([[0.625, 0.006], [0.66, 0.006]], BOT), [[X(0.668), -0.07, 0], [X(0.705), -0.076, 0], [X(0.732), -0.056, 0]], 4, tone, V(0, 0, 1), FIN.ANAL);
  ray([[X(SL - 0.006), 0.023, 0], [X(SL - 0.004), 0, 0], [X(SL - 0.006), -0.021, 0]], [[X(0.945), 0.077, 0], [X(0.985), 0.05, 0], [X(1), 0, 0], [X(0.985), -0.048, 0], [X(0.945), -0.072, 0]], 9, tone, V(0, 0, 1), FIN.CAUDAL);
  const y = -AKAGUTSU_GROUND + 0.003;
  for (const s of [-1, 1]) {
    // 胸びれ：体盤の後ろの角から出る腕と、13条の手のひら。底について体を支える
    const root = [X(0.41), -0.036, s * 0.168];
    const palm = [X(0.472), -0.05, s * 0.222];
    parts.push(body(pipe([root, [X(0.445), -0.04, s * 0.202], palm], [[0.034, 0.024], [0.03, 0.018], [0.026, 0.01]], 4, [1, 0, 0]), (j, i) => mix(mix(red, deep, 0.2 + 0.4 * hash3(j, i, 6)), pale, i > 3 ? 0.4 : 0.04), 7));
    ray([[X(0.444), -0.047, s * 0.226], [X(0.468), -0.047, s * 0.221], [X(0.486), -0.049, s * 0.203]],
      [[X(0.478), y, s * 0.386], [X(0.545), y, s * 0.388], [X(0.604), y, s * 0.345], [X(0.636), y, s * 0.272]], 13, tone, V(0, 1, 0), FIN.PAIRED, [0, 0.012, 0]);
    // 腹びれ：のどの下の、短く肉厚な足。5条
    parts.push(body(pipe([[X(0.19), -0.052, s * 0.05], [X(0.204), y + 0.014, s * 0.072]], [[0.018, 0.014], [0.015, 0.009]], 3, [1, 0, 0]), () => mix(red, pale, 0.6), 6));
    ray([[X(0.19), y + 0.014, s * 0.076], [X(0.22), y + 0.014, s * 0.072]], [[X(0.208), y - 0.001, s * 0.142], [X(0.262), y - 0.001, s * 0.142], [X(0.296), y - 0.001, s * 0.1]], 5, (i, r) => mix(tone(i, 0), pale, 0.3 + 0.2 * r), V(0, 1, 0), FIN.PELVIC);
  }
  finish(parts);
  for (const [g, kind, base] of fins) tagFin(g, kind, base);
  for (const g of parts) g.userData.photo = true;
  return { parts, mode: 0 };
}
