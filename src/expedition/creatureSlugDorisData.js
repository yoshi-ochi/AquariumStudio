/**
 * ドーリス類（第4弾・2026-11-30）の種ごとの値。形の項目は creatureSlugDoris.js の説明、線と斑は creatureSlugDorisMarks.js の marks と同じ。
 * 色は参考画像から決めた値をここに持つ（bands・paint は色の値か c.colors の名前）。
 *   ml：外套の長さの半分（イロウミウシ属は外套が短く、尾が長く出る）／ gillLen：えらの長さの倍率 ／ gillBase：えらの根元の色
 *   paint(row, i, N)：帯の中で面ごとに色を変える（ふちの斑・波形の帯）／ netHex・netW：網目の線の色と半幅
 *   look：{ net：背の地模様, horn：触角 [柄, こん棒×3], gill：えら [2色, 先], tail：尾の先, foot：腹部 [わき, 足のふち] }
 */
const PI = Math.PI;
const W = 0xf6f4ee;
const ORANGE = 0xf08a1e;
const INK = 0x16162a;
const one = (h) => [h, h, h, h];
/** ふちと平行な弧：前後を少し空けた左右の2本 */
const arc = (k, hex, w, o) => [k, hex, w, 0.1 * PI, 0.9 * PI, o];
const loop = (k, hex, w, o) => [k, hex, w, 0, 2 * PI, { n: 28, ...o }];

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
  // シンデレラウミウシ：濃い紫ピンク。ふちは白く、内側の境が細かな点でにじむ。触角とえらは橙黄色。背が高く、尾が長い
  cinderella: { ml: 0.37, hw: 0.15, H: 0.2, ks: [1, 0.88, 0.7, 0.48, 0.25], bands: [W], gills: 9, gillLen: 1.45, hornLen: 0.17, yE: 0.09, th: 0.014, wave: [5, 0.06, 0.014], bw: 0.12, bh: 0.14,
    dots: [{ hex: W, r: 0.007, n: 34, k: [0.8, 0.87], seed: 3 }],
    look: { net: [0xb548c8, 0xa83cc0, 0xc050c8], horn: [0xb040c8, ORANGE, 0xf2a020, 0xf2a020], gill: [0xf2a020, 0xf6b83a, ORANGE], tail: 0xb850d0, foot: [0xb048c8, 0xc878d8] } },
  // ゾウゲイロウミウシ：半透明の象牙色。ふちに細い白線、頭の先と尾の先が紫。触角とえらは根元が赤紫、先が橙黄色
  zougeiro: { ml: 0.39, hw: 0.13, H: 0.17, ks: [1, 0.95, 0.72, 0.48, 0.25], bands: [0xffffff], gills: 7, gillLen: 1.2, gillBase: 0xb02a8c, hornLen: 0.17, yE: 0.08, th: 0.01, bw: 0.105, bh: 0.12,
    paint: (row, i, N) => (row < 2 && (i < 2 || i >= N - 2) ? 0xa878e4 : null),
    look: { net: [0xf4eee6, 0xf2e8e4, 0xf6f0ea], horn: [0xb02a8c, 0xf0a428, 0xf2b838, 0xf0a428], gill: [0xf0a428, 0xf4c050, 0xf09a20], tail: 0xb890e8, foot: [0xf2ece8, 0xffffff] } },
  // ホシゾラウミウシ：青灰色の体に黄色い斑と紺の点。触角は赤、えらは白地に赤いふち
  hoshizora: { ml: 0.42, hw: 0.15, H: 0.16, ks: [1, 0.94, 0.72, 0.48, 0.25], bands: [0xd8e2f0], gills: 8, yE: 0.065, th: 0.012, bw: 0.115, bh: 0.1,
    dots: [{ hex: 0xf2d020, r: 0.017, n: 20, k: [0.15, 0.9], seed: 1 }, { hex: 0x1a1a50, r: 0.011, n: 34, k: [0.12, 0.92], seed: 5 }],
    look: { net: [0x9ab0d8, 0x8ea6d2, 0xa6bade], horn: [0xe8ece8, 0xe8442c, 0xf05a3a, 0xe03a24], gill: [0xf0e6e0, 0xf4d0c8, 0xe8442c], tail: 0x8a8ae0, foot: [0xa8b8dc, 0xd8e2f0] } },
  // マダライロウミウシ：クリーム色に茶色のぼかし。白くふち取られた濃い紫の斑、ふちは青紫の細い線。外套は幅広い
  madarairo: { ml: 0.42, hw: 0.19, H: 0.17, ks: [1, 0.96, 0.88, 0.68, 0.46, 0.24], bands: [0x5a3ac8, 0xf4f0ea], gills: 10, yE: 0.06, th: 0.012, wave: [4, 0.04, 0.01], bw: 0.13, bh: 0.1,
    dots: [{ hex: 0x4a1040, r: 0.013, halo: [0xfaf6ee, 0.025], n: 22, k: [0.14, 0.8], seed: 2 }],
    look: { net: [0xf0e4cc, 0xe8d4b4, 0xc49a70, 0xf4eada], horn: [0xe8dcd0, 0x8a5a8a, 0xa87aa0, 0x8a5a8a], gill: [0xe8d8c0, 0xf0e6d6, 0xb08a70], tail: 0xf0e4cc, foot: [0xf0e8dc, 0x5a3ac8] } },
  // センテンイロウミウシ：細長い体に白い縦線と紫の点、ふちに橙茶色の斑。触角は白に橙色の輪。尾は紫
  senten: { ml: 0.4, hw: 0.12, H: 0.13, ks: [1, 0.93, 0.74, 0.5, 0.25], bands: [0xf4ece4], gills: 7, yE: 0.058, th: 0.01, bw: 0.1, bh: 0.085,
    paint: (row, i) => (row === 1 && i % 4 < 2 ? 0xc8642a : null),
    stripes: [[0, 0xffffff, 0.004, 0.55, -0.55], arc(0.3, 0xffffff, 0.004), arc(0.55, 0xffffff, 0.004)],
    dots: [{ hex: 0x8a2a9a, r: 0.009, n: 30, k: [0.12, 0.9], seed: 6 }],
    look: { net: [0xf6ecdc, 0xf2e2d0], horn: [W, 0xe8742a, 0xffffff, 0xe8742a], gill: [0xf0c8a8, W, 0xe8742a], tail: 0xb88ad8, foot: [W, 0xe0c8e8] } },
  // セリスイロウミウシ：はちみつ色の背に赤紫の線が3本（線の上に白い点）。ふちは薄紫で、内側に黄色い斑が並ぶ。触角とえらは橙色
  serisuiro: { ml: 0.42, hw: 0.17, H: 0.15, ks: [1, 0.9, 0.7, 0.48, 0.25], bands: [0xb878e0], gills: 8, yE: 0.06, th: 0.013, wave: [6, 0.06, 0.015], bw: 0.125, bh: 0.1,
    paint: (row, i) => (row === 1 ? (i % 3 ? 0xf2e080 : 0xc890e0) : null),
    stripes: [[0, 0x6a1a3a, 0.007, 0.5, -0.5], arc(0.42, 0x6a1a3a, 0.006)],
    dots: [{ hex: 0xffffff, r: 0.006, n: 16, k: [0.4, 0.44], seed: 1 }],
    look: { net: [0xf2e080, 0xf0d870, 0xe8c860], horn: one(0xf07a20), gill: [0xf07a20, 0xf49a40, 0xe86a18], tail: 0xc8a0e8, foot: [0xf2e6a0, 0xc890e0] } },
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
  // コールマンウミウシ：青白い背に黒い線と橙色の筋が交互に走る。ふちは内から白・幅広い橙色。触角とえらは橙色
  colemani: { ml: 0.43, hw: 0.16, H: 0.14, ks: [1, 0.85, 0.76, 0.56, 0.36, 0.18], bands: [0xf2a020, W], gills: 8, yE: 0.055, th: 0.012, wave: [4, 0.04, 0.01], bw: 0.12, bh: 0.09,
    stripes: [loop(0.72, INK, 0.007), arc(0.42, INK, 0.006), [0, INK, 0.005, 0.3, -0.3], arc(0.57, 0xf0b040, 0.008, { dash: [5, 3] }), arc(0.22, 0xf0b040, 0.007, { dash: [4, 2] })],
    look: { net: [0xcfe0f6, 0xe6eefa], horn: one(ORANGE), gill: [ORANGE, 0xf4a040, 0xe87818], tail: 0xf2a020, foot: [W, 0xf2a020] } },
  // コンガスリウミウシ：青白い背に、紺の細い線がたくさん走る（かすり模様）。背の中央は白い帯。ふちは内から太い黒線・幅広い黄色
  kongasuri: { ml: 0.43, hw: 0.17, H: 0.15, ks: [1, 0.83, 0.77, 0.58, 0.38, 0.18], bands: [0xf0d860, 0x16163a], gills: 8, yE: 0.058, th: 0.013, bw: 0.125, bh: 0.095,
    stripes: [[0, 0xf4f4fa, 0.012, 0.5, -0.5], ...[0.14, 0.24, 0.34, 0.44, 0.54, 0.64, 0.72].map((k, j) => arc(k, 0x20205a, 0.0032, { wob: [0.012, 5 + j, j], dash: j % 2 ? [9, 8] : null }))],
    look: { net: [0xb8c4f0, 0xc8d2f6, 0xdfe4fa], horn: one(0xf6f2e0), gill: [0xf4f0e4, 0xfaf8f0, 0xffffff], tail: 0xb8c4f0, foot: [0xd8dcf6, 0xf0d860] } },
  // シライトウミウシ：黒い背に青白い縦帯。ふちは内から白・橙・白。触角とえらは橙色
  shiraito: { ml: 0.43, hw: 0.18, H: 0.16, ks: [1, 0.96, 0.84, 0.74, 0.5, 0.26], bands: [W, 0xf2a020, W], gills: 9, yE: 0.058, th: 0.013, wave: [5, 0.05, 0.012], bw: 0.13, bh: 0.1,
    stripes: [[0, 0xc8d4f8, 0.012, 0.6, -0.55], arc(0.4, 0xc8d4f8, 0.012)],
    look: { net: [0x1c1c3a, 0x24244a], horn: one(0xf07a18), gill: [0xf06018, 0xf48030, 0xe85010], tail: 0xf2a020, foot: [0xf2a020, W] } },
  // エリザベスウミウシ：水色の背の中央に太い黒帯、背を囲む黒い輪。ふちは内から白・黄色。背に黒い点は無い
  elisabeth: { ml: 0.44, hw: 0.15, H: 0.14, ks: [1, 0.88, 0.78, 0.56, 0.36, 0.18], bands: [0xf2c040, W], gills: 8, yE: 0.055, th: 0.012, bw: 0.115, bh: 0.09,
    stripes: [loop(0.72, 0x101018, 0.008), [0, 0x101018, 0.012, 0.6, -0.5], arc(0.36, 0x101018, 0.004, { dash: [8, 6] })],
    look: { net: [0x58a8f0, 0x6ab4f4], horn: one(0xf0b030), gill: [0xf0b030, 0xf4c858, 0xe8a020], tail: 0x58a8f0, foot: [0x9ac8f4, 0xf2c040] } },
  // クロモドーリス・クアドリカラー：黒い背に青白い縦帯が2本。ふちは内から白・橙・白の細線。触角とえらは橙色
  quadricolor: { ml: 0.43, hw: 0.16, H: 0.16, ks: [1, 0.97, 0.85, 0.76, 0.52, 0.27], bands: [W, 0xf09a20, W], gills: 9, yE: 0.06, th: 0.013, wave: [4, 0.04, 0.01], bw: 0.125, bh: 0.1,
    stripes: [arc(0.36, 0xb8d0f4, 0.015)],
    look: { net: [0x1a1430, 0x221a3a], horn: one(0xf08a18), gill: [0xf08a18, 0xf4a038, 0xe87810], tail: 0xf09a20, foot: [0xf09a20, W] } },
  // フジナミウミウシ：クリーム色の背を、波形の赤橙色の帯がふち取る（境に赤紫の線）。触角とえらは黒っぽい
  fujinami: { ml: 0.42, hw: 0.17, H: 0.16, ks: [1, 0.82, 0.62, 0.42, 0.2], bands: [0xe85a1e], gills: 6, yE: 0.06, th: 0.014, wave: [7, 0.05, 0.012], bw: 0.12, bh: 0.1,
    paint: (row, i) => (row === 1 && i % 4 < 2 ? 0xe85a1e : null),
    stripes: [loop(0.72, 0x8a1a4a, 0.004, { n: 56, wob: [0.1, 7, PI / 2] })],
    look: { net: [0xf4f0dc, 0xf0ecd4], horn: [0xd8d8d8, 0x2a2a34, 0x3a3a44, 0x2a2a34], gill: [0x3a3a40, 0x5a5a58, 0x2a2a30], tail: 0xf0f0f0, foot: [0xf4f0ea, 0xffffff] } },
  // キカモヨウウミウシ：黒紫の背に、白く盛り上がったいぼが並ぶ。ふちは白っぽい。触角とえらは黄緑色
  kikamoyo: { ml: 0.43, hw: 0.16, H: 0.15, ks: [1, 0.9, 0.7, 0.48, 0.25], bands: [0xf2eef6], gills: 7, yE: 0.058, th: 0.014, bw: 0.12, bh: 0.095,
    dots: [{ hex: 0xf4f0f6, r: 0.03, raise: 0.014, n: 24, k: [0.12, 0.82], seed: 2 }, { hex: 0xf4f0f6, r: 0.011, raise: 0.006, n: 16, k: [0.2, 0.86], seed: 7 }],
    look: { net: [0x2a1838, 0x3a2248], horn: [0xe8e8e0, 0xc8d848, 0xa8c838, 0x8ab028], gill: [0xf0f0e8, 0xd8e070, 0xa8c838], tail: 0xf2eef6, foot: [0xe8dcec, 0xffffff] } },
  // チリメンウミウシ：白地に細かな赤い網目。ふちは白い。背は丸く高い。触角とえらは淡い橙色
  chirimen: { ml: 0.44, hw: 0.2, H: 0.19, ks: [1, 0.9, 0.76, 0.6, 0.44, 0.28, 0.14], bands: [0xffffff], net: [1, 2, 3, 4], netHex: 0xc8402a, netW: 0.0035, gills: 8, yE: 0.05, th: 0.014, wave: [5, 0.04, 0.01], bw: 0.135, bh: 0.1,
    dots: [{ hex: 0xffffff, r: 0.007, n: 30, k: [0.1, 0.88], seed: 5 }],
    look: { net: [0xf8ece6, 0xf2d0c4, 0xeab8a8, 0xe6a696], horn: [W, 0xe8a060, 0xf0b478, 0xe8a060], gill: [0xf0c8a0, 0xf6dcc0, 0xe8a060], tail: 0xffffff, foot: [W, 0xffffff] } },
  // オトヒメウミウシ：黄褐色の背に、淡くふち取られた紫の斑。ふちは内から黄色・青紫・紫。外套は幅広く、ふちが大きく波打って反り上がる
  otohimeumiushi: { N: 36, ml: 0.44, hw: 0.22, H: 0.16, ks: [1, 0.95, 0.84, 0.72, 0.5, 0.26], bands: [0x6a4ad8, 0x9a8ae8, 0xf2e060], gills: 10, gillLen: 1.3, yE: 0.07, th: 0.012, curl: 0.03, wave: [5, 0.1, 0.04], bw: 0.13, bh: 0.1,
    dots: [{ hex: 0x5a1a8a, r: 0.013, halo: [0xfaf6d8, 0.027], n: 24, k: [0.12, 0.66], seed: 4 }],
    look: { net: [0xe8b888, 0xf0c898, 0xecd0a0], horn: [0xf0d8b0, 0xf0b060, 0xf4c078, 0xf0b060], gill: [0xe8e4d0, 0xf0ecd8, 0xa89868], tail: 0xf0dcb8, foot: [0xf0dcb8, 0x9a8ae8] } },
  // ミアミラウミウシ：外套のふちが丸い葉のように大きく張り出す。赤茶色の背に橙色の筋が網目に走り、こぶが盛り上がる。張り出しは乳白色で黄色いふち、青い斑。足は薄紫
  miamira: { N: 48, ml: 0.43, hw: 0.2, H: 0.19, ks: [1, 0.94, 0.8, 0.62, 0.42, 0.22], bands: [0xf2c838, 0xf4eedc], net: [2, 3], netHex: 0xf09a28, netW: 0.006, gills: 9, gillLen: 1.3, hornLen: 0.16, yE: 0.075, th: 0.016, wave: [6, 0.3, 0.03], bw: 0.125, bh: 0.115,
    paint: (row, i, N) => (row < 2 && Math.sin(((i + 0.5) / N) * PI * 12) < -0.25 ? 0x8a2a3a : null),
    dots: [{ hex: 0xb8502a, r: 0.032, raise: 0.03, n: 8, k: [0.12, 0.6], seed: 2 }, { hex: 0x4a9af0, r: 0.014, n: 10, k: [0.62, 0.8], seed: 1 }],
    look: { net: [0x8a2a3a, 0x7a2040, 0xa03a30], horn: [0x6a3ac0, 0xf07a20, 0xf48a30, 0xe86a18], gill: [0xf0e0d8, 0xf8f0ec, 0xe8c8b8], tail: 0xb89ae0, foot: [0xb89ae0, 0xf2d040] } },
  // アコーディオンウミウシ：緑の体。外套のふちが、じゃばらのように4対の丸い張り出しになる。黄橙色の細かな点と蛍光水色の斑、ふちは白い。触角は緑に白い点
  accordion: { N: 48, ml: 0.44, hw: 0.19, H: 0.15, ks: [1, 0.94, 0.78, 0.58, 0.38, 0.2], bands: [0xf4f4e8, 0xd8dc80], gills: 12, gillLen: 1.1, yE: 0.07, th: 0.014, wave: [8, 0.3, 0.02], bw: 0.12, bh: 0.1,
    dots: [{ hex: 0xf0b830, r: 0.008, n: 44, k: [0.1, 0.9], seed: 3 }, { hex: 0x38b0f4, r: 0.015, n: 12, k: [0.3, 0.76], seed: 6 }],
    look: { net: [0x3a8a4a, 0x2f7a44, 0x4a9a50], horn: [0x4a9a50, 0x5aa860, 0xe4f0d8, 0x5aa860], gill: [0x8aa890, 0xa8c0a8, 0xc8d8c0], tail: 0x3a8a4a, foot: [0x4a9a58, 0xf0f0e0] } },
};
