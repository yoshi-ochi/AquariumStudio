import { mixHex } from './creatureSlugMantleChromo.js';
import { cone } from './creatureSlugMantleVerconia.js';

/**
 * 輪切り式のドーリス類の値（第18弾、2026-12-23、参照なし型）：アオウミウシ属・シラナミイロウミウシ属の仲間。項目は creatureSlugMantle.js の説明のとおり。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　 記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   クチナシイロ Hypselodoris whitei　　　白〜淡黄白、背に紫の縦線5本が前後でつながり、触角とえらを囲む／わきに2本、外套と足のふち・鰓孔も紫／触角・えらは橙で先が白　　えら 7 葉
 *   ソヨカゼイロ H. zephyra　　　　　　　 白に平行な黒線、正中の両側の線が寄って砂時計形／線の間に黄の斑／前・触角の外・後ろに灰紫の斑／足のふちは太い紫、触角・えらは暗橙　　線 片側 4
 *   アンジンサイ H. krakatoa　　　　　　　淡黄褐に暗褐の斑、触角の前からえらの後ろで合う黒線2本に乳白〜淡青の点、正中に途切れる黒線／えらの根元が火山のように高い、えら7葉　えらの高さ
 *   クリヤイロ Mexichromis mariei　　　　 白、橙黄の途切れないふち／背の円錐の突起は先が赤〜紫／触角は紫、えらは半透明の白〜黄で軸が紫　　　　　　　　　　　　　　　　　　突起の数 34
 *   ミスジアオイロ Chromodoris lochi　　　淡い青白、細い白のふち、黒い細線が全周と正中／わきに3本／触角・えら（5〜6葉）は水黄〜薄橙
 *   ダイアナ C. alcalai　　　　　　　　　 灰青に白い細点が密、白いふちに黄の斑／黒の太い線は途切れがち、正中に黒い斑／触角は黄、えらは根元が白く半分から先が黄　　　　　　線の切れ目
 */
/** わきの線：腹部の面に沿う細い帯（f は高さの割合、w は太さ） */
export const sideLine = (D, f, hex, w = 0.05, [a, b] = [0.02, 0.96]) => {
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) {
    const [u0, u1] = [a + ((b - a) * i) / 14, a + ((b - a) * (i + 1)) / 14];
    const p = [D.side(u0, f - w, s), D.side(u0, f + w, s), D.side(u1, f - w, s), D.side(u1, f + w, s)];
    D.out.push([p[0], p[1], p[2], hex], [p[1], p[3], p[2], hex]);
  }
};
const TAIL = { bwT: [[0, 0.5], [0.07, 0.9], [0.2, 1], [0.55, 1], [0.76, 0.82], [0.9, 0.46], [1, 0.06]] };

