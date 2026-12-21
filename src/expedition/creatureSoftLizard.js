import { lump, mix, at as place } from './creatureKit.js';
import { finish, hash3, hull, leg, profile, spikes } from './creatureHerpKit.js';
import { lips, surfOf } from './creatureZone.js';
import { eyeRings } from './creatureCephKit.js';

/**
 * 陸のトカゲ3種（c.kind = 'lizard'。作り分けは id）：ニホンヤモリ・ヒョウモントカゲモドキ・フトアゴヒゲトカゲ。
 * 参照なし型：写真をなぞらず、記載の数値と文から作る。全長1、+X が吻、y = 0 が地面。
 */
const XS = [-0.5, -0.49, -0.47, -0.44, -0.405, -0.37, -0.335, -0.3, -0.265, -0.23, -0.195, -0.16, -0.125, -0.09, -0.055, -0.02, 0.015, 0.05, 0.085, 0.12, 0.155, 0.19, 0.22, 0.25, 0.275, 0.3, 0.32, 0.34, 0.36, 0.38, 0.4, 0.42, 0.44, 0.46, 0.475, 0.488, 0.496, 0.5];
const HALF = [0, 14, 30, 46, 62, 76, 90, 104, 118, 135, 152, 166, 180];
const noise = (x, z) => Math.sin(x * 47 + 2.1 * Math.sin(z * 53 + 0.6)) * Math.sin(z * 61 + 2 * Math.sin(x * 37) + 0.7) + 0.45 * Math.sin(x * 97 + z * 83 + 1.3);

/** 共通の組み立て：一枚の面の体、目・鼻孔・口、脚4本。o.extra で種ごとの飾りを足す */
function lizard({ solid }, o) {
  const P = profile(o.rows);
  const sk = hull(P, XS, HALF, o.skin, { shape: o.shape });
  const S = surfOf(P);
  const parts = [sk.geo];
  const e = o.eye;
  for (const s of [1, -1]) {
    const at = sk.at(e.x, e.deg, s, -e.r * 0.3);
    const d = e.dome ?? 1; // 目の出っぱり（小さいほど平たい）
    parts.push(eyeRings(at.p, at.n, [[e.r * 1.3, 0, e.lid], [e.r, e.r * 0.55 * d, e.iris], [e.r * 0.74, e.r * 0.9 * d, e.iris2 ?? e.iris]], { k: 10 }));
    // 瞳（縦長の切れ目か丸）と光の点
    const top = at.p.clone().addScaledVector(at.n, e.r * (0.14 + 0.9 * d));
    parts.push(eyeRings(top, at.n, [[e.r * (e.slit ? 0.62 : 0.5), -e.r * 0.12, 0x0b0a08], [e.r * (e.slit ? 0.5 : 0.3), 0.0008, 0x0b0a08]], { k: 8, stretch: e.slit ? 0.26 : 1, glint: e.r * 0.16 }));
    parts.push(lump(solid, 0.0032, 0x14100c, place(...sk.at(...(o.nostril ?? [0.487, 46]), s, -0.0008).p.toArray())));
    for (const { root, pts, radii, toes } of o.legs) {
      const r = sk.at(root[0], root[1], s, -root[2]).p;
      parts.push(...leg(solid, [r.toArray(), ...pts.map(([x, y, z]) => [x, y, s * z])], radii, o.limb, { ...toes, dir: [toes.dir[0], s * toes.dir[1]], seg: 8, steps: 7 }));
    }
  }
  parts.push(lips(surfOf(P), o.mouthLine, o.mouthW ?? 0.003, { hex: o.mouth, lift: 0.0012 }));
  o.extra?.(parts, sk);
  finish(parts);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}

/**
 * ニホンヤモリ Gekko japonicus
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 指 | 前後とも5本。裏に1列の指下板（第4趾で 10〜18 枚）があり、指先が広がる | zse.pensoft.net/article/186960（Gemini の調べ。未確認） |
 * | 目 | まぶたが無く、瞳は縦長。大きい | 同上・The Reptile Database |
 * | 体 | 頭も胴も平たい。背に小さないぼ。灰褐色に暗い横帯、腹は白っぽい | 同上 |
 * 推定：頭胴と尾の比（ほぼ同じ）、頭幅、あしの長さ、帯の数。
 */
