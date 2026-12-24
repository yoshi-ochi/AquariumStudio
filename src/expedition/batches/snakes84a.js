import { hash3, pipe, pit, smooth, thorns } from './reptile84.js';
import { Faces, cheek, crown, decal, mix, snake, span } from './snakeKit84.js';

/** 第84弾のヘビ（日本の4種と、水の2種）。数値と出典は docs/model/batches/84.md */

/** アオダイショウ：長く細めの体、暗い緑に、うすく残る4本の縦じま。角ばった幅の広い吻 */
export function aodaishou(c) {
  const green = mix(c.colors.body, 0x46562e, 0.6);
  const dull = mix(c.colors.fin, 0x262c18, 0.65);
  const belly = c.colors.belly;
  const inHead = (s) => s > 0.968;
  const tone = (h) => mix(green, 0x6f7a48, 0.1 + 0.4 * h);
  const line = (h, s) => mix(green, dull, (0.6 + 0.25 * h) * smooth(1, 0.93, s) + 0.1);
  return snake({
    path: [[0, 0.1], [0.12, 0.16], [0.27, 0.08], [0.36, -0.1], [0.5, -0.19], [0.65, -0.08], [0.73, 0.1], [0.87, 0.17], [1.0, 0.07], [1.08, -0.05, 0.015], [1.19, -0.08, 0.05], [1.27, -0.05, 0.065]],
    R: [[0, 1.2], [0.05, 5], [0.12, 9.5], [0.2, 13.5], [0.35, 17], [0.55, 18], [0.75, 15.5], [0.9, 11.5]],
    head: { L: 0.036, neck: 10, w: 12.2, t: 9.6, b: 8.4, type: 'broad', opt: { sq: 0.9 } },
    n: 46, low: 0.7,
    zones: () => [
      { n: 1, to: () => 17, hex: (s, d, h) => tone(h) },
      { n: 1, to: () => 36, hex: (s, d, h) => (inHead(s) ? tone(h) : line(h, s)) },
      { n: 1, to: () => 62, hex: (s, d, h) => tone(h) },
      { n: 1, to: () => 84, hex: (s, d, h) => (inHead(s) ? tone(h) : line(h, s)) },
      { n: 1, to: (s) => (inHead(s) ? 102 : 122), hex: (s, d, h) => (inHead(s) ? mix(green, belly, 0.45) : mix(tone(h), belly, 0.25)) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(belly, green, 0.12 + 0.2 * h) },
    ],
    eye: { k: 0.62, deg: 64, r: 2.7, lid: dull, iris: 0x8a7a3a },
    dress: (x) => cheek(x, [[0.56, 74, 84], [0.44, 78, 90], [0.3, 84, 97], [0.16, 90, 100]], mix(dull, 0x14160e, 0.5)),
  });
}

