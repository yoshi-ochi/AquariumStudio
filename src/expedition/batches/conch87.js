import { Faces, smooth, hash3, mix, noise, peg, TAU, whorls, coil, whisker, ball, stalkEye, crawl, settle, finish, stalk, lerp } from './kit87.js';

/**
 * 第87弾：ソデボラの仲間（ピンクガイ・クモガイ・スイジガイ・マガキガイ）。参照なし型。値と出典は docs/model/batches/87.md。
 * 外唇の張り出しは、口に近づくほど断面を翼の形（wing）へ寄せて作る。殻口の細い形（gape）へ、唇の内側を平らに縮める。
 * 足は細く、後ろに爪の形のふた。目は太い柄の先にあり、柄は殻の前の切れこみから出る。
 */
/** 頭と足：細い足、長い吻、2本の目の柄、爪の形のふた。目の色 rings は外 → 内 */
function strombBody(f, { skin, pale, dot, under, x0, x1, w, h, headX, headY, headZ = 0, snout, eye, stalkLen, rings, band, snoutHex, spread = 0.13, claw = 0.2, up = 0.12, tip = null }) {
  const foot = crawl({ x0, x1, w, h, skin, pale, under, k: 24, peak: 0.6, ruffle: 0.04 });
  const parts = [foot.geo];
  // 吻：根元から前へのび、先が下を向く
  parts.push(stalk([[headX - 0.26, headY - 0.03, headZ], [headX, headY, headZ], [headX + snout * 0.6, headY - 0.02, headZ], [headX + snout, Math.max(0.035, headY - 0.1), headZ]], [[0.03, 0.035], [0.068, 0.072], [0.042, 0.045], [0.035, 0.038]], (j, i) => (j > 8 ? tip ?? mix(snoutHex, 0x3a2420, 0.4) : mix(mix(snoutHex, pale, 0.18 * hash3(i, j, 9)), dot, noise(j * 0.8, i * 1.1, 3) > 0.56 ? 0.6 : 0)), 8, 11));
  for (const s of [-1, 1]) {
    const b = [headX - 0.03, headY + 0.03, headZ + s * 0.05];
    stalkEye(f, [b, [b[0] + stalkLen * 0.4, b[1] + up * 0.35, b[2] + s * spread * 0.55], [b[0] + stalkLen * 0.75, b[1] + up * 0.8, b[2] + s * spread], [b[0] + stalkLen, b[1] + up * 1.15, b[2] + s * spread * 1.15]], eye * 0.62, eye, rings, snoutHex, { feeler: eye * 2.6, band });
  }
  // ふた：褐色の爪。足の後ろから斜め後ろへ
  const o = [x0 + 0.1, 0.05, 0];
  whisker(f, [o, [o[0] - claw * 0.45, 0.085, 0.012], [o[0] - claw * 0.85, 0.07, 0.03], [o[0] - claw * 1.1, 0.03, 0.045]], [0.026, 0.03, 0.02, 0], (j, i) => (i % 2 ? 0x4a2c18 : 0x6a4426), 4, 6);
  return parts;
}

/** 断面を口へ向けて翼の形へ寄せる。from は張り出しの始まる角度 */
const spreadTo = (wing, from, pow = 1.6) => (a, i, q) => { const t = a < from ? (1 - a / from) ** pow : 0; const w = wing[i]; return w && t > 0 ? [lerp(q[0], w[0], t), lerp(q[1], w[1], t)] : q; };

