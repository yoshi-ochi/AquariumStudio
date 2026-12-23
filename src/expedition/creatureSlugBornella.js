import { V, mix, loft, feeler, ceras, finish, rnd } from './creatureSlugLoft.js';
import { ridged } from './creatureSlugMantleParts.js';

/**
 * スギノハウミウシ類（第8弾、2026-12-23、参照なし型）：背の両わきに、枝分かれした突起が対で並ぶ。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   ユビ Bornella stellifera　　　半透明のクリーム白に橙の網目、白い細点／口触手は 13 本ほどの指が二列／さやの縁に前 3 本・後ろ 1 本／背の突起 5〜6 対（橙の輪）＋正中に 2 本／えらは前の 4 対の内側
 *   ヒオドシユビ Bornella anguilla　暗褐色の網目に、白〜クリーム・黄・橙・明褐の斑のモザイク／さやの後ろと突起の上端に帆（橙のふちの内側に黒褐の帯）／背の突起 3 対＋正中に 3 本／口触手は最大 6 本
 *   スギノハ Dendronotus primorjensis 赤褐色に白斑と縦線、細点／背の突起 5〜9 対・口幕 5〜12 本・さや 4〜5 本、すべて樹枝状／触角のひだ 8〜12 枚　→ 6 対・8 本・4 本
 *   ヤマトメリベ Melibe japonica　　半透明の桃白、赤〜桃の小突起／背の突起 6〜7 対、丸い塊で赤いいぼが密／頭は大きな頭巾、縁に感覚乳頭が2列／触角は小さい　→ 7 対
 */

/** 樹枝状の突起：枝先へ細くなり、途中で2〜3本に分かれる */
export function tree(out, p, d, len, r, depth, hexOf, seed = 1) {
  const e = p.clone().addScaledVector(d, len);
  ceras(out, p, d, len, r, depth ? [[0, 1, hexOf(depth, 0)], [1, 0.68, hexOf(depth, 1)]] : [[0, 1, hexOf(0, 0)], [0.55, 0.7, hexOf(0, 0)], [1, 0, hexOf(0, 1)]], { sides: depth ? 4 : 3 });
  if (!depth) return;
  const n = depth > 1 ? 3 : 2;
  const x = V(d.y, -d.x, 0.2).normalize();
  const z = d.clone().cross(x);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rnd(i, seed) * 1.6;
    const dd = d.clone().addScaledVector(x, Math.cos(a) * 0.72).addScaledVector(z, Math.sin(a) * 0.72).normalize();
    tree(out, e, dd, len * (0.62 + 0.25 * rnd(i, seed + 2)), r * 0.66, depth - 1, hexOf, seed + i * 3 + 1);
  }
  if (depth > 1) tree(out, p.clone().addScaledVector(d, len * 0.55), d.clone().addScaledVector(x, (rnd(seed, 3) - 0.5) * 2).addScaledVector(z, 0.8).normalize(), len * 0.5, r * 0.5, 0, hexOf, seed);
}

/** 橙の網目：面の上の、ゆがんだ六角の線 */
const net = (B, hex, nt, nv, w) => {
  const at = (i, j) => [(i + 0.5 * (j & 1) + (rnd(i, j + 40) - 0.5) * 0.5) / nt, ((j + (rnd(i, j + 50) - 0.5) * 0.4) / nv) * 0.94];
  for (let i = 0; i < nt; i++) for (let j = -nv; j <= nv; j++) {
    const a = at(i, j);
    for (const b of [at(i + 1, j), ...(j < nv && (i + j) % 3 ? [at(i + (j & 1), j + 1)] : [])]) if (a[0] > 0.01 && b[0] < 0.97) B.streak([[...a, w * 0.6], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w], [...b, w * 0.6]], hex, { sub: 1, lift: 0.0025 });
  }
};
/** 小さな羽のえら（三羽状）を3つ */
export const tuft = (out, p, s, hex) => { for (let k = 0; k < 3; k++) for (const [dx, dz] of [[0.5, 0.2], [-0.5, 0.2], [0, 0.6]]) { const o = p.clone().add(V((k - 1) * 0.018, 0.012 * k, 0)); const t = o.clone().add(V(dx * 0.028, 0.034, -s * dz * 0.05)); out.push([o.clone().add(V(0.006, 0, 0)), o.clone().add(V(-0.006, 0, 0)), t, hex]); } };

