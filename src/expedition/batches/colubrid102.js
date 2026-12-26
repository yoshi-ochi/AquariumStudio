import { bends, blot, boxy, hash3, headBand, headRings, mix, smooth, snake, wave } from './kit102.js';

/**
 * ナミヘビのなかま：コーンスネーク4品種・セイブシシバナヘビ3品種・カリフォルニアキングヘビ・プエブランミルクスネーク（参照なし型）。
 * 数値と出典は docs/model/batches/102.md。斑のヘビは面の上に斑を重ね、輪のヘビは輪の境に面の辺を置く。
 */
const mirror = (fn) => [1, -1].flatMap(fn);
const RED_EYE = { rim: 0xf4c8a8, iris: 0xe8584a, iris2: 0xd83c34, pupil: 0x981018 };

// ---------- コーンスネーク ----------
const CORN = {
  L: 40,
  w: [[0, 9.6], [0.2, 11], [0.4, 12.4], [0.56, 11.4], [0.74, 8.6], [0.9, 6.4], [1, 3.8]],
  top: [[0, 8.8], [0.3, 9.6], [0.52, 9.2], [0.72, 7.2], [0.9, 4.6], [1, 1.8]],
  bot: [[0, -8.2], [0.4, -7], [0.7, -5.6], [0.92, -4.2], [1, -3]],
  lip: [[0, -2.4], [0.5, -2.2], [1, -1.4]],
  brow: [[0, 0.64], [0.4, 0.66], [0.62, 0.82], [0.85, 0.78], [1, 0.7]],
  crown: [[0, 0.72], [0.55, 0.84], [1, 0.75]],
};
const CORN_GIRTH = [[-0.5, 0.9], [-0.47, 3], [-0.42, 5.6], [-0.35, 8.6], [-0.26, 11.8], [-0.1, 14.2], [0.1, 14.6], [0.26, 13], [0.38, 10.8], [0.46, 9.8]];
const CORN_DEGS = [0, 25, 50, 74, 98, 120, 142, 180];