/** ヤマカガシ：首の黄色い帯、体の横に黒と赤の斑が互い違い。後ろほど赤がうすれる */
export function yamakagashi(c) {
  const olive = c.colors.body;
  const red = mix(c.colors.fin, 0xd0401e, 0.4);
  const black = 0x1b1a14;
  const N = 57;
  const hs = 0.964;
  const cell = (s) => Math.floor((s / hs) * (N - 1) + 1e-6);
  const fade = (s) => smooth(0.12, 0.62, s);
  const neck = (s) => s > hs - 0.02 && s < hs - 0.001;
  const wave = (s, a) => a + 5 * (Math.round((s / hs) * (N - 1)) % 2 ? 1 : -1);
  const row = (k) => (s, d, h) => {
    if (s > hs) return mix(olive, 0x3c3f26, 0.35 * h + 0.1);
    if (neck(s)) return 0xdcb83c;
    if (s > hs - 0.054 && s < hs) return black;
    const m = (cell(s) + k) % 4;
    if (m === 0) return mix(olive, black, 0.55 + 0.4 * fade(s));
    if (m === 2) return mix(olive, red, 0.2 + 0.8 * fade(s));
    return mix(olive, 0x42442a, 0.4 * h);
  };
  return snake({
    path: [[0, -0.05], [0.1, -0.14], [0.23, -0.12], [0.29, 0.05], [0.36, 0.2], [0.5, 0.2], [0.56, 0.02], [0.62, -0.16], [0.77, -0.17], [0.85, 0], [0.94, 0.08, 0.02], [1.05, 0.02, 0.09], [1.16, 0, 0.12]],
    R: [[0, 1], [0.06, 5.5], [0.14, 10], [0.22, 14.5], [0.38, 19], [0.58, 20], [0.76, 17], [0.9, 13]],
    head: { L: 0.036, neck: 11.5, w: 13.4, t: 11, b: 9, type: 'oval' },
    rings: span(0, hs, N),
    zones: () => [
      { n: 1, to: (s) => (s > hs ? 24 : 21), hex: (s, d, h) => (neck(s) ? mix(0xdcb83c, black, 0.2) : mix(olive, 0x3e4028, 0.2 + 0.4 * h)) },
      { n: 1, to: (s) => (s > hs ? 55 : wave(s, 56)), hex: row(0) },
      { n: 1, to: (s) => (s > hs ? 82 : wave(s, 88)), hex: row(2) },
      { n: 1, to: (s) => (s > hs ? 102 : 116), hex: (s, d, h) => (s > hs ? mix(c.colors.belly, olive, 0.25) : neck(s) ? 0xdcb83c : mix(row(0)(s, d, h), c.colors.belly, 0.45)) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(c.colors.belly, 0x6a6850, 0.35 * h * smooth(0.95, 0.5, s) + 0.05) },
    ],
    eye: { k: 0.6, deg: 66, r: 3.7, lid: 0x3c3f26, iris: 0xa07c34 },
    dress: ({ on, h, parts }) => { // 上くちびるの黒い縦の線と、目の下の黒
      const f = new Faces();
      for (const q of [1, -1]) for (const k of [0.36, 0.52, 0.7]) decal(on, h(k), 90, q, [[0.0008, -12], [0.0008, 11], [-0.0008, 11], [-0.0008, -12]], black, 0.0005, f);
      parts.push(f.build(true));
    },
  });
}

/** 銭形の斑の列：closed（閉じる点）→ open → open の3つで1つ。返り値 k は開き具合（0〜1） */
const coin = (s, a, b, n, off = 0) => {
  const v = ((b - s) / (b - a)) * n * 3 + off;
  const m = ((Math.round(v) % 3) + 3) % 3;
  return s > b + 1e-6 || s < a - 1e-6 ? 0 : m === 0 ? 0 : 1;
};

