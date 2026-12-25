import { bends, blot, hash3, headBand, headRings, mix, oval, sheen, smooth, snake, strip, wave } from './kit102.js';

/**
 * ニシキヘビ・ボア・サンビームヘビ（参照なし型）：ミドリニシキヘビ・カーペットニシキヘビ・ブラジルニジボア・ボアコンストリクター・サンビームヘビ。
 * 数値と出典は docs/model/batches/102.md。頭の形・首のくびれ・断面は種ごとの表で変える。
 */
const both = (fn) => [1, -1].flatMap(fn);
const brow = [[0, 0.62], [0.4, 0.62], [0.62, 0.76], [0.85, 0.78], [1, 0.72]];
const crown = [[0, 0.72], [0.55, 0.82], [1, 0.76]];

// ---------- ミドリニシキヘビ：大きな頭、角ばった長い鼻づら、背の尖った三角の胴。輪を重ねて休む ----------
const GREEN = {
  L: 54, brow, crown,
  w: [[0, 9.2], [0.14, 13], [0.32, 18.2], [0.48, 16.6], [0.62, 12.6], [0.78, 11], [0.92, 10.6], [1, 7.4]],
  top: [[0, 10], [0.25, 13.6], [0.45, 13], [0.6, 10.6], [0.75, 9.4], [0.92, 9.2], [1, 5.4]],
  bot: [[0, -8.4], [0.3, -9], [0.6, -7.4], [0.9, -6], [1, -4.6]],
  lip: [[0, -2.8], [0.5, -2.6], [1, -1.4]],
};
function green(c) {
  const [leaf, yellow] = [c.colors.body, c.colors.belly];
  const [deep, lime] = [0x2f8a2c, 0x86c83e];
  const color = (u, deg, r, q, h) => {
    if (h > 0.02) return deg > 112 ? mix(yellow, lime, 0.3 * r) : deg > 92 ? mix(lime, yellow, 0.4 + 0.3 * r) : mix(leaf, deg < 45 ? deep : lime, 0.45 * r);
    if (deg > 128) return mix(yellow, 0xf8f4c4, r * 0.6);
    if (deg > 100) return mix(lime, yellow, 0.35 + 0.4 * r);
    return mix(leaf, deg < 30 ? deep : lime, (deg > 70 ? 0.35 : 0.1) + 0.35 * r);
  };
  const marks = (k) => {
    const parts = [];
    const white = c.colors.fin;
    for (let i = 0; i < 27; i++) { // 背の白い鱗：2〜4枚ずつのかたまり
      const u = 0.415 - i * 0.031 + 0.008 * (hash3(i, 1, 1) - 0.5);
      const n = 2 + Math.floor(hash3(i, 2, 1) * 3);
      for (let j = 0; j < n; j++) parts.push(oval(k.S, { u: u - j * 0.0056, deg: (j % 2 ? 11 : -9) * (0.6 + 0.6 * hash3(i, j, 2)), ru: 0.0032, rd: 8, n: 4, hex: hash3(i, j, 5) > 0.86 ? 0x7ec4d8 : white, lift: 0.0009 }));
    }
    for (let i = 0; i < 30; i++) parts.push(oval(k.S, { u: 0.4 - i * 0.026, deg: 42 + 46 * hash3(i, 4, 1), ru: 0.0022, rd: 6, n: 4, side: i % 2 ? 1 : -1, hex: mix(white, lime, 0.25), lift: 0.0009 }));
    return parts;
  };
  return snake({
    girth: [[-0.5, 1.2], [-0.47, 3.6], [-0.42, 6], [-0.36, 9.4], [-0.28, 13.6], [-0.1, 17.2], [0.1, 17.4], [0.26, 15], [0.37, 11.4], [0.446, 9.2]], head: GREEN,
    sec: { top: 1.16, bot: 0.86, w: 0.98, pb: 0.8, pt: 1.3 }, degs: [0, 18, 38, 60, 82, 104, 128, 152, 180], rings: 50, color, marks,
    // 前の輪が後ろの輪の上へ乗る。頭は輪の前へ出す
    yaw: bends([[0.5, 0], [0.33, 0], [0.29, 12], [0.17, 168], [0.13, 180], [0.05, 184], [0.01, 196], [-0.11, 348], [-0.16, 362], [-0.26, 384], [-0.36, 350], [-0.44, 330], [-0.5, 322]]),
    rise: [[-0.5, 0], [-0.1, 0], [0.04, 0.002], [0.13, 0.009], [0.2, 0.023], [0.27, 0.0355], [0.38, 0.0355], [0.44, 0.032], [0.5, 0.027]],
    face: {
      eye: { h: 0.6, deg: 58, r: 0.0036, slit: true, rim: 0x3a8a34, iris: 0xd8dcae, iris2: 0xb8c08c, pupil: 0x10140c }, nostril: { h: 0.91, deg: 52, r: 0.0013 },
      pits: [[0.97, 91, 0.0011], [0.91, 92, 0.0011], [0.85, 92.5, 0.001]],
      tongue: { hex: 0x2a2a34 }, hex: { nose: deep, hole: 0x1c3a18, lip: 0x4a7a2c },
    },
  });
}

