import { pipe, pit, smooth } from './reptile84.js';
import { Faces, cheek, crown, decal, mix, snake, span } from './snakeKit84.js';

/** 第84弾のヘビ（ニシキヘビ・ボア・ムチヘビ・コブラ・ガラガラヘビ）。数値と出典は docs/model/batches/84.md */

/** 菱形の開き具合：step ごとに 閉 → 開 → 閉 と繰り返す折れ線（s を a から数える） */
const zig = (s, a, step) => (Math.round((s - a) / step) % 2 ? 1 : 0);

/** アミメニシキヘビ：太く長い体。背の菱形を黒でふちどり、外に黄色い縁、菱形の間の脇に白い斑。頭に細い黒い線 */
export function amimenishiki(c) {
  const [a, b, N] = [0.05, 0.95, 52];
  const step = (b - a) / N;
  const tan = mix(c.colors.body, 0xb08c50, 0.4);
  const black = mix(c.colors.fin, 0x14120f, 0.5);
  const gold = 0xd8a838;
  const hs = 0.958;
  const inHead = (s) => s > hs;
  const op = (s) => (s < a || s > b ? 0.3 : zig(s, a, step));
  return snake({
    path: [[0.1, -0.5], [-0.2, -0.56], [-0.5, -0.46], [-0.64, -0.22], [-0.5, 0.0], [-0.2, 0.05], [0.12, -0.05], [0.42, -0.14], [0.68, -0.04], [0.74, 0.2], [0.54, 0.37], [0.22, 0.42], [0.04, 0.58], [0.14, 0.8], [0.42, 0.87], [0.72, 0.78], [0.96, 0.62, 0.03], [1.18, 0.57, 0.07]],
    R: [[0, 1.2], [0.05, 6], [0.12, 11], [0.25, 18], [0.42, 23.5], [0.62, 24.5], [0.8, 19], [0.92, 13]],
    head: { L: 0.042, neck: 11, w: 14, t: 9.6, b: 9, type: 'broad', opt: { sq: 0.7 } },
    rings: [0, 0.025, ...span(a, b, N + 1), hs],
    zones: () => [
      { n: 1, to: (s) => (inHead(s) ? 5 : 35 * op(s)), hex: (s, d, h) => (inHead(s) ? black : mix(tan, 0x8a6c40, 0.6 * h)) },
      { n: 1, to: (s) => (inHead(s) ? 50 : 12 + 42 * op(s)), hex: (s, d, h) => (inHead(s) ? mix(gold, tan, 0.35 + 0.3 * h) : black) },
      { n: 1, to: (s) => (inHead(s) ? 80 : 20 + 44 * op(s)), hex: (s, d, h) => (inHead(s) ? mix(gold, tan, 0.4 + 0.3 * h) : gold) },
      { n: 1, to: (s) => (inHead(s) ? 102 : 100), hex: (s, d, h) => mix(tan, inHead(s) ? c.colors.belly : 0x7e7a60, 0.3 + 0.4 * h) },
      { n: 1, to: () => 126, hex: (s, d, h) => mix(tan, c.colors.belly, 0.35 + 0.35 * h) },
      { n: 1, to: () => 180, hex: (s, d, h) => mix(c.colors.belly, tan, 0.2 * h) },
    ],
    eye: { k: 0.64, deg: 62, r: 2.6, lid: tan, iris: 0xd88a2a, pupil: 'slit' },
    dress: (x) => {
      cheek(x, [[0.56, 76, 83], [0.4, 82, 92], [0.2, 88, 100]], black);
      const f = new Faces();
      for (let i = 0; i <= N; i += 2) for (const q of [1, -1]) { // 菱形の間：黒い三角の中に白い斑
        const s = a + i * step;
        const k = s < 0.16 ? 0.7 : 1;
        decal(x.on, s, 68, q, [[0, -36], [step * 0.86 * k, 4], [0, 26], [-step * 0.86 * k, 4]], black, 0.0009, f);
        decal(x.on, s, 73, q, [[0, -15], [step * 0.4 * k, 0], [0, 14], [-step * 0.4 * k, 0]], 0xf0ead6, 0.0018, f);
      }
      x.parts.push(f.build(true));
    },
  });
}

