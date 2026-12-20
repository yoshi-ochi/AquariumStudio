import * as THREE from 'three';
import { body, loft, mix, rod, smooth, spine } from './creatureKit.js';
import { finish, profile } from './creatureHerpKit.js';
import { bendHead, LIMB, setPose, tagLimb } from './creaturePose.js';
import { eye, line, onSurf, oval, surfOf, zoned } from './creatureZone.js';

/**
 * ホッキョクグマ Ursus maritimus（おとなのオス）。参照なし型：写真をなぞらず、記載の数値と文から作る（2026-12-20 に作り直した）。
 * 全長（鼻先〜尾の先）を1、y=0 が足の裏、+X が頭。歩くときの姿：長い首を前へのばし、頭は肩の線より低い。
 * 胴・首・頭は、横から見た背の線・腹の線と上から見た幅の表（ROWS）から一枚の面で作り、肩と腰のふくらみをその面に付ける。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 大きさ | オスの体長 200〜250 cm、肩の高さ 130〜160 cm | 肩の高さ 0.577（体長の比の中ほど） | Wikipedia 英語版（Polar bear） |
 * | 尾 | 76〜126 mm | 0.04 | 同上 |
 * | 体つき | ヒグマより細身で、頭骨が細く、首が長く、肩のこぶが低い | 首 0.12・頭 0.18、背は肩から腰へほぼ水平 | 同上 |
 * | 顔 | 鼻すじはゆるく曲がる（ローマンノーズ）。耳は小さい。鼻・くちびる・皮膚は黒 | 鼻すじを凸の曲線に、耳は頭の幅の 1/5 | 同上 |
 * | 足 | 大きく、前足が後ろ足より幅広い。爪は小さく鋭いかぎ形 | 前足の半幅 0.06・後ろ足 0.052 | 同上 |
 * | 泳ぎ | 幅広い前足でこぎ、後ろ足はかじ取り | 動きは lifeWade.js（歩く動きで水をかく） | 同上 |
 * | 色 | 毛は白〜黄み | 背は白、腹と脚はクリーム色 | 同上・Animal Diversity Web |
 *
 * 推定（数値の出典が見つからない）：胴の深さ（0.37）と幅、首と頭の太さ、脚の太さ、耳・目の大きさ、足の長さ。
 * Gemini の調べで出典は未確認：腰が肩より少し高い（モデルは腰 0.6・肩 0.577）、前足の幅は約 30 cm（モデルは幅 0.12＝29 cm）、
 * 頭骨の長さ 35〜42 cm・幅 20〜25 cm、爪は約 5 cm で暗い色。
 */
