import * as THREE from 'three';
import { loft, mix, rod, smooth } from './creatureKit.js';
import { curve, finish, profile } from './creatureHerpKit.js';
import { Faces, V, line, onSurf, surfOf, zoned } from './creatureZone.js';
import { FIN, tagFin } from './finTag.js';

/**
 * サクラダンゴウオ（Eumicrotremus uenoi）。参照なし型：写真をなぞらず、記載の数値と文から作る（2026-12-20、第36弾）。
 * 全長（口の先〜尾びれの先）を1、+X が頭、原点は体軸。s は口の先からの距離、角度は背の正中 0°〜腹の正中 180°。
 * 丸い体は1枚の皮（ROWS の表）。幅の広い頭と、正面から見える目と口は、横の輪郭から作る方式では出ないので組み立てで作る。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 背びれ | 棘 5〜7・軟条 7〜9 | 棘 6・軟条 8 | FishBase（Eumicrotremus uenoi。Lee ほか 2017 による） |
 * | 尻びれ | 軟条 6〜9 | 8 | 同上 |
 * | 体の表面 | とげのあるこぶも肉質の突起も無い（あっても弱い） | なめらか | 同上 |
 * | 下あご | 前の3つの孔に、ひげのような短い管 | 片側3本 | 同上 |
 * | 腹の吸盤 | 小さな突起がたくさん並ぶ | 円盤と縁の突起 24 個 | 同上 |
 * | 尾びれ | 標準体長の 19.5〜31.4% | 25% | 同上 |
 * | 断面 | 円形 | 幅は高さのほぼ 1 倍 | 同上 |
 * | 目 | 小さく、下の縁が吻より高い。赤い個体では短い白い筋が放射状に出る | 同じ | 原記載（Kai, Ikeguchi & Nakabo in Lee ほか 2017、Plazi の本文 0534CF70FF90FFA6FF34FE19453AD8BB） |
 * | 目の間 | 広く、わずかにくぼむ | 同じ | 同上 |
 * | 鼻の孔 | 2対。前は長めの管、後ろは管が無いか短い | 同じ | 同上 |
 * | 口 | 端にあって広く、わずかに斜め | 幅は頭の幅の約 4 割 | 同上 |
 * | えら穴 | 短く、目の径よりずっと短い。えらぶたの端は小さく丸く、後ろ上を向く | 同じ | 同上 |
 * | 胸びれ | 短く、先は吸盤の後ろの端にふつう届かない | 先が吸盤の後ろの端のあたり | 同上 |
 * | 色 | 明るい緑〜暗い赤まで変わる。吸盤は白い | 桃色（和名に合わせた） | 同上 |
 * | 大きさ | 標準体長 2 cm まで | 全長 4 cm（種のデータ） | 同上 |
 *
 * 推定（数値の出典が見つからない）：体高（標準体長の 64%）、第1背びれのある頭の後ろがいちばん高い形、顔の数値（目の径、口の幅と開き、くちびるの厚さ、吻とほほの盛り上がり、鼻の管の長さ、虹彩の色）、胸びれの条の数（片側 22）と広さ、吸盤の大きさ、桃色の濃さと斑。
 * 体の形は、ダンゴウオについてのユーザーの指示（丸い体にとがった頭頂。正面から目と口が見える）に合わせた。
 */
