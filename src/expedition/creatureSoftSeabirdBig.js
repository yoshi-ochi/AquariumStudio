import { mix } from './creatureKit.js';
import { limb } from './creatureArthro.js';
import { both, eye, line, oval } from './creatureZone.js';
import { backbone, curve, thorns, trunk } from './creatureSpineKit.js';
import { beside, birdBody, dipped, feather, finishBird, steps, tailFan, webLeg, wingFold } from './creatureBirdKit.js';

/**
 * 大きな海鳥（第55弾。参照なし型）。単位と部品は creatureSoftSeabird.js と同じ。
 *
 * | モモイロペリカン | 値 | 出典 |
 * |---|---|---|
 * | 全長・翼開長 | 140〜180 cm（オス約175）・226〜360 cm → 全長 160 cm とした | Wikipedia「Great white pelican」（本文を確認） |
 * | くちばし・翼長・尾・ふしょ | 28.9〜47.1・60〜73・16〜21・13〜14.9 cm → 0.235・0.40・0.11・0.085 | 同上 |
 * | 色 | くちばしは青灰色で、上のくちばしの縁が赤み、先が赤い。のど袋は淡い黄〜黄色。足は桃色〜橙。目のまわりは桃色の裸の皮膚 | 同上 |
 * | 額 | 羽毛がくちばしの付け根へ向かって尖る | 同上 |
 * | 胸の黄色い斑・後頭の短い冠羽・黒い風切 | 繁殖期の成鳥 | Gemini の調べ |
 *
 * | ワタリアホウドリ（成鳥オス） | 値 | 出典 |
 * |---|---|---|
 * | 全長・翼開長 | 107〜135 cm・平均 3.05〜3.1 m → 全長 120 cm とした | Wikipedia「Snowy albatross」（翼開長は本文を確認。全長は Gemini の調べ） |
 * | 翼長・尾・くちばし・ふしょ・中指 | 64〜71・17〜22・14〜17.5・10〜12.5・15〜18 cm → 0.56・0.16・0.135・0.098・0.13 | Gemini の調べ（NZ Birds Online） |
 * | 色 | くちばしと足は桃色、まぶたは白い。年をとるほど白くなり、翼の先は黒い | Wikipedia・ADW（本文を確認） |
 * | 鼻 | 上のくちばしの両脇に、管のような鼻の穴 | Gemini の調べ |
 * 推定：体の太さ、首の曲がり、立つ角度、のど袋のたるみ、翼の白と黒の境、浮く深さ（2種とも）。
 */
const FAR = -0.4;

// ---- モモイロペリカン ----
const P_END = 0.9;
const pRest = curve([[-0.4, 8], [0, 10], [0.1, 18], [0.25, 26], [0.33, 45], [0.4, 82], [0.46, 111], [0.51, 117], [0.555, 95], [0.59, 48], [0.615, 8], [0.64, -20], [0.67, -34], [0.885, -38], [0.9, -78]]);
const pDip = dipped(pRest, [[-0.4, 8], [0, 10], [0.1, 16], [0.25, 17], [0.33, 14], [0.4, 8], [0.46, -4], [0.51, -10]], 0.585, -36);
const P_KEYS = [[-0.05, trunk(11, 12, 30)], [0, trunk(33, 38, 52)], [0.05, trunk(56, 64, 78)], [0.12, trunk(80, 92, 104)], [0.2, trunk(92, 110, 116)], [0.28, trunk(88, 113, 114)], [0.34, trunk(71, 98, 97)], [0.385, trunk(51, 68, 69)], [0.43, trunk(36, 44, 45)], [0.48, trunk(28, 31, 32)], [0.54, trunk(25, 27, 27.5)], [0.585, trunk(25, 27, 27)],
  [0.615, trunk(27, 30, 28)], [0.64, trunk(25, 34, 26)], [0.658, trunk(19, 40, 22.5)], [0.672, trunk(13.5, 45, 19.5)], [0.69, trunk(10, 47, 17.5)], [0.73, trunk(8, 41, 17)], [0.78, trunk(7, 30, 17.5)], [0.83, trunk(6.5, 20, 19)], [0.868, trunk(6.3, 13, 19)], [0.886, trunk(6, 9.5, 15)], [0.896, trunk(5, 8, 9)], [0.9, trunk(2.5, 5, 4)]];