export function pinkugai(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const sand = mix(body, 0xe4cca0, 0.45);
  const cream = 0xf6ead4;
  const pink = mix(belly, 0xfad2c6, 0.9);
  const outer = [[0.13, 0.25], [0.19, 0.272], [0.262, 0.31], [0.268, 0.36], [0.255, 0.43], [0.23, 0.52], [0.195, 0.62], [0.15, 0.73], [0.1, 0.85], [0.055, 0.97]];
  const inner = [[0.02, 0.985], [0.035, 0.8], [0.065, 0.6], [0.095, 0.42]];
  const wing = [[0.16, 0.2], [0.33, 0.13], [0.47, 0.14], [0.55, 0.22], [0.58, 0.35], [0.57, 0.5], [0.52, 0.65], [0.42, 0.79], [0.26, 0.9], [0.09, 0.99]];
  const gape = [[0.12, 0.27], [0.15, 0.27], [0.185, 0.31], [0.195, 0.37], [0.19, 0.45], [0.175, 0.55], [0.155, 0.65], [0.13, 0.75], [0.09, 0.87], [0.05, 0.96], ...inner];
  const fl = spreadTo(wing, 1.5, 1.7);
  const NOB = 9;
  const S = coil({
    W: 1.5, outer, inner, A: [-0.96, 0.22, 0.1], F: [0.05, -0.66, 0.75], mouthAt: [0.06, 0.25, 0.08],
    phis: [0, 0.1, 0.25, 0.42, 0.62, 0.85, 1.1, 1.4, 1.7, ...whorls([[1, 27]]).slice(8), ...whorls([[1, 1], [1, 18], [1, 14], [1, 10], [1, 8], [1.4, 8]]).slice(2)],
    mod: (a, i, q) => {
      const [r, h] = fl(a, i, q);
      if (i >= outer.length) return [r, h];
      const wave = a < 1.1 && i > 1 ? 0.016 * Math.sin(i * 2.2) * (1 - a / 1.1) : 0;
      const knob = i === 2 ? 0.1 * Math.max(0, Math.cos(a * NOB)) : 0;
      return [r * (1 + knob + (i > 3 ? (i % 2 ? 0.012 : -0.01) : 0)) + wave, h];
    },
    lip: [{ k: 0, push: 0.018 }, { k: 0.1, push: 0.022, to: gape }, { k: 0.45, push: 0.006, to: gape }, { k: 0.88, push: -0.01, to: gape }, { k: 1, push: -0.07, to: gape }],
    hex: (a, v, zone, j) => {
      const i = Math.floor(v);
      if (zone === 'lip') return i >= outer.length - 2 && j < 99 ? mix(cream, pink, 0.25) : j === 99 ? 0xc8606a : j === 0 ? cream : j === 1 ? mix(pink, 0xfbd8c4, 0.55) : j === 2 ? pink : mix(pink, 0xee8f90, 0.3);
      if (i >= outer.length) return a > TAU * 2.5 ? sand : pink; // 頂は殻の色
      const n = noise(Math.cos(a) * 3 + a, v * 0.7, Math.sin(a) * 3);
      return mix(mix(sand, fin, 0.5 * n + (i % 2 ? 0.1 : 0)), cream, a < 0.5 ? 0.5 : 0.18);
    },
    skip: (a, i) => a > TAU * 1.2 && i > 5 && i < outer.length + 2,
  });
  for (let k = 0; k < 30; k++) { // 肩のとげ：太い円すい。巻きが古いほど小さい
    const a = 1.05 + (k / NOB) * TAU;
    const s = S.size(a);
    if (s < 0.16) break;
    const { p } = S.at(a, 2, -0.03 * s);
    const d = S.dir(a).addScaledVector(S.A, 0.42).normalize();
    const L = (k < 7 ? 0.16 : 0.13) * s * (0.85 + 0.3 * hash3(k, 2, 4)) + 0.03 * s;
    peg(f, [p, p.clone().addScaledVector(d, L * 0.55), p.clone().addScaledVector(d, L)], [0.06 * s, 0.032 * s, 0], (j) => mix(sand, cream, 0.35 + 0.4 * j), 6, k);
  }
  const skin = 0x8a7a60;
  const parts = [S.g, ...strombBody(f, { skin, pale: 0xb8a884, dot: 0x4a3c2c, under: 0xe4d4b4, x0: -0.3, x1: 0.3, w: 0.12, h: 0.16, headX: 0.34, headY: 0.15, headZ: 0.04, snout: 0.24, eye: 0.028, stalkLen: 0.2, rings: [0xf0e2b0, 0xe8b838, 0x2a2010], band: 0x5a4a34, snoutHex: 0x7a6a4c, spread: 0.12, claw: 0.2, tip: 0x3a2c20 })];
  parts.push(stalk([[0.05, 0.1, 0.03], [0.06, 0.18, 0.05], [0.06, 0.27, 0.06]], [[0.13, 0.07], [0.15, 0.075], [0.13, 0.05]], (j, i) => mix(skin, 0xd89a58, 0.22 + 0.15 * hash3(i, j, 1)), 9, 5));
  return finish(settle([...parts, f.build(true)], { span: [S.g], ground: [parts[1]] }), []);
}