const X = (s) => 0.5 - s;
const ROWS = profile([
  [0, -0.03, 0.03, 0.03, 0.035], [0.006, -0.028, 0.07, 0.072, 0.08], [0.018, -0.024, 0.111, 0.11, 0.126], [0.04, -0.017, 0.155, 0.147, 0.17], [0.075, -0.009, 0.199, 0.184, 0.209], [0.125, -0.002, 0.236, 0.215, 0.24],
  [0.195, 0, 0.264, 0.235, 0.257], [0.25, 0, 0.283, 0.24, 0.255], [0.3, 0, 0.283, 0.24, 0.247], [0.36, 0, 0.262, 0.234, 0.232], [0.43, 0, 0.226, 0.215, 0.206], [0.5, 0, 0.187, 0.184, 0.172],
  [0.57, 0, 0.15, 0.149, 0.135], [0.64, 0, 0.117, 0.115, 0.098], [0.71, 0, 0.091, 0.089, 0.066], [0.765, 0, 0.076, 0.074, 0.036], [0.8, 0, 0.068, 0.066, 0.012],
].map(([s, ...r]) => [X(s), ...r]).reverse());
const S0 = surfOf(ROWS); // 盛り上がりを付ける前の丸い体
const EYE = onSurf(S0, X(0.098), 62, 1); // 目の中心（右）
const MOUTH = { y: -0.07, w: 0.098 }; // 口の中心の高さと、口の角までの幅
/** 顔の盛り上がり：目のまわり・口のまわりの厚い肉・ほほ。目の間は少しくぼみ、口の角とほほの間に溝ができる */
function shape(q) {
  if (q.x < X(0.3)) return q;
  const z = Math.abs(q.z);
  const g = (cx, cy, cz, rx, ry, rz) => Math.exp(-(((q.x - cx) / rx) ** 2) - ((q.y - cy) / ry) ** 2 - ((z - cz) / rz) ** 2);
  const out = V(0, 0, 0);
  const side = Math.sign(q.z);
  const e = g(EYE.p.x, EYE.p.y, EYE.p.z, 0.062, 0.062, 0.062);
  out.addScaledVector(V(EYE.n.x, EYE.n.y, EYE.n.z * side), e * 0.021);
  const front = smooth(X(0.09), X(0.03), q.x);
  out.x += front * (0.032 * Math.exp(-(((q.y - MOUTH.y) / (q.y > MOUTH.y ? 0.088 : 0.056)) ** 2) - (z / 0.115) ** 2) + 0.012 * Math.exp(-(((q.y + 0.135) / 0.035) ** 2) - (z / 0.06) ** 2)); // 吻とあごの先
  out.y -= 0.012 * Math.exp(-(((q.x - EYE.p.x) / 0.07) ** 2) - (z / 0.09) ** 2) * smooth(0.08, 0.18, q.y); // 目の間は広く、わずかにくぼむ
  const ck = g(X(0.13), -0.085, 0.215, 0.06, 0.055, 0.07);
  out.z += side * ck * 0.02;
  out.x += ck * 0.008;
  return q.add(out);
}
const S = surfOf(ROWS, shape);
const US = [0, 0.005, 0.013, 0.025, 0.041, 0.061, 0.085, 0.112, 0.142, 0.176, 0.215, 0.26, 0.31, 0.37, 0.44, 0.515, 0.59, 0.665, 0.735, 0.8].map(X);
/** 正面から見た位置 (y, z) の、顔の面の上の点と前向きの法線 */
function face(y, z, lift = 0) {
  const at = (u, v) => {
    let [a, b] = [0, 0.16];
    for (let i = 0; i < 20; i++) { // 体の面の前後の位置を二分法でさがす
      const m = (a + b) / 2;
      const r = ROWS(X(m));
      if ((v / r.w) ** 2 + ((u - r.cy) / (u > r.cy ? r.top : r.bot)) ** 2 <= 1) b = m;
      else a = m;
    }
    return shape(V(X(b), u, v));
  };
  const n = at(y + 0.006, z).sub(at(y - 0.006, z)).cross(at(y, z + 0.006).sub(at(y, z - 0.006))).normalize();
  if (n.x < 0) n.negate();
  return { p: at(y, z).addScaledVector(n, lift), n };
}
const BACK = curve([...Array(17)].map((_, i) => { const x = -0.3 + i * 0.05; const r = ROWS(x); return [x, r.cy + r.top]; }));
const BELLY = curve([...Array(17)].map((_, i) => { const x = -0.3 + i * 0.05; const r = ROWS(x); return [x, r.cy - r.bot]; }));

/**
 * 条のあるひれ：付け根の点列 base から先の点列 tips へ。先は条の所が少し出て、間の膜がへこむ。
 * 表と裏の2枚を厚み t で重ねる。hex(i, outer) → 条の間 i の色
 */
function rayFin(base, tips, n, t, hex, bulge = null) {
  const f = new Faces();
  const along = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
  const A = [];
  for (let i = 0; i <= n * 2; i++) {
    const u = i / (n * 2);
    const a = along(base, u);
    const b = along(tips, u).sub(a).multiplyScalar(i % 2 ? 0.93 : 1).add(a);
    const m = a.clone().lerp(b, 0.55);
    if (bulge) m.add(V(...bulge));
    A.push([a, m, b]);
  }
  const nrm = A[n][0].clone().sub(A[0][0]).cross(A[0][2].clone().sub(A[0][0])).normalize();
  for (const s of [1, -1]) {
    const off = nrm.clone().multiplyScalar(s * t);
    const L = A.map(([a, m, b]) => [a.clone().add(off), m.clone().addScaledVector(off, 0.6), b]);
    for (let i = 0; i < L.length - 1; i++) for (let r = 0; r < 2; r++) {
      f.tri(L[i][r], L[i + 1][r], L[i][r + 1], hex(i, r), off);
      f.tri(L[i + 1][r], L[i + 1][r + 1], L[i][r + 1], hex(i, r), off);
    }
  }
  return f.build(true);
}