export function pelican(c, { solid }) {
  const { body: rosy, belly: white, fin: black } = c.colors;
  const plume = (h, k = 0) => mix(mix(mix(white, 0xf4f3ee, 0.6), rosy, 0.12 + k), h > 0.5 ? 0xffffff : 0xe6d6d0, Math.abs(h - 0.5) * 0.6);
  /** 胸の黄色い斑：中ほどがいちばん濃く、まわりへ薄れる */
  const chest = (u, deg, h) => { const k = Math.max(0, 1 - ((u - 0.385) / 0.05) ** 2) * Math.min(1, Math.max(0, (deg - 112) / 36)); return mix(plume(h), 0xe8c060, k * (0.55 + 0.35 * h)); };
  const spine = (pitch) => backbone({ from: FAR, to: P_END, o: [-0.235, 0.212, 0], pitch });
  const body = birdBody({
    A: spine(pRest), others: { aPoseA: spine(pDip) }, keys: P_KEYS,
    us: steps([[-0.05, 0.05, 2], [0.05, 0.35, 6], [0.35, 0.6, 9], [0.6, 0.672, 6], [0.672, 0.678, 1], [0.678, 0.87, 5], [0.87, 0.886, 1], [0.886, P_END, 2]]),
    zones: [
      { n: 5, to: curve([[0, 118], [0.57, 118], [0.594, 176], [0.606, 150], [0.62, 104], [0.632, 66], [0.645, 40], [0.658, 19], [0.672, 3], [0.678, 46], [0.9, 50]]), hex: (u, deg, h) => (u > 0.886 ? 0xd8402a : u > 0.672 ? mix(0x8c9cac, 0x74869a, h) : chest(u, deg, h)) },
      { n: 2, to: curve([[0, 142], [0.57, 142], [0.594, 177], [0.606, 151], [0.62, 112], [0.632, 104], [0.66, 102], [0.678, 98], [0.9, 100]]), hex: (u, deg, h) => (u > 0.886 ? 0xd03a26 : u > 0.672 ? mix(0xd88a86, 0xc87070, h) : u > 0.61 ? mix(0xeaa898, 0xdc9484, h) : chest(u, deg, h)) },
      { n: 3, hex: (u, deg, h) => (u > 0.886 ? 0xc0503a : u > 0.61 ? mix(0xecbc3c, 0xd8a030, h) : chest(u, deg, h)) },
    ],
  });
  const { S, on, frame } = body;
  const crest = [];
  for (let i = 0; i < 7; i++) for (const q of i ? [1, -1] : [1]) {
    const { p, n, f } = on(0.606 - 0.006 * (i % 4), 6 + 5 * i, q, -0.003);
    crest.push({ p, n, dir: f.clone().multiplyScalar(-1).addScaledVector(n, 0.55), len: 0.034 - 0.002 * i, w: 0.0045, hex: plume(0.2 + 0.1 * i), flat: 0.5 });
  }
  const onHead = [thorns(crest), ...both((s) => [
    ...eye(solid, S, 0.6375, 74, 0.0062, { hex: 0x5a1c14, side: s, sink: 0.25 }),
    line(S, [[0.645, 104], [0.67, 101], [0.7, 98], [0.76, 98], [0.83, 99], [0.88, 101]], 0.0022, { hex: 0x8a4a44, side: s, lift: 0.0008 }),
  ])];
  const onTrunk = [...both((q) => [
    wingFold({ ...body, q, rows: 6,
      stations: [{ s: 0.375, t: [60, 96], lift: 0.002 }, { s: 0.35, t: [40, 110], lift: 0.012 }, { s: 0.305, t: [24, 118], lift: 0.019 }, { s: 0.245, t: [14, 120], lift: 0.022 }, { s: 0.18, t: [9, 118], lift: 0.022 }, { s: 0.115, t: [7, 112], lift: 0.021 }, { s: 0.055, t: [7, 100], lift: 0.019 }, { s: 0.005, a: [0.05, 0.006], b: [-0.012, 0.056] }, { s: -0.04, a: [0.042, 0.005], b: [0.008, 0.034] }],
      color: (j, i, h) => (i === 5 && j > 1 ? mix(black, 0x3a3634, h) : j > 6 && i > 2 ? mix(black, 0x34302e, h) : plume(h, 0.25)) }),
    ...[0, 1, 2, 3, 4].map((k) => feather([[0.09, -0.028 - k * 0.004, 0.092], [0.02, -0.004 - k * 0.006, 0.062], [-0.05 + k * 0.01, 0.014 - k * 0.008, 0.03], [-0.108 + k * 0.018, 0.018 - k * 0.009, 0.01 + k * 0.004]].map(([s, up, side]) => beside(frame, s, up, side, q)), 0.013, frame(0).n, () => mix(black, 0x2e2a28, 0.2 * k))),
  ]), ...tailFan({ frame, s: 0.012, len: 0.122, spread: 24, n: 4, w: 0.017, round: 0.1, hex: (r, k) => plume(0.35 + 0.1 * k) })];
  const legs = both((q) => webLeg({ q, hip: [-0.02, 0.19, 0.04], heel: [-0.036, 0.092, 0.055], foot: [-0.004, 0.062], thigh: 0.044, r: 0.0125, toe: 0.092, hex: 0xe0907a, web: 0xd8846c, claw: 0x4a3a34, plume: (j, h) => plume(h), four: true }));
  return finishBird(body, { s: 0.64, parts: onHead }, { s: 0.2, parts: onTrunk }, legs);
}