const YAMORI = [
  [-0.5, 0.02, 0.002, 0.002, 0.002], [-0.42, 0.022, 0.01, 0.009, 0.012], [-0.29, 0.026, 0.017, 0.015, 0.021], [-0.14, 0.031, 0.022, 0.019, 0.027],
  [-0.05, 0.035, 0.022, 0.02, 0.03], [0.02, 0.04, 0.026, 0.022, 0.045], [0.12, 0.044, 0.03, 0.026, 0.062], [0.215, 0.044, 0.028, 0.025, 0.056],
  [0.28, 0.045, 0.025, 0.022, 0.039], [0.345, 0.049, 0.031, 0.025, 0.059, 0.9], [0.41, 0.049, 0.031, 0.023, 0.058, 0.85], [0.462, 0.045, 0.021, 0.018, 0.037, 0.9], [0.5, 0.043, 0.007, 0.008, 0.012],
];

function yamori(c, helpers) {
  const base = 0x8e8474;
  const dark = 0x4a4238;
  const pale = 0xb6ac98;
  return lizard(helpers, {
    rows: YAMORI,
    skin: ({ x, z, deg, h }) => {
      if (deg > 112) return mix(0xd8d0bc, pale, h * 0.6);
      // 背と尾の暗い横帯（ふぞろいな「く」の字）
      const band = Math.sin((x + 0.55 * Math.abs(z) + 0.012 * noise(x, z)) * 52);
      if (x < 0.27 && band > 0.72) return mix(dark, base, h * 0.4);
      const n = noise(x * 1.4, z * 1.4) + (h - 0.5) * 0.6;
      return n > 0.75 ? dark : n < -0.7 ? pale : mix(base, h > 0.5 ? pale : dark, Math.abs(h - 0.5) * 0.45);
    },
    mouth: 0x3a3028,
    mouthLine: [[0.499, 95], [0.475, 99], [0.44, 101], [0.41, 102], [0.38, 103]],
    eye: { x: 0.415, deg: 46, r: 0.0165, lid: 0x70675a, iris: 0xa89458, iris2: 0x8a7844, slit: true },
    limb: (j, i) => ((j + i) % 4 === 0 ? dark : (j * 2 + i) % 7 === 0 ? pale : base),
    legs: [
      { root: [0.215, 98, 0.012], pts: [[0.195, 0.036, 0.108], [0.262, 0.008, 0.135]], radii: [0.018, 0.012, 0.009], toes: { n: 5, len: 0.043, spread: 190, dir: [1, 0.55], r: 0.0042, hex: 0xa89e8a, pad: 0.0095 } },
      { root: [0.03, 98, 0.012], pts: [[0.07, 0.04, 0.118], [-0.012, 0.008, 0.138]], radii: [0.021, 0.014, 0.01], toes: { n: 5, len: 0.048, spread: 200, dir: [0.35, 0.95], r: 0.0045, hex: 0xa89e8a, pad: 0.0105 } },
    ],
    extra: (parts, sk) => {
      const list = [];
      for (const s of [1, -1]) for (let i = 0; i < 40; i++) {
        const r = [hash3(i, 3, 1), hash3(i, 7, 5), hash3(i, 2, 9)];
        const { p, n } = sk.at(-0.02 + r[0] * 0.45, 8 + r[1] * 75, s, -0.0007);
        list.push({ p, n, len: 0.0032, w: 0.0032, h: 0.0026, hex: r[2] > 0.5 ? pale : dark });
      }
      parts.push(spikes(list));
    },
  });
}

