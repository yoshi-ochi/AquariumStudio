import * as THREE from 'three';
import { lump, mix } from './creatureKit.js';
import { finish, hash3, hull, leg, profile, spikes } from './creatureHerpKit.js';
import { lips, surfOf } from './creatureZone.js';
import { eyeRings } from './creatureCephKit.js';

/**
 * 有尾類3種（c.kind = 'urodele'。作り分けは id）：イベリアトゲイモリ・ファイアサラマンダー・オキナワシリケンイモリ。
 * 参照なし型：写真をなぞらず、記載の数値と文から作る。全長1、+X が頭、y = 0 が地面。数値の表と出典は各種の定義の上。
 */
const XS = [-0.5, -0.492, -0.475, -0.45, -0.42, -0.385, -0.35, -0.315, -0.28, -0.245, -0.21, -0.175, -0.14, -0.105, -0.07, -0.035, 0, 0.035, 0.07, 0.105, 0.14, 0.175, 0.21, 0.245, 0.275, 0.3, 0.32, 0.34, 0.36, 0.38, 0.4, 0.42, 0.44, 0.46, 0.475, 0.488, 0.496, 0.5];
const HALF = [0, 14, 30, 46, 62, 76, 90, 104, 118, 135, 152, 166, 180];
/** 位置から決まるなめらかなむら（−1.5〜1.5） */
const noise = (x, z) => Math.sin(x * 41 + 2.1 * Math.sin(z * 47 + 0.6)) * Math.sin(z * 53 + 2 * Math.sin(x * 31) + 0.7) + 0.45 * Math.sin(x * 83 + z * 71 + 1.3);

/** 共通の組み立て：一枚の面の体、目・鼻孔・口、脚4本。o.extra で種ごとの飾りを足す */
function urodele({ solid }, o) {
  const P = profile(o.rows);
  const sk = hull(P, XS, HALF, o.skin, { shape: o.shape ?? null });
  const S = surfOf(P, o.shape ? (q, x, deg) => { const a = o.shape([q.x, q.y, q.z], x, q.z < 0 ? -deg : deg); return q.set(...a); } : null);
  const parts = [sk.geo];
  const e = o.eye;
  for (const s of [1, -1]) {
    const at = sk.at(e.x, e.deg, s, -e.r * 0.25);
    // まぶた → 虹彩 → 瞳のふくらんだ目
    parts.push(eyeRings(at.p, at.n, [[e.r * 1.35, 0, e.lid], [e.r * 1.05, e.r * 0.55, e.iris], [e.r * 0.72, e.r * 0.95, 0x0b0a0c]], { k: 9, glint: e.r * 0.2 }));
    parts.push(lump(solid, 0.0026, 0x0e0c0a, at4(sk.at(0.49, 40, s, -0.0006).p))); // 鼻孔
    for (const [root, mid, foot, radii, toes] of o.legs) {
      const r = sk.at(root[0], root[1], s, -0.012).p;
      const pts = [r.toArray(), [mid[0], mid[1], s * mid[2]], [foot[0], foot[1], s * foot[2]]];
      parts.push(...leg(solid, pts, radii, o.limb, { ...toes, dir: [toes.dir[0], s * toes.dir[1]], seg: 8, steps: 7 }));
    }
  }
  parts.push(lips(S, [[0.499, 97], [0.478, 100], [0.45, 101], [0.42, 102], [0.392, 104]], 0.0028, { hex: o.mouth, lift: 0.0012 }));
  o.extra?.(parts, sk, S);
  finish(parts);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}
const at4 = (p) => new THREE.Matrix4().setPosition(p);

/**
 * イベリアトゲイモリ Pleurodeles waltl
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 体側のいぼ | 橙色で左右に 8〜10 個。肋骨の先が出る所 | Wikipedia「Iberian ribbed newt」 |
 * | 尾 | 頭胴より短く、左右に側扁 | AmphibiaWeb species/4278（Gemini の調べ。ページは開けず未確認） |
 * | 頭・体 | 頭は幅広く扁平。皮膚は粒状。指は前4・後5 | 同上 |
 * | 色 | 灰褐色〜オリーブに暗い斑、腹は淡い黄灰色に暗い点 | 同上 |
 * 推定：頭幅・胴の太さ・あしの長さ（全長比）、いぼと斑の大きさ。
 */