// ---------- カーペットニシキヘビ：黒地に、ふちのゆがんだ黄色い帯 ----------
const CARPET = {
  L: 50, brow, crown,
  w: [[0, 9.6], [0.16, 13], [0.34, 17], [0.5, 15.2], [0.68, 11], [0.86, 8.6], [0.95, 7], [1, 4.6]],
  top: [[0, 9.8], [0.25, 11.8], [0.45, 11.6], [0.62, 9.8], [0.82, 7], [0.94, 4.6], [1, 2]],
  bot: [[0, -8.4], [0.3, -8.4], [0.6, -7], [0.9, -5.2], [1, -3.6]],
  lip: [[0, -2.6], [0.5, -2.4], [1, -1.4]],
};
function carpet(c) {
  const [black, gold] = [mix(c.colors.body, 0x14120e, 0.45), c.colors.fin];
  const pale = 0xf0dc84;
  const color = (u, deg, r, q, h) => {
    if (h > (deg < 44 ? 0.12 : 0.02)) return deg > 98 ? mix(c.colors.belly, pale, 0.4 * r) : mix(gold, 0xb89a34, 0.55 * r);
    if (deg > 128) return mix(c.colors.belly, 0xe8dca0, 0.6 * r);
    return mix(black, 0x3e3822, 0.55 * r);
  };
  const marks = (k) => {
    const parts = [];
    for (let i = 0; i < 24; i++) {
      const u = 0.42 - i * 0.0365;
      const z = 0.45 + 0.55 * k.wide(u);
      const hex = (j) => mix(gold, pale, 0.5 * hash3(i, j, 8));
      for (const q of [1, -1]) {
        const v = u + 0.012 * (hash3(i, q, 1) - 0.5) - (q > 0 ? 0 : 0.007);
        const seed = i * 2 + q;
        if (hash3(i, q, 2) > 0.3) parts.push(blot(k, { u: v, d0: 4 + 16 * hash3(i, q, 3), d1: 129, ru: (0.0066 + 0.0034 * hash3(i, q, 9)) * z, half: (t) => [0.6, 1.1, 0.75, 0.45, 0.7, 1.05, 1.5][Math.round(t * 6)], lean: 0.026 * (hash3(i, q, 4) - 0.5), wob: 0.2, seed, side: q, hex })); // 腹まで届く帯
        else parts.push(blot(k, { u: v, d0: 12, d1: 58, ru: 0.0085 * z, rows: 4, wob: 0.14, seed, side: q, hex }), blot(k, { u: v, d0: 82, d1: 129, ru: 0.0075 * z, rows: 4, half: (t) => 0.4 + 0.8 * t, wob: 0.14, seed: seed + 9, side: q, hex }));
        if (i < 23 && hash3(i, q, 5) > 0.5) { // となりの帯とつなぐ、ふちの波打つ筋
          const row = (d, e) => [0, 1, 2, 3, 4, 5].map((j) => [v - 0.0365 * (j / 5), d + 16 * (hash3(i * 3 + q, j, e) - 0.5)]);
          parts.push(strip(k.S, row(60, 1), row(84, 2), { hex, side: q, lift: 0.0007 }));
        }
      }
      if (hash3(i, 6, 6) > 0.22) parts.push(blot(k, { u: u - 0.004, d0: -30, d1: 30, ru: 0.0078 * z, rows: 4, wob: 0.2, seed: i, hex, lift: 0.0012 })); // 背で左右がつながる所
    }
    for (const q of [1, -1]) {
      parts.push(headBand(k, [[0.92, 62, 72], [0.76, 58, 72], [0.62, 56, 74], [0.48, 60, 82], [0.3, 70, 94], [0.12, 74, 98], [-0.1, 70, 92]], black, 0.0008, q)); // 目を通る線
      parts.push(headBand(k, [[0.8, 12, 20], [0.66, 8, 34], [0.5, 9, 38], [0.34, 16, 42], [0.16, 22, 46], [-0.06, 18, 40], [-0.2, 8, 24]], black, 0.0008, q)); // 頭の上の2本
      for (const h of [0.8, 0.66, 0.5, 0.36]) parts.push(blot(k, { u: k.hs(h), d0: 88, d1: 100, ru: 0.0009, rows: 2, half: () => 1, hex: black, side: q, lift: 0.0006 }));
    }
    return parts;
  };
  return snake({
    girth: [[-0.5, 1.2], [-0.47, 3.8], [-0.42, 6.6], [-0.35, 10], [-0.25, 14], [-0.06, 17], [0.12, 16.6], [0.27, 14], [0.38, 11], [0.45, 9.6]], head: CARPET,
    sec: { top: 0.98, bot: 0.88, w: 1, pb: 0.78 }, degs: [0, 22, 44, 66, 88, 108, 128, 152, 180], rings: 46, color, marks, yaw: wave(80, 1.8, 0, { turn: 60 }),
    face: {
      eye: { h: 0.62, deg: 60, r: 0.0033, slit: true, rim: black, iris: 0xb0a060, iris2: 0x8c8048, pupil: 0x080806 }, nostril: { h: 0.92, deg: 50, r: 0.0012 },
      pits: [[0.965, 92, 0.001], [0.89, 93, 0.001], [0.46, 112, 0.0009], [0.39, 112, 0.0009], [0.32, 112, 0.0009], [0.25, 112, 0.0009]],
      tongue: { hex: 0x24242e }, hex: { nose: 0xa89038, hole: 0x100e08, lip: 0x2a2414 },
    },
  });
}