function corn(yaw, p, eye) {
  const N = 54;
  const color = (u, deg, r, q, h) => {
    if (h > 0.02) return deg > (h > 0.3 ? 88 : 112) ? mix(p.belly, p.ground, 0.12 * r) : mix(p.ground, p.ground2, 0.7 * r);
    if (deg > 120) return Math.floor((u + 0.5) * N * 1.07 + (deg > 142 ? 1 : 0)) % 2 ? p.belly : mix(p.check, p.belly, 0.1 * r); // 腹の市松
    if (deg > 98) return mix(p.low, p.ground, 0.35 + 0.3 * r);
    return mix(p.ground, p.ground2, 0.2 + 0.6 * r);
  };
  const marks = (k) => {
    const parts = [];
    for (let i = 0; i < 35; i++) {
      const u = 0.431 - i * 0.0262 + 0.003 * (hash3(i, 1, 1) - 0.5);
      const z = 0.4 + 0.6 * k.wide(u);
      const o = { u, half: boxy(2.8), rows: 6, wob: 0.05, seed: i };
      const [ru, d] = [0.0084 * z * (0.92 + 0.16 * hash3(i, 2, 1)), 47 + 5 * hash3(i, 3, 1)];
      parts.push(blot(k, { ...o, d0: -d - 7, d1: d + 7, ru: ru + 0.0019, hex: p.rim, lift: 0.0007 }), blot(k, { ...o, d0: -d, d1: d, ru, hex: (j) => mix(p.blotch, p.blotch2, j === 2 || j === 3 ? 0.7 : 0.15), lift: 0.0011 }));
      if (i > 31) continue;
      for (const q of [1, -1]) { // 脇の小さな斑は、背の斑の間に並ぶ
        const v = { u: u - 0.0131, side: q, rows: 4, seed: i * 3 + q, wob: 0.08 };
        parts.push(blot(k, { ...v, d0: 68, d1: 104, ru: 0.0055 * z, hex: p.rim, lift: 0.0007 }), blot(k, { ...v, d0: 74, d1: 98, ru: 0.0036 * z, hex: p.blotch, lift: 0.0011 }));
      }
    }
    for (const q of [1, -1]) {
      // 頭の槍形：目の間でまとまり、2本に分かれて首へ続く
      const spear = [[0.74, 0, 12], [0.62, 0, 34], [0.5, 0, 40], [0.36, 8, 42], [0.18, 17, 44], [-0.05, 19, 44], [-0.28, 14, 42], [-0.46, 0, 34]];
      parts.push(headBand(k, spear.map(([h, a, b], i) => [h + (i ? 0 : 0.05), Math.max(0, a - 7), b + 8]), p.rim, 0.0005, q), headBand(k, spear, p.blotch, 0.0009, q));
      // 目の後ろから口の角へ下がる帯
      const bar = [[0.66, 54, 74], [0.5, 60, 80], [0.36, 72, 92], [0.2, 86, 100], [0.1, 96, 101]];
      parts.push(headBand(k, bar.map(([h, a, b]) => [h, a - 6, b + 6]), p.rim, 0.0005, q), headBand(k, bar, p.blotch, 0.0009, q));
      for (const h of [0.88, 0.76, 0.52]) parts.push(blot(k, { u: k.hs(h), d0: 90, d1: 101, ru: 0.0008, rows: 2, half: () => 1, hex: p.seam, side: q, lift: 0.0005 }));
    }
    return parts;
  };
  return snake({
    girth: CORN_GIRTH, head: CORN, sec: { top: 1.02, bot: 0.84, w: 0.98, pb: 0.6 }, yaw, degs: CORN_DEGS, rings: N, color, marks,
    face: { eye: { h: 0.64, deg: 60, r: 0.0027, ...eye }, nostril: { h: 0.92, deg: 58, r: 0.0009 }, mouth: { w: 0.0007 }, tongue: { r: 0.0009, len: 0.016, tip: 0.012, hex: p.tongue }, hex: { nose: p.ground2, hole: p.hole, lip: p.gape } },
  });
}
const cornNormal = (c) => corn(wave(62, 2.1, 20), { ground: mix(c.colors.body, 0xd8904c, 0.6), ground2: c.colors.body, low: 0xd8b48a, blotch: mix(c.colors.fin, 0xc0381e, 0.5), blotch2: 0xc8522c, rim: 0x1c1210, belly: c.colors.belly, check: 0x1e1a1a, seam: 0x1c1210, hole: 0x1c1210, gape: 0x3a2018, tongue: 0x8a1c18 }, { rim: 0x2a1610, iris: 0xc0562a, iris2: 0xa84420, pupil: 0x0a0808 });
const cornAmel = (c) => corn(bends([[0.5, 0], [0.42, -4], [0.3, -64], [0.18, 10], [0.06, 88], [-0.08, 20], [-0.2, -70], [-0.34, -118], [-0.5, -140]]), { ground: c.colors.body, ground2: 0xf8a452, low: 0xfad0a0, blotch: c.colors.fin, blotch2: 0xe84a2c, rim: 0xfff6e8, belly: 0xfdf8f0, check: 0xf08a54, seam: 0xf0a070, hole: 0xc05030, gape: 0xd87850, tongue: 0xe86a60 }, RED_EYE);
const cornSnow = (c) => corn(bends([[0.5, 4], [0.41, 0], [0.28, 70], [0.12, 30], [-0.02, -50], [-0.16, 20], [-0.3, 96], [-0.42, 60], [-0.5, 10]]), { ground: c.colors.body, ground2: 0xfdf2ec, low: 0xf8eeb8, blotch: mix(c.colors.fin, 0xeca294, 0.7), blotch2: 0xf2bfb0, rim: 0xfcf4d0, belly: 0xfefbf6, check: 0xf6dcd4, seam: 0xecc8bc, hole: 0xd89a90, gape: 0xe0b0a4, tongue: 0xf09a94 }, { ...RED_EYE, rim: 0xf4d4cc, iris: 0xf0808a, iris2: 0xe86a74, pupil: 0xb82434 });
const cornAnery = (c) => corn(wave(84, 1.65, 180, { turn: 40 }), { ground: c.colors.body, ground2: 0xaca69e, low: 0xc4bfae, blotch: c.colors.fin, blotch2: 0x564e4a, rim: 0x121010, belly: c.colors.belly, check: 0x242222, seam: 0x1a1818, hole: 0x141212, gape: 0x2a2624, tongue: 0x2a2426 }, { rim: 0x1c1a1a, iris: 0x8a8680, iris2: 0x6e6a66, pupil: 0x080808 });