/** ボールニシキヘビ：短く太い体を輪に丸め、小さな頭を自分の体にのせる。濃い褐色に、丸く大きな淡い斑 */
export function ballpython(c) {
  const dark = mix(c.colors.body, 0x231811, 0.4);
  const pale = mix(c.colors.fin, 0xc89a58, 0.4);
  const hs = 0.934;
  const N = 46;
  const idx = (s) => Math.round((s / hs) * (N - 1));
  // 開く・閉じるの並び（不ぞろいな大きさ）：脇の淡い斑と、背の細い淡い斑
  const side = [0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1];
  const back = [0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 0];
  const S1 = (s, q) => (s < 0.05 || s > hs - 0.01 ? 0 : side[(idx(s) + (q > 0 ? 0 : 5)) % 12]);
  const S2 = (s) => (s < 0.05 || s > hs - 0.01 ? 0 : back[idx(s) % 12]);
  const polar = (deg, rx, rz, y = 0) => [Math.cos((deg * Math.PI) / 180) * rx, Math.sin((deg * Math.PI) / 180) * rz, y];
  return snake({
    path: [polar(-455, 0.2, 0.1), polar(-415, 0.3, 0.16), polar(-370, 0.34, 0.2), polar(-325, 0.42, 0.3), polar(-285, 0.52, 0.42), polar(-240, 0.62, 0.5), polar(-190, 0.66, 0.5), polar(-145, 0.66, 0.5), polar(-108, 0.68, 0.52), [0.1, -0.52, 0.03], [0.36, -0.42, 0.16], [0.52, -0.24, 0.3], [0.68, -0.06, 0.33], [0.92, 0.02, 0.25]],
    R: [[0, 2], [0.03, 10], [0.08, 19], [0.16, 29], [0.3, 40], [0.5, 45], [0.68, 40], [0.82, 28], [0.9, 19]],
    head: { L: 0.066, neck: 15.5, w: 19.5, t: 13.5, b: 11.5, type: 'broad', opt: { sq: 0.6 } },
    rings: span(0, hs, N), low: 0.8,
    zones: () => [
      { n: 1, to: (s) => (s > hs ? 30 : 13 * S2(s)), hex: (s, d, h) => (s > hs ? mix(dark, 0x120c08, 0.5 * h) : mix(pale, 0xe0bc7c, 0.4 * h)) },
      { n: 1, to: (s, q) => (s > hs ? 52 : 52 - 22 * S1(s, q)), hex: (s, d, h) => mix(dark, 0x140d08, 0.5 * h) },
      { n: 2, to: (s, q) => (s > hs ? 72 : 52 + 52 * S1(s, q)), hex: (s, d, h) => (s > hs ? pale : d < 62 ? mix(pale, 0xe2c084, 0.5) : mix(pale, 0xa8764a, 0.5 * h)) },
      { n: 1, to: (s) => (s > hs ? 102 : 116), hex: (s, d, h) => (s > hs ? mix(dark, pale, d < 88 ? 0.1 : 0.55) : mix(dark, pale, 0.12 + 0.15 * h)) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(c.colors.belly, 0xffffff, 0.2 * h) },
    ],
    eye: { k: 0.66, deg: 66, r: 3.4, lid: dark, iris: 0x4a3220, pupil: 'slit' },
    dress: ({ on, h, parts }) => {
      const f = new Faces();
      for (let i = 4; i < N - 3; i++) for (const q of [1, -1]) { // 淡い斑の中の濃い点
        const s = (i / (N - 1)) * hs;
        if (S1(s, q) && S1(s + hs / (N - 1), q) && !S1(s - hs / (N - 1), q)) decal(on, s + 0.5 * (hs / (N - 1)), 74, q, [[0.0055, 0], [0, 8], [-0.0055, 0], [0, -8]], dark, 0.0012, f);
      }
      parts.push(f.build(true));
      for (const q of [1, -1]) for (const k of [0.8, 0.87]) parts.push(pit(on(h(k), 92, q, 0.0002), 0.0011, pale, 0x1a100a, 5)); // くちびるのピット
    },
  });
}