const DEG = Math.PI / 180;
/** 胴・首・頭：[x, 背の高さ, 腹の高さ, 半幅, いちばん幅の広い高さ（腹 0〜背 1）, 角の丸み（1 でだ円）]。尻 → 鼻先 */
const ROWS = [
  [-0.47, 0.44, 0.39, 0.02, 0.5, 1], [-0.458, 0.5, 0.35, 0.08, 0.45, 0.95], [-0.435, 0.548, 0.315, 0.122, 0.42, 0.9], [-0.395, 0.582, 0.285, 0.15, 0.4, 0.86], [-0.33, 0.6, 0.262, 0.165, 0.4, 0.84],
  [-0.26, 0.6, 0.24, 0.17, 0.4, 0.82], [-0.18, 0.592, 0.222, 0.172, 0.4, 0.82], [-0.1, 0.582, 0.21, 0.17, 0.4, 0.82], [-0.02, 0.576, 0.206, 0.164, 0.42, 0.82], [0.05, 0.575, 0.208, 0.156, 0.44, 0.84],
  [0.11, 0.577, 0.22, 0.148, 0.46, 0.86], [0.16, 0.57, 0.243, 0.134, 0.48, 0.88], [0.205, 0.555, 0.273, 0.116, 0.5, 0.9], [0.25, 0.537, 0.303, 0.1, 0.5, 0.92], [0.29, 0.521, 0.328, 0.088, 0.5, 0.92],
  [0.325, 0.509, 0.343, 0.081, 0.52, 0.9], [0.36, 0.501, 0.348, 0.077, 0.52, 0.88], [0.39, 0.491, 0.348, 0.07, 0.52, 0.86], [0.415, 0.479, 0.348, 0.06, 0.5, 0.84], [0.44, 0.464, 0.349, 0.049, 0.5, 0.82],
  [0.462, 0.448, 0.351, 0.041, 0.5, 0.82], [0.48, 0.431, 0.355, 0.035, 0.5, 0.84], [0.493, 0.413, 0.361, 0.028, 0.5, 0.9], [0.501, 0.396, 0.372, 0.012, 0.5, 1],
];
const P = profile(ROWS.map(([x, back, belly, w, m, p]) => [x, belly + (back - belly) * m, (back - belly) * (1 - m), (back - belly) * m, w * (0.94 + 0.06 * smooth(0.1, 0.26, x)), p]));
/** 肩と腰のふくらみ：[x, y, 前後の広がり, 上下の広がり, 張り出す割合] */
const BULGE = [[0.1, 0.4, 0.075, 0.12, 0.12], [-0.29, 0.39, 0.1, 0.14, 0.1]];
const S = surfOf(P, (q) => {
  let k = 1;
  for (const [x, y, sx, sy, a] of BULGE) k += a * Math.exp(-(((q.x - x) / sx) ** 2) - ((q.y - y) / sy) ** 2);
  q.z *= k;
  return q;
});
const US = [-0.47, -0.462, -0.45, -0.432, -0.405, -0.37, -0.33, -0.285, -0.24, -0.195, -0.15, -0.105, -0.06, -0.015, 0.03, 0.07, 0.105, 0.14, 0.172, 0.205, 0.235, 0.265, 0.295, 0.325, 0.35, 0.375, 0.398, 0.42, 0.44, 0.458, 0.474, 0.486, 0.494, 0.501];
const BLACK = 0x1b1919;