/** ニホンマムシ：太く短い体を輪に近く曲げ、首の1.5倍の三角の頭。中に点のある銭形の斑が左右に並ぶ */
export function mamushi(c) {
  const [a, b, N] = [0.09, 0.93, 19];
  const ground = mix(c.colors.body, 0x9a7850, 0.45);
  const coinIn = mix(c.colors.body, 0xb08a5c, 0.55);
  const rim = mix(c.colors.fin, 0x1e140e, 0.5);
  const hs = 0.93;
  const inHead = (s) => s > hs;
  const open = (s, side) => coin(s, a, b, N, side > 0 ? 0 : 1);
  const big = (s) => (s < 0.2 ? 0.75 : 1);
  return snake({
    path: [[0.12, -0.5], [0, -0.55], [-0.2, -0.5], [-0.42, -0.3], [-0.46, 0], [-0.32, 0.26], [-0.02, 0.32], [0.18, 0.18], [0.16, -0.04], [0.24, -0.22], [0.44, -0.24, 0.02], [0.6, -0.12, 0.07], [0.76, -0.08, 0.09]],
    R: [[0, 1.5], [0.04, 7], [0.1, 13], [0.15, 22], [0.28, 32], [0.5, 36], [0.72, 32], [0.87, 22]],
    head: { L: 0.07, neck: 17, w: 26, t: 15.5, b: 13.5, type: 'viper', opt: { sq: 1 } },
    rings: [0, 0.03, 0.06, ...span(a, b, N * 3 + 1).slice(0, -1), hs],
    zones: () => [
      { n: 1, to: (s, q) => (inHead(s) ? 28 : 38 - 28 * open(s, q)), hex: (s, d, h) => (inHead(s) ? mix(rim, ground, 0.3 + 0.2 * h) : mix(ground, c.colors.body, h)) },
      { n: 1, to: (s, q) => (inHead(s) ? 56 : 38 - 18 * open(s, q)), hex: (s, d, h) => (inHead(s) ? mix(rim, ground, 0.4 + 0.2 * h) : rim) },
      { n: 1, to: (s, q) => (inHead(s) ? 66 : 38 + 32 * open(s, q) * big(s)), hex: (s, d, h) => (inHead(s) ? 0xd8c090 : mix(coinIn, ground, 0.4 * h)) },
      { n: 1, to: (s, q) => (inHead(s) ? 86 : 38 + 44 * open(s, q)), hex: (s) => (inHead(s) ? rim : rim) },
      { n: 1, to: (s) => (inHead(s) ? 102 : 118), hex: (s, d, h) => (inHead(s) ? 0xd8c090 : mix(ground, c.colors.body, 0.2 + 0.6 * h)) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(c.colors.belly, rim, 0.12 + 0.3 * h) },
    ],
    eye: { k: 0.6, deg: 62, r: 4.6, lid: rim, iris: 0xb8863c, pupil: 'slit' },
    dress: ({ on, h, parts }) => {
      const f = new Faces();
      const step = (b - a) / (N * 3);
      for (let i = 0; i < N; i++) for (const q of [1, -1]) decal(on, b - step * (i * 3 + (q > 0 ? 1.5 : 0.5)), 44, q, [[step * 0.4, 0], [0, 9], [-step * 0.4, 0], [0, -9]], rim, 0.0014, f);
      parts.push(f.build(true));
      for (const q of [1, -1]) parts.push(pit(on(h(0.77), 76, q, 0.0002), 0.0019, rim)); // ピット：目と鼻の間
    },
  });
}

/** ハブ：細長い首と大きな三角の頭。黄の地に、左右の斑が正中でつながって網目になる */
export function habu(c) {
  const [a, b, N] = [0.08, 0.93, 22];
  const yellow = mix(c.colors.body, 0xd0b048, 0.45);
  const dark = mix(c.colors.fin, 0x2a2a18, 0.45);
  const hs = 0.945;
  const inHead = (s) => s > hs;
  const op = (s, q) => coin(s, a, b, N, q > 0 ? 0 : 1);
  const low = (s, q) => coin(s, a, b, N, q > 0 ? 2 : 0);
  return snake({
    path: [[0, 0.3], [-0.06, 0.12], [0.02, -0.06], [0.2, -0.1], [0.36, 0.04], [0.42, 0.26], [0.6, 0.34], [0.76, 0.2], [0.72, 0], [0.6, -0.16, 0.02], [0.68, -0.3, 0.05], [0.86, -0.28, 0.1], [0.95, -0.14, 0.14], [1.08, -0.06, 0.155], [1.17, -0.05, 0.15]],
    R: [[0, 1], [0.05, 4], [0.13, 8.5], [0.22, 13], [0.4, 17], [0.6, 17.5], [0.76, 14], [0.88, 9.5]],
    head: { L: 0.055, neck: 8.2, w: 17.5, t: 9.5, b: 8.5, type: 'viper', opt: { sq: 0.9 } },
    rings: [0, 0.04, ...span(a, b, N * 3 + 1).slice(0, -1), hs],
    zones: () => [
      { n: 1, to: (s, q) => (inHead(s) ? 34 : 24 * (1 - op(s, q))), hex: (s, d, h) => (inHead(s) ? mix(yellow, dark, 0.3 + 0.25 * h) : mix(yellow, 0xe0c868, 0.5 * h)) },
      { n: 1, to: (s, q) => (inHead(s) ? 60 : 24 + 32 * op(s, q)), hex: (s, d, h) => (inHead(s) ? mix(yellow, dark, 0.2 + 0.25 * h) : mix(dark, yellow, 0.12 * h)) },
      { n: 1, to: (s, q) => (inHead(s) ? 80 : 82 - 14 * low(s, q)), hex: (s, d, h) => mix(yellow, 0xe0c868, 0.4 * h) },
      { n: 1, to: (s, q) => (inHead(s) ? 102 : 82 + 24 * low(s, q)), hex: (s, d, h) => (inHead(s) ? mix(c.colors.belly, yellow, 0.4) : mix(dark, yellow, 0.18)) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(c.colors.belly, yellow, d < 135 ? 0.45 : 0.1 + 0.15 * h) },
    ],
    eye: { k: 0.62, deg: 60, r: 3, lid: dark, iris: 0xc8a040, pupil: 'slit' },
    dress: (x) => {
      cheek(x, [[0.58, 68, 78], [0.42, 74, 88], [0.24, 80, 94], [0.08, 86, 96]], dark);
      crown(x, [[0.66, 10, 22], [0.46, 14, 32], [0.26, 22, 44], [0.06, 26, 44]], dark);
      for (const q of [1, -1]) x.parts.push(pit(x.on(x.h(0.8), 76, q, 0.0002), 0.0013, dark));
    },
  });
}