/** 突起の生えた殻（クモガイ・スイジガイ）。horns：[付け根の [r, h], 途中と先の [r, h, 背への反り], 太さ] を断面の座標で */
function spider(c, T) {
  const f = new Faces();
  const { outer, inner, wing, gape, A, F, mouthAt } = T;
  const fl = spreadTo(wing, T.from, 1.7);
  const S = coil({
    W: T.W, outer, inner, A, F, mouthAt,
    phis: [0, 0.1, 0.25, 0.45, 0.7, 1, 1.35, 1.7, ...whorls([[1, 25]]).slice(7), ...whorls([[1, 1], [1, 16], [1, 12], [1, 9], [1.6, 9]]).slice(2)],
    mod: (a, i, q) => {
      const [r, h] = fl(a, i, q);
      if (i >= outer.length) return [r, h];
      return [r * (1 + (i % 2 ? 0.014 : -0.01) + T.knob(a, i)), h];
    },
    lip: [{ k: 0, push: 0.016 }, { k: 0.1, push: 0.018, to: gape }, { k: 0.5, push: 0.006, to: gape }, { k: 0.9, push: -0.008, to: gape }, { k: 1, push: -0.06, to: gape }],
    hex: (a, v, zone, j) => {
      const i = Math.floor(v);
      if (zone === 'lip') return i >= outer.length - 2 && j < 99 ? mix(T.pink, 0xf4e8d2, 0.75) : j === 99 ? T.throat : j < 2 ? mix(T.pink, 0xfcf0e0, 0.45) : j === 2 ? T.pink : mix(T.pink, T.throat, 0.45);
      if (i >= outer.length) return a > TAU * 2.5 ? T.skin(a, 1.5, 1) : T.pink; // 頂は殻の色
      return T.skin(a, v, i);
    },
    layers: T.layers ?? [],
    skip: (a, i) => a > TAU * 1.2 && i > 5 && i < outer.length + 2,
  });
  // 突起：断面の座標（口の面）で描き、背（-F）へ反らせる。下（口）の側は内側の色、開いた溝の跡に筋を入れる
  const at = ([r, h, up = 0]) => S.place(0, [r, h]).addScaledVector(S.F, -up);
  T.horns.forEach(({ p, w, n = 6 }, k) => {
    const pts = p.map(at);
    const curve = pts.length;
    whisker(f, pts, [w, w * 0.92, w * 0.7, w * 0.42, w * 0.12], (j, i) => {
      const t = j / 7;
      return i % n < 2 ? mix(T.pink, 0xfcf0e0, 0.4 + 0.3 * t) : mix(T.horn, T.hornTip, t * 0.8 + 0.2 * hash3(j, i, k));
    }, n, 7 + (curve > 4 ? 2 : 0));
  });
  return { f, S };
}