// ---------- ブラジルニジボア：背の黒い輪、脇の眼状紋、虹の照り ----------
const RAIN = {
  L: 47, brow, crown,
  w: [[0, 10.4], [0.2, 13], [0.38, 15], [0.54, 13.6], [0.72, 10.6], [0.88, 8.4], [0.96, 6.6], [1, 4.4]],
  top: [[0, 10], [0.3, 11.4], [0.52, 10.8], [0.7, 8.8], [0.88, 6], [1, 2]],
  bot: [[0, -8.8], [0.4, -8], [0.7, -6.4], [0.93, -5], [1, -3.6]],
  lip: [[0, -2.6], [0.5, -2.4], [1, -1.4]],
};
function rainbow(c) {
  const black = c.colors.fin;
  const [rust, orange] = [mix(c.colors.body, 0xc85424, 0.45), 0xe07a34];
  const color = (u, deg, r, q, h) => {
    if (h > 0.02) return deg > (h > 0.3 ? 100 : 116) ? c.colors.belly : sheen(mix(rust, orange, 0.4 * r), u, deg, r, 0.16);
    if (deg > 128) return mix(c.colors.belly, 0xf4ece0, r);
    if (deg > 108) return mix(orange, c.colors.belly, 0.45 + 0.3 * r);
    const base = mix(rust, orange, (deg > 64 ? 0.3 : 0.05) + 0.4 * r);
    return deg < 88 && r > 0.52 ? sheen(base, u, deg, (r - 0.52) * 2, 0.36) : base;
  };
  const marks = (k) => {
    const parts = [];
    for (let i = 0; i < 31; i++) {
      const u = 0.424 - i * 0.0288 + 0.003 * (hash3(i, 1, 1) - 0.5);
      const z = 0.45 + 0.55 * k.wide(u);
      parts.push(oval(k.S, { u, deg: 4 * (hash3(i, 2, 1) - 0.5), ru: 0.0118 * z, rd: 38 + 5 * hash3(i, 3, 1), n: 12, hole: 0.62, wob: 0.05, seed: i, hex: black, lift: 0.0011 })); // 背の輪
      if (i < 29) for (const q of [1, -1]) { // 脇：黒い丸の上に、淡い橙の三日月
        const v = u - 0.0144;
        const e = { side: q, seed: i + q };
        parts.push(blot(k, { ...e, u: v, d0: 58, d1: 101, ru: 0.0087 * z, rows: 4, hex: black }), blot(k, { ...e, u: v, d0: 63, d1: 77, ru: 0.0058 * z, rows: 2, half: (t) => [0.7, 1, 0.8][Math.round(t * 2)], hex: 0xf4a45a, lift: 0.0014 }));
        if (i < 26) parts.push(oval(k.S, { ...e, u, deg: 108, ru: 0.0034 * z, rd: 8, n: 5, hex: black, lift: 0.0009 }));
      }
    }
    parts.push(...both((q) => [
      headBand(k, [[0.88, 0, 5], [0.6, 0, 8], [0.36, 0, 9], [0.1, 0, 8], [-0.12, 0, 9]], black, 0.0008, q), // 頭の3本線：まん中
      headBand(k, [[0.7, 27, 35], [0.5, 30, 41], [0.3, 36, 48], [0.1, 42, 56], [-0.15, 40, 56]], black, 0.0008, q),
      headBand(k, [[0.86, 62, 69], [0.64, 58, 72], [0.46, 62, 78], [0.26, 74, 90], [0.06, 82, 97]], black, 0.0008, q), // 目を通る線
    ]));
    return parts;
  };
  return snake({
    girth: [[-0.5, 1.3], [-0.47, 4.6], [-0.42, 8.2], [-0.36, 11.6], [-0.26, 15.6], [-0.06, 18.2], [0.12, 17.6], [0.28, 14.8], [0.39, 11.8], [0.453, 10.4]], head: RAIN,
    sec: { top: 0.98, bot: 0.88, w: 1, pb: 0.8 }, degs: [0, 22, 44, 66, 88, 108, 128, 152, 180], rings: 46, color, marks,
    yaw: bends([[0.5, 0], [0.42, 2], [0.3, 60], [0.16, 20], [0.02, -76], [-0.12, -120], [-0.26, -60], [-0.38, 24], [-0.5, 60]]),
    face: {
      eye: { h: 0.64, deg: 60, r: 0.0031, slit: true, rim: black, iris: 0x9a5a34, iris2: 0x6e3c24, pupil: 0x060505 }, nostril: { h: 0.93, deg: 52, r: 0.0011 },
      pits: [[0.95, 92.5, 0.0009], [0.88, 93, 0.0009], [0.8, 93.5, 0.0009]], tongue: { hex: 0x2a1c20 }, hex: { nose: rust, hole: 0x140c0a, lip: 0x4a2a1c },
    },
  });
}