// ---- ワタリアホウドリ ----
const A_END = 0.83;
const aRest = curve([[-0.4, 5], [0, 6], [0.15, 12], [0.3, 21], [0.38, 44], [0.45, 68], [0.51, 70], [0.56, 44], [0.61, 13], [0.66, -4], [0.805, -8], [0.83, -52]]);
const aDip = dipped(aRest, [[-0.4, 5], [0, 6], [0.15, 9], [0.3, 6], [0.38, -14], [0.45, -34], [0.51, -38]], 0.6, -58);
const A_KEYS = [[-0.07, trunk(11, 12, 28)], [0, trunk(36, 42, 57)], [0.05, trunk(60, 68, 84)], [0.12, trunk(84, 97, 107)], [0.21, trunk(97, 117, 118)], [0.3, trunk(96, 123, 118)], [0.37, trunk(82, 112, 105)], [0.43, trunk(66, 87, 84)], [0.49, trunk(55, 64, 66)], [0.54, trunk(52, 54, 56)], [0.585, trunk(52, 51, 52)], [0.625, trunk(49, 47, 48)], [0.655, trunk(41, 41, 41)], [0.68, trunk(31, 32, 30)],
  [0.695, trunk(24, 24, 20.5)], [0.715, trunk(20, 20, 16)], [0.75, trunk(16.5, 17, 13)], [0.785, trunk(16.5, 16.5, 12)], [0.806, trunk(16.5, 16, 10.5)], [0.82, trunk(12.5, 16, 7.5)], [0.83, trunk(4, 11, 3.5)]];

