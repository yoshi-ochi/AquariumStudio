import { mix, smooth } from '../creatureKit.js';
import { hash, dir, limb, shellPlate, stalkEye, finish, legTag, standLeg, lerp3 } from '../creatureArthro.js';
import { sideLegs, foldedTail } from '../creatureCrabKit.js';
import { orient } from '../creaturePaint.js';
import { claw, reach, joint, stripe } from './kit75.js';
import { tuft } from './kit76.js';

/**
 * アカテガニ（オス。参照なし型）。脚を広げた差しわたしを約1、+X が頭、底が y=0。値と出典は docs/model/batches/94.md。
 * 角の丸い四角い厚い甲（横に歯は無い）、なめらかで大きな赤いはさみ、甲の中央の「ほほえむ」ような赤い線、剛毛のある長い歩脚
 */
const K = 0.9; // 全体の倍率（脚を広げた幅を約1に収める）
const Y = 0.215;
// 甲の右半分（前の中央 → 後ろの中央）。幅 0.44・長さ 0.39（1.13 倍）
const HALF = [[0.192, 0], [0.19, 0.06], [0.184, 0.118], [0.166, 0.134], [0.172, 0.185], [0.155, 0.207], [0.11, 0.217], [0.05, 0.22], [-0.03, 0.216], [-0.1, 0.2], [-0.155, 0.168], [-0.187, 0.115], [-0.196, 0.055], [-0.198, 0]];
// 歩脚：[付け根 x, z, 向き, 長節の仰角, 長さの倍率] と、節の長さ・傾き
const LEGS = [[0.1, 0.165, 50, 30, 0.88], [0.035, 0.185, 76, 33, 1.03], [-0.035, 0.185, 103, 33, 1.03], [-0.1, 0.165, 131, 28, 0.9]];
const SEG = [0.045, 0.2, 0.08, 0.165, 0.125];
const [DACTYL, SWEEP, WRIST] = [-14, 3, -10];

