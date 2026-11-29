/**
 * ドーリス類（第4弾・2026-11-30）の種ごとの値（中心から輪を広げる作り方のまま残した8種。ほかの種は輪切り式の creatureSlugMantle*.js）。形の項目は creatureSlugDoris.js の説明、線と斑は creatureSlugDorisMarks.js の marks と同じ。
 * 色は参考画像から決めた値をここに持つ（bands・paint は色の値か c.colors の名前）。
 *   ml：外套の長さの半分（イロウミウシ属は外套が短く、尾が長く出る）／ gillLen：えらの長さの倍率 ／ gillBase：えらの根元の色
 *   paint(row, i, N)：帯の中で面ごとに色を変える（ふちの斑・波形の帯）／ netHex・netW：網目の線の色と半幅
 *   look：{ net：背の地模様, horn：触角 [柄, こん棒×3], gill：えら [2色, 先], tail：尾の先, foot：腹部 [わき, 足のふち] }
 */
const PI = Math.PI;
const W = 0xf6f4ee;
const ORANGE = 0xf08a1e;
const INK = 0x16162a;
/** ふちと平行な弧：前後を少し空けた左右の2本 */
const arc = (k, hex, w, o) => [k, hex, w, 0.1 * PI, 0.9 * PI, o];

export const DORIS_SPEC = {
  // アオウミウシ：青い体。ふちと背の中央に黄色い線（とぎれる）、黒い点。触角とえらは赤橙色。外套は細長い
  aoumiushi: { ml: 0.41, hw: 0.135, H: 0.15, ks: [1, 0.9, 0.7, 0.48, 0.25], bands: [0xf2e070], gills: 8, yE: 0.062, th: 0.012, bw: 0.11, bh: 0.092,
    stripes: [[0, 0xf2e070, 0.011, 0.5, -0.5, { dash: [4, 3] }], arc(0.5, 0xf2e070, 0.008, { dash: [5, 3] })],
    dots: [{ hex: 0x0c1030, r: 0.01, n: 22, k: [0.2, 0.86], seed: 1 }, { hex: 0xf2e070, r: 0.012, n: 8, k: [0.25, 0.8], seed: 4 }],
    look: { net: [0x2548c8, 0x2548c8, 0x1f3fb8], horn: [0x3a5ad0, 0xe8502a, 0xf06a30, 0xe8502a], gill: [0xe8502a, 0xf08a5a, 0xe04020], tail: 0x2a4ec8, foot: [0x4a6ad8, 0x8fb4ec] } },
  // シロウミウシ：白い体に黒い斑、ふちは黄色。触角とえらは黄色
  shiroumiushi: { ml: 0.44, hw: 0.17, H: 0.17, ks: [1, 0.92, 0.72, 0.5, 0.26], bands: [0xf2b820], gills: 8, yE: 0.06, th: 0.012, wave: [4, 0.04, 0.01], bw: 0.125, bh: 0.1,
    dots: [{ hex: 0x14141c, r: 0.017, n: 26, k: [0.15, 0.82], seed: 2 }],
    look: { net: [W, W, 0xeceff2], horn: [W, 0xf0c040, 0xf2cc58, 0xf0b830], gill: [0xf2d27a, 0xf6e0a0, 0xf0b030], tail: W, foot: [W, 0xf2b820] } },
  // ホシゾラウミウシ：青灰色の体に黄色い斑と紺の点。触角は赤、えらは白地に赤いふち
  hoshizora: { ml: 0.42, hw: 0.15, H: 0.16, ks: [1, 0.94, 0.72, 0.48, 0.25], bands: [0xd8e2f0], gills: 8, yE: 0.065, th: 0.012, bw: 0.115, bh: 0.1,
    dots: [{ hex: 0xf2d020, r: 0.017, n: 20, k: [0.15, 0.9], seed: 1 }, { hex: 0x1a1a50, r: 0.011, n: 34, k: [0.12, 0.92], seed: 5 }],
    look: { net: [0x9ab0d8, 0x8ea6d2, 0xa6bade], horn: [0xe8ece8, 0xe8442c, 0xf05a3a, 0xe03a24], gill: [0xf0e6e0, 0xf4d0c8, 0xe8442c], tail: 0x8a8ae0, foot: [0xa8b8dc, 0xd8e2f0] } },
  // リュウモンイロウミウシ：白い背に、流れるような黒い線。ふちは内から黄色・青。触角とえらは橙色
  ryumoniro: { ml: 0.42, hw: 0.15, H: 0.15, ks: [1, 0.95, 0.85, 0.66, 0.44, 0.22], bands: [0x5a78e0, 0xf2d870], gills: 7, yE: 0.06, th: 0.012, bw: 0.115, bh: 0.095,
    stripes: [[0, INK, 0.005, 0.5, -0.45, { wob: [0.5, 1.1, 0] }], arc(0.24, INK, 0.006, { wob: [0.05, 5, 0], dash: [7, 6] }), arc(0.45, INK, 0.007, { wob: [0.05, 4, 2] }), arc(0.64, INK, 0.005, { wob: [0.04, 6, 1], dash: [6, 5] }), [0.76, INK, 0.008, 0, 0.5 * PI]],
    look: { net: [W, 0xf6f2e4], horn: [W, ORANGE, ORANGE, 0xe86a20], gill: [0xf2c040, 0xf6d870, 0xf0a020], tail: 0x6a88e8, foot: [W, 0x5a78e0] } },
  // ヒュプセロドーリス・ベネッティ：うす青紫の体に赤い斑、ふちは黄色。触角とえらは赤紫
  bennetti: { ml: 0.42, hw: 0.15, H: 0.16, ks: [1, 0.92, 0.72, 0.48, 0.25], bands: [0xf2c020], gills: 8, yE: 0.065, th: 0.012, bw: 0.115, bh: 0.1,
    dots: [{ hex: 0x8a1420, r: 0.013, n: 26, k: [0.12, 0.97], seed: 3 }],
    look: { net: [0xc4c8f0, 0xbcc0ec, 0xccd2f4], horn: [0xd0c8f0, 0xc030a0, 0xe070c0, 0xc030a0], gill: [0xf0e0f0, 0xd040a8, 0xc030a0], tail: 0xb8b0f0, foot: [0xccd0f2, 0xe6e6fa] } },
  // キイロウミウシ：クリーム色。外套のふちが上へ立ち、細かく大きくひだになる。ふちは黒い線。触角とえらは黒い
  kiiroumiushi: { N: 48, ml: 0.42, hw: 0.18, H: 0.17, ks: [1, 0.975, 0.76, 0.46], bands: [0x141414, 0xf8f4e0], gills: 12, yE: 0.085, th: 0.012, curl: 0.05, wave: [8, 0.13, 0.055], bw: 0.125, bh: 0.115,
    look: { net: [0xf2e8c0, 0xeedfae, 0xdcc48c], horn: [0xf4f0e0, 0x1c1c1c, 0x2a2a2a, 0x1c1c1c], gill: [0xe8e0c8, 0x3a3a34, 0x141414], tail: 0xf4eed8, foot: [0xf4eed8, 0xfaf6e8] } },
  // オトヒメウミウシ：黄褐色の背に、淡くふち取られた紫の斑。ふちは内から黄色・青紫・紫。外套は幅広く、ふちが大きく波打って反り上がる
  otohimeumiushi: { N: 36, ml: 0.44, hw: 0.22, H: 0.16, ks: [1, 0.95, 0.84, 0.72, 0.5, 0.26], bands: [0x6a4ad8, 0x9a8ae8, 0xf2e060], gills: 10, gillLen: 1.3, yE: 0.07, th: 0.012, curl: 0.03, wave: [5, 0.1, 0.04], bw: 0.13, bh: 0.1,
    dots: [{ hex: 0x5a1a8a, r: 0.013, halo: [0xfaf6d8, 0.027], n: 24, k: [0.12, 0.66], seed: 4 }],
    look: { net: [0xe8b888, 0xf0c898, 0xecd0a0], horn: [0xf0d8b0, 0xf0b060, 0xf4c078, 0xf0b060], gill: [0xe8e4d0, 0xf0ecd8, 0xa89868], tail: 0xf0dcb8, foot: [0xf0dcb8, 0x9a8ae8] } },
  // アコーディオンウミウシ：緑の体。外套のふちが、じゃばらのように4対の丸い張り出しになる。黄橙色の細かな点と蛍光水色の斑、ふちは白い。触角は緑に白い点
  accordion: { N: 48, ml: 0.44, hw: 0.19, H: 0.15, ks: [1, 0.94, 0.78, 0.58, 0.38, 0.2], bands: [0xf4f4e8, 0xd8dc80], gills: 12, gillLen: 1.1, yE: 0.07, th: 0.014, wave: [8, 0.3, 0.02], bw: 0.12, bh: 0.1,
    dots: [{ hex: 0xf0b830, r: 0.008, n: 44, k: [0.1, 0.9], seed: 3 }, { hex: 0x38b0f4, r: 0.015, n: 12, k: [0.3, 0.76], seed: 6 }],
    look: { net: [0x3a8a4a, 0x2f7a44, 0x4a9a50], horn: [0x4a9a50, 0x5aa860, 0xe4f0d8, 0x5aa860], gill: [0x8aa890, 0xa8c0a8, 0xc8d8c0], tail: 0x3a8a4a, foot: [0x4a9a58, 0xf0f0e0] } },
};