// ---------- セイブシシバナヘビ ----------
const HOG = {
  L: 50,
  w: [[0, 19], [0.2, 19.5], [0.42, 18.4], [0.6, 15.2], [0.76, 11.6], [0.9, 8.6], [1, 5.4]],
  top: [[0, 15.5], [0.25, 15.4], [0.48, 14.6], [0.64, 12.4], [0.78, 10], [0.88, 10.2], [1, 12.6]], // 鼻先の板が上へ反る
  bot: [[0, -13.4], [0.3, -12], [0.6, -10], [0.8, -7.2], [0.92, -2.8], [1, 5.2]],
  lip: [[0, -3.4], [0.6, -3], [0.84, -2.2], [0.93, 1], [1, 7.4]],
  brow: [[0, 0.62], [0.4, 0.66], [0.62, 0.84], [0.85, 0.74], [1, 0.66]],
  crown: [[0, 0.72], [0.55, 0.86], [1, 0.8]],
};
const HOG_GIRTH = [[-0.5, 1.3], [-0.48, 4.4], [-0.44, 8.6], [-0.38, 13], [-0.33, 17], [-0.22, 24], [-0.05, 27.5], [0.12, 27], [0.27, 23.5], [0.38, 20], [0.45, 18.6]];
const HOG_DEGS = [0, 21, 42, 64, 86, 104, 122, 150, 180];

function hognose(yaw, p, eye, { plain = false } = {}) {
  const color = (u, deg, r, q, h) => {
    if (h > 0.02) return deg > (h > 0.9 ? 999 : h > 0.3 ? 88 : 122) ? mix(p.lip, p.ground, 0.25 * r) : mix(p.ground, p.ground2, 0.6 * r);
    if (deg > 122) return p.patch != null && u > -0.36 && hash3(Math.floor(u * 42), deg, 3) > 0.62 ? p.patch : mix(p.belly, p.belly2, r);
    if (deg > 104) return mix(p.low, p.ground, 0.4 * r);
    return mix(p.ground, p.ground2, (deg < 42 ? 0.3 : 0.1) + 0.6 * r);
  };
  const marks = (k) => {
    const parts = [];
    if (!plain) for (let i = 0; i < 38; i++) {
      const u = 0.408 - i * 0.0236 + 0.003 * (hash3(i, 1, 1) - 0.5);
      const z = 0.45 + 0.55 * k.wide(u);
      const o = { wob: 0.08, seed: i };
      parts.push(blot(k, { ...o, u, d0: -29, d1: 29, ru: 0.0078 * z, half: boxy(2.5), hex: (j) => mix(p.blotch, p.edge, j === 0 || j === 5 ? 0.45 : 0.05 + 0.25 * hash3(i, j, 2)) }));
      if (i < 34) for (const q of [1, -1]) {
        parts.push(blot(k, { ...o, u: u - 0.0118, d0: 40, d1: 70, ru: 0.0068 * z, rows: 4, half: boxy(2.3), hex: mix(p.blotch, p.edge, 0.15), side: q }));
        if (i < 31) parts.push(blot(k, { ...o, u, d0: 80, d1: 101, ru: 0.0048 * z, rows: 3, hex: mix(p.blotch, p.ground, 0.4), side: q }));
      }
    }
    for (const q of [1, -1]) {
      parts.push(headBand(k, [[0.82, 0, 34], [0.76, 0, 48], [0.7, 0, 50], [0.65, 0, 44]], p.mark, 0.0008, q)); // 目の間の帯
      parts.push(headBand(k, [[0.68, 58, 78], [0.54, 62, 84], [0.38, 72, 96], [0.22, 84, 106], [0.12, 97, 108]], p.mark, 0.0008, q)); // 目から口の角へ
      parts.push(headBand(k, [[0.44, 24, 34], [0.3, 20, 50], [0.08, 24, 62], [-0.2, 28, 68], [-0.5, 32, 66], [-0.74, 42, 54]], p.mark, 0.0008, q)); // 首の左右の長い斑
      parts.push(headBand(k, [[0.58, 0, 7], [0.4, 0, 12], [0.15, 0, 11], [-0.12, 0, 8], [-0.3, 0, 2]], p.mark, 0.0008, q)); // 首の中央の筋
    }
    return parts;
  };
  return snake({
    girth: HOG_GIRTH, head: HOG, sec: { top: 0.9, bot: 0.78, w: 1.1, pb: 0.72 }, yaw, degs: HOG_DEGS, rings: plain ? 48 : 42, color, marks,
    face: { eye: { h: 0.68, deg: 60, r: 0.0041, ...eye }, nostril: { h: 0.9, deg: 66, r: 0.0013 }, mouth: { w: 0.0009, line: [[0.93, 165], [0.925, 145], [0.905, 120], [0.85, 105], [0.7, 102], [0.52, 102], [0.34, 100]] }, tongue: { r: 0.0012, len: 0.024, tip: 0.013, hex: p.tongue, from: [0.915, 168] }, hex: { nose: p.ground2, hole: p.hole, lip: p.gape } },
  });
}
const hog = (c) => hognose(wave(70, 1.35, 180), { ground: c.colors.body, ground2: 0xc8ae84, low: 0xd0ba92, blotch: c.colors.fin, edge: 0x3e2a1a, mark: 0x4a3220, belly: c.colors.belly, belly2: 0x1c1a18, patch: 0xd8c8a0, lip: 0xe2d4b4, hole: 0x1a120c, gape: 0x3a2a1e, tongue: 0x2a1a18 }, { rim: 0x3a2818, iris: 0x8a6438, iris2: 0x6e4c2a, pupil: 0x080606 });
const hogAlbino = (c) => hognose(bends([[0.5, 0], [0.42, 2], [0.28, -60], [0.1, 24], [-0.06, 104], [-0.22, 46], [-0.36, -34], [-0.5, -60]]), { ground: c.colors.body, ground2: 0xf8d4ac, low: 0xf8dcc0, blotch: c.colors.fin, edge: 0xc85c30, mark: 0xd8683a, belly: 0xfaf0e8, belly2: 0xf0d8cc, patch: 0xf4bca0, lip: 0xfcf0e4, hole: 0xb05a40, gape: 0xc87c5c, tongue: 0xe87a70 }, RED_EYE);
const hogConda = (c) => hognose(bends([[0.5, 0], [0.42, -4], [0.26, -66], [0.08, 8], [-0.08, 72], [-0.24, 40], [-0.38, -30], [-0.5, -80]]), { ground: c.colors.body, ground2: 0x98794f, low: 0xb89c70, mark: c.colors.fin, belly: c.colors.belly, belly2: 0x100e0e, lip: 0xd8c8a4, hole: 0x1a120c, gape: 0x32241a, tongue: 0x2a1a18 }, { rim: 0x3a2818, iris: 0x7a5830, iris2: 0x604424, pupil: 0x080606 }, { plain: true });

