import { V, Faces, smooth, hash3, mix, noise, peg, TAU, whorls, coil, round, whisker, ball, crawl, neck, lid, settle, finish, stalk } from './kit87.js';

/**
 * 第87弾：丸い殻と円すいの殻の巻貝（サザエ・ヤコウガイ・オキナエビス）。参照なし型。値と出典は docs/model/batches/87.md。
 * 殻は右巻き。頂を後ろ・上・右へ向け、口を下へ向けて足の上に載せる。
 */
const TS = [-40, -14, 10, 32, 54, 76, 98, 120, 143, 168, 200];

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

export function sazae(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const green = mix(body, 0x5c5a44, 0.4);
  const chalk = mix(belly, 0xb8ab8e, 0.45);
  const outer = round(0.245, 0.655, 0.245, TS);
  const S = coil({
    W: 1.86, outer, inner: [[0.075, 0.86], [0.05, 0.72], [0.075, 0.56], [0.12, 0.48]], A: [-0.6, 0.62, 0.5], F: [0.12, -1, 0.1], mouthAt: [0.02, 0.24, 0.02],
    phis: whorls([[1, 28], [1, 20], [1, 12], [1, 8], [0.8, 5]]),
    mod: (a, i, [r, h]) => (i >= outer.length || i === 0 ? [r, h] : [r * (1 + (i % 2 ? 0.03 : -0.018)) * (1 + 0.012 * Math.sin(a * 21)), h]),
    lip: [{ k: 0, push: 0.012 }, { k: 0.1, push: 0.014 }, { k: 0.2, push: -0.005 }, { k: 0.3, a: 0.5 }],
    hex: (a, v, zone, j) => {
      if (zone === 'lip') return j === 0 ? 0x8a8a5c : j < 3 ? 0xe8e4d6 : 0x9a8f7c;
      const i = Math.floor(v);
      const n = noise(Math.cos(a) * 4 + a, v * 0.8, Math.sin(a) * 4);
      return mix(mix(mix(green, fin, 0.5 * n), chalk, (i % 2 ? 0.34 : 0.05) * (0.5 + n)), 0xa89a80, 0.55 * smooth(TAU * 1.6, TAU * 3, a));
    },
  });
  // とげ：肩と、その下の2列（1巻きに9本）。先が開いた筒。口に近いほど長い
  [[4, 9, 0.27, 0], [7, 9, 0.19, 0.5]].forEach(([v, n, len, off], row) => {
    for (let k = 0; k < n * (row ? 1 : 2.4); k++) {
      const a = 0.12 + ((k + off * 0.8) / n) * TAU;
      const s = S.size(a);
      const { p, n: N } = S.at(a, v, -0.02 * s);
      const L = len * s * (0.8 + 0.35 * hash3(k, row, 5)) * (k === 0 ? 0.8 : 1);
      const d = N.clone().addScaledVector(S.fwd(a), 0.5).addScaledVector(S.A, row ? -0.12 : 0.42).normalize();
      const up = S.fwd(a).multiplyScalar(0.14).addScaledVector(S.A, 0.05);
      const q = [0, 0.5, 1].map((t) => p.clone().addScaledVector(d, L * t).addScaledVector(up, L * t * t));
      const w = 0.062 * s * (row ? 0.85 : 1);
      peg(f, q, [w, w * 0.6, w * 0.36], (j, i) => (j === 2 ? 0x4c4636 : mix(mix(green, chalk, 0.35 + 0.3 * j), fin, i % 3 === 0 ? 0.35 : 0)), 6, k);
    }
  });
  const skin = 0x4a4234;
  const pale = 0x867550;
  const foot = crawl({ x0: -0.5, x1: 0.46, w: 0.2, h: 0.2, skin, pale, under: 0xd89a58, k: 26, peak: 0.58 });
  const parts = [S.g, foot.geo, neck(S, [0, 0.1, 0], 0.17, skin, pale, 0.16), trunk(skin, pale, 0.17, 0.15)];
  parts.push(face(f, { x: 0.32, y: 0.15, r: 0.085, skin, pale, tip: 0x9a7a4c, feel: 0.24, feelHex: 0x6a5a40 }));
  sideFeelers(f, foot, [-0.3, -0.12, 0.08, 0.26], 82, 0.1, 0.0085, 0x6a5a42);
  // ふた：足の後ろの上。白っぽい緑で、小さいとげ状のいぼが渦に並ぶ
  const lp = [-0.35, 0.055, 0];
  lid(f, lp, [-0.12, 1, 0], 0.15, (j, i) => (j === 4 ? 0x6a4a2e : mix(0xd8d4bc, 0x8a9674, 0.25 + 0.5 * hash3(j, i, 2))), { thick: 0.028, dome: 0.7, grain: 0.004 });
  for (let k = 0; k < 30; k++) { const t = 0.12 + 0.8 * (k / 30); const w = k * 0.86; const p = V(lp[0] + Math.cos(w) * 0.135 * t, lp[1] + 0.05 - 0.028 * t * t, Math.sin(w) * 0.135 * t); peg(f, [p, p.clone().add(V(0, 0.02, 0))], [0.009, 0], () => mix(0xe4e0cc, 0x9aa684, hash3(k, 1, 1) * 0.5), 4); }
  return finish(settle([...parts, f.build(true)], { span: [S.g], len: 0.95, ground: [foot.geo] }), []);
}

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