const RIBBED = [
  [-0.5, 0.046, 0.004, 0.004, 0.001, 1.2], [-0.44, 0.046, 0.022, 0.019, 0.004, 1.25], [-0.32, 0.047, 0.036, 0.031, 0.009, 1.25], [-0.18, 0.048, 0.037, 0.035, 0.018, 1.15],
  [-0.05, 0.05, 0.038, 0.037, 0.033, 1], [0.03, 0.05, 0.04, 0.04, 0.047], [0.15, 0.052, 0.041, 0.044, 0.056], [0.26, 0.05, 0.036, 0.04, 0.048],
  [0.32, 0.047, 0.029, 0.033, 0.046, 0.9], [0.385, 0.045, 0.029, 0.031, 0.068, 0.8], [0.44, 0.043, 0.026, 0.027, 0.063, 0.8], [0.48, 0.042, 0.018, 0.021, 0.044, 0.9], [0.5, 0.042, 0.006, 0.008, 0.015, 1],
];

function ribbed(c, helpers) {
  const back = 0x6e6a50;
  const dark = 0x3a3526;
  const belly = 0xc9a760;
  const orange = 0xe08a2c;
  return urodele(helpers, {
    rows: RIBBED,
    skin: ({ x, z, deg, h }) => {
      const n = noise(x, z * 1.3) + (h - 0.5) * 0.4;
      if (deg > 122) return n > 0.75 || h > 0.93 ? mix(dark, belly, 0.3) : mix(belly, 0xa89870, h);
      if (deg > 100) return n > 0.4 ? dark : mix(belly, back, 0.55);
      return n > 0.6 ? dark : n > 0.3 ? mix(back, dark, 0.5) : mix(back, h > 0.5 ? 0x87825f : 0x55503a, Math.abs(h - 0.5) * 0.7);
    },
    mouth: 0x2a241a,
    eye: { x: 0.445, deg: 40, r: 0.0115, lid: 0x55503a, iris: 0xb8943c },
    limb: (j, i) => ((j * 3 + i) % 5 === 0 ? dark : (i + j) % 7 === 0 ? 0x87825f : back),
    legs: [
      [[0.285, 110], [0.272, 0.042, 0.09], [0.312, 0.008, 0.112], [0.019, 0.014, 0.01], { n: 4, len: 0.038, spread: 112, dir: [1, 0.5], r: 0.0045, hex: 0x8c8260 }],
      [[0.015, 112], [0.038, 0.042, 0.092], [-0.01, 0.008, 0.118], [0.021, 0.016, 0.01], { n: 5, len: 0.042, spread: 132, dir: [0.7, 0.7], r: 0.0045, hex: 0x8c8260 }],
    ],
    extra: (parts, sk) => {
      const list = [];
      const put = (x, deg, side, r, h, hex) => { const { p, n } = sk.at(x, deg, side, -0.001); list.push({ p, n, len: r, w: r, h, hex }); };
      for (const s of [1, -1]) {
        // 体側の橙色のいぼの列（肋骨の先が出る所）
        for (let i = 0; i < 9; i++) { const x = 0.268 - i * 0.033; put(x, 86, s, 0.0085, 0.0095, orange); put(x, 86, s, 0.0042, 0.0125, 0x6a4a24); }
        for (let i = 0; i < 34; i++) { const h = [hash3(i, 3, 1), hash3(i, 7, 5), hash3(i, 2, 9)]; put(-0.12 + h[0] * 0.58, 8 + h[1] * 62, s, 0.0032 + h[2] * 0.0016, 0.0028, h[2] > 0.5 ? 0x87825f : dark); }
      }
      parts.push(spikes(list));
    },
  });
}

/**
 * ファイアサラマンダー Salamandra salamandra（卵ガチャの id は firesalamander。別名マダラサラマンダー）
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 色 | 黒地に黄色の斑や縦じま（個体差が大きい） | Wikipedia「Fire salamander」 |
 * | 尾 | 頭胴より短く、断面は丸い（ひれは無い） | AmphibiaWeb species/4284（Gemini の調べ。ページは開けず未確認） |
 * | 耳腺 | 目の後ろに大きな腎臓形が1対。指は前4・後5 | 同上 |
 * 推定：頭幅・胴の太さ・あしの長さ、斑の位置と大きさ。
 */