export const HYPSELO2 = {
  kuchinashiiro: {
    x1: -0.3, hw: 0.125, out: [[0, 1.02], [0.25, 1], [0.6, 0.94], [1, 0.8]], cap: [0.18, 0.2], capH: [0.14, 0.12],
    H: [[0, 0.1], [0.3, 0.135], [0.62, 0.165], [0.8, 0.195], [1, 0.14]], E: [[0, 0.035], [0.3, 0.052], [1, 0.068]], dome: [2.6, 1.2], wave: [3, 0.05, 0.01], th: 0.008, n: 17,
    rim: [[0.0062, 0x8c2cb4], [0.012, 0xfdfaf0]], lanes: [0.5], under: 0xf6f0e6,
    paint: (q) => (q.rim === 0 ? mixHex(0x8c2cb4, 0x9a34c0, q.r) : mixHex(0xfdfaf0, 0xf4ecd8, q.r)),
    draw: (D) => {
      const P = 0xa22a9c;
      D.streak([[0.13, 0, 0.0012], [0.24, 0.01, 0.0046], [0.5, -0.01, 0.005], [0.7, 0, 0.0022]], P, { sub: 4 });
      for (const s of [-1, 1]) { // 内の2本はえらを、外の2本は触角ごと囲んで前後でつながる
        D.streak([[0.105, 0, 0.0036], [0.13, s * 0.18, 0.0046], [0.3, s * 0.34, 0.005], [0.55, s * 0.34, 0.005], [0.74, s * 0.38, 0.0046], [0.87, s * 0.3, 0.0042], [0.915, 0, 0.0034]], P, { sub: 4 });
        D.streak([[0.055, 0, 0.0034], [0.075, s * 0.4, 0.0044], [0.2, s * 0.72, 0.0048], [0.5, s * 0.7, 0.005], [0.78, s * 0.72, 0.0046], [0.93, s * 0.46, 0.004], [0.96, 0, 0.0032]], P, { sub: 4 });
      }
      sideLine(D, 0.4, P, 0.06);
      sideLine(D, 0.7, P, 0.05, [0.02, 0.86]);
    },
    bw: 0.088, foot: 1.14, ...TAIL, body: (q) => (q.k === 1 ? 0x8c2cb4 : mixHex(0xfdfaf0, 0xf0e8d6, q.r)),
    horn: { t: 0.17, v: 0.5, len: 0.15, cols: [0xfbe8d0, 0xee5a1c, 0xf68a44, 0xffffff], fx: 0.35, out: 0.28, ridged: { r: 0.022, n: 6, sides: 5, stem: 0.28 } },
    gill: { t: 0.79, n: 7, r: 0.026, len: 0.135, back: 0.4, splay: 0.35, fine: true, cols: [0xf07c2c, 0xf49a50, 0xffffff], collar: { r: 0.038, h: 0.02, hex: 0xfaf4e6, top: 0xa22a9c } },
  },
  soyokazeiro: {
    x1: -0.28, hw: 0.118, out: [[0, 1.04], [0.25, 0.98], [0.6, 0.9], [1, 0.8]], cap: [0.18, 0.2], capH: [0.14, 0.12],
    H: [[0, 0.1], [0.3, 0.13], [0.62, 0.155], [0.8, 0.18], [1, 0.135]], E: [[0, 0.035], [0.3, 0.05], [1, 0.064]], dome: [2.6, 1.2], wave: [3, 0.05, 0.01], th: 0.008, n: 17,
    rim: [[0.007, 0xf6f4fa]], lanes: [0.5], under: 0xf2f0f6,
    paint: (q) => (q.rim === 0 ? 0xf8f6fc : mixHex(0xfcfbf8, 0xf0eef0, q.r)),
    draw: (D) => {
      const [K, Y, G] = [0x1c1a24, 0xf6cc1c, 0x9a84c4];
      const L = { sub: 4, lift: 0.0045 };
      const line = (v, a, b, w = 0.0036) => D.streak([[a, v, 0.0008], [a + (b - a) * 0.2, v, w], [a + (b - a) * 0.7, v, w], [b, v, 0.0008]], K, L);
      // 正中の両側：前から寄って細くなり、えらの前でまた開く（砂時計形）
      for (const s of [-1, 1]) {
        D.streak([[0.2, s * 0.2, 0.0012], [0.3, s * 0.13, 0.0036], [0.42, s * 0.05, 0.0034], [0.54, s * 0.1, 0.0036], [0.69, s * 0.24, 0.0012]], K, L);
        D.streak([[0.21, s * 0.32, 0.001], [0.34, s * 0.25, 0.0036], [0.46, s * 0.22, 0.0036], [0.6, s * 0.29, 0.0036], [0.74, s * 0.4, 0.001]], K, L);
        line(s * 0.5, 0.24, 0.8);
        line(s * 0.7, 0.13, 0.9, 0.0034);
        // ふちを一周する線：前で2か所、後ろで1か所切れる
        D.streak([[0.09, s * 0.62, 0.001], [0.16, s * 0.88, 0.0034], [0.5, s * 0.88, 0.0036], [0.84, s * 0.88, 0.0034], [0.95, s * 0.5, 0.0024], [0.968, s * 0.14, 0.001]], K, L);
        // 線の間の黄の斑
        [[0.38, 0.27, 6], [0.6, 0.26, 7], [0.79, 0.2, 8]].forEach(([v, a, n], r) => { for (let i = 0; i < n; i++) D.blob(a + 0.083 * i + 0.02 * D.rnd(i, r), s * v, 0.0088 + 0.003 * D.rnd(i, r + 3), Y, { sides: 7, jag: 0.25, sx: 1.6, sz: 0.7, seed: i + r }); });
        for (let i = 0; i < 4; i++) D.blob(0.33 + 0.1 * i, s * 0.16, 0.007, Y, { sides: 6, sx: 1.6, sz: 0.7, seed: i });
        // 灰紫の斑：触角の外・後ろのふち
        D.blob(0.17, s * 0.76, 0.017, G, { sides: 8, jag: 0.25, sx: 1.5, seed: s + 3, lift: 0.0028 });
        for (const [t, v, r] of [[0.9, 0.66, 0.014], [0.955, 0.3, 0.013]]) D.blob(t, s * v, r, G, { sides: 8, jag: 0.25, seed: t * 9, lift: 0.0028 });
      }
      D.streak([[0.06, -0.12, 0.0008], [0.052, 0, 0.003], [0.06, 0.12, 0.0008]], K, L);
      D.blob(0.045, 0, 0.017, G, { sides: 8, jag: 0.2, sz: 1.7, lift: 0.0028 });
      sideLine(D, 0.6, K, 0.035, [0.05, 0.92]);
    },
    bw: 0.083, foot: 1.14, ...TAIL, body: (q) => (q.k === 1 || (q.k === 2 && q.h === 0) ? 0x7a34c8 : q.k === 5 && q.u > 0.7 ? 0x2a2434 : mixHex(0xfcfbfa, 0xeeecf4, q.r)),
    horn: { t: 0.16, v: 0.42, len: 0.145, cols: [0xf8ece0, 0xd8581c, 0xec8444, 0xffffff], fx: 0.35, out: 0.28, ridged: { r: 0.0215, n: 6, sides: 5, stem: 0.28 } },
    gill: { t: 0.79, n: 7, r: 0.026, len: 0.125, back: 0.35, splay: 0.35, cols: [0xd8581c, 0xec7c38, 0xf49a5c], collar: { r: 0.038, h: 0.018, hex: 0xfaf8f8, top: 0xf0e4dc } },
  },
  anjinsai: {
    x1: -0.27, hw: 0.124, out: [[0, 1.12], [0.16, 1.06], [0.42, 0.88], [0.7, 0.84], [1, 0.74]], cap: [0.15, 0.18], capH: [0.12, 0.08],
    // 背はえらへ向けて火山のように高くなる
    H: [[0, 0.095], [0.2, 0.125], [0.45, 0.155], [0.62, 0.205], [0.74, 0.265], [0.8, 0.262], [0.88, 0.185], [1, 0.135]], E: [[0, 0.032], [0.25, 0.052], [0.6, 0.075], [1, 0.09]], dome: [2.4, 1.15], wave: [4, 0.07, 0.012], th: 0.008, n: 18,
    rim: [[0.01, 0xc8a8e4]], rimScale: [[0, 1.5], [0.3, 1], [1, 0.9]], lanes: [0.4, 0.75], under: 0xe8dcec,
    paint: (q) => (q.rim === 0 ? mixHex(0xc8a8e4, 0xb894dc, q.r) : [mixHex(0xdcc49c, 0xcca878, q.r), mixHex(0xe4cca4, 0xd0b084, q.r), mixHex(0xead8b8, 0xdcc49c, q.r)][q.lane]),
    draw: (D) => {
      const [BR, K, W, C] = [0x6a4428, 0x18161c, 0xfcfaf2, 0xb4d4ec];
      for (let i = 0; i < 26; i++) D.blob(0.08 + 0.86 * D.rnd(i, 1), 0.86 * (D.rnd(i, 2) * 2 - 1), 0.012 + 0.012 * D.rnd(i, 3), mixHex(BR, 0x8a5e38, D.rnd(i, 4)), { sides: 8, jag: 0.5, sx: 1.4, seed: i, lift: 0.0026 });
      for (const s of [-1, 1]) {
        const at = [[0.09, 0.14], [0.17, 0.26], [0.32, 0.36], [0.48, 0.3], [0.64, 0.42], [0.78, 0.5], [0.89, 0.34], [0.94, 0]];
        D.streak(at.map(([t, v], i) => [t, s * v, i ? 0.0085 : 0.003]), K, { sub: 4, lift: 0.0044 });
        for (let i = 0; i < 12; i++) { const k = (i + 0.5) * (6 / 12); const j = Math.floor(k); const [a, b] = [at[j], at[j + 1]]; D.blob(a[0] + (b[0] - a[0]) * (k - j), s * (a[1] + (b[1] - a[1]) * (k - j)), 0.0062, i % 2 ? W : C, { sides: 7, seed: i, lift: 0.0066 }); }
        D.streak([[0.2, s * 0.72, 0.001], [0.34, s * 0.68, 0.0042], [0.46, s * 0.74, 0.001]], K, { sub: 3 });
        D.streak([[0.56, s * 0.72, 0.001], [0.68, s * 0.76, 0.0042], [0.8, s * 0.74, 0.001]], K, { sub: 3 });
        for (let i = 0; i < 9; i++) D.blob(0.12 + 0.095 * i, s * (0.62 + 0.14 * D.rnd(i, s + 6)), 0.0056, i % 3 ? W : K, { sides: 6, seed: i, lift: 0.0058 });
      }
      for (const [a, b] of [[0.13, 0.28], [0.32, 0.46], [0.5, 0.66]]) D.streak([[a, 0, 0.0012], [(a + b) / 2, 0.02, 0.006], [b, 0, 0.0012]], K, { sub: 3, lift: 0.0044 });
      for (let i = 0; i < 6; i++) D.blob(0.17 + 0.082 * i, 0, 0.0054, W, { sides: 7, seed: i, lift: 0.0066 });
      sideLine(D, 0.62, K, 0.055, [0.1, 0.9]);
    },
    bw: 0.092, foot: 1.12, ...TAIL, tail: [[-0.27, 0.078], [-0.38, 0.06], [-0.46, 0.036], [-0.5, 0.014]], bodyDots: { hex: 0xfcfaf2, n: 18, r: 0.007 },
    body: (q) => (q.k === 1 ? 0xb894dc : mixHex(0xdcc49c, 0xc8a478, q.r)),
    horn: { t: 0.17, v: 0.46, len: 0.14, cols: [0xe8dcc8, 0x9c3c1c, 0xb85a34, 0xffffff], fx: 0.4, out: 0.3, ridged: { r: 0.021, n: 6, sides: 5, stem: 0.28 } },
    gill: { t: 0.765, n: 7, r: 0.032, len: 0.155, back: 0.5, open: 1, splay: 0.45, fat: 1.2, fine: true, cols: [0xb84a24, 0xe0b878, 0xd07038], collar: { r: 0.052, h: 0.045, hex: 0xd8b888, top: 0x8a5a38 } },
  },
  kuriyairo: {
    x1: -0.42, hw: 0.182, out: [[0, 0.98], [0.4, 1.04], [1, 0.92]], cap: [0.25, 0.26], H: [[0, 0.13], [0.35, 0.165], [0.75, 0.17], [1, 0.14]], E: 0.048, dome: [2.6, 1.1], wave: [3.2, 0.06, 0.012], th: 0.009, n: 19,
    rim: [[0.02, 0xf4a020]], lanes: [0.45, 0.8], under: 0xf8e4c0,
    paint: (q) => (q.rim === 0 ? mixHex(0xf6ac2c, 0xf09412, q.r) : [mixHex(0xf0d8ec, 0xe8c8e6, q.r), mixHex(0xf8ecf4, 0xf2e0ee, q.r), mixHex(0xfdfbf8, 0xf4f0f0, q.r)][q.lane]),
    draw: (D) => { // 円錐の突起：背の正中に寄るほど大きい。先は赤〜紫
      const tip = (i) => mixHex(0xc02c6c, 0x7c2cb0, D.rnd(i, 4));
      [[0.27, 0.02], [0.4, -0.04], [0.54, 0.05], [0.67, -0.02], [0.93, 0]].forEach(([t, v], i) => cone(D, t, v, 0.0205, 0.034, 0xf6e2f0, tip(i), 6, 0.6, 0.5));
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) cone(D, 0.27 + 0.105 * i + 0.02 * D.rnd(i, s), s * (0.36 + 0.05 * D.rnd(i, 7)), 0.0165, 0.027, 0xf8e8f2, tip(i + 7), 5, 0.6, 0.5);
        for (let i = 0; i < 9; i++) cone(D, 0.11 + 0.088 * i + 0.02 * D.rnd(i, s + 2), s * (0.64 + 0.07 * D.rnd(i, 8)), 0.0115, 0.017, 0xfaf0f4, tip(i + 15), 4);
      }
    },
    bw: 0.112, foot: 1.14, body: (q) => (q.k === 1 ? 0xf6ac2c : mixHex(0xfcfaf8, 0xefe8ee, q.r)),
    horn: { t: 0.15, v: 0.34, len: 0.155, cols: [0xf4eef4, 0x8a28a4, 0xb050c4, 0x74208c], fx: 0.2, out: 0.25, ridged: { r: 0.0225, n: 6, sides: 5, stem: 0.32 } },
    gill: { t: 0.82, n: 8, r: 0.026, len: 0.115, back: 0.35, base: 0xfaf4ea, cols: [0x9a3cb4, 0xfaf0d4, 0xf8e8b4] },
  },
  misujiaoiro: {
    x1: -0.36, hw: 0.13, out: [[0, 1.06], [0.2, 1.04], [0.6, 0.94], [1, 0.84]], cap: [0.2, 0.22], H: [[0, 0.12], [0.35, 0.155], [0.75, 0.165], [1, 0.13]], E: [[0, 0.04], [0.5, 0.052], [1, 0.06]], dome: [2.8, 1.3], wave: [2.4, 0.04, 0.008], th: 0.008, n: 17,
    rim: [[0.009, 0xffffff], [0.014, 0xc4dcf0], [0.0072, 0x17171f]], lanes: [0.45, 0.8], under: 0xd8e8f4,
    paint: (q) => (q.rim >= 0 ? [0xffffff, mixHex(0xc8e0f2, 0xb8d4ec, q.r), 0x17171f][q.rim] : [mixHex(0xc0dcf2, 0xb0d0ec, q.r), mixHex(0xc8e0f4, 0xb8d6ee, q.r), mixHex(0xd0e6f6, 0xc0daf0, q.r)][q.lane]),
    draw: (D) => { // 正中の線：中央で途切れる
      D.streak([[0.13, 0, 0.0012], [0.2, 0, 0.0056], [0.38, 0, 0.0052], [0.45, 0, 0.0012]], 0x17171f, { sub: 4 });
      D.streak([[0.5, 0, 0.0012], [0.58, 0, 0.0052], [0.69, 0, 0.005], [0.735, 0, 0.0012]], 0x17171f, { sub: 4 });
      [[0.34, 0.03], [0.58, 0.03], [0.82, 0.03]].forEach(([f, w], i) => sideLine(D, f, 0x23232d, w, [0.05 + 0.03 * i, 0.93 - 0.06 * i]));
    },
    bw: 0.096, foot: 1.12, ...TAIL, body: (q) => (q.k === 1 ? 0xffffff : mixHex(0xcce2f4, 0xbcd6ec, q.r)),
    horn: { t: 0.16, v: 0.34, len: 0.14, cols: [0xeaf0f0, 0xf4b45c, 0xf8d08c, 0xf0a040], fx: 0.3, out: 0.25, ridged: { r: 0.0215, n: 6, sides: 5, stem: 0.32 } },
    gill: { t: 0.81, n: 6, r: 0.026, len: 0.13, back: 0.3, fat: 1.1, splay: 0.35, base: 0xeef2ee, cols: [0xf4b45c, 0xf8cc84, 0xf4a848] },
  },
  dianaumiushi: {
    x1: -0.37, hw: 0.15, out: [[0, 1.02], [0.3, 1.02], [0.7, 0.96], [1, 0.86]], cap: [0.22, 0.24], H: [[0, 0.12], [0.35, 0.16], [0.75, 0.17], [1, 0.135]], E: [[0, 0.04], [0.5, 0.05], [1, 0.058]], dome: [2.8, 1.3], wave: [2.6, 0.05, 0.01], th: 0.008, n: 19,
    rim: [[0.021, 0xfcfcfa], [0.012, 0xdce8f2]], lanes: [0.45, 0.8], under: 0xe6eef4,
    paint: (q) => (q.rim >= 0 ? [mixHex(0xfdfdfc, 0xf2f6f8, q.r), mixHex(0xdce8f2, 0xccdcec, q.r)][q.rim] : [mixHex(0x9cbcdc, 0x8cb0d4, q.r), mixHex(0xa4c2e0, 0x94b6d8, q.r), mixHex(0xb0cae4, 0xa0bedc, q.r)][q.lane]),
    draw: (D) => {
      const K = 0x15151d;
      for (let i = 0; i < 110; i++) D.blob(0.06 + 0.88 * D.rnd(i, 11), 0.78 * (D.rnd(i, 12) * 2 - 1), 0.0036 + 0.0014 * D.rnd(i, 13), 0xffffff, { sides: 5, seed: i, lift: 0.003 });
      const seg = (a, b, v0, v1, w = 0.0105) => D.streak([[a, v0, 0.0025], [a + (b - a) * 0.3, v0 + (v1 - v0) * 0.3, w], [a + (b - a) * 0.7, v0 + (v1 - v0) * 0.7, w], [b, v1, 0.0025]], K, { sub: 3, lift: 0.0046 });
      // 左右の黒線：触角を通り、ところどころ切れて、えらの後ろへ
      seg(0.055, 0.3, 0.3, 0.44); seg(0.33, 0.62, 0.46, 0.5); seg(0.66, 0.84, 0.5, 0.5); seg(0.05, 0.42, -0.3, -0.48); seg(0.46, 0.7, -0.5, -0.5); seg(0.73, 0.86, -0.5, -0.46);
      D.streak([[0.87, -0.42, 0.002], [0.915, -0.2, 0.0085], [0.93, 0.05, 0.0095], [0.905, 0.3, 0.0075], [0.875, 0.42, 0.002]], K, { sub: 3, lift: 0.0046 });
      // 正中：円い斑と短い線
      D.blob(0.21, 0, 0.0135, K, { sides: 9, jag: 0.12, sx: 1.4, lift: 0.0046 }); seg(0.29, 0.45, 0, 0.02, 0.0085); D.blob(0.51, 0, 0.0115, K, { sides: 9, jag: 0.12, lift: 0.0046 }); seg(0.57, 0.71, 0.01, 0, 0.0085);
      for (const s of [-1, 1]) for (let i = 0; i < 8; i++) D.blob(0.08 + 0.118 * i + 0.02 * D.rnd(i, s), s * 0.95, 0.013, 0xf8c81c, { sides: 7, jag: 0.25, sx: 1.7, sz: 0.62, seed: i, lift: 0.003 }); // ふちの黄の斑
      sideLine(D, 0.58, K, 0.09, [0.12, 0.82]);
    },
    bw: 0.105, foot: 1.14, body: (q) => (q.k === 1 ? 0xfcfcfa : mixHex(0xa8c4e0, 0x98b8d8, q.r)),
    horn: { t: 0.16, v: 0.34, len: 0.15, cols: [0xf4f4ec, 0xf0b414, 0xf8d050, 0xeca808], fx: 0.3, out: 0.25, ridged: { r: 0.023, n: 6, sides: 5, stem: 0.3 } },
    gill: { t: 0.81, n: 8, r: 0.028, len: 0.13, back: 0.35, fat: 1.1, splay: 0.35, base: 0xffffff, cols: [0xf4bc1c, 0xf8d050, 0xf4b010] },
  },
};