/** エメラルドツリーボア：枝にかけるように体を細かく折り返し、いちばん上に頭をのせる。背に白い稲妻、腹は黄色 */
export function emeraldboa(c) {
  const green = mix(c.colors.body, 0x1f9a44, 0.4);
  const deep = mix(green, 0x0c5a2a, 0.55);
  const white = c.colors.fin;
  const yellow = c.colors.belly;
  const hs = 0.942;
  const N = 57;
  const idx = (s) => Math.round((s / hs) * (N - 1));
  const bolt = [1, 44, 2, 1, 0, 30, 1, 60, 3, 0, 1, 38];
  const op = (s, q) => (s < 0.06 || s > hs - 0.02 ? 2 : bolt[(idx(s) + (q > 0 ? 0 : 1)) % 12]);
  return snake({
    path: [[-0.92, 0.1], [-0.96, -0.08], [-0.86, -0.25], [-0.7, -0.2], [-0.62, 0.04], [-0.5, 0.26], [-0.3, 0.25], [-0.2, 0.02], [-0.1, -0.22], [0.1, -0.27], [0.24, -0.08], [0.3, 0.16], [0.48, 0.29], [0.66, 0.16], [0.68, -0.08, 0.03], [0.58, -0.26, 0.11], [0.38, -0.27, 0.24], [0.26, -0.1, 0.32], [0.4, 0.03, 0.34], [0.64, 0.02, 0.27]],
    R: [[0, 1.5], [0.04, 6], [0.1, 11], [0.2, 18], [0.35, 23], [0.55, 24], [0.72, 19], [0.86, 13]],
    head: { L: 0.058, neck: 11.5, w: 19.5, t: 13.5, b: 12, type: 'viper', opt: { sq: 0.5 } },
    rings: span(0, hs, N), wide: 0.92, low: 1,
    zones: () => [
      { n: 1, to: (s, q) => (s > hs ? 26 : op(s, q)), hex: (s, d, h) => (s > hs ? mix(green, deep, 0.4 * h) : white) },
      { n: 1, to: () => 60, hex: (s, d, h) => mix(green, deep, 0.15 + 0.5 * h) },
      { n: 1, to: () => 86, hex: (s, d, h) => mix(green, 0x4cc060, 0.5 * h) },
      { n: 1, to: (s) => (s > hs ? 102 : 116), hex: (s, d, h) => mix(green, yellow, s > hs ? 0.35 : 0.2 + 0.25 * h) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(yellow, 0xf4f0a0, 0.5 * h) },
    ],
    eye: { k: 0.6, deg: 58, r: 3.2, lid: deep, iris: 0xd8c84a, pupil: 'slit' },
    dress: ({ on, h, parts }) => { // くちびるの大きなピットの列
      for (const q of [1, -1]) {
        for (const k of [0.68, 0.78, 0.88]) parts.push(pit(on(h(k), 90, q, 0.0002), 0.0014, yellow, 0x1c3a1c, 5));
        for (const k of [0.5, 0.62, 0.74]) parts.push(pit(on(h(k), 113, q, 0.0002), 0.0013, yellow, 0x1c3a1c, 5));
      }
    },
  });
}