export function albatross(c, { solid }) {
  const { body: white, belly, fin: dark } = c.colors;
  const snow = (h) => mix(belly, 0xd2d6da, h * 0.4);
  const black = mix(dark, 0x101012, 0.6);
  /** 首の脇の淡い桃色（中ほどが濃く、まわりへ薄れる） */
  const stain = (u, deg, h) => mix(snow(h), 0xf0c4aa, 0.6 * Math.max(0, 1 - ((u - 0.525) / 0.045) ** 2 - ((deg - 74) / 30) ** 2));
  const spine = (pitch) => backbone({ from: FAR, to: A_END, o: [-0.285, 0.248, 0], pitch });
  const body = birdBody({
    A: spine(aRest), others: { aPoseA: spine(aDip) }, keys: A_KEYS,
    us: steps([[-0.07, 0.05, 2], [0.05, 0.38, 7], [0.38, 0.6, 7], [0.6, 0.695, 5], [0.695, 0.806, 4], [0.806, A_END, 2]]),
    zones: [
      { n: 4, to: () => 78, hex: (u, deg, h) => (u > 0.806 ? 0xe0cfa4 : u > 0.695 ? mix(0xeeb8a8, 0xe0a494, h) : stain(u, deg, h)) },
      { n: 6, hex: (u, deg, h) => (u > 0.806 ? 0xdac898 : u > 0.695 ? mix(0xeab0a0, 0xda9c8c, h) : stain(u, deg, h)) },
    ],
  });
  const { S, on, frame } = body;
  const onHead = both((s) => {
    const tube = [0.712, 0.726, 0.744].map((u, i) => on(u, 58, s, [-0.002, 0.0025, 0.0035][i]).p.toArray()); // 管のような鼻
    return [
      oval(S, { u: 0.633, deg: 68, ru: 0.0125, rd: 15, hex: 0xffffff, side: s, n: 9, lift: 0.0007 }), // 白いまぶた
      ...eye(solid, S, 0.633, 68, 0.0088, { hex: 0x1c1614, side: s, sink: 0.4 }),
      limb(tube, [0.0052, 0.0066, 0.006], () => 0xe2a898, { n: 6, steps: 3, capEnd: false }),
      limb([tube[2], on(0.7455, 58, s, 0.0035).p.toArray()], [0.0042, 0.0038], () => 0x5a3a34, { n: 6, steps: 2, capEnd: true }),
      line(S, [[0.688, 109], [0.7, 106], [0.74, 103], [0.785, 103], [0.812, 110]], 0.0028, { hex: 0xb07a6c, side: s, lift: 0.0008 }),
      line(S, [[0.7, 78], [0.74, 74], [0.785, 62], [0.803, 30]], 0.002, { hex: 0xc88c7c, side: s, lift: 0.0008 }), // 上のくちばしの板の継ぎ目
    ];
  });
  const cover = (j, i, h) => {
    if (i === 5 || (j > 5 && i > 1) || (j > 7)) return mix(black, 0x34302f, h);
    if (i === 4 || (j > 4 && i === 3)) return mix(black, 0x5a5654, 0.3 + 0.7 * h);
    if (i === 3 || (j > 4 && i === 2)) return mix(white, 0x6c6c6e, 0.35 + 0.4 * h); // 白と黒のまじる雨覆
    return snow(h);
  };
  const onTrunk = [...both((q) => [
    wingFold({ ...body, q, rows: 6,
      stations: [{ s: 0.415, t: [60, 96], lift: 0.002 }, { s: 0.39, t: [40, 110], lift: 0.013 }, { s: 0.345, t: [24, 118], lift: 0.021 }, { s: 0.285, t: [14, 121], lift: 0.025 }, { s: 0.215, t: [9, 120], lift: 0.026 }, { s: 0.145, t: [7, 114], lift: 0.025 }, { s: 0.08, t: [6, 104], lift: 0.023 }, { s: 0.02, a: [0.062, 0.006], b: [-0.012, 0.07] }, { s: -0.035, a: [0.058, 0.004], b: [0.01, 0.048] }, { s: -0.08, a: [0.05, 0.003], b: [0.024, 0.026] }],
      color: cover }),
    ...[0, 1, 2, 3].map((k) => feather([[0.1, -0.012 - k * 0.004, 0.092], [0.01, 0.016 - k * 0.006, 0.062], [-0.08 + k * 0.012, 0.03 - k * 0.008, 0.03], [-0.182 + k * 0.026, 0.032 - k * 0.0085, 0.006]].map(([s, up, side]) => beside(frame, s, up, side, q)), 0.0135, frame(0).n, () => mix(black, 0x2c2a2a, 0.25 * k))),
  ]), ...tailFan({ frame, s: 0.012, len: 0.172, spread: 15, n: 3, w: 0.022, round: 0.14, hex: (r, k) => (r > 0.8 && k > 0 ? mix(black, white, 0.2) : snow(0.3 + 0.15 * k)) })];
  const legs = both((q) => webLeg({ q, hip: [-0.02, 0.21, 0.04], heel: [-0.044, 0.105, 0.053], foot: [-0.012, 0.06], thigh: 0.042, r: 0.0122, toe: 0.13, hex: 0xe4b0a4, web: 0xd89e94, claw: 0xc8b8a8, plume: (j, h) => snow(h), hind: 0 }));
  return finishBird(body, { s: 0.64, parts: onHead }, { s: 0.2, parts: onTrunk }, legs);
}
