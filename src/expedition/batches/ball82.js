import { bends, blot, boxy, hash3, headBand, headRings, mix, oval, smooth, snake, strip, wave } from './kit82.js';

/**
 * ボールパイソン Python regius の6品種（参照なし型）。体の形は同じで、模様・色・姿勢が違う。数値と出典は docs/model/batches/82.md。
 * 地（ground）と、脇の「宇宙人の顔」形の斑（blotch。中に点2つ）、背の淡い斑（dorsal）を重ねる。
 */
const HEAD = {
  L: 54,
  w: [[0, 13], [0.16, 16.5], [0.36, 19.5], [0.52, 18], [0.7, 13.8], [0.86, 10.6], [0.95, 8.4], [1, 5.2]],
  top: [[0, 12], [0.2, 13.6], [0.42, 13.6], [0.6, 11.8], [0.8, 8.4], [0.93, 5.6], [1, 2.4]],
  bot: [[0, -11.4], [0.2, -10], [0.5, -9], [0.8, -7.2], [0.95, -5.6], [1, -4]],
  lip: [[0, -3], [0.4, -3], [0.75, -2.2], [1, -1.6]],
  brow: [[0, 0.62], [0.35, 0.6], [0.6, 0.74], [0.85, 0.74], [1, 0.7]],
  crown: [[0, 0.72], [0.5, 0.8], [1, 0.75]],
};
const GIRTH = [[-0.5, 1.6], [-0.485, 4.5], [-0.455, 9], [-0.42, 14.5], [-0.36, 21.5], [-0.25, 28], [-0.08, 31], [0.1, 30], [0.24, 26], [0.34, 20], [0.41, 14.6], [0.446, 13]];
const DEGS = [0, 20, 42, 64, 86, 108, 128, 152, 180];

const POSE = {
  normal: wave(78, 1.3, 0),
  albino: bends([[0.5, 0], [0.41, 4], [0.25, -72], [0.06, -20], [-0.12, 84], [-0.3, 170], [-0.5, 150]]),
  piebald: bends([[0.5, 6], [0.41, 0], [0.24, 74], [0.06, 40], [-0.12, -58], [-0.3, -138], [-0.5, -170]]),
  banana: wave(66, 1.75, 180, { calm: 0.12 }),
  bel: bends([[0.5, 0], [0.42, 0], [0.28, -50], [0.1, -14], [-0.08, 74], [-0.24, 92], [-0.38, 10], [-0.5, -62]]),
  clown: wave(94, 1.2, 180, { turn: -30 }),
};

/** 脇の斑の位置：間隔と幅を1つずつ変える */
const spots = Array.from({ length: 19 }, (_, i) => ({ i, u: 0.418 - i * 0.0452 + (hash3(i, 3, 1) - 0.5) * 0.007 }));
const ALIEN = (v) => [0.3, 0.86, 1, 0.94, 0.72, 0.56, 0.62][Math.round(v * 6)];

/** 脇の斑。dots は中の点、fade は腹の側の色 */
function sides(k, p, { every = () => true } = {}) {
  const parts = [];
  for (const q of [1, -1]) for (const { i, u: u0 } of spots) {
    const u = u0 - (q > 0 ? 0 : 0.012 * hash3(i, 5, 2));
    if (!every(u, q, i)) continue;
    const z = 0.55 + 0.45 * k.wide(u);
    const ru = 0.0165 * z * (0.78 + 0.42 * hash3(i, q, 3));
    const top = 34 + 14 * hash3(i, q, 4);
    parts.push(blot(k, { u, d0: top, d1: 129, ru, half: ALIEN, hex: (r) => mix(p.blotch, p.fade, [0.18, 0, 0, 0.12, 0.35, 0.7][r]), side: q, wob: 0.07, seed: i * 2 + q, k: 2 }));
    if (!p.dot) continue;
    for (const e of hash3(i, q, 6) > 0.2 ? [-1, 1] : [0]) parts.push(oval(k.S, { u: u + e * ru * 0.48, deg: top + 32 + 4 * hash3(i, q, e), ru: ru * 0.22, rd: 7.5, side: q, n: 6, hex: p.dot, lift: 0.0015 }));
  }
  return parts;
}
/** 背の淡い斑：1つおきに長さが変わる */
const dorsal = (k, p) => spots.slice(0, 18).filter(({ i }) => hash3(i, 9, 9) > 0.16).map(({ i, u }) => blot(k, { u: u - 0.0226, d0: -13, d1: 13, ru: (0.008 + 0.009 * hash3(i, 8, 8)) * (0.6 + 0.4 * k.wide(u)), rows: 4, hex: p.blotch, wob: 0.1, seed: i, half: boxy(2.2) }));