/** ハナナガムチヘビ：むちのように細い体、長くとがって先が少し出る吻、横長のひとみ、体の下の縁の黄色い線 */
export function muchihebi(c) {
  const green = c.colors.body;
  const deep = mix(green, 0x2f8a34, 0.6);
  const yellow = mix(c.colors.fin, 0xf4e860, 0.3);
  const hs = 0.956;
  return snake({
    path: [[0, 0], [0.16, 0.07], [0.33, 0.06], [0.48, -0.06], [0.64, -0.11], [0.8, -0.02], [0.93, 0.09], [1.08, 0.11, 0.005], [1.2, 0.01, 0.045], [1.24, -0.09, 0.12], [1.33, -0.1, 0.19], [1.43, -0.03, 0.225], [1.56, 0, 0.215]],
    R: [[0, 0.7], [0.1, 2.2], [0.25, 4.4], [0.4, 6.8], [0.6, 8.6], [0.78, 7.6], [0.9, 5.4]],
    head: { L: 0.044, neck: 4.6, w: 7.4, t: 6, b: 4.8, type: [[0.1, 0.84, 0.9, 0.9], [0.28, 1, 1, 1], [0.44, 0.92, 0.96, 0.86], [0.58, 0.64, 0.66, 0.66], [0.78, 0.4, 0.42, 0.42], [1, 0.12, 0.16, 0.1]], rings: [0.1, 0.22, 0.34, 0.45, 0.56, 0.7, 0.85, 1], nose: [0.86, 62], noseR: 0.4, gape: 0.24 },
    n: 44, wide: 0.9,
    zones: () => [
      { n: 2, to: () => 56, hex: (s, d, h) => mix(green, deep, 0.15 + 0.45 * h) },
      { n: 1, to: (s) => (s > hs ? 102 : 116), hex: (s, d, h) => mix(green, 0x86dc6a, 0.45 * h) },
      { n: 1, to: (s) => (s > hs ? 112 : 136), hex: (s, d, h) => (s > hs ? mix(c.colors.belly, 0xf0f4d0, 0.4) : yellow) },
      { n: 1, to: () => 180, hex: (s, d, h) => mix(c.colors.belly, green, 0.1 + 0.2 * h) },
    ],
    eye: { k: 0.5, deg: 68, r: 2.4, lid: deep, iris: 0xe4cc48, pupil: 'bar' },
    dress: (x) => { // 首のうろこの間に見える、黒と白の斜めの模様と、目の前後の細い線
      cheek(x, [[0.92, 74, 86], [0.76, 70, 84], [0.6, 70, 82]], mix(deep, 0x1c4a1c, 0.4));
      const f = new Faces();
      for (let i = 0; i < 9; i++) for (const q of [1, -1]) {
        const s = hs - 0.012 - i * 0.0125;
        const w = 1 - i * 0.06;
        decal(x.on, s, 62 + (i % 2) * 14, q, [[0.0032 * w, -14], [0.001, 14], [-0.0028 * w, 14], [0, -14]], i % 2 ? 0xf0f0e0 : 0x16201a, 0.0005, f);
      }
      x.parts.push(f.build(true));
    },
  });
}