/** ヒゲミズヘビ：吻から前へ開いて出る、うろこに覆われた2本の触角。角ばった平たい頭、ざらついた褐色の体に暗い横帯と淡い縦の帯。尾で体を支え、J の形に曲げて魚を待つ姿 */
export function higemizuhebi(c) {
  const brown = mix(c.colors.body, 0x7a5c3c, 0.35);
  const dark = mix(c.colors.fin, 0x33261a, 0.45);
  const tan = mix(c.colors.belly, 0xd8bc90, 0.4);
  const hs = 0.925;
  const n = 48;
  const band = (s) => Math.floor((s / hs) * (n - 1) + 0.01) % 4 < 2; // 輪切り2つごとに濃淡を替える
  return snake({
    path: [[-0.02, 0.1, 0.03], [0.05, 0.05, 0.02], [0.03, -0.03, 0.03], [-0.07, -0.06, 0.04], [-0.17, -0.03, 0.05], [-0.25, 0.04, 0.09], [-0.24, 0.12, 0.16], [-0.13, 0.14, 0.23], [0.0, 0.09, 0.28], [0.12, 0.03, 0.31], [0.23, 0, 0.305], [0.31, 0, 0.255], [0.36, 0, 0.19]], rev: true,
    R: [[0, 2], [0.06, 8], [0.18, 15], [0.34, 23], [0.55, 28], [0.75, 24], [0.87, 18]],
    head: { L: 0.075, neck: 16, w: 21, t: 13, b: 11.5, type: 'broad', opt: { sq: 1 }, nose: [0.9, 34] },
    n, wide: 1.06,
    zones: () => [
      { n: 2, to: () => 42, hex: (s, d, h) => (s > hs ? mix(brown, dark, 0.25 + 0.3 * h) : mix(brown, dark, (band(s) ? 0.62 : 0.12) + 0.25 * h)) },
      { n: 1, to: () => 60, hex: (s, d, h) => mix(tan, brown, (band(s) ? 0.4 : 0.1) + 0.2 * h) },
      { n: 1, to: () => 102, hex: (s, d, h) => mix(dark, brown, (band(s) ? 0.05 : 0.3) + 0.25 * h) },
      { n: 1, to: () => 128, hex: (s, d, h) => mix(tan, 0xe8d0a8, 0.3 * h) },
      { n: 2, to: () => 180, hex: (s, d, h) => (band(s) ? mix(tan, brown, 0.45 + 0.2 * h) : mix(tan, brown, 0.1 * h)) },
    ],
    eye: { k: 0.6, deg: 58, r: 3.8, lid: dark, iris: 0xb89458, pupil: 'slit' },
    tongueHex: null, ground: false,
    dress: ({ on, h, frame, parts }) => { // 2本の触角：吻の先の両脇から前と横へ開く、葉のように少し平たい肉質の突起
      const f = frame(1);
      for (const q of [1, -1]) {
        const o = on(h(0.95), 60, q, -0.003).p;
        const dir = f.t.clone().addScaledVector(f.b, q * 0.75).addScaledVector(f.n, 0.2).normalize();
        const pts = [0, 0.25, 0.5, 0.75, 1].map((u) => o.clone().addScaledVector(dir, 0.052 * u).addScaledVector(f.n, 0.012 * u * u).toArray());
        parts.push(pipe(pts, [0.0052, 0.0064, 0.0058, 0.0042, 0.0008], (j) => (j % 2 ? mix(brown, tan, 0.55) : mix(brown, dark, 0.35)), { steps: 7, seg: 5 }));
      }
    },
  });
}