const FIRE = [
  [-0.5, 0.028, 0.004, 0.004, 0.003], [-0.46, 0.03, 0.015, 0.015, 0.012], [-0.36, 0.036, 0.024, 0.024, 0.022], [-0.24, 0.044, 0.032, 0.032, 0.031],
  [-0.1, 0.054, 0.042, 0.042, 0.047], [0.02, 0.062, 0.052, 0.05, 0.07], [0.14, 0.064, 0.055, 0.054, 0.077], [0.24, 0.064, 0.05, 0.05, 0.065],
  [0.305, 0.064, 0.043, 0.043, 0.056], [0.365, 0.066, 0.043, 0.042, 0.077, 0.9], [0.43, 0.066, 0.041, 0.037, 0.071, 0.85], [0.475, 0.062, 0.029, 0.029, 0.05], [0.5, 0.06, 0.01, 0.012, 0.022],
];
/** 黄色い斑：[x, 角度（背 0°）, 前後の半径, 角度の半径, 側]。左右でそろえない */
const BLOTCH = [
  [0.352, 36, 0.045, 24, 1], [0.352, 36, 0.045, 24, -1], [0.455, 28, 0.022, 20, 1], [0.458, 34, 0.02, 18, -1],
  [0.26, 40, 0.035, 22, 1], [0.21, 34, 0.04, 20, -1], [0.125, 48, 0.048, 24, 1], [0.08, 30, 0.035, 22, -1],
  [0.0, 36, 0.042, 24, 1], [-0.045, 44, 0.045, 26, -1], [-0.135, 32, 0.035, 24, 1], [-0.18, 50, 0.033, 26, -1],
  [-0.27, 40, 0.042, 34, 1], [-0.32, 38, 0.038, 30, -1], [-0.41, 24, 0.03, 30, 1], [-0.44, 36, 0.026, 34, -1],
  [0.17, 100, 0.03, 16, 1], [-0.02, 104, 0.026, 14, -1], [0.4, 108, 0.03, 16, 1], [0.41, 106, 0.028, 16, -1],
];

function fire(c, helpers) {
  const black = 0x17161a;
  const yellow = 0xf2c21e;
  const inBlotch = (x, z, deg) => {
    const side = z >= 0 ? 1 : -1;
    const wob = 0.28 * noise(x * 1.7, z * 1.9);
    return BLOTCH.some(([bx, bd, rx, rd, s]) => s === side && ((x - bx) / rx) ** 2 + ((deg - bd) / rd) ** 2 < 1 + wob);
  };
  return urodele(helpers, {
    rows: FIRE,
    // 耳腺（目の後ろの大きなふくらみ）
    shape: (q, x, deg) => {
      const a = Math.abs(deg);
      const k = Math.max(0, 1 - ((x - 0.352) / 0.042) ** 2) * Math.max(0, 1 - ((a - 40) / 30) ** 2);
      q[1] += 0.016 * k;
      q[2] *= 1 + 0.1 * k;
      return q;
    },
    skin: ({ x, z, deg, h }) => {
      if (inBlotch(x, z, deg)) return mix(yellow, h > 0.5 ? 0xffd840 : 0xe0a810, Math.abs(h - 0.5));
      if (deg > 130) return mix(0x2c2b30, black, h);
      return mix(black, 0x2e2c32, h > 0.85 ? 0.9 : h * 0.3); // ぬれたつや
    },
    mouth: 0x050506,
    eye: { x: 0.44, deg: 44, r: 0.017, lid: black, iris: 0x231a14 },
    limb: (j, i) => (j >= 3 && j <= 6 && i >= 1 && i <= 4 ? yellow : black),
    legs: [
      [[0.26, 112], [0.248, 0.052, 0.125], [0.295, 0.01, 0.15], [0.027, 0.02, 0.015], { n: 4, len: 0.045, spread: 115, dir: [1, 0.55], r: 0.0075, hex: black }],
      [[-0.035, 112], [-0.01, 0.052, 0.12], [-0.068, 0.01, 0.152], [0.03, 0.023, 0.015], { n: 5, len: 0.046, spread: 135, dir: [0.7, 0.7], r: 0.0075, hex: black }],
    ],
    extra: (parts, sk) => {
      const list = []; // 背の正中の2列の毒腺の穴
      for (let i = 0; i < 13; i++) for (const s of [1, -1]) { const { p, n } = sk.at(0.27 - i * 0.031, 9, s, -0.0008); list.push({ p, n, len: 0.0036, w: 0.0036, h: 0.0018, hex: 0x3a383e }); }
      parts.push(spikes(list));
    },
  });
}