// ---------- ボアコンストリクター：太い胴、三角の頭、背の鞍形。尾の鞍は赤い ----------
const BOA = {
  L: 52, brow: [[0, 0.62], [0.36, 0.58], [0.6, 0.78], [0.85, 0.8], [1, 0.72]], crown,
  w: [[0, 12], [0.14, 15.6], [0.3, 19], [0.46, 17.4], [0.64, 12.6], [0.82, 9.2], [0.94, 7.2], [1, 4.6]],
  top: [[0, 11.8], [0.26, 13.4], [0.5, 12.8], [0.66, 11.2], [0.84, 8.6], [0.95, 6], [1, 2.6]],
  bot: [[0, -10.4], [0.3, -9.6], [0.6, -8], [0.9, -6], [1, -4.2]],
  lip: [[0, -2.8], [0.5, -2.6], [1, -1.6]],
};
function boa(c) {
  const [tan, red, dark] = [c.colors.body, 0x9c2a1a, 0x3e281e];
  const redness = (u) => smooth(-0.2, -0.36, u);
  const color = (u, deg, r, q, h) => {
    if (h > 0.02) return deg > 100 ? mix(c.colors.belly, tan, 0.3 * r) : mix(tan, 0xc8b496, 0.25 + 0.5 * r);
    if (deg > 128) return mix(c.colors.belly, 0xf0e8d8, r);
    const base = mix(tan, deg < 44 ? 0xcab698 : 0x9a846a, 0.2 + 0.4 * r);
    return mix(base, 0xdcc6a4, 0.45 * redness(u));
  };
  const marks = (k) => {
    const parts = [];
    for (let i = 0; i < 25; i++) {
      const u = 0.41 - i * 0.0385 + 0.006 * Math.max(0, i - 19) + 0.004 * (hash3(i, 1, 1) - 0.5);
      const z = 0.55 + 0.45 * k.wide(u);
      const t = redness(u);
      const [skinHex, rim] = [mix(mix(mix(c.colors.fin, 0x5a4028, 0.75), dark, 0.4), red, t), mix(0x1c1210, 0x120a08, t)];
      const half = (v) => { const a = Math.abs(2 * v - 1); return a < 0.2 ? 0.74 : a < 0.45 ? 1 : a < 0.7 ? 0.72 : a < 0.95 ? 0.36 : 0.12; }; // 背で広く、脇へ細る
      const o = { u, rows: 8, half, wob: 0.06, seed: i };
      parts.push(blot(k, { ...o, d0: -72, d1: 72, ru: 0.0136 * z + 0.0018, hex: rim, lift: 0.0007 }), blot(k, { ...o, d0: -65, d1: 65, ru: 0.0136 * z, hex: (j) => mix(skinHex, 0x6e4430, (j === 3 || j === 4 ? 0.35 : 0) * (1 - t)), lift: 0.0011 }));
      if (i < 21) for (const q of [1, -1]) { // 脇のひし形
        const v = { u: u - 0.0192, side: q, rows: 4, half: (x) => 1 - Math.abs(2 * x - 1) * 0.9, seed: i + q };
        parts.push(blot(k, { ...v, d0: 78, d1: 122, ru: 0.0098 * z, hex: mix(dark, red, 0.7 * t) }), blot(k, { ...v, rows: 2, d0: 91, d1: 109, ru: 0.0042 * z, hex: 0xd8c4a0, lift: 0.0013 }));
      }
    }
    for (const q of [1, -1]) {
      parts.push(headBand(k, [[0.96, 0, 5], [0.74, 0, 5], [0.62, 0, 14], [0.54, 0, 6], [0.3, 0, 9], [0.08, 0, 13], [-0.2, 0, 16]], dark, 0.0008, q)); // 頭の中央の線
      parts.push(headBand(k, [[0.92, 74, 80], [0.8, 64, 86], [0.68, 58, 84]], dark, 0.0008, q)); // 目の前の三角
      parts.push(headBand(k, [[0.6, 56, 76], [0.46, 62, 86], [0.3, 72, 98], [0.12, 80, 108], [-0.06, 84, 104]], dark, 0.0008, q)); // 目の後ろの帯
      for (const h of [0.86, 0.5]) parts.push(blot(k, { u: k.hs(h), d0: 87, d1: 101, ru: 0.0012, rows: 2, half: () => 1, hex: dark, side: q, lift: 0.0006 }));
    }
    for (let i = 0; i < 40; i++) parts.push(oval(k.S, { u: 0.41 - 0.72 * hash3(i, 1, 6), deg: 40 + 80 * hash3(i, 2, 6), ru: 0.0016, rd: 3.5, n: 4, side: i % 2 ? 1 : -1, hex: dark, lift: 0.0006 }));
    return parts;
  };
  return snake({
    girth: [[-0.5, 1.5], [-0.47, 5], [-0.42, 9.2], [-0.36, 13.6], [-0.26, 19], [-0.06, 23.4], [0.12, 22.8], [0.27, 19], [0.38, 14.6], [0.448, 12]], head: BOA,
    sec: { top: 0.98, bot: 0.86, w: 1, pb: 0.78 }, degs: [0, 22, 44, 66, 88, 108, 128, 152, 180], rings: 44, color, marks, yaw: wave(86, 1.45, 180, { turn: 70 }),
    face: {
      eye: { h: 0.65, deg: 59, r: 0.0033, slit: true, rim: 0x5a4434, iris: 0xa89478, iris2: 0x86725a, pupil: 0x0a0806 }, nostril: { h: 0.94, deg: 52, r: 0.0012 },
      tongue: { hex: 0x2a1a1c }, hex: { nose: 0x9a866c, hole: 0x1c1410, lip: 0x3a2a20 },
    },
  });
}