/** 頭：上は濃い色、鼻から目の上を通って首へ抜ける淡い筋、目を通る濃い筋、白い上くちびる */
const headTone = (p) => (deg, r, h) => {
  if (deg > (h > 0.34 ? 92 : h > 0.15 ? 112 : 128)) return mix(p.lip, p.belly, r * 0.5); // 白い上くちびるは、口の角から首へ細く消える
  if (deg < 60) return mix(p.crown, p.crown2, 0.5 * r + 0.3 * smooth(0.7, 1, h));
  return mix(p.cheek ?? p.crown, p.crown2, 0.25 * r);
};
const headLines = (k, p) => [1, -1].flatMap((q) => [
  headBand(k, [[0.97, 44, 56], [0.84, 42, 54], [0.68, 38, 47], [0.5, 40, 51], [0.32, 48, 62], [0.12, 56, 74], [-0.1, 62, 84], [-0.3, 68, 88]], p.stripe, 0.0007, q),
  headBand(k, [[0.35, 92, 108], [0.22, 99, 111], [0.1, 107, 111], [0.02, 110, 111]], p.lip, 0.0005, q), // 上くちびるの白は、口の角から細く消える
]);

function ball(key, p, { color, marks, eye, rings = 42 }) {
  const tone = headTone(p);
  return snake({
    girth: GIRTH, head: HEAD, yaw: POSE[key], degs: DEGS, rings, sec: { top: 0.96, bot: 0.86, w: 1.06, pb: 0.78 },
    color: (u, deg, r, q, h, k) => (h > 0.02 ? tone(deg, r, h) : deg > 128 ? mix(p.belly, p.belly2, deg < 152 ? 0.25 + 0.5 * r : 0.25 * r) : color(u, deg, r, q, k)),
    marks,
    face: {
      eye: { h: 0.64, deg: 60, r: 0.004, slit: true, ...eye }, nostril: { h: 0.93, deg: 46, r: 0.0013 },
      pits: [[0.965, 92, 0.0011], [0.9, 93, 0.0011], [0.835, 93.5, 0.001], [0.77, 94, 0.0009]],
      tongue: p.tongue, hex: { nose: p.crown, hole: p.hole, lip: p.gape },
    },
  });
}

const DARK = { hole: 0x120c0a, gape: 0x3a2a22 };
const plain = (p) => (u, deg, r) => mix(p.ground, p.ground2, (deg < 42 ? 0.15 : 0.3) + 0.45 * r);

function normal(c) {
  const dark = c.colors.body;
  const p = { ground: mix(dark, 0x1c120c, 0.45), ground2: mix(dark, 0x4a3420, 0.4), blotch: mix(c.colors.fin, 0xc89a58, 0.35), fade: 0xe2cfa4, dot: mix(dark, 0x1c120c, 0.3), belly: c.colors.belly, belly2: 0xc8b89a, crown: 0x2c1e14, crown2: 0x4a3422, stripe: 0xc49a5c, lip: 0xe8dcc0, tongue: {}, ...DARK };
  return ball('normal', p, { color: plain(p), marks: (k) => [...sides(k, p), ...dorsal(k, p), ...headLines(k, p)], eye: { rim: 0x2c1e14, iris: 0x5a4024, iris2: 0x4a3420, pupil: 0x080606 } });
}