/** ジャワヤスリヘビ：だぶついた皮のひだ、ざらざらの細かいうろこ、頭と胴の幅が同じ。泳ぐ姿 */
export function yasurihebi(c) {
  const brown = c.colors.body;
  const dark = mix(c.colors.fin, 0x2e221a, 0.45);
  const pale = c.colors.belly;
  const hs = 0.95;
  const base = [[0, 5], [0.04, 11], [0.1, 18], [0.2, 27], [0.4, 34], [0.62, 33], [0.8, 27], [0.91, 21]];
  const RN = span(0, hs, 57);
  const fold = (s) => (s > 0.03 && s < hs - 0.01 ? 1 + 0.085 * (Math.round((s / hs) * 56) % 2 ? 1 : -1) * smooth(0.02, 0.15, s) : 1); // 輪ごとに太さが変わる皮のひだ
  const at = (s) => { const i = base.findIndex((k) => k[0] >= s); if (i <= 0) return i ? 21 : 5; const [p, q] = [base[i - 1], base[i]]; return p[1] + ((q[1] - p[1]) * (s - p[0])) / (q[0] - p[0]); };
  const blotch = (s, q) => Math.sin(s * 74 + (q > 0 ? 0 : 1.4)) + 0.4 * Math.sin(s * 31);
  return snake({
    path: [[0, 0.04], [0.12, 0.1], [0.28, 0.05], [0.4, -0.12], [0.56, -0.18], [0.7, -0.04], [0.82, 0.13], [0.98, 0.14], [1.1, 0.03], [1.25, -0.03]],
    R: RN.slice(0, -1).map((s) => [s, at(s) * fold(s)]), wide: 0.86, low: 1.1,
    head: { L: 0.05, neck: 19.5, w: 20, t: 13, b: 13, type: 'broad', nose: [0.95, 24], noseR: 1.1, opt: { sq: 0.7 } },
    rings: RN,
    zones: () => [
      { n: 2, to: (s, q) => 44 + 10 * blotch(s, q), hex: (s, d, h) => mix(brown, dark, 0.45 + 0.5 * h) },
      { n: 2, to: (s, q) => (s > hs ? 102 : 104 + 15 * blotch(s, q)), hex: (s, d, h) => mix(brown, pale, 0.08 + 0.4 * h) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(pale, brown, 0.1 + 0.35 * h) },
    ],
    eye: { k: 0.72, deg: 46, r: 2.2, lid: dark, iris: 0x7a6240 },
    ground: false,
    dress: ({ on, parts }) => { // 立ったうろこ：ヤスリのざらざら
      const list = [];
      for (let i = 0; i < 90; i++) for (const q of [1, -1]) {
        const s = 0.08 + 0.85 * hash3(i, 1, q + 2);
        const p = on(s, 12 + 96 * hash3(i, 5, q + 2), q, -0.0006);
        list.push({ p: p.p, n: p.n, dir: p.n.clone().addScaledVector(p.f, -0.9), len: 0.0036, w: 0.0021, hex: hash3(i, 9, q + 2) > 0.5 ? mix(pale, brown, 0.3) : dark });
      }
      parts.push(thorns(list));
    },
  });
}