export function kumogai(c) {
  const { body, belly, fin } = c.colors;
  const base = mix(body, 0xe8d8bc, 0.35);
  const brown = mix(fin, 0x7a4c30, 0.5);
  const peach = mix(belly, 0xf2b088, 0.4);
  const outer = [[0.12, 0.24], [0.17, 0.262], [0.222, 0.3], [0.232, 0.345], [0.222, 0.41], [0.2, 0.49], [0.17, 0.58], [0.13, 0.68], [0.09, 0.78], [0.05, 0.88]];
  const inner = [[0.018, 0.89], [0.03, 0.73], [0.055, 0.55], [0.085, 0.38]];
  const wing = [[0.13, 0.17], [0.23, 0.12], [0.33, 0.15], [0.4, 0.23], [0.425, 0.34], [0.42, 0.46], [0.39, 0.58], [0.32, 0.7], [0.2, 0.8], [0.08, 0.89]];
  const gape = [[0.11, 0.255], [0.135, 0.255], [0.16, 0.29], [0.17, 0.34], [0.165, 0.41], [0.155, 0.49], [0.135, 0.58], [0.11, 0.67], [0.08, 0.77], [0.045, 0.87], ...inner];
  const { f, S } = spider(c, {
    W: 1.55, outer, inner, wing, gape, from: 1.4, A: [-0.97, 0.2, 0.06], F: [0.04, -0.8, 0.56], mouthAt: [0.04, 0.2, 0.05],
    pink: peach, throat: 0xc87858, horn: mix(base, brown, 0.25), hornTip: 0xf4e4c8,
    knob: (a, i) => (i === 2 || i === 3 ? 0.13 * Math.max(0, Math.cos(a * 5 - 0.5)) ** 2 : i === 5 ? 0.05 * Math.max(0, Math.cos(a * 5 - 0.5)) : 0),
    skin: (a, v, i) => mix(mix(base, brown, 0.42 * noise(Math.cos(a) * 3 + a, v * 0.8, Math.sin(a) * 3)), 0xf4e8d2, i % 2 ? 0.25 : 0),
    layers: [{ f: (a, v) => (a > TAU * 1.2 ? -1 : noise(a * 5.5, v * 1.1, 3) - 0.62), hex: (h) => mix(h, brown, 0.62) }],
    horns: [ // 7本：頂の側へ1本、外唇に5本、前の水管溝が1本（曲がって長い）
      { w: 0.05, p: [[0.17, 0.2], [0.23, 0.08, 0.02], [0.25, -0.06, 0.07], [0.22, -0.2, 0.15]] },
      { w: 0.052, p: [[0.33, 0.2], [0.44, 0.1, 0.03], [0.53, 0.01, 0.1], [0.58, -0.07, 0.2]] },
      { w: 0.05, p: [[0.38, 0.33], [0.5, 0.28, 0.03], [0.61, 0.24, 0.1], [0.68, 0.19, 0.21]] },
      { w: 0.05, p: [[0.38, 0.45], [0.5, 0.45, 0.03], [0.6, 0.44, 0.1], [0.67, 0.4, 0.21]] },
      { w: 0.048, p: [[0.35, 0.57], [0.46, 0.61, 0.03], [0.56, 0.63, 0.1], [0.63, 0.6, 0.2]] },
      { w: 0.046, p: [[0.27, 0.69], [0.36, 0.77, 0.03], [0.45, 0.82, 0.09], [0.52, 0.81, 0.18]] },
      { w: 0.046, p: [[0.07, 0.84], [0.06, 0.97, 0.01], [0.02, 1.1, 0.05], [-0.06, 1.2, 0.11]] },
    ],
  });
  const skin = 0x7a6a48;
  const parts = [S.g, ...strombBody(f, { skin, pale: 0xb0a070, dot: 0x3c3424, under: 0xe0d2b0, x0: -0.3, x1: 0.26, w: 0.1, h: 0.13, headX: 0.32, headY: 0.13, headZ: 0.06, snout: 0.2, eye: 0.026, stalkLen: 0.24, rings: [0xf2ead0, 0xe0a030, 0x2a2010], band: 0x4a4028, snoutHex: 0x76684a, spread: 0.13, claw: 0.18, up: 0.13 })];
  parts.push(stalk([[0, 0.08, 0.03], [0.02, 0.15, 0.05], [0.03, 0.22, 0.06]], [[0.11, 0.06], [0.13, 0.065], [0.11, 0.045]], (j, i) => mix(skin, 0xb8a070, 0.25 * hash3(i, j, 1)), 9, 5));
  return finish(settle([...parts, f.build(true)], { len: 1.06, ground: [parts[1]] }), []);
}