const FINGER = (base, ring) => [[0, 0.9, base], [0.55, 0.8, base], [0.72, 0.68, ring], [1, 0, 0xfff8ee]];

function stellifera() {
  const [out, SKIN, OR] = [[], 0xf6e6cc, 0xee7420];
  const B = loft(out, { x0: 0.46, w: [[0, 0.035], [0.06, 0.052], [0.25, 0.055], [0.5, 0.05], [0.75, 0.028], [1, 0.003]], h: [[0, 0.045], [0.06, 0.08], [0.25, 0.1], [0.5, 0.09], [0.75, 0.05], [1, 0.006]], n: 20, foot: 1.08, sole: 0xf8ecd8, paint: (q) => mix(SKIN, 0xeed8b8, q.r) });
  net(B, OR, 15, 3, 0.0035);
  for (let i = 0; i < 26; i++) B.blob(0.04 + 0.9 * rnd(i, 61), 0.8 * (rnd(i, 62) * 2 - 1), 0.004, 0xffffff, { sides: 5, seed: i, lift: 0.004 });
  const hand = (p, d, l, s, n, k) => { // 太い柄から、指が分かれる
    ceras(out, p, d, l * 0.55, 0.019 * k, [[0, 1, SKIN], [0.5, 0.9, mix(SKIN, OR, 0.35)], [1, 0.8, SKIN]], { sides: 5 });
    const e = p.clone().addScaledVector(d, l * 0.5);
    for (let i = 0; i < n; i++) { const a = (i / Math.max(1, n - 1)) * 2 - 1; ceras(out, e, d.clone().add(V(a * 0.75, 0.1, s * (0.1 - 0.25 * (i % 2)))).normalize(), l * (0.62 - 0.12 * Math.abs(a)), 0.0125 * k, FINGER(SKIN, OR), { sides: 4 }); }
  };
  [[0.25, 1], [0.38, 1.02], [0.51, 0.95], [0.63, 0.82], [0.74, 0.64], [0.83, 0.48]].forEach(([t, k], i) => [-1, 1].forEach((s) => {
    const p = B.P(t, s * 0.5).add(V(0, -0.012, 0));
    hand(p, V(-0.12 - 0.06 * i, 1, s * 0.55).normalize(), 0.21 * k, s, i < 2 ? 4 : i < 4 ? 3 : 2, k);
    if (i < 4) tuft(out, p.clone().add(V(0, 0.035, -s * 0.014)), s, 0xfffaf2);
  }));
  for (const [t, l] of [[0.88, 0.06], [0.94, 0.045]]) ceras(out, B.P(t, 0).add(V(0, -0.004, 0)), V(-0.35, 1, 0), l, 0.009, FINGER(SKIN, OR), { sides: 4 });
  for (const s of [-1, 1]) {
    const p = B.P(0.09, s * 0.5).add(V(0, -0.01, 0));
    const d = V(0.12, 1, s * 0.4).normalize();
    ceras(out, p, d, 0.105, 0.022, [[0, 0.8, SKIN], [0.5, 0.75, mix(SKIN, OR, 0.35)], [1, 1.05, SKIN]], { sides: 6 });
    const e = p.clone().addScaledVector(d, 0.098);
    for (const [dx, dz] of [[1, 0.1], [0.75, 0.75], [0.7, -0.6]]) ceras(out, e.clone().add(V(dx * 0.014, 0, s * dz * 0.014)), V(dx * 0.75, 0.8, s * dz * 0.7).normalize(), 0.075, 0.0095, FINGER(SKIN, OR), { sides: 4 });
    ceras(out, e.clone().add(V(-0.014, 0, 0)), V(-0.4, 1, s * 0.15).normalize(), 0.12, 0.0125, FINGER(SKIN, OR), { sides: 4 });
    ridged(out, e.clone().addScaledVector(d, -0.01), d, 0.075, 0.0125, [0xfaf4e8, 0xfaf4e8, 0xe8dcc4, OR], { n: 5, sides: 5, stem: 0.1 });
    for (let i = 0; i < 13; i++) { // 口触手：二列の指
      const a = -0.35 + 1.75 * (i / 12);
      const up = i % 2 ? 0.35 : -0.05;
      ceras(out, V(0.455 + 0.012 * Math.cos(a), 0.03 + 0.012 * (i % 2), s * (0.026 + 0.012 * Math.sin(a))), V(Math.cos(a), up, s * Math.sin(a)).normalize(), 0.05 + 0.03 * rnd(i, s + 5), 0.0065, FINGER(SKIN, OR), { sides: 3 });
    }
  }
  return finish(out);
}