function dango(c, { solid }) {
  const { body: pink, belly, fin } = c.colors;
  const rose = mix(pink, 0xb8505c, 0.42);
  const pale = mix(belly, 0xf6efec, 0.75);
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    const t = smooth(86, 142, deg) * (0.45 + 0.55 * Math.max(smooth(0.03, 0.2, s), smooth(140, 165, deg) * smooth(0.03, 0.06, s))); // 腹は淡い。顔の前では弱め、口もとに帯を出さない
    const mot = Math.sin(s * 21 + deg * 0.052) * Math.cos(deg * 0.075 - s * 13); // 淡い雲のような濃淡
    const k = mix(mix(pink, rose, 0.3 + Math.max(0, mot) * 0.4 + (h - 0.5) * 0.16), pale, t);
    return h > 0.9 ? mix(k, 0xffffff, 0.1) : k;
  };
  const core = [zoned(S, US, [{ n: 14, hex: skin }])];
  const web = mix(fin, 0xf4d8d4, 0.35);
  const rayHex = mix(fin, rose, 0.45);
  for (const s of [1, -1]) {
    // 目：肉の盛り上がりの中に、皮膚の縁（まぶた）をもつ球がはまる。虹彩は金色で、放射状の暗い筋とひとみの細い金の輪
    const n = V(EYE.n.x, EYE.n.y, EYE.n.z * s).add(V(0.12, 0.02, 0)).normalize();
    const p = S(X(0.098), 62, s);
    const e1 = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const e2 = n.clone().cross(e1);
    const M = 16;
    const ring = (r, d) => Array.from({ length: M }, (_, i) => { const a = (i / M) * Math.PI * 2; return p.clone().addScaledVector(n, d * 0.92).addScaledVector(e1, Math.sin(a) * r * 0.88).addScaledVector(e2, Math.cos(a) * r * 0.88).toArray(); });
    const lid = mix(rose, 0x8a4048, 0.25);
    const gold = mix(0xd9a24e, pink, 0.15);
    core.push(loft([ring(0.066, -0.016), ring(0.058, 0.004), ring(0.051, 0.01), ring(0.0475, 0.006)], (j, i) => (j === 2 ? mix(lid, 0x4a2028, 0.45) : mix(pink, lid, j ? 0.75 : 0.35 + (i % 2) * 0.15)), { capStart: false, capEnd: false }));
    core.push(loft([ring(0.0485, 0.003), ring(0.0415, 0.0125), ring(0.031, 0.0195), ring(0.027, 0.0212), ring(0.016, 0.0252), ring(0.006, 0.0268)], (j, i) => (
      j === 0 ? mix(gold, 0x5a3018, i % 4 === 1 ? 0.75 : 0.4) : j === 1 ? mix(gold, i % 4 === 1 ? 0x6a3a1c : 0xf0cf8c, i % 4 === 1 ? 0.6 : (i % 2) * 0.35) : j === 2 ? 0xf1cf7a : 0x0d090b)));
    const g = p.clone().addScaledVector(n, 0.0215).addScaledVector(e1, 0.0115).add(V(0.009, 0, 0));
    core.push(solid(new THREE.IcosahedronGeometry(0.0062, 0), 0xf6f6f6, new THREE.Matrix4().setPosition(g)));
    // 目から放射状に出る、短い白い筋（赤い個体の記載）
    for (const a of [15, 62, 118, 165, 215, 262, 318]) {
      const at = (d) => { // 目の面の上で測った位置を、体の面の [u, 角度] に直す
        const q = p.clone().addScaledVector(e1, Math.sin((a * Math.PI) / 180) * d).addScaledVector(e2, Math.cos((a * Math.PI) / 180) * d);
        const b = ROWS(q.x);
        return [q.x, (Math.atan2(Math.abs(q.z) / b.w, (q.y - b.cy) / (q.y > b.cy ? b.top : b.bot)) * 180) / Math.PI];
      };
      core.push(line(S, [at(0.061), at(0.07), at(0.08)], [0.004, 0.0075, 0.0035], { hex: mix(pale, pink, 0.45), side: s }));
    }
    // 鼻の管：吻の上に前後2対。前の管が長い
    for (const [y, z, r, l] of [[-0.006, 0.066, 0.0082, 0.021], [0.028, 0.085, 0.0072, 0.01]]) {
      const m = face(y, z * s, -0.004);
      const tip = m.p.clone().addScaledVector(m.n, l).add(V(0, l * 0.35, 0));
      core.push(rod(solid, r, r * 0.8, m.p.toArray(), tip.toArray(), mix(pink, rose, 0.3), 6));
      core.push(rod(solid, r * 0.5, r * 0.45, tip.toArray(), tip.clone().addScaledVector(tip.clone().sub(m.p).normalize(), 0.0006).toArray(), 0x6a2c38, 5));
    }
    // 下あごの孔の、ひげのような短い管（片側3本）
    for (const [y, z] of [[-0.142, 0.026], [-0.135, 0.064], [-0.115, 0.101]]) {
      const m = face(y, z * s, -0.004);
      core.push(rod(solid, 0.0066, 0.0042, m.p.toArray(), m.p.clone().addScaledVector(m.n, 0.017).add(V(0, -0.007, 0)).toArray(), mix(pale, pink, 0.55), 5));
    }
    // えら穴：目の径よりずっと短い。えらぶたの端は小さく丸く、後ろ上を向く
    core.push(line(S, [[X(0.222), 63], [X(0.238), 69], [X(0.24), 77], [X(0.23), 84]], [0.003, 0.0065, 0.006, 0.003], { hex: mix(rose, 0x7a3038, 0.45), side: s }));
  }
  // 口：少し開いた口を、厚いくちびるが1つの輪で囲む。上くちびるは山なりで、角は少し下がる
  const K = 20;
  const rim = (k, lift) => Array.from({ length: K }, (_, i) => {
    const a = (i / K) * Math.PI * 2;
    const z = Math.cos(a) * MOUTH.w * k;
    const up = Math.sin(a) > 0;
    const y = MOUTH.y - 0.014 * Math.cos(a) ** 2 + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8 * (up ? 0.017 : 0.0135) * Math.max(0.3, 1 + (k - 1) * 4.6);
    return face(y, z, lift * (0.45 + 0.55 * Math.abs(Math.sin(a)))).p.toArray(); // 角ではくちびるが薄い
  });
  const lipHex = mix(rose, 0xc0606a, 0.12);
  core.push(loft([rim(1.17, -0.003), rim(1.12, 0.007), rim(1.04, 0.0105), rim(0.96, 0.007), rim(0.89, 0.001)], (j, i) => {
    const up = i < K / 2;
    return j === 3 ? mix(lipHex, 0x5a1c28, 0.55) : mix(up ? lipHex : mix(lipHex, pale, 0.4), pink, j === 0 ? 0.75 : j === 1 ? 0.4 : 0.1);
  }, { capStart: false, capEnd: false }));
  core.push(loft([rim(0.9, 0.0035), rim(0.45, 0.003)], (j) => (j ? 0x2c0d14 : 0x3c121b), { capStart: false }));
  // 腹の吸盤：左右の腹びれが変わった円盤。縁に小さな突起が並ぶ
  const dy = BELLY(X(0.24)) + 0.018;
  const disc = (r, y, k = 1) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return V(X(0.235) + Math.cos(a) * r * 1.08 * k, y, Math.sin(a) * r * k); });
  const cup = new Faces();
  const rings = [[0.1, dy + 0.03], [0.116, dy - 0.004], [0.113, dy - 0.02], [0.092, dy - 0.021], [0.074, dy - 0.009], [0.04, dy - 0.004]].map(([r, y]) => disc(r, y));
  const dHex = [mix(pale, pink, 0.4), mix(pale, 0xffffff, 0.2), mix(pale, 0xffffff, 0.35), mix(pale, rose, 0.25), mix(pale, rose, 0.1)];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < 24; i++) {
    const [a, b, d, e] = [rings[j][i], rings[j][(i + 1) % 24], rings[j + 1][i], rings[j + 1][(i + 1) % 24]];
    const out = j < 2 ? a.clone().sub(V(X(0.235), dy + 0.02, 0)) : V(0, -1, 0);
    cup.tri(a, b, d, dHex[j] ?? pale, out);
    cup.tri(b, e, d, i % 2 && j === 2 ? mix(dHex[2], rose, 0.3) : dHex[j] ?? pale, out);
  }
  for (let i = 0; i < 24; i++) cup.tri(rings[5][i], rings[5][(i + 1) % 24], V(X(0.235), dy - 0.003, 0), mix(pale, pink, 0.3), V(0, -1, 0));
  core.push(cup.build(true));

  const tone = (i, r) => mix(i % 4 < 2 ? web : mix(web, rayHex, 0.45), rayHex, r ? 0 : 0.35);
  const fins = [];
  const on = (P, pts) => pts.map(([s, h]) => [X(s), P(X(s)) + h, 0]);
  // 第1背びれ：いちばん高い所に立つ短い棘（6本）。膜で厚くつながる
  const d1 = on(BACK, [[0.215, -0.02], [0.27, -0.018], [0.33, -0.018], [0.385, -0.016]]);
  fins.push([rayFin(d1, [[X(0.235), BACK(X(0.215)) + 0.05, 0], [X(0.3), BACK(X(0.27)) + 0.078, 0], [X(0.375), BACK(X(0.33)) + 0.07, 0], [X(0.43), BACK(X(0.385)) + 0.03, 0]], 6, 0.013, (i, r) => mix(tone(i, r), pink, 0.45)), FIN.DORSAL, d1]);
  // 第2背びれと尻びれ：尾の近くで向かい合う、丸いうちわ
  const d2 = on(BACK, [[0.52, -0.012], [0.59, -0.012], [0.665, -0.01], [0.725, -0.008]]);
  fins.push([rayFin(d2, [[X(0.56), BACK(X(0.52)) + 0.075, 0], [X(0.67), BACK(X(0.59)) + 0.125, 0], [X(0.77), BACK(X(0.665)) + 0.1, 0], [X(0.8), BACK(X(0.725)) + 0.035, 0]], 8, 0.008, tone), FIN.DORSAL, d2]);
  const an = on(BELLY, [[0.54, 0.012], [0.6, 0.012], [0.67, 0.01], [0.725, 0.008]]);
  fins.push([rayFin(an, [[X(0.575), BELLY(X(0.54)) - 0.06, 0], [X(0.675), BELLY(X(0.6)) - 0.105, 0], [X(0.77), BELLY(X(0.67)) - 0.085, 0], [X(0.8), BELLY(X(0.725)) - 0.03, 0]], 8, 0.008, tone), FIN.ANAL, an]);
  // 尾びれ：丸い扇
  const cb = [[X(0.785), 0.066, 0], [X(0.79), 0.022, 0], [X(0.79), -0.022, 0], [X(0.785), -0.064, 0]];
  fins.push([rayFin(cb, [[X(0.94), 0.118, 0], [X(0.99), 0.066, 0], [X(1), 0, 0], [X(0.99), -0.064, 0], [X(0.94), -0.114, 0]], 10, 0.01, tone), FIN.CAUDAL, cb]);
  for (const s of [1, -1]) {
    // 胸びれ：付け根がとても広く、頭の後ろから下へ回り込む大きな扇
    const base = [[0.292, 66], [0.272, 84], [0.262, 103], [0.262, 122], [0.27, 139]].map(([u, deg]) => onSurf(S, X(u), deg, s, -0.006).p.toArray());
    const tips = [[0.365, 60, 0.055], [0.41, 78, 0.09], [0.42, 100, 0.105], [0.395, 122, 0.095], [0.335, 142, 0.055]].map(([u, deg, l]) => onSurf(S, X(u), deg, s, l).p.toArray());
    fins.push([rayFin(base, tips, 11, 0.007, tone, [0, 0, s * 0.022]), FIN.PAIRED, base]);
  }
  const parts = [...core.filter(Boolean), ...fins.map(([g]) => g)];
  finish(parts);
  for (const [g, kind, base] of fins) tagFin(g, kind, base);
  parts.forEach((g) => { g.userData.photo = true; });
  return { parts, mode: 0 };
}

export const lumpKind = (c, helpers) => (c.kind === 'dango' ? dango(c, helpers) : null);