export function suijigai(c) {
  const { body, belly, fin } = c.colors;
  const base = mix(body, 0xf0e4cc, 0.4);
  const brown = mix(fin, 0x6a3c22, 0.5);
  const rose = mix(belly, 0xe8a088, 0.4);
  const outer = [[0.12, 0.25], [0.18, 0.275], [0.242, 0.32], [0.248, 0.37], [0.235, 0.44], [0.208, 0.52], [0.175, 0.6], [0.135, 0.69], [0.09, 0.78], [0.05, 0.87]];
  const inner = [[0.018, 0.88], [0.03, 0.73], [0.055, 0.56], [0.085, 0.4]];
  const wing = [[0.13, 0.2], [0.22, 0.16], [0.3, 0.19], [0.355, 0.26], [0.375, 0.36], [0.37, 0.48], [0.34, 0.6], [0.28, 0.71], [0.18, 0.8], [0.08, 0.88]];
  const gape = [[0.11, 0.265], [0.135, 0.268], [0.165, 0.3], [0.175, 0.35], [0.17, 0.42], [0.16, 0.5], [0.14, 0.59], [0.115, 0.68], [0.08, 0.77], [0.045, 0.86], ...inner];
  const { f, S } = spider(c, {
    W: 1.6, outer, inner, wing, gape, from: 1.4, A: [-0.98, 0.16, 0.04], F: [0.03, -0.86, 0.45], mouthAt: [0.04, 0.2, 0.04],
    pink: rose, throat: 0xa85a48, horn: mix(base, brown, 0.12), hornTip: 0xf8eeda,
    knob: (a, i) => (i === 2 || i === 3 ? 0.1 * Math.max(0, Math.cos(a * 4 - 0.8)) ** 2 : i === 5 || i === 7 ? 0.045 * Math.max(0, Math.cos(a * 4 - 0.8)) : 0),
    skin: (a, v, i) => mix(base, 0xfaf2e0, i % 2 ? 0.4 : 0.05),
    layers: [{ f: (a, v) => (a > TAU * 1.2 ? -1 : 0.62 * noise(a * 7, v * 1.3, 3) + 0.4 * noise(a * 15, v * 0.5, 9) - 0.56), hex: (h) => mix(h, brown, 0.7) }],
    horns: [ // 6本：後ろの2本は左右へ、外唇に2本、前の2本も左右へ曲がり、「水」の形に開く
      { w: 0.05, p: [[0.12, 0.2], [0.09, 0.06, 0.02], [0, -0.05, 0.05], [-0.15, -0.11, 0.08], [-0.3, -0.1, 0.12]] },
      { w: 0.056, p: [[0.27, 0.24], [0.36, 0.11, 0.02], [0.44, -0.01, 0.06], [0.54, -0.1, 0.13], [0.66, -0.12, 0.2]] },
      { w: 0.056, p: [[0.33, 0.36], [0.45, 0.32, 0.02], [0.56, 0.27, 0.06], [0.67, 0.2, 0.13], [0.76, 0.1, 0.2]] },
      { w: 0.056, p: [[0.33, 0.56], [0.44, 0.6, 0.02], [0.55, 0.62, 0.06], [0.67, 0.6, 0.12], [0.77, 0.53, 0.2]] },
      { w: 0.052, p: [[0.21, 0.73], [0.29, 0.86, 0.02], [0.38, 0.96, 0.05], [0.5, 1.02, 0.11], [0.62, 0.99, 0.18]] },
      { w: 0.05, p: [[0.06, 0.82], [0.04, 0.96, 0.01], [-0.04, 1.07, 0.04], [-0.17, 1.12, 0.08], [-0.31, 1.08, 0.12]] },
    ],
  });
  const skin = 0x7a5a42;
  const parts = [S.g, ...strombBody(f, { skin, pale: 0xb89470, dot: 0x40281c, under: 0xe8d4b8, x0: -0.3, x1: 0.26, w: 0.1, h: 0.13, headX: 0.32, headY: 0.13, headZ: 0.05, snout: 0.18, eye: 0.026, stalkLen: 0.22, rings: [0xf4ead8, 0xd87838, 0x2a1810], band: 0x4a3020, snoutHex: 0x7c5c44, spread: 0.12, claw: 0.18, up: 0.12 })];
  parts.push(stalk([[0, 0.08, 0.02], [0.02, 0.15, 0.04], [0.03, 0.22, 0.05]], [[0.11, 0.06], [0.13, 0.065], [0.11, 0.045]], (j, i) => mix(skin, 0xc09a78, 0.25 * hash3(i, j, 1)), 9, 5));
  return finish(settle([...parts, f.build(true)], { len: 1.06, ground: [parts[1]] }), []);
}

