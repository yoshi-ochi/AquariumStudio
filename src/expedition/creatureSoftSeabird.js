import { mix } from './creatureKit.js';
import { both, eye, line, oval } from './creatureZone.js';
import { backbone, curve, trunk } from './creatureSpineKit.js';
import { beside, birdBody, dipped, feather, finishBird, steps, tailFan, webLeg, wingFold } from './creatureBirdKit.js';
import { albatross, pelican } from './creatureSoftSeabirdBig.js';

/**
 * 海鳥（第55弾。参照なし型。c.kind = 'wader'）。長さの単位は全長（くちばしの先〜尾の先を伸ばして測った値）。部品は creatureBirdKit.js。
 *
 * | ウミウ | 値 | 出典 |
 * |---|---|---|
 * | 全長・翼開長 | 81〜92 cm・133〜152 cm → 全長 88 cm とした | Wikipedia「ウミウ」「Japanese cormorant」（本文を確認） |
 * | 翼長・尾・くちばし・ふしょ | 31〜35・14〜15・6.3〜7.3・6.0〜6.8 cm → 0.375・0.165・0.08・0.075 | Gemini の調べ（Wikipedia と環境省の資料） |
 * | 色 | 緑の光沢のある黒。のどと頬が白く、くちばしの付け根の黄色い皮膚は三角に尖る | Wikipedia（本文を確認） |
 * | 立ち方・足 | 体を立て、足は体の後ろ寄り。4本の指が全部水かきでつながる | Gemini の調べ |
 *
 * | ウミネコ（夏羽） | 値 | 出典 |
 * |---|---|---|
 * | 全長・翼開長 | 44〜48 cm・120〜128 cm → 全長 46 cm とした | Wikipedia「ウミネコ」（本文を確認） |
 * | 翼長・尾・くちばし・くちばしの高さ・ふしょ・中指 | 37〜39・13〜15・4.2〜5.6・1.5〜1.7・5.3〜5.8・5 cm | Gemini の調べ（Chochi ら 2002 10.2326/osj.1.163） |
 * | 色 | 頭と下面は白、上面は黒灰色、尾の先寄りに黒い帯。くちばしは黄色で、先が赤くその内側が黒い。足は黄色 | Wikipedia（本文を確認） |
 * | 翼の先 | 尾の先を越える | Gemini の調べ |
 * 推定：体の太さ、首の曲がり、立つ角度、頭の形、浮く深さ（2種とも）。
 */
const FAR = -0.4; // 尾や翼の先まで背骨を延ばしておく

// ---- ウミウ ----
const U_END = 0.835;
const uRest = curve([[-0.1, 46], [0, 48], [0.1, 54], [0.3, 60], [0.4, 74], [0.47, 97], [0.53, 99], [0.59, 83], [0.64, 50], [0.68, 17], [0.72, 6], [0.81, 3], [0.835, -38]]);
const uDip = dipped(uRest, [[-0.1, 46], [0, 48], [0.1, 54], [0.3, 58], [0.38, 44], [0.45, 12], [0.53, -14]], 0.62, -62);
const uSwim = curve([[-0.1, 4], [0, 6], [0.1, 12], [0.3, 18], [0.36, 40], [0.42, 78], [0.48, 98], [0.53, 99], [0.59, 83], [0.64, 50], [0.68, 17], [0.72, 6], [0.81, 3], [0.835, -38]]);
const U_KEYS = [[-0.05, trunk(9, 10, 20)], [0, trunk(23, 25, 31)], [0.04, trunk(40, 44, 50)], [0.1, trunk(60, 66, 71)], [0.18, trunk(73, 80, 83)], [0.26, trunk(77, 84, 86)], [0.33, trunk(71, 80, 80)], [0.385, trunk(56, 68, 65)], [0.43, trunk(41, 50, 47)], [0.48, trunk(31, 34, 33)], [0.54, trunk(27, 28, 27)],
  [0.6, trunk(26, 27, 25.5)], [0.635, trunk(27, 28, 26)], [0.665, trunk(29, 29, 27)], [0.695, trunk(29, 29.5, 26.5)], [0.72, trunk(25, 28, 23)], [0.74, trunk(20, 24, 18)], [0.757, trunk(15.5, 19, 13)], [0.775, trunk(12, 14.5, 10)], [0.8, trunk(10.5, 11, 8.5)], [0.818, trunk(9.5, 9.5, 7)], [0.829, trunk(7.5, 9, 5)], [0.835, trunk(3, 5, 3)]];