function albino(c) {
  const p = { ground: 0xfaf2e0, ground2: 0xf6e6c0, blotch: c.colors.body, fade: 0xf8dc7c, dot: 0xfbf0d4, belly: 0xfdfaf4, belly2: 0xf6ecdc, crown: 0xf4c638, crown2: 0xf8d868, stripe: 0xfcf4dc, lip: 0xfdf6ea, cheek: 0xf4cc50, tongue: { hex: 0xe89a94 }, hole: 0xd89a80, gape: 0xe0b498 };
  return ball('albino', p, { color: plain(p), marks: (k) => [...sides(k, p), ...dorsal(k, p), ...headLines(k, p)], eye: { rim: 0xf6e2b8, iris: 0xe05a4a, iris2: 0xd04038, pupil: 0x9a1418 } });
}

function banana(c) {
  const p = { ground: c.colors.fin, ground2: 0xb08a8c, blotch: c.colors.body, fade: 0xf4dc98, dot: 0xb89090, belly: c.colors.belly, belly2: 0xf0e0c0, crown: 0xc8a078, crown2: 0xd4a860, stripe: 0xf0c860, lip: 0xf8ecd0, tongue: { hex: 0xb88088 }, hole: 0x8a5a58, gape: 0xa87870 };
  const freckles = (k) => Array.from({ length: 46 }, (_, i) => {
    const u = 0.43 - 0.86 * hash3(i, 1, 7);
    return oval(k.S, { u, deg: 8 + 108 * hash3(i, 2, 7), ru: 0.0014 + 0.0016 * hash3(i, 3, 7), rd: 3 + 3 * hash3(i, 4, 7), side: hash3(i, 5, 7) > 0.5 ? 1 : -1, n: 5, hex: 0x2a1e20, lift: 0.0018 });
  });
  return ball('banana', p, { color: plain(p), marks: (k) => [...sides(k, p), ...dorsal(k, p), ...headLines(k, p), ...freckles(k)], eye: { rim: 0xd8b070, iris: 0x7a4a34, iris2: 0x6a3a2c, pupil: 0x2a1012 } });
}

function bel(c) {
  const p = { ground: 0xf5f1ec, ground2: 0xe6ddd8, belly: 0xf6f2ee, belly2: 0xebe2dd, crown: 0xf5f0ec, crown2: 0xe8dcd8, stripe: 0xffffff, lip: 0xffffff, tongue: { hex: 0xe8a8a4 }, hole: 0xdab0a8, gape: 0xd8bcb2 };
  return ball('bel', p, { color: plain(p), marks: null, eye: { rim: 0xf0e4e0, iris: 0x5a9ae0, iris2: 0x3f82d8, pupil: 0x10204a } });
}

/** パイボールド：白い所と模様の残る所が入れ替わる。境は輪の位置で切り、模様の所は背の二本線と脇の濃い斑 */
const PATCHES = [[0.5, 0.385], [0.24, 0.1], [-0.05, -0.135], [-0.32, -0.425]];
function piebald(c) {
  const p = { belly: 0xfefdf9, belly2: 0xf4eee6, crown: 0x35241a, crown2: 0x523824, stripe: 0xc49858, lip: 0xf0e6d0, tongue: {}, ...DARK };
  const [tan, brown] = [mix(c.colors.fin, 0xd09a54, 0.5), 0x33221a];
  const cuts = PATCHES.flat().filter((u) => u < 0.45);
  const rings = (k) => {
    const base = Array.from({ length: 41 }, (_, i) => -0.47 + ((k.neck + 0.47) * i) / 40).filter((u) => cuts.every((x) => Math.abs(x - u) > 0.011));
    const torn = cuts.map((u) => ({ u, warp: (d, q) => 0.013 * (hash3(d, d % 180 ? q : 0, u * 40) - 0.5) }));
    return [-0.5, -0.488, ...[...base, ...torn].sort((a, b) => (a.u ?? a) - (b.u ?? b)), ...headRings(k)];
  };
  const marks = (k) => PATCHES.flatMap(([a, b]) => [1, -1].flatMap((q) => {
    const [from, to] = [a > 0.45 ? 0.456 : a - 0.007, b + 0.007];
    const n = Math.round((from - to) / 0.013);
    const edge = (d, j, s) => Array.from({ length: n + 1 }, (_, i) => [from + ((to - from) * i) / n, i === n || (!i && a < 0.45) ? 25 : d + j * (hash3(i, q, a * 9 + s) - 0.5)]);
    const m = Math.floor((from - to - 0.012) / 0.034);
    return [
      strip(k.S, edge(11, 5, 1), edge(40, 9, 2), { hex: brown, side: q, lift: 0.001 }), // 背の二本線
      ...Array.from({ length: m }, (_, i) => blot(k, { u: from - 0.021 - i * 0.034, d0: 60 + 10 * hash3(i, q, 5), d1: 122, ru: 0.0085 * (0.5 + 0.5 * k.wide(b)), half: boxy(2.4), rows: 5, hex: brown, side: q, wob: 0.16, seed: i + q })),
    ];
  })).concat(headLines(k, p));
  const color = (u, deg, r) => (PATCHES.some(([a, b]) => u < a && u > b) ? mix(tan, 0xe4c088, (deg > 100 ? 0.5 : 0) + 0.4 * r) : mix(0xf5f1ea, 0xe8e0d6, r));
  return ball('piebald', p, { rings, color, marks, eye: { rim: 0x2c1e14, iris: 0x4a3420, pupil: 0x080606 } });
}

