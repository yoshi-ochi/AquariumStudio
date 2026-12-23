import { mixHex } from './creatureSlugMantleChromo.js';

/**
 * 輪切り式のドーリス類の値（第6弾、2026-12-23、参照なし型）：イボウミウシ科（背にいぼが並び、えらは背に出ない。えらは外套の裏）とクロシタナシウミウシ科のミヤコ。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   コイボ Phyllidiella pustulosa　　黒い地。桃・灰・淡緑のいぼが数個ずつ寄り集まり、かたまりになる／触角は全体が黒
 *   キイロイボ Phyllidia ocellata　　黄〜橙の地。黒い輪の紋を白（水色）が囲む／大きな丸いいぼ／触角は地と同じ色。輪の数 6 は標準的な型からの推定
 *   タテヒダイボ Phyllidia varicosa　青灰色の畝が縦に走り、黄色いいぼが 3〜6 列（5列にした）／畝のあいだは黒い縦線、わきに放射状の黒条／触角は黄
 *   フリエリイボ Phyllidia picta　　黒い地。いぼの根元が青く頂が金色／ふちに弓形の青い斑、その中央から短い黒線／触角は金色
 *   ミヤコ Dendrodoris krusensternii 赤褐色の地に茶のいぼ、いぼのあいだに青い円斑／ふちは薄く白い斑／触角の先は白い／えらは大きい
 * 高さ／幅は、イボウミウシ科の平たい体から 0.42 と推定
 */
const DOME = [2.4, 1.05];
const SHAPE = { x1: -0.485, hw: 0.205, out: [[0, 0.96], [0.4, 1.04], [1, 0.94]], cap: [0.36, 0.38], H: [[0, 0.12], [0.35, 0.16], [0.7, 0.16], [1, 0.12]], capH: [0.2, 0.22], E: 0.03, dome: DOME, th: 0.006, n: 17, gill: false, bw: 0.125, foot: 1.08 };
const wart = (D, t, v, r, h, base, top, seed, o = {}) => D.blob(t, v, r, base, { sides: 7, jag: 0.12, raise: h, cap: 0.62, top, seed, lift: 0.001, ...o });