function umiu(c, { solid }) {
  const { body: black, belly, fin } = c.colors;
  const [head, green, bronze] = [mix(black, 0x0e1a18, 0.6), mix(black, 0x1f3a30, 0.6), mix(belly, 0x3a4438, 0.55)];
  const o = [-0.125, 0.135, 0];
  const spine = (pitch, at = o) => backbone({ from: FAR, to: U_END, o: at, pitch });
  const body = birdBody({
    A: spine(uRest), others: { aPoseA: spine(uDip), aPoseB: spine(uSwim, [-0.142, 0.218, 0]) }, keys: U_KEYS,
    us: steps([[-0.05, 0.04, 2], [0.04, 0.4, 9], [0.4, 0.62, 8], [0.62, 0.74, 9], [0.74, 0.757, 1], [0.757, 0.818, 3], [0.818, U_END, 2]]),
    zones: [
      { n: 5, to: curve([[0, 110], [0.6, 108], [0.626, 176], [0.636, 150], [0.65, 118], [0.665, 98], [0.69, 86], [0.715, 80], [0.74, 72], [0.757, 62], [0.835, 58]]), hex: (u, deg, h) => (u > 0.757 ? mix(0x3a3c3a, 0x55564c, h) : u > 0.44 ? mix(head, green, h * 0.55) : mix(head, green, 0.2 + h * 0.7)) },
      { n: 2, to: curve([[0, 125], [0.6, 122], [0.626, 177], [0.636, 151], [0.65, 119], [0.665, 99], [0.678, 95], [0.7, 106], [0.72, 122], [0.735, 134], [0.757, 100], [0.835, 100]]), hex: (u, deg, h) => (u > 0.757 ? mix(0x8a8870, 0x9c9878, h) : u > 0.673 ? mix(0xe0a832, 0xc88e28, h) : mix(head, green, h * 0.6)) },
      { n: 3, to: () => 180, hex: (u, deg, h) => (u > 0.757 ? mix(0xa8a482, 0x8e8c70, h) : u > 0.73 ? mix(0xd8a238, 0xc08a2c, h) : u > 0.626 ? mix(0xeeeee6, 0xd8d8cc, h) : mix(head, green, h * 0.55)) },
    ],
  });
  const { S, frame } = body;
  const onHead = both((s) => [
    ...eye(solid, S, 0.7, 68, 0.0068, { hex: 0x1f8f72, side: s, sink: 0.3 }),
    oval(S, { u: 0.7025, deg: 67, ru: 0.0022, rd: 5, hex: 0x0a0c0c, side: s, n: 6, lift: 0.0058 }),
    line(S, [[0.722, 112], [0.74, 106], [0.76, 101], [0.79, 100], [0.818, 104]], 0.0026, { hex: 0x35322a, side: s, lift: 0.0008 }),
  ]);
  const onTrunk = [...both((q) => [
    wingFold({ ...body, q, rows: 6,
      stations: [{ s: 0.4, t: [58, 92], lift: 0.002 }, { s: 0.375, t: [40, 108], lift: 0.01 }, { s: 0.33, t: [24, 118], lift: 0.015 }, { s: 0.27, t: [15, 122], lift: 0.017 }, { s: 0.2, t: [11, 120], lift: 0.017 }, { s: 0.13, t: [9, 114], lift: 0.016 }, { s: 0.07, t: [9, 104], lift: 0.014 }, { s: 0.02, t: [10, 92], lift: 0.012 }, { s: -0.02, a: [0.03, 0.006], b: [0.0, 0.03] }],
      color: (j, i, h) => mix(mix(green, bronze, 0.15 + 0.5 * h), head, i === 5 ? 0.6 : j > 6 ? 0.45 : 0.12) }),
    ...[0, 1, 2, 3].map((k) => feather([[0.07, 0.012, 0.05], [0.01, 0.014, 0.036], [-0.035 + k * 0.012, 0.014 - k * 0.004, 0.022], [-0.075 + k * 0.02, 0.014 - k * 0.007, 0.012 + k * 0.003]].map(([s, up, side]) => beside(frame, s, up, side, q)), 0.011, frame(0).n, () => mix(fin, 0x2c2a28, 0.3 + 0.2 * k))),
  ]), ...tailFan({ frame, s: 0.012, len: 0.177, spread: 13, n: 4, w: 0.0125, round: 0.22, hex: (r, k) => mix(fin, 0x2a2c2a, 0.25 + 0.2 * (k % 2)) })];
  const legs = both((q) => webLeg({ q, hip: [-0.022, 0.205, 0.036], heel: [-0.03, 0.083, 0.05], foot: [0.004, 0.058], thigh: 0.042, r: 0.0105, toe: 0.105, hex: 0x1c1c1c, web: 0x262625, claw: 0x0c0c0c, plume: (j, h) => mix(head, green, h * 0.6), four: true }));
  return finishBird(body, { s: 0.7, parts: onHead }, { s: 0.2, parts: onTrunk }, legs);
}