// ---------- 輪のヘビ ----------
const KING = {
  L: 40,
  w: [[0, 11.6], [0.25, 12.2], [0.45, 12.4], [0.62, 11], [0.8, 8.6], [0.92, 6.6], [1, 4]],
  top: [[0, 10.4], [0.35, 10.2], [0.6, 8.8], [0.82, 6.4], [0.94, 4], [1, 1.8]],
  bot: [[0, -9.2], [0.4, -8], [0.75, -6], [0.93, -4.6], [1, -3.2]],
  lip: [[0, -2.6], [0.6, -2.2], [1, -1.5]],
  brow: [[0, 0.64], [0.45, 0.68], [0.65, 0.8], [1, 0.72]],
  crown: [[0, 0.72], [0.6, 0.82], [1, 0.75]],
};
const KING_GIRTH = [[-0.5, 1], [-0.48, 3.4], [-0.43, 7], [-0.37, 10.4], [-0.27, 13.8], [-0.08, 15.6], [0.12, 15.4], [0.28, 13.8], [0.4, 12.2], [0.46, 11.6]];
const RING_DEGS = [0, 26, 52, 78, 104, 130, 155, 180];

/** 輪の表：first から後ろへ、pattern（[色の名前, 長さ, 腹での広がり]）を n 回くり返す。返り値は輪の位置と、位置→色の名前 */
function banded(first, pattern, n, seed) {
  const period = (first + 0.488) / n;
  const total = pattern.reduce((a, b) => a + b[1], 0);
  const cuts = [];
  let u = first;
  for (let i = 0; i < n; i++) for (const [name, len, grow] of pattern) {
    const w = (len / total) * period * (1 + 0.16 * (hash3(i, len * 9, seed) - 0.5));
    cuts.push({ u, name, grow });
    u -= w;
  }
  const at = (x) => { let hit = cuts[0].name; for (const c of cuts) if (x < c.u) hit = c.name; return hit; };
  // 腹へ向かって広がる輪（grow）は、前のふちを前へ、後ろのふちを後ろへずらす
  const rings = cuts.slice(1).map((c, i) => {
    const g = (c.grow - cuts[i].grow) * period;
    return { u: c.u, warp: (d, q) => g * smooth(60, 180, d) + 0.0022 * (hash3(d, d % 180 ? q : 0, i + seed) - 0.5) };
  }).filter((r) => r.u > -0.482);
  return { at, rings: (k) => [-0.5, -0.488, ...rings.reverse(), ...headRings(k)] };
}

