import { body, lump, mix, spine, at as place } from './creatureKit.js';
import { finish, hash3, hull, leg, profile, spikes } from './creatureHerpKit.js';
import { lips, oval, surfOf } from './creatureZone.js';
import { eyeRings } from './creatureCephKit.js';

/**
 * カエル2種（c.kind = 'frog'。作り分けは id）：ベルツノガエル・コバルトヤドクガエル。
 * 参照なし型：写真をなぞらず、記載の数値と文から作る。体長（吻〜総排出口）を1、+X が頭、y = 0 が地面。座った姿。
 */
const XS = [-0.5, -0.485, -0.455, -0.42, -0.375, -0.325, -0.27, -0.215, -0.16, -0.105, -0.05, 0.005, 0.06, 0.11, 0.155, 0.195, 0.235, 0.27, 0.3, 0.33, 0.36, 0.39, 0.42, 0.445, 0.47, 0.487, 0.5];
const HALF = [0, 13, 27, 42, 57, 72, 86, 98, 112, 130, 150, 166, 180];
const noise = (x, z) => Math.sin(x * 19 + 2.1 * Math.sin(z * 23 + 0.6)) * Math.sin(z * 27 + 2 * Math.sin(x * 15) + 0.7) + 0.4 * Math.sin(x * 43 + z * 37 + 1.3);

/** 途中がふくらんだまっすぐの節（もも・すね）。折れ返る後ろあしは1本の管にすると裏返るので、節ごとに作る */
function limb(a, b, [r0, mid, r1], hex) {
  const m = a.map((v, i) => (v + b[i]) / 2);
  return body(spine([a, m, b], [r0, mid, r1], 6), hex, 8);
}

/** 前あし（肩 → ひじ → 手）と、折りたたんだ後ろあし（腰 → ひざ → かかと → 足）。左右とも */
function limbs(solid, sk, o) {
  const parts = [];
  for (const s of [1, -1]) {
    const mirror = ([x, y, z]) => [x, y, s * z];
    const root = ([x, deg, sink]) => sk.at(x, deg, s, -sink).p.toArray();
    const toes = (t) => ({ ...t, dir: [t.dir[0], s * t.dir[1]], seg: 8, steps: 7 });
    const f = o.front;
    parts.push(...leg(solid, [root(f.root), ...f.pts.map(mirror)], f.radii, o.limb, toes(f.toes)));
    const h = o.hind;
    const [knee, ankle, foot] = h.pts.map(mirror);
    parts.push(limb(root(h.root), knee, h.thigh, o.limb), limb(knee, ankle, h.shank, (j, i) => o.limb(j + 3, i)));
    parts.push(...leg(solid, [ankle, foot], h.tarsus, o.limb, toes(h.toes)));
  }
  return parts;
}

function done(parts) {
  finish(parts);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}

/**
 * ベルツノガエル Ceratophrys ornata
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 口 | 非常に大きく、体の半分ほどを占めるといわれる | Wikipedia「Argentine horned frog」 |
 * | 体長 | 雌 16.5 cm・雄 11.5 cm まで | 同上 |
 * | 角 | 上まぶたの先の小さな肉質の突起 | AmphibiaWeb species/5723（Gemini の調べ。ページは開けず未確認） |
 * | 体形 | 球に近いほど幅広く、目は頭の上。後ろあしは短く太い。指は前4・後5 | 同上 |
 * | 色 | 緑に黒くふちどられた赤褐色の斑、腹はクリーム色 | 同上 |
 * 推定：体の幅と高さ（体長比）、あしの各節の長さ、斑の配置。
 */
const HORNED = profile([
  [-0.5, 0.11, 0.035, 0.05, 0.045], [-0.42, 0.135, 0.12, 0.1, 0.17], [-0.27, 0.175, 0.19, 0.145, 0.27], [-0.08, 0.205, 0.215, 0.17, 0.315], [0.11, 0.225, 0.2, 0.185, 0.31, 0.9],
  [0.27, 0.24, 0.18, 0.18, 0.315, 0.85], [0.39, 0.245, 0.135, 0.145, 0.265, 0.82], [0.465, 0.245, 0.085, 0.1, 0.185, 0.85], [0.5, 0.245, 0.03, 0.045, 0.09],
]);
/** 背の斑：[x, 角度, 前後の半径, 角度の半径, 側] */
const SADDLE = [
  [-0.04, 0, 0.19, 34, 0], [-0.31, 0, 0.09, 26, 0], [0.28, 0, 0.08, 16, 0], [0.19, 40, 0.09, 17, 1], [0.19, 40, 0.09, 17, -1],
  [-0.05, 66, 0.11, 18, 1], [-0.1, 70, 0.1, 19, -1], [-0.3, 52, 0.08, 20, 1], [-0.28, 48, 0.08, 20, -1], [0.34, 66, 0.07, 14, 1], [0.34, 66, 0.07, 14, -1],
];