export function akategani(c, { solid }) {
  const { body, belly, fin } = c.colors;
  const shell = mix(body, 0x5c584a, 0.45);
  const dark = mix(body, 0x2a2a24, 0.5);
  const amber = 0xe09a34;
  const red = mix(fin, 0xe02c1c, 0.4);
  const low = mix(belly, 0xe8d8b8, 0.4);
  const parts = [];
  const tags = [];

  // ---- 甲：厚く、上はゆるい丸み。前寄りが黄〜橙を帯びる ----
  const bump = (x, z, a, b, r) => Math.exp(-((x - a) ** 2 + (Math.abs(z) - b) ** 2) / (r * r));
  const topY = (x, z, r) => Y + 0.052 * (1 - r ** 3.2) ** 0.8 + 0.009 * (bump(x, z, 0.085, 0.045, 0.035) + bump(x, z, 0.03, 0.12, 0.05) + bump(x, z, -0.05, 0, 0.05) + bump(x, z, -0.08, 0.13, 0.05)) - 0.018 * smooth(0.13, 0.195, x);
  const S = shellPlate(HALF, 0, topY, (r) => Y - 0.012 - 0.078 * (1 - r) ** 0.5, (x, z, r, under, i, j) => {
    if (under) return mix(low, shell, r > 0.8 ? 0.35 : 0.1);
    const warm = smooth(-0.13, 0.19, x + 0.04 * (hash(i, j) - 0.5)) ** 1.5 * 0.85;
    return mix(mix(shell, dark, 0.35 * hash(i, j) + 0.2 * smooth(-0.05, -0.18, x)), amber, warm);
  }, { top: [0.16, 0.34, 0.5, 0.65, 0.79, 0.9, 0.965, 1], low: [0.97, 0.86, 0.5] });
  // 甲の中央の赤い線：両端が上がり、中央が下がる
  const smile = (z) => -0.055 + 3 * z * z;
  let g = stripe(S.g, (p) => p.x - smile(p.z), 0.0062, mix(red, 0x7a1810, 0.3), (p) => p.y > Y + 0.01 && Math.abs(p.z) < 0.125, 0);
  g = stripe(g, (p) => Math.abs(p.z) - 0.035 - 0.2 * Math.max(0, p.x - 0.02), 0.0032, dark, (p) => p.y > Y + 0.01 && p.x > 0.03 && p.x < 0.12, 0); // 額のうしろの溝
  parts.push(g);

  // ---- 顔：額の下の面、口（外顎脚）、目 ----
  for (const s of [-1, 1]) {
    parts.push(...stalkEye(solid, [0.166, Y - 0.006, s * 0.118], [0.196, Y + 0.022, s * 0.15], 0.0185, 0x14100e, mix(amber, shell, 0.4)));
    parts.push(limb([[0.165, Y - 0.032, s * 0.035], [0.182, Y - 0.05, s * 0.036], [0.14, Y - 0.085, s * 0.03]], [[0.03, 0.013], [0.032, 0.014], [0.02, 0.01]], () => mix(low, amber, 0.3), { n: 6, steps: 4, capStart: true }));
    parts.push(limb([[0.172, Y - 0.02, s * 0.058], [0.2, Y - 0.016, s * 0.072], [0.222, Y - 0.004, s * 0.085]], [0.006, 0.004, 0.001], () => mix(amber, red, 0.3), { n: 3, steps: 3 })); // 触角
  }
  parts.push(foldedTail(-0.186, -0.02, Y - 0.024, 0.05, 0.07, low));

  // ---- 歩脚4対：平たく長い。2・3番目が長い。指節と前節に剛毛 ----
  const walk = sideLegs({
    legs: LEGS, y: Y - 0.045, reach: 0.4, n: 6, dactyl: DACTYL, sweep: SWEEP, wrist: WRIST,
    seg: SEG, rings: [2, 5, 3, 4, 4],
    thick: [[[0.022, 0.024], [0.024, 0.028]], [[0.022, 0.026], [0.02, 0.04], [0.018, 0.037], [0.017, 0.024]], [[0.016, 0.02], [0.018, 0.026], [0.016, 0.022]], [[0.015, 0.021], [0.014, 0.024], [0.011, 0.015]], [[0.01, 0.012], [0.008, 0.01], [0.0012, 0.0012]]],
    hexFn: (m, t, lo, i, key, j) => {
      const base = mix(mix(shell, amber, 0.22 + 0.12 * (m > 1)), dark, 0.4 * hash(key + j, i));
      return m === 4 ? mix(base, dark, 0.3 + 0.5 * t) : lo ? mix(base, low, 0.35) : base;
    },
  });
  parts.push(...walk.parts);
  tags.push(...walk.tags);

  // ---- はさみ脚：掌は丸くふくらみ、なめらかな赤。指の先は黄白色で、すき間があく ----
  const PALM = [[0, -0.09, 0.09, 0.09], [0.1, -0.22, 0.2, 0.16], [0.28, -0.29, 0.29, 0.21], [0.48, -0.27, 0.27, 0.19], [0.58, -0.24, 0.02, 0.14], [0.76, -0.22, -0.075, 0.09], [0.92, -0.14, -0.04, 0.05], [1, -0.05, 0.0, 0.012]];
  const DACT = [[-0.06, -0.09, 0.09, 0.11], [0.08, -0.06, 0.1, 0.095], [0.24, 0.0, 0.11, 0.07], [0.38, -0.02, 0.055, 0.045], [0.47, -0.09, -0.045, 0.01]];
  const tip = 0xf2dfae;
  for (const s of [-1, 1]) {
    const A = reach([0.135, Y - 0.05, s * 0.13], [[50, 6, 0.045], [40, 16, 0.115], [4, -8, 0.058]], s);
    const skin = (j, i) => mix(red, i % 6 >= 3 ? amber : shell, i % 6 >= 3 ? 0.18 : 0.2 + 0.2 * hash(i, j));
    parts.push(joint(A[0], A[1], 0.022, 0.024, skin), joint(A[1], A[2], 0.024, 0.036, skin), joint(A[2], A[3], 0.03, 0.036, skin));
    const at = claw(A[3], dir(-38, -14, s), [0.25, 1, s * 0.25], { len: 0.245, palm: PALM, dact: DACT, hinge: [0.56, 0.17], gape: 12, n: 9,
      hexFn: (d, t, i, j) => mix(mix(red, 0xf05a34, 0.25 * hash(i, j)), tip, d ? smooth(0.06, 0.26, t) : smooth(0.6, 0.78, t)) });
    parts.push(...at.parts);
  }
  // 歩脚の剛毛：前節・指節の下のふちに短い房
  const hair = [];
  LEGS.forEach(([rx, rz, yaw, up, k], q) => { for (const s of [-1, 1]) {
    const hip = [rx, Y - 0.045, s * rz];
    const len = SEG.map((v) => v * k);
    const P = standLeg(hip, [[yaw, 4, len[0]], [yaw, up, len[1]], [yaw + 3, WRIST, len[2]], [yaw + SWEEP, 0, len[3]], [yaw + SWEEP, 0, len[4]]], s, { drop: 3, dactyl: DACTYL }); // sideLegs と同じ芯
    const out = dir(yaw + SWEEP, 0, s);
    for (const [m, t] of [[3, 0.45], [3, 0.75], [4, 0.1], [4, 0.45]]) {
      const p = lerp3(P[m], P[m + 1], t).map((v, i) => v + out[i] * 0.008);
      const list = tuft(p, [out[0], -0.15, out[2]], 0.026, { k: 2, r: 0.0026, hex: () => mix(dark, 0x2a1c10, 0.5), across: [-out[2], 0, out[0]], sag: 0.2 });
      hair.push(...list);
      for (const h of list) tags.push(legTag(h, q + (s > 0 ? 0 : 1), hip, 0.42)); // 脚と一緒に動く
    }
  } });
  for (const g of [...parts, ...hair]) g.scale(K, K, K);
  finish(hair);
  finish(parts, [() => orient(parts), ...tags]);
  return [...parts, ...hair];
}