/** キングコブラ：上体を立て、細長いフードを広げる。頭の大きなうろこ、体の淡い帯、黄色みののど */
export function kingcobra(c) {
  const olive = mix(c.colors.body, 0x4a4428, 0.4);
  const dark = mix(c.colors.fin, 0x1e1b10, 0.4);
  const pale = mix(c.colors.belly, 0xe0cc88, 0.4);
  const hs = 0.958;
  const [a, b, N] = [0.05, 0.72, 23]; // 帯：広い暗い部分と、せまい淡い帯
  const bands = Array.from({ length: N }, (_, i) => a + ((b - a) * i) / N).flatMap((s) => [s, s + ((b - a) / N) * 0.3]);
  const inBand = (s) => s > a && s < b && (((s - a) / (b - a)) * N) % 1 < 0.3;
  const up = span(b, hs, 14);
  const raised = [[0.74, 1.2], [0.782, 1.9], [0.82, 3.1], [0.86, 4.2], [0.896, 4.1], [0.925, 2.5], [0.946, 1.3]]; // フード：[位置, 幅の倍率]
  const wide = (s) => { if (s <= 0.7) return 1.06; let [p, w0] = [0.7, 1.06]; for (const [q, w] of [...raised, [1, 1.06]]) { if (s <= q) return w0 + ((w - w0) * (s - p)) / (q - p); [p, w0] = [q, w]; } return 1.06; };
  const hood = (s) => smooth(0.75, 0.8, s) * smooth(0.95, 0.92, s);
  return snake({
    path: [[-0.95, 0.12], [-0.76, 0.02], [-0.58, 0.05], [-0.44, 0.22], [-0.24, 0.27], [-0.1, 0.12], [-0.14, -0.1], [-0.06, -0.27], [0.16, -0.28], [0.3, -0.12], [0.36, 0, 0.03], [0.43, 0.02, 0.17], [0.44, 0, 0.38], [0.44, 0, 0.55], [0.5, 0, 0.66], [0.63, 0, 0.675]],
    R: [[0, 1], [0.05, 4.5], [0.12, 8], [0.25, 13], [0.45, 17], [0.65, 16.5], [0.74, 14], [0.8, 10.5], [0.9, 9], [0.94, 9.5]],
    keys: [0, 0.05, 0.12, 0.25, 0.45, 0.65, 0.7, 0.74, 0.782, 0.82, 0.86, 0.896, 0.925, 0.946, hs],
    wide, low: 0.9,
    head: { L: 0.042, neck: 9.5, w: 14, t: 9.5, b: 8.5, type: 'broad', opt: { sq: 0.9 } },
    rings: [0, 0.025, ...bands, ...up],
    zones: () => [
      { n: 2, to: (s) => (s > hs ? 50 : 66), hex: (s, d, h) => (s > hs ? mix(olive, 0x7a7048, 0.3 * h) : inBand(s) ? mix(pale, olive, 0.25) : mix(olive, dark, 0.15 + 0.5 * h)) },
      { n: 1, to: (s) => (s > hs ? 102 : 104), hex: (s, d, h) => (s > hs ? mix(olive, pale, 0.4) : inBand(s) ? pale : mix(olive, dark, 0.2 + 0.4 * h)) },
      { n: 2, to: () => 180, hex: (s, d, h, q, j) => (s > 0.92 ? mix(pale, 0xe8c050, 0.45) : hood(s) > 0 && j % 5 === 0 ? mix(pale, dark, 0.65) : mix(pale, olive, 0.12 + 0.25 * h)) },
    ],
    eye: { k: 0.62, deg: 64, r: 3, lid: dark, iris: 0x9a7a3a },
    dress: ({ S, h, on, parts }) => {
      const f = new Faces(); // フードの背の、淡い山形の筋
      for (const [s, w] of [[0.905, 0.007], [0.87, 0.0075], [0.832, 0.007]]) for (const q of [1, -1]) {
        const A = [[s, 0], [s - 0.011, 34], [s - 0.03, 74]];
        for (let i = 0; i < 2; i++) {
          const [p, r] = [A[i], A[i + 1]];
          const P = [[p[0], p[1]], [r[0], r[1]], [r[0] - w * 0.75, r[1]], [p[0] - w, p[1]]].map(([u, d]) => on(u, d, q, 0.0011));
          f.tri(P[0].p, P[1].p, P[2].p, pale, P[0].n);
          f.tri(P[0].p, P[2].p, P[3].p, pale, P[0].n);
        }
      }
      parts.push(f.build(true));
      crown({ S, h, parts }, [[0.44, 0, 3], [0.3, 0, 40], [0.26, 0, 40]], dark); // 頭の後ろの大きなうろこの縁
    },
  });
}