/** クラウン：背を通る太い線、下へ垂れる少しの雫形、目の下の涙の斑 */
function clown(c) {
  const p = { ground: c.colors.body, ground2: 0xd8a65c, belly: c.colors.belly, belly2: 0xe6d4b0, crown: 0xc8944c, crown2: 0xb07c3c, cheek: 0xd0a05a, stripe: 0xe0b46c, lip: 0xf0e2c4, tongue: {}, ...DARK };
  const dark = c.colors.fin;
  const marks = (k) => {
    const U = Array.from({ length: 49 }, (_, i) => k.hs(0.16) - i * 0.0189).filter((u) => u > -0.495);
    const parts = [1, -1].map((q) => strip(k.S, U.map((u) => [u, 0]), U.map((u, i) => [u, (i ? 27 : 16) + 9 * (hash3(i, q, 1) - 0.35) + 14 * smooth(-0.3, -0.46, u)]), { hex: (i) => mix(dark, 0x1c110c, 0.6 * hash3(i, q, 2)), side: q, lift: 0.0009, k: 2 }));
    for (const q of [1, -1]) for (let i = 0; i < 9; i++) {
      const u = 0.38 - i * 0.092 + 0.03 * (hash3(i, q, 3) - 0.5);
      const [len, ru] = [78 + 34 * hash3(i, q, 4), 0.0075 * (0.5 + 0.5 * k.wide(u))];
      parts.push(blot(k, { u, d0: 24, d1: len, ru, half: (v) => [0.95, 0.6, 0.55, 0.8, 0.95, 0.6, 0][Math.round(v * 6)], hex: dark, side: q, lean: 0.01 * (hash3(i, q, 5) - 0.5), wob: 0.1, seed: i }));
    }
    for (const q of [1, -1]) {
      parts.push(headBand(k, [[0.9, 0, 9], [0.72, 0, 24], [0.55, 0, 33], [0.36, 0, 30], [0.22, 0, 24], [0.14, 0, 18]], dark, 0.0008, q)); // 頭の上の濃い斑
      parts.push(headBand(k, [[0.86, 58, 64], [0.72, 57, 67], [0.62, 58, 70], [0.48, 63, 74], [0.3, 72, 80], [0.18, 79, 81]], dark, 0.0006, q)); // 目を通る線
      parts.push(blot(k, { u: k.hs(0.63), d0: 70, d1: 97, ru: 0.0026, half: (v) => [0.5, 0.6, 0.85, 1, 0.75, 0][Math.round(v * 5)], rows: 5, hex: dark, side: q, lift: 0.0008 })); // 涙
    }
    return parts;
  };
  return ball('clown', p, { color: plain(p), marks, eye: { rim: dark, iris: 0x8a6434, iris2: 0x6a4a28, pupil: 0x080606 } });
}

export default { ballpython: normal, ballpython_albino: albino, ballpython_piebald: piebald, ballpython_banana: banana, ballpython_bel: bel, ballpython_clown: clown };