// ---- ウミネコ ----
const G_END = 0.72;
const gRest = curve([[-0.4, 7], [0, 7], [0.1, 9], [0.25, 15], [0.33, 32], [0.4, 60], [0.46, 67], [0.51, 46], [0.56, 10], [0.6, -2], [0.69, -5], [0.72, -40]]);
const gDip = dipped(gRest, [[-0.4, 7], [0, 7], [0.1, 8], [0.25, 6], [0.33, -10], [0.4, -30], [0.46, -36]], 0.55, -52);
const G_KEYS = [[-0.08, trunk(9, 9, 24)], [0, trunk(27, 32, 45)], [0.05, trunk(46, 54, 70)], [0.12, trunk(66, 84, 94)], [0.2, trunk(79, 106, 107)], [0.28, trunk(82, 114, 109)], [0.34, trunk(74, 106, 100)], [0.39, trunk(61, 86, 83)], [0.44, trunk(52, 64, 65)], [0.48, trunk(48, 52, 54)], [0.52, trunk(48, 48, 50)],
  [0.555, trunk(48, 46, 48)], [0.585, trunk(41, 40, 40)], [0.603, trunk(30, 31, 28)], [0.615, trunk(20, 21, 16.5)], [0.63, trunk(17, 18, 12.5)], [0.66, trunk(15.5, 17, 10.5)], [0.683, trunk(14.5, 18, 9.5)], [0.7, trunk(12.5, 14.5, 7.5)], [0.713, trunk(8.5, 10.5, 4.5)], [0.72, trunk(3, 5, 2.5)]];