/**
 * ヒョウモントカゲモドキ Eublepharis macularius
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | まぶた・指 | 上下に動くまぶたがある。指下板は無い（壁を登れない） | Wikipedia「Common leopard gecko」 |
 * | 大きさ | 雄の成体は全長 20〜28 cm | 同上 |
 * | 尾 | 脂肪をたくわえて太い。全長の約 1/3〜1/2 | Animal Diversity Web（Gemini の調べ。未確認） |
 * | 色 | 黄色に黒い斑点、腹は白、背にいぼ。あしを立てて歩く | 同上 |
 * 推定：頭幅、胴の太さ、あしの長さ、尾の模様（成体の野生型は個体差が大きい）。
 */
const LEOPA = [
  [-0.5, 0.042, 0.005, 0.005, 0.005], [-0.45, 0.046, 0.022, 0.019, 0.022], [-0.35, 0.052, 0.04, 0.034, 0.045], [-0.23, 0.056, 0.043, 0.038, 0.052], [-0.145, 0.059, 0.034, 0.03, 0.037],
  [-0.095, 0.064, 0.027, 0.026, 0.027], [-0.02, 0.074, 0.037, 0.034, 0.048], [0.08, 0.083, 0.048, 0.042, 0.068], [0.18, 0.085, 0.045, 0.039, 0.061],
  [0.255, 0.09, 0.037, 0.033, 0.042], [0.32, 0.101, 0.047, 0.042, 0.07, 0.9], [0.39, 0.104, 0.049, 0.04, 0.072, 0.85], [0.455, 0.098, 0.034, 0.03, 0.048, 0.9], [0.5, 0.094, 0.012, 0.014, 0.022],
];

function leopa(c, helpers) {
  const yellow = 0xe8b838;
  const black = 0x2a2018;
  const white = 0xece6da;
  const spot = (x, z, k = 1) => noise(x * 1.55 * k + 0.3, z * 1.55 * k) > 0.42;
  return lizard(helpers, {
    rows: LEOPA,
    skin: ({ x, z, deg, h }) => {
      if (deg > 116) return mix(white, 0xd8cfc0, h);
      if (deg > 100) return mix(white, yellow, 0.35);
      if (x < -0.1) { // 尾：白と黒の太い帯に、黒い点
        // 尾：白っぽい地（うす紫がかる）に黒い点と、ぼんやりした帯
        if (spot(x, z, 1.5)) return mix(black, 0x4a3828, h * 0.5);
        const band = Math.sin((x + 0.01 * noise(x, z)) * 46 + 1.2);
        return band > 0.65 ? mix(0x9a8a88, black, h * 0.35) : mix(white, 0xcfc4c8, h);
      }
      if (spot(x, z)) return mix(black, 0x503820, h * 0.5);
      return mix(yellow, h > 0.6 ? 0xf4d060 : 0xd89a28, Math.abs(h - 0.5) * 1.2);
    },
    mouth: 0x6a4428,
    mouthLine: [[0.499, 98], [0.475, 103], [0.44, 105], [0.405, 106], [0.365, 105], [0.34, 100]],
    eye: { x: 0.412, deg: 48, r: 0.019, lid: 0xf0d890, iris: 0x8a8880, iris2: 0x6e6c66, slit: true },
    limb: (j, i) => ((j * 5 + i * 3) % 7 < 2 && j > 1 ? black : j > 9 ? white : mix(yellow, white, j / 16)),
    legs: [
      { root: [0.19, 106, 0.015], pts: [[0.165, 0.062, 0.112], [0.228, 0.008, 0.132]], radii: [0.022, 0.014, 0.01], toes: { n: 5, len: 0.04, spread: 160, dir: [1, 0.45], r: 0.0042, hex: 0xe8dcc8, claw: 0xc8b8a0 } },
      { root: [0.005, 106, 0.015], pts: [[0.052, 0.066, 0.128], [-0.028, 0.008, 0.145]], radii: [0.028, 0.017, 0.011], toes: { n: 5, len: 0.048, spread: 170, dir: [0.4, 0.9], r: 0.0045, hex: 0xe8dcc8, claw: 0xc8b8a0 } },
    ],
    extra: (parts, sk) => {
      const list = []; // 皮膚の粒（いぼ）
      for (const s of [1, -1]) for (let i = 0; i < 70; i++) {
        const r = [hash3(i, 3, 1), hash3(i, 7, 5), hash3(i, 2, 9)];
        const x = -0.4 + r[0] * 0.82;
        const { p, n } = sk.at(x, 6 + r[1] * 85, s, -0.0008);
        list.push({ p, n, len: 0.004, w: 0.004, h: 0.0032, hex: x > -0.1 ? (spot(x, p.z) ? 0x503820 : 0xf6dc80) : white });
      }
      parts.push(spikes(list));
    },
  });
}