/**
 * オキナワシリケンイモリ Cynops ensicauda popei
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 全長 | 雄 12.8 cm・雌 18 cm まで（種として） | Wikipedia「Sword-tail newt」 |
 * | 尾 | 剣のように左右に平たい | AmphibiaWeb species/4242（Gemini の調べ。ページは開けず未確認） |
 * | 背 | 正中の隆条と左右の弱い隆条。黒〜暗褐色に金箔のような点や橙の線 | 同上 |
 * | 腹 | 橙〜赤橙に黒い斑 | 同上 |
 * 推定：頭幅・胴の太さ・あしの長さ、模様の量（個体差が大きい）。
 */
const SWORD = [
  [-0.5, 0.038, 0.003, 0.003, 0.001, 1.2], [-0.46, 0.039, 0.022, 0.02, 0.003, 1.25], [-0.36, 0.042, 0.044, 0.038, 0.008, 1.25], [-0.23, 0.046, 0.049, 0.041, 0.015, 1.2], // 剣のような尾
  [-0.1, 0.048, 0.042, 0.04, 0.027, 1.1], [-0.01, 0.05, 0.04, 0.04, 0.039], [0.04, 0.05, 0.042, 0.042, 0.047], [0.16, 0.052, 0.045, 0.044, 0.052], [0.27, 0.052, 0.042, 0.042, 0.047],
  [0.345, 0.052, 0.033, 0.036, 0.04, 0.95], [0.39, 0.052, 0.033, 0.032, 0.052, 0.85], [0.44, 0.051, 0.029, 0.028, 0.048, 0.85], [0.48, 0.049, 0.02, 0.021, 0.034, 0.9], [0.5, 0.048, 0.006, 0.007, 0.01, 1],
];

function sword(c, helpers) {
  const black = 0x221c1a;
  const orange = 0xe8721e;
  const gold = 0xb89a4a;
  const ridge = (deg, at, w) => Math.max(0, 1 - Math.abs(Math.abs(deg) - at) / w);
  return urodele(helpers, {
    rows: SWORD,
    // 背の正中と左右の隆条
    shape: (q, x, deg) => {
      if (x > -0.1 && x < 0.37) { q[1] += 0.0055 * ridge(deg, 0, 14) + 0.0035 * ridge(deg, 46, 14); q[2] *= 1 + 0.06 * ridge(deg, 46, 14); }
      return q;
    },
    skin: ({ x, z, deg, h }) => {
      const spot = noise(x * 1.6, z * 1.6) > 0.62;
      const leaf = noise(x * 2.1 + 1.7, z * 2.4) > 0.88; // 金箔のような斑のまとまり
      if (deg > 118 || (x < -0.02 && deg > 148)) return spot ? black : h < 0.5 ? orange : mix(orange, 0xf6a030, 0.7);
      if (deg > 104) return h < 0.4 ? orange : black;
      if (deg < 8 && x < 0.37) return mix(orange, 0x9a4a18, h * 0.7); // 背の正中の橙の線
      if (x > -0.1 && x < 0.37 && Math.abs(deg - 46) < 7 && h < 0.3) return mix(orange, gold, 0.5); // 側の隆条の点々
      if (leaf && h > 0.35) return mix(gold, black, h * 0.35);
      return h > 0.96 ? gold : mix(black, 0x3a2e24, h * 0.5);
    },
    mouth: 0x100c0a,
    eye: { x: 0.445, deg: 46, r: 0.0105, lid: black, iris: 0x8a6a30 },
    limb: (j, i) => ((j * 3 + i) % 11 === 0 ? gold : black),
    legs: [
      [[0.305, 114], [0.298, 0.048, 0.092], [0.338, 0.008, 0.112], [0.018, 0.014, 0.01], { n: 4, len: 0.036, spread: 110, dir: [1, 0.5], r: 0.0045, hex: mix(black, orange, 0.25) }],
      [[0.02, 114], [0.042, 0.048, 0.096], [-0.008, 0.008, 0.122], [0.02, 0.016, 0.011], { n: 5, len: 0.04, spread: 130, dir: [0.7, 0.7], r: 0.0045, hex: mix(black, orange, 0.25) }],
    ],
  });
}

const BY_ID = { pleurodeles: ribbed, firesalamander: fire, shiriken: sword };
export const urodeleKind = (c, helpers) => (c.kind === 'urodele' ? BY_ID[c.id](c, helpers) : null);