function umineko(c, { solid }) {
  const { body: slate, belly: white, fin: black } = c.colors;
  const back = (h) => mix(slate, h > 0.5 ? 0x7c868e : 0x39424a, Math.abs(h - 0.5) * 0.5);
  const snow = (h) => mix(white, 0xd4d8dc, h * 0.35);
  const spine = (pitch) => backbone({ from: FAR, to: G_END, o: [-0.235, 0.255, 0], pitch });
  const body = birdBody({
    A: spine(gRest), others: { aPoseA: spine(gDip) }, keys: G_KEYS,
    us: steps([[-0.08, 0.05, 2], [0.05, 0.35, 7], [0.35, 0.55, 8], [0.55, 0.615, 4], [0.615, 0.684, 3], [0.684, 0.703, 1], [0.703, G_END, 2]]),
    zones: [
      { n: 3, to: curve([[0, 0], [0.03, 0], [0.06, 60], [0.12, 84], [0.3, 82], [0.35, 66], [0.385, 34], [0.405, 0], [0.72, 0]]), hex: (u, deg, h) => back(h) },
      { n: 7, hex: (u, deg, h) => (u > 0.703 ? mix(0xd8341e, 0xb82818, h) : u > 0.684 ? mix(0x17181a, 0x2a2a2a, h) : u > 0.614 ? mix(0xe8c21e, 0xcfa818, h) : snow(h)) },
    ],
  });
  const { S, frame } = body;
  const onHead = both((s) => [
    oval(S, { u: 0.573, deg: 66, ru: 0.0122, rd: 16, hex: 0xc4301c, side: s, n: 10, lift: 0.0009 }),
    ...eye(solid, S, 0.573, 66, 0.0098, { hex: 0xe8dc8c, side: s, sink: 0.45 }),
    oval(S, { u: 0.5745, deg: 65, ru: 0.0042, rd: 5.4, hex: 0x0c0d10, side: s, n: 7, lift: 0.0064 }),
    line(S, [[0.608, 109], [0.618, 107], [0.65, 104], [0.69, 102], [0.712, 106]], 0.0032, { hex: 0x7a4a14, side: s, lift: 0.0009 }),
    line(S, [[0.632, 66], [0.65, 68]], 0.0034, { hex: 0x5a4410, side: s, lift: 0.0009 }), // 鼻の穴
  ]);
  const primary = (k, q) => feather([[0.08, 0.012 - k * 0.004, 0.07], [-0.02, 0.034 - k * 0.006, 0.042], [-0.14 + k * 0.012, 0.036 - k * 0.007, 0.018], [-0.262 + k * 0.022, 0.036 - k * 0.0075, 0.003], [-0.352 + k * 0.03, 0.036 - k * 0.0075, -0.006]].map(([s, up, side]) => beside(frame, s, up, side, q)), 0.0135, frame(0).n, (j) => (j > 2 && k ? mix(black, white, 0.62) : black), [0.6, 0.9, 1, 0.8, 0.25]);
  const onTrunk = [...both((q) => [
    wingFold({ ...body, q, rows: 6,
      stations: [{ s: 0.372, t: [62, 98], lift: 0.002 }, { s: 0.35, t: [40, 112], lift: 0.011 }, { s: 0.31, t: [22, 118], lift: 0.017 }, { s: 0.25, t: [12, 119], lift: 0.02 }, { s: 0.18, t: [8, 116], lift: 0.02 }, { s: 0.11, t: [7, 108], lift: 0.019 }, { s: 0.05, t: [7, 97], lift: 0.017 }, { s: -0.005, a: [0.048, 0.004], b: [0.0, 0.052] }, { s: -0.05, a: [0.049, 0.004], b: [0.012, 0.038] }, { s: -0.095, a: [0.047, 0.003], b: [0.024, 0.02] }],
      color: (j, i, h) => (j === 8 || (j > 4 && i === 5) ? snow(h) : j === 7 && i > 3 ? mix(slate, black, 0.3) : back(h)) }),
    ...[0, 1, 2, 3].map((k) => primary(k, q)),
  ]), ...tailFan({ frame, s: 0.01, len: 0.29, spread: 9, n: 3, w: 0.021, round: 0.03, hex: (r) => (r > 0.6 && r < 0.9 ? black : white) })];
  const legs = both((q) => webLeg({ q, hip: [0.0, 0.215, 0.034], heel: [-0.024, 0.122, 0.042], foot: [0.002, 0.046], thigh: 0.034, r: 0.0088, toe: 0.106, hex: 0xe2b820, web: 0xd2a41c, claw: 0x1a1a1a, plume: (j, h) => snow(h), hind: 0.16 }));
  return finishBird(body, { s: 0.6, parts: onHead }, { s: 0.2, parts: onTrunk }, legs);
}

export const SEABIRDS = { umiu, umineko, pelican, albatross };