/**
 * フトアゴヒゲトカゲ Pogona vitticeps
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 頭胴長 | 雄の平均 207 mm・雌 185 mm | PLOS ONE 10.1371/journal.pone.0234736 |
 * | 尾 | 全長は約 60 cm までで、尾がその半分より長い | Wikipedia「Central bearded dragon」 |
 * | とげ | のど（あごひげ）・頭の後ろ・体側にとげ状のうろこ | The Reptile Database（Gemini の調べ。未確認） |
 * | 体 | 平たく幅広い胴、三角の頭、丸い瞳。指は前後とも5本 | 同上 |
 * | 頭 | 後ろが張った三角形。目の上が張り出し、あごの後ろに大きな鼓膜が見える | 一般的な記載（未確認） |
 * 胴と頭の丸みは、ユーザーの指示でふっくらさせた（2026-12-21）。
 * 基本の姿勢は、前あしで胸を起こして首を上げ、頭を背より高くする（ユーザーの指示。角度の数値の記載は見つからない）。
 * 推定：頭幅、胴の幅、あしの長さ、とげの数と大きさ、色（黄褐色の個体）。
 */
const POGONA = [
  [-0.5, 0.012, 0.002, 0.002, 0.002], [-0.4, 0.019, 0.014, 0.014, 0.015], [-0.26, 0.033, 0.028, 0.026, 0.03], [-0.12, 0.054, 0.043, 0.039, 0.047], [-0.03, 0.069, 0.053, 0.049, 0.07],
  [0.04, 0.08, 0.063, 0.058, 0.101], [0.12, 0.095, 0.071, 0.064, 0.122], [0.2, 0.122, 0.068, 0.062, 0.112], [0.265, 0.16, 0.054, 0.058, 0.086],
  // 胸を起こして首を持ち上げ、頭は背より高く水平に保つ → 後頭部（いちばん幅が広い）→ 丸みのある吻へすぼむ
  [0.295, 0.188, 0.048, 0.052, 0.084], [0.325, 0.213, 0.062, 0.064, 0.106, 0.95], [0.35, 0.225, 0.067, 0.066, 0.109, 0.95], [0.38, 0.229, 0.067, 0.061, 0.098, 0.95],
  [0.41, 0.228, 0.062, 0.053, 0.082, 0.95], [0.44, 0.224, 0.053, 0.045, 0.067], [0.47, 0.219, 0.042, 0.038, 0.052], [0.49, 0.215, 0.031, 0.028, 0.037], [0.5, 0.213, 0.017, 0.016, 0.019],
];

const bell = (v, r) => Math.max(0, 1 - (v / r) ** 2);