export const PHYLLI = {
  koibo: {
    ...SHAPE, hw: 0.2,
    rim: [[0.013, 0xd8b8c4]], lanes: [0.5], under: 0x5a5a62,
    paint: (q) => (q.rim === 0 ? (q.i % 3 ? mixHex(0xd4b2c0, 0xc8a4b4, q.r) : 0x201c24) : mixHex(0x16141a, 0x242028, q.r)),
    draw: (D) => {
      // いぼのかたまり：中央の列と、左右の列。1つのかたまりに3〜5個
      const heaps = [[0.3, 0.02, 5], [0.48, -0.03, 5], [0.66, 0.03, 5], [0.83, 0, 4], [0.13, 0, 3]];
      for (const s of [-1, 1]) heaps.push([0.24, s * 0.46, 3], [0.39, s * 0.5, 4], [0.56, s * 0.5, 4], [0.72, s * 0.48, 4], [0.86, s * 0.46, 2], [0.31, s * 0.82, 2], [0.48, s * 0.84, 2], [0.64, s * 0.84, 2], [0.79, s * 0.8, 2]);
      heaps.forEach(([t, v, n], i) => {
        for (let k = 0; k < n; k++) {
          const a = (k / n) * 6.283 + D.rnd(i, 2) * 5 + (D.rnd(i * 3 + k, 12) - 0.5) * 0.9;
          const d = (n > 2 ? 0.0235 : 0.015) * (0.6 + 0.8 * D.rnd(i * 5 + k, 13)); // かたまりの形はふぞろい
          const pale = D.rnd(i * 5 + k, 4);
          wart(D, t + (Math.cos(a) * d) / 0.985, v + (Math.sin(a) * d) / D.W(t), 0.0135 + 0.0085 * D.rnd(i * 7 + k, 14), 0.016 + 0.012 * D.rnd(i + k, 6), mixHex(0xc48a9e, 0xb89aa8, pale), mixHex(0xf2c8d4, 0xe6dcdc, pale), i * 7 + k, { sides: 6 });
        }
      });
    },
    body: (q) => mixHex(0x8a868e, 0x6e6a74, q.r),
    horn: { t: 0.16, v: 0.24, len: 0.115, cols: [0x1c1a20, 0x141218, 0x2c2832, 0x101014], fx: 0.25, out: 0.25, ridged: { r: 0.019, n: 5, sides: 5, stem: 0.24 } },
  },
  kiiroibo: {
    ...SHAPE,
    rim: [[0.02, 0xf2b81c]], lanes: [0.5], under: 0xb0aca4,
    paint: (q) => (q.rim === 0 ? mixHex(0xf4c434, 0xf0b420, q.r) : mixHex(0xf2b018, 0xeca20e, q.r)),
    draw: (D) => {
      // 黒い輪の紋：黒い太い輪を白で囲み、輪の中は地の黄色で、いぼが1つ立つ。中央の線をはさんで3対
      for (const s of [-1, 1]) for (const [t, v, r] of [[0.3, 0.42, 0.05], [0.53, 0.46, 0.054], [0.75, 0.42, 0.047]]) {
        const k = D.rnd(t * 10, s);
        D.blob(t, s * v, r * 1.18, 0xf6f6f2, { sides: 12, jag: 0.06, sx: 1.2, seed: k * 9, lift: 0.0025 });
        D.blob(t, s * v, r, 0x17140f, { sides: 12, jag: 0.06, sx: 1.2, seed: k * 9, lift: 0.0045 });
        D.blob(t, s * v, r * 0.6, 0xf0ac18, { sides: 10, jag: 0.06, sx: 1.2, seed: k * 9, lift: 0.0065 });
        wart(D, t, s * v, 0.02, 0.026, 0xf4d070, 0xfdf6dc, t * 9, { lift: 0.006 });
      }
      for (const [t, v, r] of [[0.13, 0, 0.018], [0.29, 0, 0.022], [0.42, 0.02, 0.024], [0.54, -0.01, 0.024], [0.66, 0.02, 0.024], [0.79, 0, 0.022], [0.91, 0, 0.018]]) wart(D, t, v, r, r * 1.1, 0xf6d67a, 0xfffae6, t * 20);
      for (const s of [-1, 1]) for (const [t, v] of [[0.17, 0.52], [0.41, 0.5], [0.64, 0.5], [0.86, 0.46], [0.3, 0.85], [0.42, 0.86], [0.53, 0.87], [0.64, 0.86], [0.75, 0.84], [0.2, 0.82]]) wart(D, t, s * v, 0.0145, 0.015, 0xf6d67a, 0xfffae6, t * 20 + s, { sides: 6 });
    },
    body: (q) => mixHex(0xc8c4bc, 0xaaa69e, q.r),
    horn: { t: 0.16, v: 0.22, len: 0.12, cols: [0xf4c030, 0xf0b01c, 0xf8d060, 0xf0b01c], fx: 0.25, out: 0.25, ridged: { r: 0.02, n: 5, sides: 5, stem: 0.24 } },
  },
  tatehidaibo: {
    ...SHAPE, hw: 0.19,
    rim: [[0.016, 0x9cbcd8]], lanes: [0.09, 0.17, 0.3, 0.38, 0.53, 0.61, 0.8], under: 0x8a96a4,
    // 畝は青灰色、畝のあいだは黒い縦線
    paint: (q) => (q.rim === 0 ? mixHex(0xa2c0da, 0x8eb0ce, q.r) : [1, 3, 5].includes(q.lane) ? 0x15151b : mixHex(0x86aacc, 0x9cbedc, q.r)),
    draw: (D) => {
      for (let i = 0; i < 9; i++) wart(D, 0.1 + 0.1 * i, 0, 0.0185, 0.026, 0x90b4d4, 0xf6c01c, i, { sides: 6 });
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++) wart(D, 0.1 + 0.1 * i + 0.012 * s, s * 0.3, 0.019, 0.026, 0x90b4d4, i % 4 ? 0xf6c01c : 0xf2b010, i + 20, { sides: 6 });
        for (let i = 0; i < 8; i++) wart(D, 0.16 + 0.095 * i, s * 0.58, 0.0165, 0.021, 0x8cb0d0, 0xf4bc20, i + 40, { sides: 6 });
        for (let i = 0; i < 9; i++) wart(D, 0.17 + 0.082 * i, s * 0.86, 0.011, 0.011, 0x90b4d4, 0xf2c23a, i + 60, { sides: 5 });
        // わきの放射状の黒い条：長さと太さはふぞろい
        for (let i = 0; i < 17; i++) {
          const t = 0.06 + 0.055 * i + 0.012 * D.rnd(i, s + 5);
          const bow = (t - 0.5) * 0.05;
          D.streak([[t, s * (0.7 + 0.05 * D.rnd(i, s + 6)), 0.001], [t + bow * 0.4, s * 0.83, 0.0055 + 0.003 * D.rnd(i, s + 7)], [t + bow, s * (0.93 + 0.05 * D.rnd(i, s + 8)), 0.002]], 0x17171d, { sub: 2, lift: 0.0025 });
        }
      }
    },
    body: (q) => (q.k === 0 ? 0x5a6470 : mixHex(0x98a6b4, 0x808e9e, q.r)),
    horn: { t: 0.16, v: 0.16, len: 0.12, cols: [0xf4c020, 0xf2b412, 0xf8d048, 0xf2b412], fx: 0.25, out: 0.25, ridged: { r: 0.02, n: 5, sides: 5, stem: 0.24 } },
  },
  furieriibo: {
    ...SHAPE,
    rim: [[0.011, 0x15151c]], lanes: [0.5], under: 0x8a929c,
    paint: (q) => (q.rim === 0 ? mixHex(0x15151c, 0x22222c, q.r) : mixHex(0x131318, 0x20202a, q.r)),
    draw: (D) => {
      const at = [[0.13, 0.02, 0.026], [0.31, -0.05, 0.03], [0.47, 0.05, 0.034], [0.64, -0.04, 0.034], [0.8, 0.04, 0.03], [0.93, 0, 0.022]];
      for (const s of [-1, 1]) at.push([0.23 + 0.02 * s, s * 0.45, 0.027], [0.39 + 0.02 * s, s * 0.5, 0.032], [0.56 + 0.02 * s, s * 0.52, 0.033], [0.72 + 0.02 * s, s * 0.48, 0.03], [0.86, s * 0.46, 0.022], [0.31, s * 0.8, 0.017], [0.48, s * 0.83, 0.018], [0.65, s * 0.82, 0.017]);
      // 大きないぼ：根元が広く青く、頂が金色
      at.forEach(([t, v, r], i) => D.blob(t, v, r, mixHex(0x6aa8e0, 0x8cc4f0, D.rnd(i, 2)), { sides: 8, jag: 0.14, raise: r * 1.15, cap: 0.5, top: i % 3 ? 0xf4bc24 : 0xf8cc48, seed: i, lift: 0.001 }));
      // ふちに並ぶ弓形の青い斑と、その中央からふちへ出る短い黒線
      for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
        const t = 0.13 + 0.105 * i;
        const k = 0.045 - 0.006 * Math.abs(i - 3.5);
        D.streak([[t - k, s * 0.97, 0.001], [t - k * 0.7, s * 0.9, 0.0075], [t, s * 0.86, 0.0095], [t + k * 0.7, s * 0.9, 0.0075], [t + k, s * 0.97, 0.001]], i % 2 ? 0x74b0e4 : 0x8cc4f0, { sub: 2, lift: 0.0028 });
        D.streak([[t, s * 0.87, 0.002], [t, s * 0.99, 0.0032]], 0x101016, { sub: 1, lift: 0.0045 });
      }
    },
    body: (q) => mixHex(0xc0c4ca, 0xa4aab2, q.r),
    horn: { t: 0.17, v: 0.22, len: 0.12, cols: [0xf0b830, 0xf2b01a, 0xf8cc50, 0xf2b01a], fx: 0.25, out: 0.25, ridged: { r: 0.02, n: 5, sides: 5, stem: 0.24 } },
  },
  miyakoumiushi: {
    x1: -0.46, hw: 0.21, out: [[0, 0.96], [0.4, 1.05], [1, 0.95]], cap: [0.3, 0.32], H: [[0, 0.13], [0.35, 0.165], [0.75, 0.17], [1, 0.13]], E: [[0, 0.035], [0.5, 0.03], [1, 0.035]], dome: [2.8, 1.35], wave: [5, 0.09, 0.02], th: 0.007, n: 23,
    rim: [[0.009, 0xe8dccc], [0.02, 0xa87850]], lanes: [0.5], under: 0xb89878,
    paint: (q) => (q.rim === 0 ? (q.i % 2 ? 0xf2ece0 : mixHex(0xc4a080, 0xb48c68, q.r)) : q.rim === 1 ? (q.i % 5 === 2 ? 0xe6d8c4 : mixHex(0xa06c44, 0xb07c54, q.r)) : mixHex(0x7e4a2a, 0x925a36, q.r)),
    draw: (D) => {
      const at = [[0.27, 0, 0.026], [0.41, 0.04, 0.029], [0.55, -0.03, 0.03], [0.68, 0.03, 0.026], [0.12, 0, 0.018]];
      for (const s of [-1, 1]) at.push([0.31, s * 0.42, 0.023], [0.46, s * 0.46, 0.026], [0.61, s * 0.45, 0.025], [0.76, s * 0.42, 0.021], [0.23, s * 0.62, 0.016], [0.38, s * 0.74, 0.016], [0.54, s * 0.75, 0.017], [0.69, s * 0.72, 0.016]);
      at.forEach(([t, v, r], i) => D.blob(t, v, r, mixHex(0xa07048, 0x8a5c3a, D.rnd(i, 1)), { sides: 8, jag: 0.18, raise: r * 1.05, cap: 0.58, top: mixHex(0xc49a6c, 0xb0845a, D.rnd(i, 3)), seed: i, lift: 0.001 }));
      // いぼのあいだの青い円斑：濃い青のふちに、明るい青の芯
      const blue = [[0.34, 0.2], [0.48, -0.22], [0.62, 0.21], [0.2, -0.24], [0.35, -0.2], [0.49, 0.24], [0.62, -0.22], [0.2, 0.24], [0.9, 0.3], [0.9, -0.3]];
      for (const s of [-1, 1]) blue.push([0.31, s * 0.63], [0.46, s * 0.7], [0.62, s * 0.68], [0.77, s * 0.64]);
      blue.forEach(([t, v], i) => { D.blob(t, v, 0.0135, 0x1c50a8, { sides: 7, jag: 0.12, seed: i }); D.blob(t, v, 0.0085, 0x58b4f4, { sides: 6, jag: 0.1, seed: i, lift: 0.005 }); });
    },
    bw: 0.125, foot: 1.1, body: (q) => mixHex(0xc8a684, 0xb48e6a, q.r),
    horn: { t: 0.16, v: 0.27, len: 0.12, cols: [0x9a6a42, 0x7e4c2c, 0xa87850, 0xffffff], fx: 0.2, out: 0.25, ridged: { r: 0.02, n: 5, sides: 5, stem: 0.3 } },
    gill: { t: 0.84, n: 7, r: 0.03, len: 0.125, back: 0.3, splay: 0.5, fat: 1.3, fine: true, cols: [0x9a6840, 0xb48460, 0xe8dcc8] },
  },
};