/** トウブダイヤガラガラヘビ：太い体に、黄でふちどられた菱形。尾は白黒の帯、先の発音節を立てる */
export function garagarahebi(c) {
  const [a, b, N] = [0.115, 0.915, 52];
  const step = (b - a) / N;
  const ground = mix(c.colors.body, 0x93845e, 0.4);
  const dark = mix(c.colors.fin, 0x1a1510, 0.4);
  const cream = mix(c.colors.belly, 0xf0dc9c, 0.4);
  const hs = 0.925;
  const inHead = (s) => s > hs;
  const TB = Array.from({ length: 9 }, (_, i) => (i * a) / 9);
  const op = (s) => (s < a || s > b ? 0 : zig(s, a, step));
  const tail = (s) => s < a - 0.001;
  const ring = (s, h) => (Math.floor((s / a) * 9) % 2 ? mix(0xd8d0b8, ground, 0.2 + 0.2 * h) : dark);
  return snake({
    path: [[-0.1, 0.13, 0.36], [-0.08, 0.11, 0.24], [-0.04, 0.08, 0.1], [0.04, 0.02, 0.02], [0.02, -0.14], [-0.18, -0.24], [-0.42, -0.14], [-0.52, 0.12], [-0.4, 0.4], [-0.12, 0.53], [0.18, 0.5], [0.38, 0.34], [0.36, 0.12, 0.02], [0.3, -0.08, 0.07], [0.42, -0.24, 0.13], [0.6, -0.18, 0.18], [0.68, -0.02, 0.2], [0.84, 0.04, 0.19], [0.98, 0.04, 0.17]],
    R: [[0, 9], [0.05, 10.5], [0.11, 14], [0.2, 24], [0.35, 31], [0.55, 34], [0.72, 28], [0.86, 18]],
    head: { L: 0.075, neck: 14, w: 27, t: 14.5, b: 13, type: 'viper', opt: { sq: 0.9 } },
    rings: [...TB, ...span(a, b, N + 1), hs],
    zones: () => [
      { n: 1, to: (s) => (inHead(s) ? 40 : 33 * op(s)), hex: (s, d, h) => (inHead(s) ? mix(ground, dark, 0.3 + 0.25 * h) : tail(s) ? ring(s, h) : mix(ground, dark, 0.62 + 0.18 * h)) },
      { n: 1, to: (s) => (inHead(s) ? 56 : 3 + 49 * op(s)), hex: (s, d, h) => (inHead(s) ? cream : tail(s) ? ring(s, h) : dark) },
      { n: 1, to: (s) => (inHead(s) ? 84 : 10 + 53 * op(s)), hex: (s, d, h) => (inHead(s) ? dark : tail(s) ? ring(s, h) : cream) },
      { n: 2, to: (s) => (inHead(s) ? 102 : 116), hex: (s, d, h) => (tail(s) ? ring(s, h) : inHead(s) ? (d < 92 ? cream : mix(ground, cream, 0.3)) : mix(ground, dark, d < 90 ? 0.1 + 0.2 * h : 0.05 + 0.4 * h * h)) },
      { n: 1, to: () => 180, hex: (s, d, h) => (tail(s) ? mix(ring(s, h), cream, 0.3) : mix(cream, ground, 0.15 + 0.3 * h)) },
    ],
    eye: { k: 0.6, deg: 58, r: 4.2, lid: dark, iris: 0xb09a58, pupil: 'slit' },
    dress: (x) => {
      const { frame, parts, on, h } = x;
      for (const q of [1, -1]) parts.push(pit(on(h(0.78), 76, q, 0.0002), 0.0019, dark));
      const f = frame(0); // 発音節：角質の輪が重なる
      const n = 8;
      const P = Array.from({ length: n * 2 + 1 }, (_, i) => f.o.clone().addScaledVector(f.t, 0.004 - i * 0.0036).addScaledVector(f.n, 0.00012 * i * i).toArray());
      parts.push(pipe(P, P.map((_, i) => { const k = 1 - (0.4 * i) / (n * 2); return i % 2 ? [0.0125 * k, 0.0088 * k] : [0.0086 * k, 0.006 * k]; }), (j) => (j % 2 ? 0xc8a868 : 0x8a6a3c), { steps: n * 2 + 1, seg: 6 }));
    },
  });
}