function horned({ solid }) {
  const green = 0x5c9a2e;
  const brown = 0x6a3220;
  const rim = 0x1f1a10;
  const cream = 0xe6dcb0;
  const saddle = (x, z, deg) => {
    const side = z >= 0 ? 1 : -1;
    const wob = 0.22 * noise(x * 1.5, z * 1.5);
    let best = 9;
    for (const [bx, bd, rx, rd, s] of SADDLE) if (!s || s === side) best = Math.min(best, ((x - bx) / rx) ** 2 + ((deg - bd) / rd) ** 2 - wob);
    return best;
  };
  const sk = hull(HORNED, XS, HALF, ({ x, z, deg, h }) => {
    if (deg > 108) return mix(cream, 0xbfae7a, h > 0.8 ? 0.7 : h * 0.2);
    if (deg > 96) return x > 0.05 ? mix(cream, 0xd8b868, 0.5) : mix(cream, green, 0.4); // 上くちびるの淡い帯
    const d = saddle(x, z, deg);
    if (d < 0.75) return mix(brown, 0x8a4426, h);
    if (d < 1.35) return rim;
    return noise(x * 2.4, z * 2.4) > 0.8 ? rim : mix(green, h > 0.5 ? 0x86b83c : 0x44782a, Math.abs(h - 0.5) * 1.2);
  });
  const S = surfOf(HORNED);
  const parts = [sk.geo];
  for (const s of [1, -1]) {
    // 目：頭の上に盛り上がる。まぶたの先が角になる
    const e = sk.at(0.3, 36, s, -0.012);
    parts.push(eyeRings(e.p, e.n, [[0.082, 0, green], [0.066, 0.038, mix(green, 0x3a5a1a, 0.4)], [0.052, 0.058, 0xb08a3a], [0.03, 0.07, 0x140e0a]], { k: 10, glint: 0.01 }));
    const h = sk.at(0.285, 20, s, -0.004);
    parts.push(spikes([{ p: h.p.clone().addScaledVector(h.n, 0.03), n: h.n.clone().add({ x: -0.1, y: 1.4, z: s * 0.35 }).normalize(), len: 0.035, w: 0.028, h: 0.11, hex: 0x4a6a22 }]));
    parts.push(lump(solid, 0.011, rim, place(...sk.at(0.478, 32, s, -0.002).p.toArray()))); // 鼻孔
  }
  parts.push(lips(S, [[0.5, 94], [0.47, 99], [0.4, 103], [0.31, 105], [0.21, 106], [0.12, 107], [0.07, 101]], 0.011, { hex: rim, lift: 0.0025 })); // 体の幅いっぱいの口
  const warts = [];
  for (const s of [1, -1]) for (let i = 0; i < 46; i++) {
    const r = [hash3(i, 3, 1), hash3(i, 7, 5), hash3(i, 2, 9)];
    const x = -0.42 + r[0] * 0.62;
    const { p, n } = sk.at(x, 12 + r[1] * 80, s, -0.003);
    warts.push({ p, n, len: 0.012 + r[2] * 0.008, w: 0.012 + r[2] * 0.008, h: 0.01, hex: saddle(x, p.z, 12 + r[1] * 80) < 1.1 ? 0x7a3a22 : 0x6aa434 });
  }
  parts.push(spikes(warts));
  const skin = (j, i) => ((j + i * 2) % 7 === 0 ? rim : (j + i) % 5 === 0 ? brown : green);
  parts.push(...limbs(solid, sk, {
    limb: skin,
    front: { root: [0.13, 112, 0.05], pts: [[0.13, 0.085, 0.355], [0.27, 0.022, 0.325]], radii: [0.085, 0.052, 0.033], toes: { n: 4, len: 0.11, spread: 100, dir: [1, -0.3], r: 0.02, hex: 0xd0c890 } },
    hind: {
      root: [-0.3, 100, 0.09], pts: [[-0.05, 0.12, 0.36], [-0.35, 0.065, 0.37], [-0.19, 0.022, 0.43]], thigh: [0.085, 0.1, 0.055], shank: [0.055, 0.065, 0.038], tarsus: [0.038, 0.03],
      toes: { n: 5, len: 0.12, spread: 80, dir: [1, 0.4], r: 0.019, hex: 0xc8c088, web: 0xb8a870 },
    },
  }));
  return done(parts);
}