// ---------- サンビームヘビ：つやのある黒褐色、平たいくさび形の頭、くびれない首、短い尾 ----------
const SUN = {
  L: 42, crown: [[0, 0.72], [0.6, 0.78], [1, 0.8]], brow: [[0, 0.64], [0.6, 0.66], [1, 0.7]],
  w: [[0, 13], [0.3, 13.2], [0.5, 12.2], [0.7, 10], [0.88, 7.4], [1, 4.8]],
  top: [[0, 11.2], [0.3, 9.8], [0.55, 7.8], [0.8, 5], [1, 1.6]],
  bot: [[0, -10], [0.35, -8.4], [0.7, -6], [0.93, -4], [1, -2.8]],
  lip: [[0, -3], [0.6, -2.6], [1, -1.4]],
};
function sunbeam(c) {
  const [dark, black, white] = [c.colors.body, 0x1c1518, c.colors.belly];
  const color = (u, deg, r, q, h) => {
    if (deg > 112) return mix(white, 0xdcd8d4, 0.5 * r);
    if (h > 0.3 && deg > 101) return mix(white, 0xc8c0bc, 0.6);
    if (deg > 98) return mix(dark, 0x9a8c88, 0.45 + 0.3 * r); // 脇の下の列は、うろこのふちが淡い
    return sheen(mix(black, dark, 0.35 + 0.65 * r), u, deg, r, h > 0 ? 0.22 : 0.32);
  };
  return snake({
    girth: [[-0.5, 2], [-0.487, 5], [-0.455, 8.4], [-0.41, 11.4], [-0.3, 14.4], [-0.08, 15.8], [0.14, 15.6], [0.3, 14.4], [0.4, 13.4], [0.458, 13]], head: SUN,
    sec: { top: 0.94, bot: 0.86, w: 1.02, pb: 0.75 }, degs: [0, 15, 30, 46, 62, 80, 98, 112, 145, 180], color,
    rings: (k) => [-0.5, -0.49, ...Array.from({ length: 64 }, (_, i) => -0.475 + ((k.neck + 0.475) * i) / 63), ...headRings(k)],
    yaw: bends([[0.5, 0], [0.42, -2], [0.29, -58], [0.14, -14], [-0.02, 72], [-0.17, 128], [-0.31, 76], [-0.42, 0], [-0.5, -30]]),
    face: {
      eye: { h: 0.72, deg: 52, r: 0.0018, rim: black, iris: 0x241c20, iris2: 0x1c1418, pupil: 0x040304 }, nostril: { h: 0.93, deg: 52, r: 0.0009 }, mouth: { w: 0.0007 },
      tongue: { r: 0.0009, len: 0.013, tip: 0.01, hex: 0xd8b8b4 }, hex: { nose: black, hole: 0x050304, lip: 0x1a1214 },
    },
  });
}

export default { greenpython: green, carpetpython: carpet, nijiboa: rainbow, boacon: boa, sunbeam };
