import * as THREE from 'three';
import { body, mix, rod, smooth, spine } from './creatureKit.js';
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
 * | 大きさ | 標準体長 2 cm まで | 全長 4 cm（種のデータ） | 同上 |
 *
 * 推定（数値の出典が見つからない）：体高（標準体長の 64%）、第1背びれのある頭の後ろがいちばん高い形、目の大きさ、胸びれの条の数（片側 22）と広さ、吸盤の大きさ、桃色の濃さと斑。
 * 体の形は、ダンゴウオについてのユーザーの指示（丸い体にとがった頭頂。正面から目と口が見える）に合わせた。
 */
const X = (s) => 0.5 - s;
const ROWS = profile([
  [0, -0.01, 0.06, 0.07, 0.085], [0.006, -0.01, 0.092, 0.1, 0.125], [0.02, -0.008, 0.128, 0.134, 0.17], [0.045, -0.005, 0.163, 0.168, 0.205], [0.085, -0.002, 0.2, 0.199, 0.233], [0.135, 0, 0.234, 0.222, 0.25],
  [0.195, 0, 0.264, 0.235, 0.257], [0.25, 0, 0.283, 0.24, 0.255], [0.3, 0, 0.283, 0.24, 0.247], [0.36, 0, 0.262, 0.234, 0.232], [0.43, 0, 0.226, 0.215, 0.206], [0.5, 0, 0.187, 0.184, 0.172],
  [0.57, 0, 0.15, 0.149, 0.135], [0.64, 0, 0.117, 0.115, 0.098], [0.71, 0, 0.091, 0.089, 0.066], [0.765, 0, 0.076, 0.074, 0.036], [0.8, 0, 0.068, 0.066, 0.012],
].map(([s, ...r]) => [X(s), ...r]).reverse());
const S = surfOf(ROWS);
const US = [0, 0.007, 0.022, 0.046, 0.08, 0.12, 0.165, 0.21, 0.255, 0.3, 0.35, 0.402, 0.456, 0.51, 0.565, 0.62, 0.675, 0.73, 0.772, 0.8].map(X);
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
    const t = smooth(82, 138, deg);
    const mot = Math.sin(s * 21 + deg * 0.052) * Math.cos(deg * 0.075 - s * 13); // 淡い雲のような濃淡
    const k = mix(mix(pink, rose, 0.3 + Math.max(0, mot) * 0.45 + (h - 0.5) * 0.22), pale, t);
    return h > 0.86 ? mix(k, 0xffffff, 0.14) : k;
  };
  const core = [zoned(S, US, [{ n: 12, hex: skin }])];
  const web = mix(fin, 0xf4d8d4, 0.35);
  const rayHex = mix(fin, rose, 0.45);
  for (const s of [1, -1]) {
    // 目：大きく、前寄りの高い所に張り出す。金色がかった桃色の虹彩
    const { p, n } = onSurf(S, X(0.086), 54, s);
    core.push(body([-0.018, 0.004, 0.017, 0.024].map((d, k) => ({ ...spine([p.clone().addScaledVector(n, d).toArray(), p.clone().addScaledVector(n, d + 0.01).toArray()], [0.05, 0.05], 2)[0], r: [[0.058, 0.058], [0.053, 0.053], [0.046, 0.046], [0.034, 0.034]][k], t: k / 3 })), (j) => (j < 1 ? skin(X(0.1), 57, 0.4) : j < 2 ? mix(rose, 0x7a3038, 0.35) : 0xe6b878), 12));
    const q = p.clone().addScaledVector(n, 0.0175);
    core.push(body(spine([q.toArray(), q.clone().addScaledVector(n, 0.009).toArray(), q.clone().addScaledVector(n, 0.0115).toArray()], [0.029, 0.026, 0.014], 3), () => 0x120c0f, 12));
    const g = q.clone().addScaledVector(n, 0.0105).add(V(0.006, 0.011, 0));
    core.push(solid(new THREE.IcosahedronGeometry(0.0075, 0), 0xf4f4f4, new THREE.Matrix4().setPosition(g)));
    // 鼻の管：目と口の間に2つ
    const m = onSurf(S, X(0.03), 62, s, -0.004);
    core.push(rod(solid, 0.011, 0.008, m.p.toArray(), m.p.clone().addScaledVector(m.n, 0.017).toArray(), mix(pink, rose, 0.5), 6));
    // 下あごの、ひげのような短い管（片側3本）
    for (const [u, deg] of [[0.012, 152], [0.03, 136], [0.058, 124]]) {
      const b = onSurf(S, X(u), deg, s, -0.004);
      core.push(rod(solid, 0.0075, 0.005, b.p.toArray(), b.p.clone().addScaledVector(b.n, 0.016).add(V(0, -0.006, 0)).toArray(), mix(pale, pink, 0.5), 5));
    }
    // えらぶたの後ろの縁：丸い
    core.push(line(S, [[X(0.2), 78], [X(0.232), 84], [X(0.243), 94], [X(0.23), 105], [X(0.2), 112]], [0.003, 0.006, 0.0065, 0.006, 0.003], { hex: mix(rose, 0x7a3038, 0.3), side: s }));
  }
  // 口：正面に横へ広く開き、角が少し上がる。厚いくちびる
  const M = [-1, -0.8, -0.5, 0, 0.5, 0.8, 1].map((k) => {
    const z = k * 0.118;
    const y = -0.062 + 0.026 * k * k;
    let s0 = 0;
    for (let i = 0; i < 60; i++) { const r = ROWS(X(s0)); if ((z / r.w) ** 2 + ((y - r.cy) / r.bot) ** 2 <= 1) break; s0 += 0.002; } // 体の表面の x をさがす
    return [X(s0), y, z];
  });
  const lipAt = (dy, dx) => M.map(([x, y, z], i) => [x + dx * (i === 0 || i === 6 ? 0.2 : 1), y + dy * (i === 0 || i === 6 ? 0.2 : 1), z]);
  core.push(body(spine(lipAt(0.011, 0.002), [0.006, 0.0125, 0.0135, 0.0135, 0.0135, 0.0125, 0.006], 9), () => mix(pink, rose, 0.55), 5));
  core.push(body(spine(lipAt(-0.0125, 0.001), [0.006, 0.0125, 0.0145, 0.015, 0.0145, 0.0125, 0.006], 9), () => mix(pale, rose, 0.4), 5));
  core.push(body(spine(lipAt(-0.001, 0.0085), [0.003, 0.0045, 0.005, 0.005, 0.005, 0.0045, 0.003], 9), () => 0x54202a, 4));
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
    const tips = [[0.43, 60, 0.07], [0.505, 78, 0.115], [0.52, 100, 0.135], [0.475, 122, 0.12], [0.385, 142, 0.07]].map(([u, deg, l]) => onSurf(S, X(u), deg, s, l).p.toArray());
    fins.push([rayFin(base, tips, 11, 0.007, tone, [0, 0, s * 0.022]), FIN.PAIRED, base]);
  }
  const parts = [...core.filter(Boolean), ...fins.map(([g]) => g)];
  finish(parts);
  for (const [g, kind, base] of fins) tagFin(g, kind, base);
  parts.forEach((g) => { g.userData.photo = true; });
  return { parts, mode: 0 };
}

export const lumpKind = (c, helpers) => (c.kind === 'dango' ? dango(c, helpers) : null);