export function magakigai(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const cream = mix(body, 0xf2e8d0, 0.5);
  const brown = mix(fin, 0x9a5c2c, 0.5);
  const orange = mix(belly, 0xe8602c, 0.5);
  const outer = [[0.15, 0.135], [0.2, 0.15], [0.248, 0.178], [0.27, 0.225], [0.272, 0.3], [0.26, 0.4], [0.24, 0.5], [0.212, 0.61], [0.178, 0.72], [0.138, 0.83], [0.098, 0.92], [0.06, 1]];
  const inner = [[0.022, 1], [0.03, 0.84], [0.06, 0.65], [0.1, 0.45], [0.135, 0.26]];
  const S = coil({
    W: 1.4, outer, inner, A: [-0.97, 0.2, 0.04], F: [0.04, -0.8, 0.58], mouthAt: [0.05, 0.25, 0.08],
    phis: whorls([[1, 28], [1, 18], [1, 12], [1, 9], [1.6, 9]]),
    mod: (a, i, [r, h]) => {
      if (i >= outer.length) return [r, h];
      const flare = a < 0.8 ? 0.13 * (1 - a / 0.8) ** 1.5 * smooth(0, 4, i) : 0;
      const notch = i === 9 && a < 0.35 ? -0.16 * (1 - a / 0.35) : 0; // 目の出る切れこみ
      return [r * (1 + flare + notch + (a > TAU ? 0.03 * Math.max(0, Math.cos(a * 11)) * (i < 4 ? 1 : 0) : 0)), h];
    },
    lip: [{ k: 0, push: 0.01 }, { k: 0.08, push: 0.01 }, { k: 0.2, push: -0.008 }, { k: 0.34, a: 0.3 }, { k: 0.5, a: 0.8 }],
    hex: (a, v, zone, j) => {
      const i = Math.floor(v);
      if (zone === 'lip') return i >= outer.length - 1 ? (j < 3 ? 0x2c1812 : orange) : j === 0 ? 0xf6e4c8 : j === 99 ? 0x9a3418 : mix(orange, 0xf49058, 0.35 - 0.12 * j);
      if (i >= outer.length) return a > TAU * 2.5 ? cream : 0x2c1812; // 頂は殻の色
      return mix(cream, brown, a > TAU ? 0.25 * hash3(Math.round(a * 4), i, 1) : 0.05 + 0.12 * noise(a * 3, v, 1));
    },
    skip: (a, i) => a > TAU * 1.1 && i > 4 && i < outer.length + 3,
    layers: [{ f: (a, v) => { // 褐色のとぎれた帯：山形の筋が、白い帯で区切られる
      if (a > TAU * 1.1 || v < 1) return -1;
      const band = Math.abs(((v + 0.3) % 2.6) - 1.3);
      return 0.95 - band * 0.8 - 0.75 * Math.abs(Math.sin(a * 6.5 + band * 1.3 + 0.8 * noise(a * 3, v, 2))) - 0.12;
    }, hex: brown }],
  });
  ball(f, S.O.clone().addScaledVector(S.A, -0.03), 0.026, mix(cream, brown, 0.12)); // 頂：軸の穴をふさぐ
  const skin = 0x8a8a58;
  const parts = [S.g, ...strombBody(f, { skin, pale: 0xd0cc9c, dot: 0x4c5030, under: 0xf0e8cc, x0: -0.3, x1: 0.32, w: 0.12, h: 0.15, headX: 0.42, headY: 0.15, headZ: 0.05, snout: 0.34, eye: 0.036, stalkLen: 0.3, rings: [0xf4f0dc, 0xe8c040, 0x6a4a18], band: 0x5a6038, snoutHex: 0xa8a468, spread: 0.14, claw: 0.22, up: 0.17, tip: 0xd88858 })];
  parts.push(stalk([[0.02, 0.09, 0.03], [0.04, 0.17, 0.06], [0.05, 0.27, 0.08]], [[0.13, 0.08], [0.15, 0.085], [0.13, 0.05]], (j, i) => mix(skin, 0xc8c490, 0.25 * hash3(i, j, 1)), 9, 5));
  return finish(settle([...parts, f.build(true)], { span: [S.g], ground: [parts[1]] }), []);
}