/** 帆：ふちが橙、その内側に黒褐の帯、芯はクリーム色の、平たい張り出し。side：面の向き */
function sail(out, p, up, back, h, w, OR = 0xf07c18) {
  const at = (u, f) => p.clone().addScaledVector(up, h * u).addScaledVector(back, w * (f * Math.sin(Math.PI * (0.16 + 0.8 * u)) - 0.15 * u));
  const us = [0, 0.3, 0.6, 0.85, 1];
  const fs = [[-0.55, OR], [-0.42, 0x2a1810], [-0.16, 0xf0d8a4], [0.4, 0x2a1810], [0.82, OR], [1, null]];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) {
    const hex = i === 3 ? OR : fs[k][1];
    out.push([at(us[i], fs[k][0]), at(us[i], fs[k + 1][0]), at(us[i + 1], fs[k][0]), hex], [at(us[i], fs[k + 1][0]), at(us[i + 1], fs[k + 1][0]), at(us[i + 1], fs[k][0]), hex]);
  }
}

function anguilla() {
  const [out, OR, DARK, CREAM] = [[], 0xf08020, 0x3a2216, 0xf2dc9c];
  const B = loft(out, { x0: 0.46, w: [[0, 0.036], [0.06, 0.052], [0.25, 0.055], [0.5, 0.052], [0.78, 0.03], [1, 0.003]], h: [[0, 0.045], [0.06, 0.08], [0.25, 0.105], [0.5, 0.1], [0.78, 0.058], [1, 0.006]], n: 20, foot: 1.06, sole: 0xe8c888, paint: (q) => mix(DARK, 0x4a2c1c, q.r) });
  // モザイク：六角の並びに、大きさと色のちがう多角形の斑
  const cols = [0xfaf2e0, 0xf4a02c, 0xf6cc48, 0xc88a50, CREAM, 0xf08424];
  for (let i = 0; i < 24; i++) for (let j = -4; j <= 4; j++) {
    const r = 0.0112 + 0.0045 * rnd(i, j + 20);
    B.blob(0.02 + (i + 0.5 * (j & 1)) * 0.04, (j / 4.3) * 0.97, r, cols[Math.floor(rnd(i * 5 + j, 21) * 6)], { sides: 6, jag: 0.3, sx: 1.5, sz: 1.05, seed: i * 9 + j, lift: 0.0025, rot: i });
  }
  for (let i = 0; i < 24; i++) B.blob(0.05 + 0.88 * rnd(i, 63), 0.6 * (rnd(i, 64) * 2 - 1), 0.0035, 0xffffff, { sides: 5, seed: i, lift: 0.0045 });
  [[0.3, 1], [0.47, 0.95], [0.63, 0.75]].forEach(([t, k]) => [-1, 1].forEach((s) => {
    const p = B.P(t, s * 0.5).add(V(0, -0.012, 0));
    const d = V(-0.15, 1, s * 0.5).normalize();
    ceras(out, p, d, 0.1 * k, 0.021 * k, [[0, 1, CREAM], [0.45, 0.9, 0xa8704c], [0.7, 0.85, CREAM], [1, 0.7, OR]], { sides: 6 });
    const e = p.clone().addScaledVector(d, 0.085 * k);
    sail(out, e, V(-0.35, 1, s * 0.35).normalize(), V(-1, -0.15, 0).normalize(), 0.13 * k, 0.06 * k);
    ceras(out, e, V(0.45, 1, s * 0.5).normalize(), 0.09 * k, 0.0095, [[0, 0.9, OR], [0.6, 0.7, OR], [1, 0, 0xffffff]], { sides: 4 });
    tuft(out, p.clone().add(V(0, 0.035, -s * 0.014)), s, 0xffffff);
  }));
  for (const [t, l] of [[0.74, 0.085], [0.82, 0.07], [0.89, 0.055]]) sail(out, B.P(t, 0).add(V(0, -0.006, 0)), V(-0.4, 1, 0).normalize(), V(-1, -0.2, 0).normalize(), l, l * 0.5);
  for (const s of [-1, 1]) {
    const p = B.P(0.09, s * 0.5).add(V(0, -0.01, 0));
    const d = V(0.1, 1, s * 0.4).normalize();
    ceras(out, p, d, 0.1, 0.021, [[0, 0.85, CREAM], [0.5, 0.8, 0xa8704c], [1, 1.05, OR]], { sides: 6 });
    const e = p.clone().addScaledVector(d, 0.093);
    for (const [dx, dz] of [[1, 0.05], [0.7, 0.75], [0.7, -0.6]]) ceras(out, e.clone().add(V(dx * 0.013, 0, s * dz * 0.013)), V(dx * 0.85, 0.75, s * dz * 0.7).normalize(), 0.1, 0.0085, [[0, 1, OR], [0.6, 0.75, OR], [1, 0, 0xffffff]], { sides: 4 });
    sail(out, e.clone().add(V(-0.014, -0.004, 0)), V(-0.3, 1, s * 0.12).normalize(), V(-1, -0.1, 0).normalize(), 0.15, 0.062);
    ridged(out, e.clone().addScaledVector(d, -0.01), d, 0.07, 0.0125, [0xf8d0b0, 0xf8c8a8, 0xeeb490, 0xfae0c8], { n: 5, sides: 5, stem: 0.1 });
    for (let i = 0; i < 6; i++) { const a = -0.2 + 1.5 * (i / 5); ceras(out, V(0.458, 0.03, s * 0.03), V(Math.cos(a), 0.05, s * Math.sin(a)).normalize(), 0.085 + 0.015 * rnd(i, s), 0.0072, [[0, 1, OR], [0.6, 0.8, OR], [1, 0, 0xffffff]], { sides: 4 }); }
  }
  return finish(out);
}