function king(c) {
  const [black, white] = [mix(c.colors.body, 0x181212, 0.35), c.colors.fin];
  const B = banded(0.462, [['b', 0.6, 0], ['w', 0.4, 0.09]], 35, 3);
  const color = (u, deg, r, q, h) => {
    if (h > 0) return h < 0.2 ? white : deg > 100 ? mix(white, 0xd8ccb0, 0.5 * r) : mix(black, 0x4a3830, 0.35 * r);
    return B.at(u) === 'w' ? mix(white, c.colors.belly, r) : mix(black, 0x3c2c26, 0.5 * r);
  };
  const marks = (k) => mirror((q) => [
    ...[[0.84, 87, 101, 0.0017], [0.5, 76, 97, 0.0024], [0.34, 66, 98, 0.0024]].map(([h, d0, d1, ru]) => blot(k, { u: k.hs(h), d0, d1, ru, rows: 4, half: boxy(2.6), hex: white, side: q, lift: 0.0006 })), // 上くちびるの白い斑
  ]);
  return snake({ girth: KING_GIRTH, head: KING, yaw: bends([[0.5, 0], [0.42, 0], [0.31, 58], [0.16, -8], [0.02, -92], [-0.12, -40], [-0.24, 50], [-0.37, 84], [-0.5, 40]]), sec: { top: 0.98, bot: 0.88, w: 1, pb: 0.75 }, degs: RING_DEGS, rings: B.rings, color, marks,
    face: { eye: { h: 0.65, deg: 60, r: 0.0026, rim: 0x1a1412, iris: 0x7a4a30, iris2: 0x54301f, pupil: 0x060505 }, nostril: { h: 0.92, deg: 62, r: 0.0009 }, mouth: { w: 0.0007 }, tongue: { r: 0.0009, len: 0.015, tip: 0.011, hex: 0x3a1a1a }, hex: { nose: black, hole: 0x050404, lip: 0x1a1210 } } });
}

function milk(c) {
  const [red, white, black] = [c.colors.body, c.colors.belly, c.colors.fin];
  const B = banded(0.462, [['b', 0.17, -0.015], ['r', 0.35, 0.01], ['b', 0.17, -0.015], ['w', 0.31, 0.02]], 18, 7);
  const color = (u, deg, r, q, h) => {
    if (h > 0) return h < 0.24 ? white : mix(black, 0x343036, 0.4 * r);
    const n = B.at(u);
    if (n === 'w') return mix(white, 0xe8e0cc, 0.6 * r);
    if (n === 'b') return mix(black, 0x2c282e, 0.6 * r);
    return deg < 52 && r > 0.8 ? mix(red, black, 0.55) : mix(red, 0xb82418, 0.6 * r); // 赤い輪の背は、うろこの先が黒い
  };
  return snake({ girth: KING_GIRTH.map(([s, r]) => [s, r * 0.95]), head: { ...KING, L: 38, w: KING.w.map(([h, v]) => [h, v * 0.94]), top: KING.top.map(([h, v]) => [h, v * 0.95]) }, yaw: wave(76, 1.9, 200, { turn: -50 }), sec: { top: 0.98, bot: 0.9, w: 0.98, pb: 0.8 }, degs: RING_DEGS, rings: B.rings, color,
    face: { eye: { h: 0.64, deg: 60, r: 0.0026, rim: 0x3a363c, iris: 0x6a3a2c, iris2: 0x4a2820, pupil: 0x050505 }, nostril: { h: 0.92, deg: 60, r: 0.0009 }, mouth: { w: 0.0007 }, tongue: { r: 0.0009, len: 0.015, tip: 0.011, hex: 0x8a2420 }, hex: { nose: black, hole: 0x000000, lip: 0x4a444c } } });
}

export default {
  cornsnake: cornNormal, cornsnake_amel: cornAmel, cornsnake_snow: cornSnow, cornsnake_anery: cornAnery,
  seibushishibana: hog, seibushishibana_albino: hogAlbino, seibushishibana_conda: hogConda, calking: king, milksnake: milk,
};