function pogona(c, helpers) {
  const tan = 0xc09a62;
  const brown = 0x7a5a38;
  const pale = 0xe2cc98;
  return lizard(helpers, {
    rows: POGONA,
    // 目の上の張り出し（眉）。頭の背は丸く
    shape: (q, x, deg) => {
      const a = Math.abs(deg);
      const k = bell(x - 0.405, 0.055) * bell(a - 40, 24);
      q[1] += 0.007 * k;
      q[2] *= 1 + 0.08 * k;
      return q;
    },
    skin: ({ x, z, deg, h }) => {
      if (deg > 140 && x > 0.3) return mix(0xc4a870, pale, h * 0.6); // のど（あごひげの袋）
      if (deg > 112) return mix(pale, 0xd8c8a0, h);
      // 目から耳へ伸びる暗い帯
      if (x > 0.3 && x < 0.405 && Math.abs(deg - 68) < 12) return mix(brown, tan, h * 0.45);
      // 背の2列の淡い斑と、そのあいだの暗い地
      const a = Math.abs(deg - 36) / 15;
      const b = Math.sin((x + 0.01 * noise(x, z)) * 56);
      if (x < 0.28 && a < 1 && b > 0.25) return mix(pale, tan, h * 0.5);
      if (x < 0.28 && a < 1.7 && b > -0.25) return mix(brown, tan, h * 0.4);
      if (x < -0.06 && Math.sin(x * 48) > 0.5) return mix(brown, tan, h * 0.5);
      return mix(tan, h > 0.5 ? pale : brown, Math.abs(h - 0.5) * (x > 0.27 ? 0.5 : 0.9));
    },
    mouth: 0x6a4c30,
    mouthW: 0.0026,
    mouthLine: [[0.499, 98], [0.475, 101], [0.445, 103], [0.41, 105], [0.38, 104], [0.355, 98]],
    nostril: [0.48, 60],
    eye: { x: 0.408, deg: 63, r: 0.0145, dome: 0.5, lid: 0x6e5030, iris: 0xb07a2a, iris2: 0x94621e, slit: false },
    limb: (j, i) => ((j + i) % 5 === 0 ? brown : (j * 2 + i) % 7 === 0 ? pale : tan),
    legs: [
      { root: [0.2, 108, 0.022], pts: [[0.19, 0.08, 0.146], [0.245, 0.01, 0.152]], radii: [0.035, 0.024, 0.015], toes: { n: 5, len: 0.046, spread: 150, dir: [1, 0.45], r: 0.0055, hex: tan, claw: 0x5a4a38 } },
      { root: [0.025, 106, 0.022], pts: [[0.08, 0.056, 0.15], [-0.015, 0.01, 0.172]], radii: [0.043, 0.028, 0.016], toes: { n: 5, len: 0.062, spread: 140, dir: [0.55, 0.8], r: 0.006, hex: tan, claw: 0x5a4a38 } },
    ],
    extra: (parts, sk) => {
      const list = [];
      const put = (x, deg, s, len, h, hex, lean = -0.4) => { const { p, n } = sk.at(x, deg, s, -0.0015); list.push({ p, n, len, w: len * 0.7, h, hex, lean }); };
      for (const s of [1, -1]) {
        // 鼓膜（耳の穴）
        const ear = sk.at(0.34, 76, s, -0.0004);
        parts.push(eyeRings(ear.p, ear.n, [[0.0165, 0, 0xa4824e], [0.0128, 0.0016, 0x5a4028], [0.008, 0.0018, 0x46301e]], { k: 10, stretch: 0.8 }));
        for (let i = 0; i < 16; i++) put(0.255 - i * 0.017, 90, s, 0.0075, 0.016 - i * 0.0002, pale); // 体側のとげの列
        for (let i = 0; i < 6; i++) put(0.3 + i * 0.017, 128 + i * 2, s, 0.0055, 0.017 - i * 0.0022, mix(brown, pale, 0.65), -1.2); // あごの後ろ〜下のとげ
        for (let i = 0; i < 4; i++) put(0.303 + i * 0.006, 82 + i * 13, s, 0.007, 0.022, pale, -1); // あごの角の房
        for (let i = 0; i < 5; i++) put(0.308 + i * 0.004, 26 + i * 12, s, 0.0065, 0.017, pale, -0.9); // 後頭部のとげの冠
        for (let i = 0; i < 5; i++) put(0.378 + i * 0.014, 36, s, 0.0065, 0.0055, mix(pale, tan, 0.5), -0.6); // 眉のうろこ
        for (let i = 0; i < 46; i++) { const r = [hash3(i, 3, 1), hash3(i, 7, 5), hash3(i, 2, 9)]; put(-0.1 + r[0] * 0.4, 6 + r[1] * 74, s, 0.005, 0.0055, r[2] > 0.5 ? pale : brown); }
      }
      parts.push(spikes(list));
    },
  });
}

const BY_ID = { yamori, leopa, futoago: pogona };
export const lizardKind = (c, helpers) => (c.kind === 'lizard' ? BY_ID[c.id](c, helpers) : null);