/**
 * コバルトヤドクガエル Dendrobates tinctorius "azureus"
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 型と大きさ | D. tinctorius の色の型。小型の型は体長 3.5 cm、多くは 5 cm 前後。指先は吸盤で、雄が大きい | Wikipedia「Dyeing poison dart frog」 |
 * | 頭幅／体長 | 約 0.23〜0.25 | Hoogmoed 1969（repository.naturalis.nl/pub/317910。Gemini の調べ。本文は未確認） |
 * | 目の直径／体長 | 約 0.10。鼓膜は目の約 1/3 | 同上・AmphibiaWeb species/1646（未確認） |
 * | 姿勢と色 | 腰が盛り上がる猫背。背は空色に黒い斑、あしと腹は濃い青 | 同上 |
 * 推定：胴の太さ、あしの各節の長さ、斑の配置。
 */
const DART = profile([
  [-0.5, 0.125, 0.02, 0.025, 0.02], [-0.41, 0.15, 0.088, 0.065, 0.092], [-0.24, 0.195, 0.158, 0.09, 0.138], [-0.04, 0.245, 0.14, 0.1, 0.148], [0.14, 0.29, 0.096, 0.1, 0.136], // 腰が盛り上がる猫背
  [0.27, 0.318, 0.098, 0.098, 0.13, 0.85], [0.38, 0.328, 0.092, 0.08, 0.122, 0.82], [0.46, 0.322, 0.062, 0.055, 0.084, 0.85], [0.5, 0.318, 0.022, 0.025, 0.04],
]);

function dart({ solid }) {
  const sky = 0x1f7fe0;
  const navy = 0x17246e;
  const black = 0x0b0d18;
  const sk = hull(DART, XS, HALF, ({ x, z, deg, h }) => {
    if (deg < 76 && noise(x * 1.7 + 0.6, z * 2.3) > 0.56 && x > -0.44) return black; // 背と頭の黒い斑
    if (deg > 118) return mix(0x1d46b8, navy, h);
    if (deg > 90) return mix(sky, 0x1d46b8, 0.6 + h * 0.3);
    return mix(sky, h > 0.5 ? 0x3aa0f0 : 0x1a68c8, Math.abs(h - 0.5) * 1.3);
  });
  const S = surfOf(DART);
  const parts = [sk.geo];
  for (const s of [1, -1]) {
    const e = sk.at(0.355, 50, s, -0.012);
    parts.push(eyeRings(e.p, e.n, [[0.056, 0, 0x14307a], [0.05, 0.024, 0x0a0c14], [0.034, 0.038, 0x07070b]], { k: 10, stretch: 1.12, glint: 0.009 }));
    parts.push(oval(S, { u: 0.245, deg: 76, ru: 0.033, rd: 13, rot: 0, hex: 0x14307a, side: s, lift: 0.0025, hole: 0.6 })); // 鼓膜
    parts.push(lump(solid, 0.0065, black, place(...sk.at(0.48, 40, s, -0.001).p.toArray())));
  }
  parts.push(lips(S, [[0.5, 100], [0.46, 103], [0.39, 105], [0.32, 106], [0.25, 108]], 0.006, { hex: black, lift: 0.0018 }));
  parts.push(...limbs(solid, sk, {
    limb: (j, i) => (hash3(j, i, 4) > 0.8 ? black : (j + i) % 4 === 0 ? 0x1d46b8 : navy),
    front: { root: [0.14, 112, 0.035], pts: [[0.08, 0.14, 0.235], [0.27, 0.02, 0.205]], radii: [0.052, 0.033, 0.022], toes: { n: 4, len: 0.095, spread: 120, dir: [1, -0.05], r: 0.012, hex: navy, pad: 0.021 } },
    hind: {
      root: [-0.32, 105, 0.05], pts: [[-0.02, 0.13, 0.27], [-0.38, 0.085, 0.24], [-0.22, 0.022, 0.29]], thigh: [0.055, 0.068, 0.032], shank: [0.032, 0.045, 0.022], tarsus: [0.022, 0.018],
      toes: { n: 5, len: 0.11, spread: 85, dir: [1, 0.4], r: 0.012, hex: navy, pad: 0.019 },
    },
  }));
  return done(parts);
}

const BY_ID = { bellhorn: horned, dartfrog: dart };
export const frogKind = (c, helpers) => (c.kind === 'frog' ? BY_ID[c.id](helpers) : null);