export function okinaebisu(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const cream = mix(belly, 0xf2dcb8, 0.4);
  const red = mix(body, 0xc83c14, 0.7);
  const W = 1.33;
  // 円すいの側面（少しふくらむ巻き）と、平たい底。5〜7番目が切れこみの帯
  const outer = [[0.372, 0.7], [0.4, 0.728], [0.422, 0.765], [0.44, 0.803], [0.45, 0.826], [0.457, 0.844], [0.464, 0.862], [0.478, 0.9], [0.49, 0.935], [0.482, 0.965], [0.38, 0.988], [0.22, 0.985], [0.14, 0.968]];
  const SLIT = 1.05; // 切れこみの長さ（ラジアン。約 1/6 巻き）
  const S = coil({
    W, outer, inner: [[0.095, 0.93], [0.09, 0.87], [0.15, 0.8], [0.27, 0.735]], A: [-0.27, 0.94, 0.16], F: [-0.1, -0.35, 0.85], mouthAt: [0.17, 0.235, 0.05],
    phis: whorls([[1, 20], [1, 14], [1, 10], [1, 8], [1, 7], [2, 9]]),
    mod: (a, i, [r, h]) => [i > 0 && i < 9 && i !== 5 ? r * (1 + (i % 2 ? 0.008 : -0.004) + 0.006 * Math.max(0, Math.sin(a * 24 + i))) : r, h, i === 5 ? Math.max(0, SLIT - a) : 0],
    lip: [{ k: 0, push: 0.008 }, { k: 0.08, push: 0.008 }, { k: 0.18, push: -0.006 }, { k: 0.3, a: 0.7 }],
    skip: (a, i) => a > TAU * 1.05 && i > 9 && i < outer.length + 3,
    hex: (a, v, zone, j) => {
      if (zone === 'lip') return j === 0 ? 0xf4e4c8 : j < 3 ? 0xf0ece4 : 0xb8a898;
      if (v > 9) return mix(cream, 0xfaf2e4, 0.6 + 0.3 * (Math.floor(v) % 2));
      return mix(mix(cream, red, 0.12 + 0.16 * (Math.floor(v) % 2)), fin, a > TAU * 3.1 ? 0.55 * hash3(Math.round(a * 3), 1, 1) : 0);
    },
    layers: [ // 赤橙の炎：斜めの筋が、巻きをまたいで流れる
      { f: (a, v) => (v > 9.2 || a > TAU * 3.1 ? -1 : Math.sin(a * 13 + v * 0.55 + 2.4 * noise(a * 2.1, v * 0.35, 4)) * 0.5 + 0.75 * noise(a * 3.4 + 9, v * 0.6, 7) - 0.42), hex: (h) => mix(h, red, 0.92) },
      { f: (a, v) => (v > 4 && v < 6 && a > SLIT && a < TAU * 2 ? 1 : -1), hex: (h) => mix(h, 0xf4dcb4, 0.4) }, // 切れこみのあとの帯
    ],
  });
  // 切れこみ：口のふちから奥へ、先の細い暗い筋
  for (let k = 0; k < 9; k++) {
    const q = [k, k + 1].map((i) => { const a = 0.004 + ((SLIT - 0.004) * i) / 9; const w = 0.021 * (1 - (i / 9) ** 3 * 0.75); return [-1, 1].map((e) => S.place(a, [0.459 * 1.022 + e * 0.009, 0.845 + e * w])); });
    const n = S.dir((SLIT * (k + 0.5)) / 9);
    f.tri(q[0][0], q[0][1], q[1][0], 0x4a2018, n); f.tri(q[0][1], q[1][1], q[1][0], 0x4a2018, n);
  }
  const skin = 0xe8c49a;
  const pale = 0xf4e4cc;
  const foot = crawl({ x0: -0.5, x1: 0.62, w: 0.24, h: 0.2, skin, pale, under: 0xf6ead6, k: 14, peak: 0.6, ruffle: 0.09 });
  const parts = [S.g, foot.geo, neck(S, [0.12, 0.08, 0], 0.15, skin, pale, 0.12), trunk(skin, pale, 0.17, 0.17)];
  parts.push(face(f, { x: 0.47, y: 0.14, r: 0.08, skin: 0xe0a878, pale, tip: 0xd88a68, feel: 0.24, feelHex: 0xe0a070, wide: 0.09, eye: 0.012 }));
  lid(f, [-0.36, 0.055, 0], [-0.1, 1, 0], 0.08, (j) => (j % 2 ? 0x8a5c34 : 0xa8784a), { thick: 0.012, dome: 0.2 });
  return finish(settle([...parts, f.build(true)], { span: [S.g], ground: [foot.geo] }), []);
}