function dendronotus() {
  const [out, RED] = [[], 0xa24a2e];
  const B = loft(out, { x0: 0.44, w: [[0, 0.045], [0.06, 0.066], [0.25, 0.068], [0.5, 0.062], [0.78, 0.032], [1, 0.003]], h: [[0, 0.05], [0.06, 0.09], [0.25, 0.115], [0.5, 0.105], [0.78, 0.055], [1, 0.006]], n: 19, foot: 1.12, sole: 0xe0b098, paint: (q) => (q.last ? mix(0xc47a5c, 0xb86a4c, q.r) : mix(RED, 0x8c3c24, q.r)) });
  for (const [v, a, b] of [[0.22, 0.06, 0.4], [-0.24, 0.1, 0.46], [0.16, 0.46, 0.86], [-0.14, 0.52, 0.9], [0.74, 0.12, 0.44], [-0.74, 0.08, 0.38], [0.72, 0.5, 0.8], [-0.72, 0.46, 0.78]]) B.streak([[a, v, 0.001], [a + (b - a) * 0.3, v * 1.15, 0.0062], [a + (b - a) * 0.65, v * 0.88, 0.0035], [b, v, 0.001]], 0xf6ece2, { sub: 3, lift: 0.0025 });
  for (let i = 0; i < 48; i++) B.blob(0.03 + 0.92 * rnd(i, 65), 0.88 * (rnd(i, 66) * 2 - 1), 0.0035 + 0.005 * rnd(i, 67), i % 3 ? 0xfaf2e8 : 0xf4e4a8, { sides: 5, jag: 0.4, seed: i, lift: 0.004 });
  const hexOf = (dep, k) => (dep === 0 ? (k ? 0xfaf0e4 : 0xc06a48) : dep === 1 ? 0xb45a3a : k ? 0xa85030 : RED);
  [[0.24, 1], [0.37, 1.05], [0.5, 0.98], [0.62, 0.82], [0.73, 0.64], [0.83, 0.46]].forEach(([t, k], i) => [-1, 1].forEach((s) => tree(out, B.P(t, s * 0.52).add(V(0, -0.01, 0)), V(-0.05 - 0.08 * i, 1, s * 0.62).normalize(), 0.088 * k, 0.0175 * k, 2, hexOf, i * 7 + s + 3)));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const a = 0.12 + 0.42 * i; tree(out, V(0.445 - 0.012 * i, 0.055, s * (0.012 + 0.015 * i)), V(Math.cos(a), 0.35, s * Math.sin(a)).normalize(), 0.045 - 0.004 * i, 0.0085, 1, hexOf, i * 5 + s + 2); } // 口幕
    const p = B.P(0.1, s * 0.45).add(V(0, -0.01, 0));
    const d = V(0.12, 1, s * 0.35).normalize();
    ceras(out, p, d, 0.095, 0.02, [[0, 0.95, RED], [0.6, 0.8, 0xb45a3a], [1, 1, 0xc06a48]], { sides: 6 });
    const e = p.clone().addScaledVector(d, 0.09);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.6; tree(out, e.clone().add(V(Math.cos(a) * 0.014, 0, Math.sin(a) * 0.014)), V(Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45).normalize(), 0.036, 0.0062, 1, hexOf, i * 3 + s + 9); }
    ridged(out, e.clone().addScaledVector(d, -0.01), d, 0.07, 0.0125, [0xc88060, 0xd89878, 0xb86a4c, 0xfaf0e4], { n: 5, sides: 5, stem: 0.1 });
  }
  return finish(out);
}

