import { mix } from '../creatureKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { oval } from '../creatureZone.js';
import { frogLeg } from './frog74.js';
import { Faces, V, done, hash3, legOf, limbTube, spined, thorns, toes, trunk, tubeOn, zoned } from './herp74.js';

/**
 * コモリガエル（ピパ）Pipa pipa（参照なし型）。数値と出典は docs/model/batches/74.md。
 * 頭胴長1、+X が頭、y = 0 が水の底。真上から見た輪郭（四角い胴・三角の頭・横へ張り出す大きな水かき）を最優先にする。
 * 背に卵を抱えた姿にはしない（皮ふに穴の並ぶ姿は、見た人が不快に感じやすい）。
 */
const KEYS = [
  [-0.5, trunk(16, 14, 70, 0.8, 0.85)], [-0.485, trunk(29, 24, 160, 0.7, 0.8)], [-0.45, trunk(43, 34, 236, 0.6, 0.72)], [-0.38, trunk(60, 44, 286, 0.55, 0.68)], [-0.24, trunk(78, 50, 304, 0.52, 0.66)], [-0.05, trunk(88, 52, 306, 0.52, 0.66)], [0.1, trunk(82, 50, 302, 0.52, 0.66)],
  [0.19, trunk(70, 47, 286, 0.55, 0.7)], [0.235, trunk(62, 44, 262, 0.58, 0.74)], [0.27, trunk(57, 41, 250, 0.6, 0.76)], [0.31, trunk(51, 37, 214, 0.62, 0.78)], [0.36, trunk(43, 32, 160, 0.66, 0.8)], [0.41, trunk(35, 27, 108, 0.7, 0.82)],
  [0.455, trunk(27, 21, 66, 0.78, 0.85)], [0.485, trunk(20, 15, 42, 0.85, 0.88)], [0.5, trunk(12, 9, 28, 0.9, 0.9)],
];
const HEIGHT = [[-0.5, 0.032], [-0.44, 0.042], [-0.3, 0.054], [0, 0.058], [0.2, 0.055], [0.35, 0.048], [0.5, 0.042]];
const RINGS = [-0.5, -0.485, -0.455, -0.41, -0.365, -0.315, -0.26, -0.2, -0.14, -0.08, -0.02, 0.04, 0.1, 0.15, 0.195, 0.235, 0.27, 0.305, 0.34, 0.375, 0.41, 0.44, 0.465, 0.485, 0.5];
/**
 * 背のまだら：大小の斑を散らす（左右で違う）。断面が平たく、角度では正中に寄りすぎるので、正中からの横の位置（0〜1）で決めて角度に直す
 */
const BLOTCH = Array.from({ length: 46 }, (_, i) => {
  const [a, b, w] = [hash3(i, 3, 1), hash3(i, 7, 2), hash3(i, 5, 9)];
  const z = 0.05 + 0.85 * ((i * 0.7549 + 0.1 * a) % 1);
  const k = Math.pow(z, 1 / 0.67);
  const slope = (0.67 * Math.pow(k, -0.33) * Math.sqrt(1 - k * k) * Math.PI) / 180; // 角度1度ぶんの横の動き
  const r = i % 3 === 0 ? 0.04 : i % 3 === 1 ? 0.023 : 0.014;
  return { u: -0.45 + 0.79 * ((i * 0.5698 + 0.04 * b) % 1), deg: Math.asin(k) * (180 / Math.PI), side: i % 2 ? 1 : -1, ru: r * (0.75 + 0.5 * w), rd: Math.min(15, (r / 0.3 / slope) * (0.7 + 0.5 * a)), tone: 0.28 + 0.35 * b };
});

