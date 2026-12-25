import { V, Faces, smooth, hash3, mix, noise, peg, TAU, whorls, coil, round, whisker, ball, crawl, neck, lid, settle, finish, stalk } from './kit87.js';

/** 頭：短い吻と、長い触角1対、付け根の外側の目 */
function face(f, { x, y, r, len = 0.15, skin, pale, tip, feel = 0.26, wide = 0.12, feelHex = skin, eye = 0.016, band = null }) {
  const g = stalk([[x - 0.12, y, 0], [x, y + 0.02, 0], [x + len * 0.7, y - 0.012, 0], [x + len, y - 0.05, 0]], [[r, r * 1.1], [r * 0.95, r * 1.08], [r * 0.72, r * 0.86], [r * 0.5, r * 0.62]], (j, i) => (j > 6 ? tip : mix(skin, pale, 0.7 * hash3(i, j, 1))), 9, 9);
  for (const s of [-1, 1]) {
    whisker(f, [[x + len * 0.35, y + r * 0.4, s * r * 0.75], [x + len * 0.35 + feel * 0.35, y + r * 0.75, s * (r * 0.75 + wide * 0.55)], [x + len * 0.35 + feel * 0.7, y + r * 0.8, s * (r * 0.75 + wide)], [x + len * 0.35 + feel, y + r * 0.6, s * (r * 0.75 + wide * 1.25)]], [r * 0.2, r * 0.16, r * 0.11, 0.002], (j) => (band && j % 2 ? band : feelHex), 5, 8);
    const q = V(x + len * 0.24, y + r * 0.42, s * r * 1.06);
    peg(f, [V(x + len * 0.14, y + r * 0.25, s * r * 0.7), q], [eye * 1.2, eye * 0.9], () => skin, 5);
    ball(f, q.clone().add(V(0.004, 0.006, s * 0.004)), eye, 0x0d0e10);
  }
  return g;
}

/** 上足の触手：足の横から出る細い触手 */
function sideFeelers(f, foot, xs, deg, len, r, hex) {
  xs.forEach((x, k) => { for (const s of [-1, 1]) { const { p, n } = foot.at(x, deg, s, -0.004); const L = len * (0.75 + 0.5 * hash3(k, s, 2)); whisker(f, [p, p.clone().addScaledVector(n, L * 0.5).add(V(0.01, 0.01, 0)), p.clone().addScaledVector(n, L).add(V(0.03, -0.012, 0))], [r, r * 0.75, 0], () => hex, 4); } });
}

/** 殻の下のすき間をうめる胴：足の後ろから、殻の口の奥へ上がる */
const trunk = (skin, pale, top, w) => stalk([[-0.32, 0.045, 0], [-0.2, top * 0.62, -0.02], [-0.06, top, -0.03], [0.06, top * 0.9, -0.01]], [[0.03, 0.07], [top * 0.55, w], [top * 0.75, w * 1.05], [top * 0.5, w * 0.8]], (j, i) => mix(skin, pale, 0.4 * hash3(i, j, 8)), 9, 6);

export function yakougai(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const green = mix(body, 0x4c7a4e, 0.45);
  const cream = mix(belly, 0xd8d8b4, 0.4);
  const brown = mix(fin, 0x6a3a22, 0.4);
  const TT = [-44, -20, 4, 26, 45, 64, 84, 104, 124, 148, 174, 204];
  const outer = round(0.28, 0.63, 0.285, TT, 0.98);
  const KEEL = { 4: 0.1, 7: 0.035, 9: 0.03 }; // 肩のこぶの列と、下の2本の弱い稜
  const N = 11;
  /** 帯の上のまだら：3本の帯（v ＝ 2・5・8 の近く）で、白と褐色が交互に並ぶ */
  const fleck = (a, v, odd, w) => {
    if (a > TAU * 1.6 || v < 0.6 || v > 9.6) return -1;
    const band = Math.floor((v - 0.6) / 3);
    const x = a * 3.1 + band * 1.3 + 0.8 * noise(a * 2, band * 3, 5);
    return w - Math.abs(((v - 0.6) % 3) - 1.5) - 1.6 * Math.max(0, Math.abs((((x + odd) % 2) + 2) % 2 - 1) - 0.28);
  };
  const S = coil({
    W: 2.12, outer, inner: [[0.08, 0.86], [0.05, 0.7], [0.08, 0.53], [0.13, 0.43]], A: [-0.56, 0.52, 0.62], F: [0.16, -1, 0.1], mouthAt: [0.04, 0.27, 0.02],
    phis: whorls([[1, 22], [1, 11], [1, 7], [1, 4], [0.6, 3]]),
    mod: (a, i, [r, h]) => {
      if (i >= outer.length || i === 0) return [r, h];
      const knob = Math.max(0, Math.cos(a * N)) ** 1.5 * (a > TAU * 2 ? 0.3 : 1);
      const flat = i > 0 && i < 4 ? -0.05 * Math.sin((i / 4) * Math.PI) : 0; // 肩の上は平たい
      return [r * (1 + (KEEL[i] ?? 0) * (0.35 + 0.9 * knob)), h - (i === 4 ? 0.035 * knob : 0) - flat * 0.5];
    },
    lip: [{ k: 0, push: 0.012 }, { k: 0.07, push: 0.014 }, { k: 0.16, push: -0.004 }, { k: 0.3, a: 0.5 }],
    hex: (a, v, zone, j) => {
      if (zone === 'lip') return j === 0 ? 0x6a8a50 : j < 3 ? [0xf0ead8, 0xdcead8, 0xeadfd6][Math.floor(v) % 3] : 0xa8a088;
      const n = noise(Math.cos(a) * 3 + a, v * 0.9, Math.sin(a) * 3);
      return mix(mix(green, 0x2f5a3a, 0.55 * n), 0xb8b090, 0.5 * smooth(TAU * 1.7, TAU * 3, a));
    },
    layers: [ // 白と褐色のまだらが並ぶ、らせんの帯
      { f: (a, v) => fleck(a, v, 0, 0.6), hex: (h) => mix(h, cream, 0.72) },
      { f: (a, v) => fleck(a, v, 1, 0.6), hex: (h) => mix(h, brown, 0.78) },
    ],
  });
  const skin = 0x3c3a2e;
  const pale = 0x7a7a52;
  const foot = crawl({ x0: -0.52, x1: 0.5, w: 0.23, h: 0.22, skin, pale, under: 0xb8a070, k: 16, peak: 0.58 });
  const parts = [S.g, foot.geo, neck(S, [0.02, 0.1, 0], 0.2, skin, pale, 0.18), trunk(skin, pale, 0.19, 0.17)];
  parts.push(face(f, { x: 0.36, y: 0.17, r: 0.095, skin, pale, tip: 0x8a7a4a, feel: 0.34, feelHex: 0x6a6a44, band: 0x3a3828 }));
  sideFeelers(f, foot, [-0.24, 0.16], 84, 0.09, 0.009, 0x6a6a48);
  lid(f, [-0.37, 0.055, 0], [-0.12, 1, 0], 0.17, (j, i) => (j === 4 ? 0x6a4a2e : mix(0xf0ece0, 0xcfc8b2, 0.6 * hash3(j, i, 2))), { thick: 0.036, dome: 0.8, n: 12, grain: 0.004 });
  return finish(settle([...parts, f.build(true)], { span: [S.g], ground: [foot.geo] }), []);
}