function melibe() {
  const [out, film, PINK] = [[], [], 0xf4d2d0];
  const B = loft(out, { x0: 0.3, w: [[0, 0.035], [0.07, 0.05], [0.25, 0.08], [0.5, 0.082], [0.78, 0.045], [1, 0.004]], h: [[0, 0.09], [0.07, 0.11], [0.25, 0.16], [0.5, 0.155], [0.78, 0.08], [1, 0.008]], n: 17, foot: 1.0, sole: 0xf6dedc, paint: (q) => mix(PINK, 0xecc0c0, q.r) });
  const wart = (p, n, r, hex) => ceras(out, p, n, r * 1.7, r, [[0, 1, hex], [1, 0, hex]], { sides: 4 });
  for (let i = 0; i < 40; i++) { const [t, v] = [0.03 + 0.92 * rnd(i, 68), 0.86 * (rnd(i, 69) * 2 - 1)]; wart(B.P(t, v), B.N(t, v), 0.006 + 0.004 * rnd(i, 70), i % 2 ? 0xe0586a : 0xec8c94); }
  // 正中に沿ってふぞろいに並ぶ、樹枝状の小突起
  for (let i = 0; i < 7; i++) tree(out, B.P(0.2 + 0.1 * i, 0.16 * (i % 2 ? 1 : -1)).add(V(0, -0.004, 0)), V(-0.1, 1, 0.15 * (i % 2 ? 1 : -1)).normalize(), 0.022 + 0.01 * rnd(i, 5), 0.0055, 1, (dep, k) => (k ? 0xe8707c : 0xf0b0b0), i + 2);
  // 頭巾：首の先から広がる大きなおわん形。縁に感覚乳頭が2列
  const c = V(0.31, 0.105, 0);
  const rim = [[0.02, 0.045], [0.06, 0.058], [0.115, 0.05], [0.165, 0.018], [0.185, -0.03]];
  const N = 20;
  const hood = ([r, y], k) => { const a = (k / N) * 6.2832; return c.clone().add(V(0.035 + Math.cos(a) * r * 0.86, y + 0.3 * Math.cos(a) * r * 0.25, Math.sin(a) * r * 1.06)); };
  for (let i = 0; i < rim.length - 1; i++) for (let k = 0; k < N; k++) {
    const hex = mix(i === 3 ? 0xf8e0dc : 0xf4d0ce, 0xeebcbc, rnd(k, i + 2));
    out.push([hood(rim[i], k), hood(rim[i], k + 1), hood(rim[i + 1], k), hex], [hood(rim[i], k + 1), hood(rim[i + 1], k + 1), hood(rim[i + 1], k), hex]);
  }
  for (let k = 0; k < N; k++) out.push([hood(rim[0], k), hood(rim[0], k + 1), c.clone().add(V(0.035, 0.047, 0)), 0xf4d0ce]);
  for (let k = 0; k < N * 2; k++) { // 縁の乳頭：内と外の2列
    const o = hood(rim[4], k / 2 + (k % 2 ? 0.25 : 0));
    const d = o.clone().sub(c).setY(k % 2 ? -0.02 : -0.13).normalize();
    ceras(out, o, d, k % 2 ? 0.036 : 0.026, 0.005, [[0, 1, 0xf2c0c0], [1, 0, 0xe0606e]], { sides: 3 });
  }
  for (let i = 0; i < 16; i++) { const o = hood([0.05 + 0.1 * rnd(i, 6), 0.052], N * rnd(i, 7)); wart(o, V(0, 1, 0), 0.005, 0xe8707c); }
  for (const s of [-1, 1]) { // 小さな触角と、その後ろのこぶ
    const p = c.clone().add(V(0.02, 0.055, s * 0.042));
    ceras(out, p, V(0.05, 1, s * 0.25), 0.045, 0.013, [[0, 0.8, 0xf2c4c4], [0.7, 0.9, 0xf4d0ce], [1, 0.6, 0xe8909a]], { sides: 6 });
    ridged(out, p.clone().add(V(0.002, 0.038, s * 0.01)), V(0.05, 1, s * 0.25).normalize(), 0.03, 0.0075, [0xf4d0ce, 0xe8909a, 0xf6dcd8, 0xe0606e], { n: 3, sides: 4, stem: 0.1 });
    wart(p.clone().add(V(-0.013, 0.036, s * 0.008)), V(-0.3, 1, 0).normalize(), 0.0085, 0xec8c94);
  }
  // 背の突起：丸みのある塊。半透明の外側に、赤いいぼが密に並ぶ
  [[0.14, 0.78], [0.26, 1], [0.38, 1.08], [0.5, 1.04], [0.62, 0.9], [0.73, 0.7], [0.83, 0.5]].forEach(([t, k], i) => [-1, 1].forEach((s) => {
    const kk = k * (0.92 + 0.16 * rnd(i, s + 3));
    const p = B.P(t, s * 0.5).add(V(0, -0.02, 0));
    const d = V(-0.12 - 0.05 * i, 1, s * 0.72).normalize();
    const L = 0.2 * kk;
    ceras(film, p, d, L, 0.066 * kk, [[0, 0.4, 0xf4ccca], [0.28, 0.84, 0xf6d4d0], [0.62, 1, 0xf4c8c6], [0.86, 0.78, 0xf2bcbc], [1, 0, 0xeea8ac]], { sides: 7 });
    ceras(out, p, d, L * 0.8, 0.018 * kk, [[0, 1, 0xe89a90], [0.6, 0.8, 0xd87a74], [1, 0, 0xe08c88]], { sides: 4 });
    const x = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
    const z = d.clone().cross(x);
    for (let j = 0; j < 11; j++) {
      const f = 0.24 + 0.76 * ((j + 0.5) / 11);
      const a = j * 2.39996;
      const r = 0.066 * kk * (f < 0.55 ? 0.62 + 0.7 * (f - 0.1) : f < 0.84 ? 0.92 : 0.6);
      const n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a)).addScaledVector(d, f - 0.45).normalize();
      const o = p.clone().addScaledVector(d, L * f).addScaledVector(x, Math.cos(a) * r).addScaledVector(z, Math.sin(a) * r);
      wart(o, n, 0.0085 * kk, j % 3 ? 0xdc4a5c : 0xe87884);
    }
  }));
  return finish(out, film, 0.5);
}

export const BORNELLA = { yubiumiushi: stellifera, hiodoshiyubi: anguilla, suginoha: dendronotus, yamatomeribe: melibe };