export function komorigaeru(c) {
  const brown = mix(c.colors.body, 0x755f45, 0.45);
  const dark = mix(c.colors.fin, 0x32261c, 0.6);
  const tan = mix(c.colors.belly, 0x9c835e, 0.45);
  const { S, on, mouth } = spined({ from: -0.5, to: 0.5, height: HEIGHT, keys: KEYS });
  /** 周期の長い色むら（面ごとの明暗だけで付けると市松に見える） */
  const cloud = (x, z) => 0.5 + 0.5 * Math.sin(x * 13 + 1.7 * Math.sin(z * 11 + 0.8)) * Math.sin(z * 14 + 1.4 * Math.sin(x * 9));
  const parts = [zoned(S, RINGS, [
    { n: 7, to: () => 84, hex: (s, d, h) => mix(brown, cloud(s, d / 90) > 0.55 ? tan : dark, 0.04 + 0.26 * Math.abs(cloud(s, d / 90) - 0.5) + 0.14 * h) },
    { n: 1, to: () => 100, hex: (s, d, h) => mix(brown, tan, 0.45 + 0.2 * h) },
    { n: 3, to: () => 180, hex: (s, d, h) => mix(tan, brown, 0.15 + 0.25 * h) },
  ])];
  BLOTCH.forEach(({ tone, ...o }, i) => parts.push(oval(S, { ...o, n: 8, wob: 0.24, seed: i * 1.9, hex: mix(dark, brown, tone), lift: 0.0022 })));
  // 皮ふの細かいいぼと、体の脇に並ぶ側線の点
  const warts = [];
  for (const q of [1, -1]) {
    for (let i = 0; i < 44; i++) {
      const [s, d] = [-0.43 + 0.68 * hash3(i, q, 1), Math.asin(Math.pow(0.04 + 0.86 * hash3(i, q, 5), 1.5)) * (180 / Math.PI)];
      const { p, n, f } = on(s, d, q, -0.002);
      warts.push({ p, n, dir: n.clone().addScaledVector(f, -0.9), len: 0.0095, w: 0.0085, hex: mix(tan, brown, 0.6 * hash3(i, q, 8)) });
    }
    for (let i = 0; i < 13; i++) parts.push(oval(S, { u: -0.4 + i * 0.047, deg: 74, ru: 0.0075, rd: 2.2, side: q, n: 5, hex: tan, lift: 0.002 }));
  }
  parts.push(thorns(warts));

  const skin = (t, i, j) => (i === 3 || i === 4 ? tan : mix(brown, tan, 0.3 * hash3(j, i, 6)));
  const dots = (p, h) => (h > 0.5 && p.y > 0.03 ? { r: 0.012 + 0.016 * hash3(h, 2, 2), hex: mix(dark, brown, 0.3 + 0.3 * h) } : null);
  for (const q of [1, -1]) {
    // とても小さい目：頭の上のビーズのような黒い粒
    const e = on(0.352, 42, q, -0.003);
    parts.push(eyeRings(e.p, e.n, [[0.0175, -0.002, brown], [0.0135, 0.005, mix(tan, brown, 0.3)], [0.0105, 0.0065, 0x0b0a09], [0.006, 0.0115, 0x0b0a09]], { k: 8, glint: 0.0025 }));
    // 鼻の穴：吻の先の2本の細い管
    const a = on(0.494, 78, q, -0.006).p;
    parts.push(tubeOn([a, a.clone().add(V(0.02, 0.002, q * 0.005)), a.clone().add(V(0.036, 0.004, q * 0.009))], [0.011, 0.0085, 0.006], (j) => (j ? tan : brown), 6));
    // 口の角と吻の脇の小さな皮弁
    const flaps = [[0.262, 88, 0.06, 0.016, 0.1], [0.292, 90, 0.034, 0.012, 0.35], [0.47, 90, 0.026, 0.009, 0.8]].map(([s, d, len, w, fw]) => {
      const { p, n, f } = on(s, d, q, -0.006);
      return { p, n: V(0, 1, 0), dir: n.clone().setY(-0.15).addScaledVector(f, fw - 0.3), len, w, hex: mix(brown, tan, 0.4), flat: 0.5 };
    });
    parts.push(thorns(flaps));
    parts.push(...arm(q, skin, { brown, tan }));
    // 後ろあし：太いももとすねを横へ張り出し、大きな足を後ろの外へ開く。水かきは指の先まで
    parts.push(...frogLeg(q, {
      pts: [[-0.36, 0.058, 0.08], [-0.27, 0.066, 0.25], [-0.165, 0.07, 0.38], [-0.125, 0.064, 0.435], [-0.19, 0.058, 0.47], [-0.32, 0.05, 0.462], [-0.43, 0.036, 0.438], [-0.47, 0.026, 0.455], [-0.505, 0.0185, 0.49]],
      radii: [[0.03, 0.06], [0.056, 0.098], [0.05, 0.075], [0.044, 0.054], [0.045, 0.056], [0.04, 0.058], [0.027, 0.034], [0.022, 0.034], [0.0145, 0.044]], hex: skin, steps: 19,
      foot: { list: [[86, 0.2], [108, 0.28], [128, 0.325], [148, 0.325], [171, 0.26]], r: 0.0135, hex: (i, j) => mix(brown, tan, 0.2 + 0.4 * j), web: mix(brown, tan, 0.55), reach: 0.97, notch: 0.09 }, dots,
    }));
  }
  parts.push(mouth([[0.5, 104], [0.485, 103], [0.45, 102], [0.4, 101], [0.35, 100], [0.3, 99], [0.265, 97]], 0.0055, dark, 0.002));
  return done(parts);
}

/** 前あし：細い腕を前へ出し、水かきの無い4本の指の先に、星形（4つ）の突起を付ける */
function arm(q, skin, { brown, tan }) {
  const root = [0.18, 0.05, q * 0.17];
  const hand = [0.335, 0.0165, q * 0.392];
  const list = [[-46, 0.115], [-18, 0.142], [8, 0.146], [36, 0.12]];
  const D = Math.PI / 180;
  const star = new Faces();
  for (const [deg, len] of list) {
    const d = V(Math.cos(deg * D), 0, q * Math.sin(deg * D));
    const tip = V(...hand).addScaledVector(d, len * 0.98).setY(0.0085);
    for (const a of [-66, -23, 23, 66]) {
      const e = d.clone().applyAxisAngle(V(0, 1, 0), a * D);
      const w = e.clone().cross(V(0, 1, 0)).multiplyScalar(0.0052);
      const end = tip.clone().addScaledVector(e, 0.027).setY(0.004);
      const base = [tip.clone().add(w), tip.clone().sub(w), tip.clone().setY(0.0155), tip.clone().setY(0.0015)];
      const c = tip.clone().addScaledVector(e, 0.007);
      for (const [i, j] of [[0, 2], [2, 1], [1, 3], [3, 0]]) star.tri(base[i], base[j], end, tan, base[i].clone().add(base[j]).multiplyScalar(0.5).sub(c).addScaledVector(e, 0.007));
    }
  }
  return legOf([
    limbTube([root, [0.17, 0.056, q * 0.3], [0.185, 0.05, q * 0.4], [0.255, 0.034, q * 0.418], hand], [[0.024, 0.034], [0.034, 0.042], [0.027, 0.03], [0.0225, 0.025], [0.014, 0.027]], skin, { steps: 12 }),
    ...toes(hand, q, list, { r: 0.0115, knuckle: 1.5, hex: (i, j) => mix(brown, tan, 0.25 + 0.45 * j) }), star.build(true),
  ], root, hand);
}