function bear(c, { solid }) {
  // 毛は白く見えるが、明るすぎると白飛びして黄ばむので、いちばん明るい所でも 226 を超えない
  const light = mix(c.colors.body, 0xd0ccc0, 0.5);
  const fur = mix(c.colors.body, 0xc6bb9e, 0.42);
  const cream = mix(fur, 0xbfa878, 0.4);
  const shade = mix(fur, 0x8a7c5e, 0.4);
  const coat = (t, h) => mix(mix(t < 0.4 ? mix(light, fur, t / 0.4) : mix(fur, cream, (t - 0.4) / 0.6), shade, h < 0.2 ? 0.14 : 0), light, h > 0.86 ? 0.2 : 0);
  const hide = (u, deg, h) => {
    if (u > 0.49 && deg < 118) return BLACK; // 鼻
    const k = coat(deg / 180, h);
    return u > 0.43 ? mix(k, 0x9d9486, 0.2 * smooth(0.43, 0.48, u)) : k; // 鼻づらは毛が短く、少し暗い
  };
  const core = [zoned(S, US, [{ n: 8, hex: hide }])];
  for (const s of [1, -1]) {
    core.push(...eye(solid, S, 0.416, 57, 0.0074, { hex: 0x15110f, side: s, sink: 0.3 }));
    core.push(oval(S, { u: 0.416, deg: 57, ru: 0.0125, rd: 9, hex: 0x3b3531, side: s, n: 8, lift: 0.0012 })); // 目のふちの黒い皮膚
    core.push(line(S, [[0.497, 138], [0.478, 135], [0.452, 130], [0.428, 125], [0.412, 119]], [0.003, 0.004, 0.004, 0.0034, 0.0018], { hex: 0x2a2523, side: s })); // 黒いくちびる
    // 耳：小さく丸い。頭の後ろ寄りの上の角に、左右に離して付く
    const e = onSurf(S, 0.332, 40, s, -0.004);
    const tilt = new THREE.Matrix4().makeRotationX(s * 0.6);
    const earAt = (dx, dy, dz) => tilt.clone().setPosition(e.p.x + dx, e.p.y + dy, e.p.z + s * dz);
    core.push(solid(new THREE.IcosahedronGeometry(1, 1).scale(0.011, 0.026, 0.023), fur, earAt(0, 0.015, 0.008)));
    core.push(solid(new THREE.IcosahedronGeometry(1, 0).scale(0.005, 0.015, 0.013), mix(shade, 0x5a4a3c, 0.4), earAt(0.0085, 0.014, 0.008)));
  }
  const tail = body(spine([[-0.44, 0.47, 0], [-0.47, 0.435, 0], [-0.478, 0.385, 0]], [[0.03, 0.034], [0.024, 0.028], [0.007, 0.009]], 4), () => cream, 7); // 短い尾は尻に沿って下がる
  // 首を下ろす姿勢（地面や水のにおいをかぐ）：肩の前から曲げる
  const dip = bendHead(0.17, 0.44, -40 * DEG, (p) => smooth(0.12, 0.31, p.x));

  const limbs = [];
  const limb = (parts, kind, top) => limbs.push(...parts.map((g) => [g, kind, (p) => Math.min(1, Math.max(0, (top - p.y) / top))]));
  const legHex = (j, i, t) => mix(mix(fur, cream, 0.3 + 0.6 * t), shade, (i * 3 + j * 5) % 7 === 0 ? 0.16 : 0);
  /** 足：丸く幅の広い足先。足の裏をべったり着ける。毛におおわれた指5本と、短く黒い爪 */
  const paw = (x, z, len, wide) => {
    const R = [[-0.5, 0.02, 0.03, 0.6], [-0.32, 0.03, 0.04, 0.86], [0, 0.034, 0.042, 1], [0.26, 0.03, 0.034, 1], [0.44, 0.022, 0.024, 0.88]];
    const rings = R.map(([dx, cy, h, w]) => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return [x + dx * len, Math.max(0, cy + Math.cos(a) * h), z + Math.sin(a) * wide * w]; }));
    const out = [loft(rings, (j, i) => ((i + j) % 4 ? cream : mix(cream, shade, 0.2)))];
    for (let k = 0; k < 5; k++) {
      const f = (k - 2) / 2;
      const q = [x + len * (0.45 - 0.1 * f * f), 0.018, z + f * wide * 0.8];
      out.push(solid(new THREE.IcosahedronGeometry(1, 0).scale(len * 0.17, 0.019, wide * 0.24), cream, new THREE.Matrix4().setPosition(...q)));
      out.push(rod(solid, 0.0045, 0.0009, [q[0] + len * 0.1, 0.016, q[2]], [q[0] + len * 0.25, 0.004, q[2]], BLACK, 3));
    }
    return out;
  };
  for (const s of [1, -1]) {
    // 前あし：太い柱。ひじは胸の毛にかくれ、後ろ側に長い毛がある。前足は櫂になるので幅が広い
    const fore = [body(spine([[0.1, 0.43, s * 0.09], [0.07, 0.29, s * 0.108], [0.074, 0.17, s * 0.112], [0.094, 0.075, s * 0.11], [0.1, 0.03, s * 0.11]], [[0.085, 0.056], [0.09, 0.066], [0.07, 0.06], [0.056, 0.054], [0.054, 0.054]], 8), legHex, 9), ...paw(0.128, s * 0.11, 0.13, 0.06)];
    // 後ろあし：太ももは腰のふくらみとつながる。ひざは脇腹の毛にかくれ、かかとまで地面に着ける
    const hind = [body(spine([[-0.3, 0.43, s * 0.092], [-0.235, 0.3, s * 0.11], [-0.262, 0.185, s * 0.112], [-0.335, 0.085, s * 0.11], [-0.335, 0.032, s * 0.11]], [[0.12, 0.06], [0.112, 0.072], [0.08, 0.062], [0.056, 0.052], [0.052, 0.052]], 8), legHex, 9), ...paw(-0.295, s * 0.11, 0.145, 0.052)];
    // 歩くときは対角のあしが一緒に出る
    limb(fore, s > 0 ? LIMB.LEG : LIMB.LEG_R, 0.32);
    limb(hind, s > 0 ? LIMB.LEG_R : LIMB.LEG, 0.33);
  }
  const parts = [...core, tail, ...limbs.map(([g]) => g)];
  finish(parts);
  for (const g of core) setPose(g, 'aPoseA', dip);
  for (const [g, kind, w] of limbs) tagLimb(g, kind, w);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}

export const bearKind = (c, helpers) => (c.kind === 'bear' ? bear(c, helpers) : null);
