import { mixHex } from './creatureSlugMantleChromo.js';
import { grid } from './creatureSlugMantleVerconia.js';

/**
 * 輪切り式のドーリス類の値（第10弾、2026-12-23、参照なし型）：イロウミウシ科と、カドリナ・ラメリウミウシの仲間。項目は creatureSlugMantle.js の説明のとおり。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   ヒョウモン Goniobranchus leopardus　　白〜クリーム、赤褐〜黄褐の網目。網目の中に暗紫の斑が四角く並ぶ／ふちは紫で内側がにじむ／触角は白に紫の影　　　網目の数 21
 *   エラフリイロ G. vibratus　　　　　　　黄に不規則な白斑、ふちに紫の小点と縁取り／えら7葉は紫の縁取り、触角は紫で柄は無色　　　　　　　　　　　　　　　　白斑の数 26
 *   スプレンディドゥス G. splendidus　　　★白に赤い大斑、ふちは細い黄。触角は赤、えらは白に赤い線（原記載はレモン黄の体）／体長35・幅11mm　　　　　　　斑の数 15
 *   フジイロ Verconia purpurea　　　　　　桃紫、正中の白い帯は前後2つに分かれることがある／乳白の広いふち、内側に赤紫の擦れ模様／触角は橙　　　　　　　　2つに分かれた型を選んだ
 *   アラリ V. norba　　　　　　　　　　　 橙赤〜桃、乳白の太いふち、内側に断続する赤紫／正中に乳白の線、えらを囲む／触角・えらは橙赤　　　　　　　　　　　橙がかった桃の型を選んだ
 *   シロタスキ V. alboannulata　　　　　　桃、灰白のふち／触角の間の短い白線がすぐ2本に分かれ、えらを囲む輪になる／境に細長い赤紫の斑が連なる
 *   ジボガ Glossodoris misakinosibogae　　半透明白、ふちは不透明白で両側に大きな波2つ／えら約10葉のらせん／触角のこん棒は黒、先は白
 *   カドリナ Cadlina japonica　　　　　　　灰白にチョコ色の陰、いぼの頂は灰白／ふち・触角の鞘・えらのまわりは黄の線／えら6本、白で縁が黄　　　　　　　　　　いぼの数 約 60
 *   ミツイラメリ Diaphorodoris mitsuii　　 半透明白に微細な突起、ふちの内側に黄〜橙黄の帯、尾の正中に隆起線　　　　　　　　　　　　　　　　　　　　　　　　　突起の数 約 60
 *   ピクタ Felimare picta　　　　　　　　 濃い青、細い黄の縦線と斑が全体に走る／触角は青、えらは最大12葉で軸が黄／外套は張り出して波打つ　　　　　　　　　　線の数 9
 */
const DOME = [2.8, 1.3];
/** いぼ・小さな突起：えらと触角の所は空ける */
const bumps = (D, nt, nv, jt, put) => grid(nt, nv, D.rnd, jt).forEach(([t, v, r], i) => {
  if (t < 0.04 || t > 0.97 || (Math.abs(t - 0.82) < 0.055 && Math.abs(v) < 0.2) || (Math.abs(t - 0.16) < 0.035 && Math.abs(Math.abs(v) - 0.32) < 0.1)) return;
  put(t, v, r, i);
});

export const CHROMO2 = {
  hyomon: {
    x1: -0.42, hw: 0.19, out: [[0, 0.98], [0.3, 1.05], [0.7, 1], [1, 0.9]], cap: [0.24, 0.26], H: [[0, 0.12], [0.35, 0.155], [0.75, 0.165], [1, 0.13]], E: 0.042, dome: DOME, wave: [3.4, 0.07, 0.018], th: 0.01, n: 17,
    rim: [[0.0085, 0x7a2cc0], [0.013, 0xc0a0e0], [0.018, 0xf8f2e0]], lanes: [0.45, 0.8], under: 0xece4f0,
    paint: (q) => (q.rim >= 0 ? [mixHex(0x7a2cc0, 0x6a24ac, q.r), mixHex(0xb48cdc, 0xd4bce8, q.r), mixHex(0xfaf4e4, 0xf2e8d2, q.r)][q.rim] : [mixHex(0xa8683c, 0x985830, q.r), mixHex(0xb87a48, 0xa86c3c, q.r), mixHex(0xdcb888, 0xcca270, q.r)][q.lane]),
    draw: ({ blob, W, rnd }) => {
      for (const [t, v, r] of grid(8, 2, rnd, 0.3)) { // 網目の1区画：クリーム色の地に、暗紫の斑が四角く並ぶ（中は空く）
        if (Math.abs(v) > 0.74 || t < 0.09 || t > 0.94) continue;
        const k = 1.02 + 0.3 * r;
        blob(t, v, 0.036 * k, mixHex(0xfaf2de, 0xf4e6c8, r), { sides: 7, jag: 0.16, seed: t * 40 + v, sx: 1.15, lift: 0.003 });
        for (const [a, b, x, z] of [[0, 1, 1.7, 0.62], [0, -1, 1.7, 0.62], [1, 0, 0.62, 1.4], [-1, 0, 0.62, 1.4]]) blob(t + (a * 0.022 * k) / 0.92, v + (b * 0.02 * k) / W(t), 0.0092 * k * (0.8 + 0.4 * rnd(a + t * 30, b + 5)), r < 0.5 ? 0x4a1c3c : 0x5c2c34, { sides: 6, jag: 0.3, seed: a + b * 3 + t * 20, sx: x, sz: z, lift: 0.0048 });
      }
    },
    bw: 0.11, foot: 1.14, body: (q) => (q.u > 0.92 || q.u < 0.05 ? 0x8a4cc8 : mixHex(0xfaf4ea, 0xeee4d8, q.r)),
    horn: { t: 0.16, v: 0.3, len: 0.155, cols: [0xe8dcd4, 0xffffff, 0xa878cc, 0xf4ecf8], fx: 0.3, out: 0.25, ridged: { r: 0.021, n: 6, sides: 5, stem: 0.32 } },
    gill: { t: 0.8, n: 8, r: 0.028, len: 0.13, back: 0.4, fat: 1.2, cols: [0xffffff, 0xb090b8, 0xf8f4f0] },
  },
  erafuriiro: {
    x1: -0.4, hw: 0.17, out: [[0, 1.02], [0.3, 1.02], [0.7, 0.98], [1, 0.85]], cap: [0.26, 0.24], H: [[0, 0.12], [0.35, 0.165], [0.75, 0.175], [1, 0.14]], E: 0.042, dome: DOME, wave: [2.6, 0.05, 0.01], th: 0.008,
    rim: [[0.006, 0x7a28c0], [0.022, 0xf8ec9c]], lanes: [0.5], under: 0xf6f0d8,
    paint: (q) => (q.rim === 0 ? mixHex(0x7a28c0, 0x8c38d0, q.r) : q.rim === 1 ? mixHex(0xfaf0ac, 0xf6e68c, q.r) : mixHex(0xf4cc34, 0xeec022, q.r)),
    draw: ({ blob, rnd }) => {
      for (const [t, v, r] of grid(9, 2, rnd, 0.7)) if (r > 0.18) blob(t, v * 0.92, 0.012 + 0.014 * r, 0xfefcf4, { sides: 7, jag: 0.45, seed: t * 50 + v, sx: 1.1 + 0.6 * r });
      for (const s of [-1, 1]) for (let i = 0; i < 17; i++) blob(0.04 + 0.057 * i, s * 0.9, 0.0052 + 0.002 * rnd(i, s), 0x7424b8, { sides: 5, seed: i });
    },
    bw: 0.115, foot: 1.16, body: (q) => mixHex(0xffffff, 0xf0f0ee, q.r),
    horn: { t: 0.17, v: 0.32, len: 0.13, cols: [0xf0ecf4, 0x7a28c0, 0xa868dc, 0x6a1cac], fx: 0.25, out: 0.25, ridged: { r: 0.024, n: 5, sides: 5, stem: 0.34 } },
    gill: { t: 0.8, n: 7, r: 0.028, len: 0.105, back: 0.15, splay: 0.15, cols: [0xfaf6fc, 0x9a50d0, 0x7a28c0] },
  },
  splendidus: {
    x1: -0.4, hw: 0.158, out: [[0, 1.04], [0.25, 1.04], [0.6, 0.98], [1, 0.88]], cap: [0.24, 0.24], H: [[0, 0.12], [0.35, 0.16], [0.75, 0.175], [1, 0.135]], E: 0.044, dome: DOME, wave: [3, 0.06, 0.014], th: 0.009, n: 17,
    rim: [[0.0125, 0xf8c81c], [0.014, 0xfcfaf2]], lanes: [0.5], under: 0xf8f2dc,
    paint: (q) => (q.rim === 0 ? mixHex(0xfad02c, 0xf4bc14, q.r) : mixHex(0xfefcf8, 0xf2efe8, q.r)),
    draw: ({ blob }) => { // 赤い大斑：大きさはふぞろい
      const at = [[0.3, 0.12, 0.03], [0.42, -0.24, 0.034], [0.55, 0.22, 0.036], [0.68, -0.14, 0.03], [0.09, 0.02, 0.022], [0.24, -0.44, 0.024], [0.38, 0.62, 0.024], [0.56, -0.66, 0.026], [0.72, 0.56, 0.026], [0.2, 0.6, 0.018], [0.92, 0.18, 0.02], [0.81, -0.62, 0.02], [0.45, 0.14, 0.014], [0.36, -0.7, 0.014], [0.93, -0.28, 0.014], [0.63, 0.7, 0.013]];
      at.forEach(([t, v, r], i) => blob(t, v, r, mixHex(0xd01c30, 0xb81430, (i * 0.37) % 1), { sides: 10, jag: 0.13, seed: i, sx: 1.12 }));
    },
    bw: 0.11, foot: 1.16, body: (q) => (q.k === 1 ? 0xf6c42c : mixHex(0xfdfbf6, 0xefebe4, q.r)),
    bodyDots: { hex: 0xc41a30, n: 9, r: 0.014 },
    horn: { t: 0.16, v: 0.34, len: 0.155, cols: [0xfaf0dc, 0xcc1c30, 0xe04a50, 0xc01428], fx: 0.3, out: 0.25, ridged: { r: 0.023, n: 6, sides: 5, stem: 0.32 } },
    gill: { t: 0.8, n: 10, r: 0.03, len: 0.13, back: 0.35, cols: [0xffffff, 0xd43040, 0xfaf0ec] },
  },
  fujiiro: {
    x1: -0.4, hw: 0.17, out: [[0, 1], [0.5, 1.03], [1, 0.94]], cap: [0.27, 0.28], H: [[0, 0.13], [0.35, 0.165], [0.7, 0.17], [1, 0.14]], E: 0.044, dome: [2.4, 1], wave: [2, 0.03, 0.006], th: 0.008,
    rim: [[0.021, 0xfaf4e4]], lanes: [0.45, 0.82], under: 0xf0c8dc,
    paint: (q) => (q.rim === 0 ? mixHex(0xfcf8ec, 0xf6eedc, q.r) : [mixHex(0xd04a9c, 0xc43c90, q.r), mixHex(0xc83c94, 0xb83088, q.r), mixHex(0xc03488, 0xa82a7c, q.r)][q.lane]),
    draw: ({ blob, streak, rnd }) => {
      streak([[0.2, 0, 0.002], [0.29, 0.01, 0.0125], [0.4, 0, 0.012], [0.47, 0, 0.002]], 0xfdf8ec, { sub: 4 });
      streak([[0.53, 0, 0.002], [0.61, -0.01, 0.0115], [0.69, 0, 0.0095], [0.735, 0, 0.002]], 0xfdf8ec, { sub: 4 });
      for (const s of [-1, 1]) for (let i = 0; i < 20; i++) blob(0.05 + 0.047 * i, s * (0.85 + 0.03 * rnd(i, s)), 0.0085, i % 3 ? 0x9a1c6c : 0xb03080, { sides: 6, jag: 0.5, sx: 1.9, sz: 0.7, seed: i + s });
    },
    bw: 0.115, foot: 1.1, body: (q) => mixHex(0xc44c98, 0xb03c88, q.r),
    horn: { t: 0.17, v: 0.34, len: 0.155, cols: [0xf0c4d8, 0xf0741c, 0xf69a4a, 0xea6410], fx: 0.25, out: 0.25, ridged: { r: 0.023, n: 5, sides: 5, stem: 0.36 } },
    gill: { t: 0.81, n: 7, r: 0.024, len: 0.09, back: 0.3, cols: [0xfaf0f0, 0xf08a3c, 0xf4a060] },
  },
  arari: {
    x1: -0.4, hw: 0.168, out: [[0, 1], [0.5, 1.03], [1, 0.94]], cap: [0.27, 0.28], H: [[0, 0.13], [0.35, 0.165], [0.7, 0.17], [1, 0.14]], E: 0.044, dome: [2.4, 1], wave: [2.4, 0.04, 0.008], th: 0.008,
    rim: [[0.026, 0xfbf2dc]], lanes: [0.45, 0.8], under: 0xf6d8d0,
    paint: (q) => (q.rim === 0 ? mixHex(0xfdf6e4, 0xf6ead0, q.r) : [mixHex(0xf49488, 0xee8478, q.r), mixHex(0xf08078, 0xe8706c, q.r), mixHex(0xea6c70, 0xe05c66, q.r)][q.lane]),
    draw: ({ streak, rnd }) => {
      // 正中の乳白の線：触角の間から始まり、えらの前で2本に分かれて囲む。途中で細くなる
      streak([[0.14, 0, 0.002], [0.26, 0, 0.0062], [0.44, 0.01, 0.0036], [0.58, 0, 0.0062], [0.715, 0, 0.005]], 0xfdf6e4, { sub: 4 });
      for (const s of [-1, 1]) {
        streak([[0.705, 0, 0.004], [0.755, s * 0.21, 0.0048], [0.83, s * 0.25, 0.0044], [0.9, s * 0.15, 0.0036], [0.92, 0, 0.003]], 0xfdf6e4, { sub: 3 });
        for (let i = 0; i < 9; i++) { const t = 0.06 + 0.1 * i + 0.015 * rnd(i, s); streak([[t, s * 0.8, 0.001], [t + 0.035, s * 0.82, 0.0062], [t + 0.075, s * 0.8, 0.001]], i % 2 ? 0xb02470 : 0xc43a80, { sub: 2 }); }
      }
    },
    bw: 0.112, foot: 1.1, body: (q) => (q.k === 1 ? 0xfaeedc : mixHex(0xf0908c, 0xe67c7c, q.r)),
    horn: { t: 0.17, v: 0.34, len: 0.155, cols: [0xfae0d4, 0xec4c1c, 0xf67c4c, 0xe63c10], fx: 0.25, out: 0.25, ridged: { r: 0.023, n: 5, sides: 5, stem: 0.32 } },
    gill: { t: 0.81, n: 7, r: 0.024, len: 0.092, back: 0.3, base: 0xfae0d0, cols: [0xf47044, 0xee5a28, 0xe63c10] },
  },
  shirotasuki: {
    x1: -0.41, hw: 0.19, out: [[0, 0.98], [0.5, 1.04], [1, 0.94]], cap: [0.3, 0.3], H: [[0, 0.12], [0.35, 0.155], [0.7, 0.16], [1, 0.13]], E: 0.04, dome: [2.8, 1.3], wave: [2.2, 0.03, 0.006], th: 0.008,
    rim: [[0.023, 0xf2f0ea]], lanes: [0.5], under: 0xf4dce4,
    paint: (q) => (q.rim === 0 ? (q.i % 2 ? 0xffffff : mixHex(0xf0eee6, 0xe6e4de, q.r)) : mixHex(0xf4a4bc, 0xee94b0, q.r)),
    draw: ({ streak }) => {
      const L = { sub: 4, lift: 0.0045 };
      streak([[0.1, 0, 0.003], [0.2, 0, 0.0068], [0.235, 0, 0.0066]], 0xffffff, L);
      for (const s of [-1, 1]) { // 触角のすぐ後ろで2本に分かれ、えらを囲む輪になる
        streak([[0.225, 0, 0.0055], [0.29, s * 0.24, 0.0062], [0.5, s * 0.34, 0.0062], [0.74, s * 0.32, 0.0062], [0.88, s * 0.24, 0.0056], [0.93, 0, 0.005]], 0xffffff, L);
        for (let i = 0; i < 13; i++) { const t = 0.05 + 0.0715 * i; streak([[t, s * 0.845, 0.001], [t + 0.03, s * 0.86, 0.0058], [t + 0.062, s * 0.845, 0.001]], 0xb82470, { sub: 2 }); }
      }
    },
    bw: 0.115, foot: 1.1, body: (q) => (q.k === 1 ? 0xffffff : mixHex(0xe8a8cc, 0xdc98c0, q.r)),
    horn: { t: 0.17, v: 0.34, len: 0.155, cols: [0xf6b8c8, 0xffffff, 0xf07a4c, 0xf0602c], fx: 0.25, out: 0.25, ridged: { r: 0.023, n: 5, sides: 5, stem: 0.36 } },
    gill: { t: 0.81, n: 7, r: 0.024, len: 0.095, back: 0.3, cols: [0xfdf6f4, 0xf08a60, 0xec6030] },
  },
  jiboga: {
    x1: -0.38, hw: 0.18, out: [[0, 1], [0.3, 1.04], [0.7, 1], [1, 0.88]], cap: [0.24, 0.24], H: [[0, 0.13], [0.35, 0.165], [0.75, 0.175], [1, 0.135]], E: [[0, 0.06], [0.5, 0.052], [1, 0.062]], dome: [3, 1.5], wave: [2.2, 0.17, 0.045], th: 0.01, n: 21,
    rim: [[0.0095, 0xffffff], [0.018, 0xe6eaea]], lanes: [0.45, 0.8], under: 0xe8ecec,
    paint: (q) => (q.rim >= 0 ? [0xffffff, mixHex(0xe0e4e2, 0xd2d8d6, q.r)][q.rim] : [mixHex(0xc8bcae, 0xbcb0a4, q.r), mixHex(0xd0cec6, 0xc4c4be, q.r), mixHex(0xd4d8d6, 0xc8cecc, q.r)][q.lane]),
    draw: ({ blob, rnd }) => {
      for (const s of [-1, 1]) for (let i = 0; i < 22; i++) blob(0.04 + 0.043 * i, s * 0.84, 0.0062, 0xffffff, { sides: 6, seed: i, jag: 0.15 }); // ふちの内側に並ぶ白い腺
      for (let i = 0; i < 50; i++) blob(0.06 + 0.88 * rnd(i, 4), 0.72 * (rnd(i, 5) * 2 - 1), 0.0042, 0xfcfcfa, { sides: 5, seed: i });
    },
    bw: 0.105, foot: 1.14, body: (q) => (q.k === 1 ? 0xffffff : mixHex(0xeceeec, 0xdce0de, q.r)),
    horn: { t: 0.17, v: 0.3, len: 0.155, cols: [0xeceeec, 0x16161a, 0x3a3a40, 0xffffff], fx: 0.25, out: 0.25, ridged: { r: 0.021, n: 6, sides: 5, stem: 0.32 } },
    gill: { t: 0.8, n: 10, r: 0.032, len: 0.125, back: 0.35, open: 0.8, cols: [0xffffff, 0xd8e2d4, 0x5c6060] },
  },
  kadorina: {
    x1: -0.47, hw: 0.225, out: [[0, 0.98], [0.45, 1.03], [1, 0.96]], cap: [0.36, 0.38], H: [[0, 0.13], [0.35, 0.18], [0.7, 0.18], [1, 0.13]], capH: [0.22, 0.24], E: 0.03, dome: [2.2, 1.05], wave: [2.6, 0.025, 0.006], th: 0.007,
    rim: [[0.0075, 0xf4cc28], [0.018, 0xe8e4da]], lanes: [0.45, 0.8], under: 0xeceae2,
    paint: (q) => (q.rim >= 0 ? [0xf4cc28, mixHex(0xe6e0d4, 0xc8b8a4, q.r)][q.rim] : [mixHex(0x8a6448, 0xa07c5e, q.r), mixHex(0x9c7656, 0xb8987a, q.r), mixHex(0xc4ac92, 0xdcd0c0, q.r)][q.lane]),
    draw: (D) => {
      bumps(D, 11, 3, 0.8, (t, v, r, i) => D.blob(t, v, 0.0085 + 0.0085 * r, mixHex(0xd2c4b4, 0xe4dcd0, r), { sides: 6, jag: 0.14, raise: 0.009 + 0.006 * r, seed: i, lift: 0.002 }));
      for (const [t, v] of [[0.3, 0.3], [0.52, -0.42], [0.66, 0.5], [0.4, -0.08]]) D.blob(t, v, 0.007, 0xf2c830, { sides: 6, lift: 0.012 });
      for (const s of [-1, 1]) D.blob(0.16, s * 0.32, 0.022, 0xf4cc28, { sides: 8, jag: 0.06, lift: 0.004 }); // 触角の鞘の黄色いふち
    },
    bw: 0.14, foot: 1.08, body: (q) => (q.k === 1 ? 0xf4cc28 : mixHex(0xf0eee8, 0xe0dcd2, q.r)),
    horn: { t: 0.16, v: 0.32, len: 0.13, cols: [0xffffff, 0xb08c6c, 0xd8c4b0, 0xf4cc28], fx: 0.15, out: 0.22, ridged: { r: 0.021, n: 5, sides: 5, stem: 0.32 } },
    gill: { t: 0.82, n: 6, r: 0.028, len: 0.105, back: 0.2, splay: 0.45, fat: 1.4, fine: true, cols: [0xffffff, 0xf8f2dc, 0xf4cc28], collar: { r: 0.042, h: 0.008, hex: 0xf4cc28, top: 0xe8e2d6 } },
  },
  mitsuirameri: {
    x1: -0.33, hw: 0.17, out: [[0, 1], [0.4, 1.04], [1, 0.92]], cap: [0.3, 0.3], H: [[0, 0.13], [0.35, 0.18], [0.7, 0.18], [1, 0.14]], E: 0.05, dome: [2.4, 1.1], wave: [2, 0.03, 0.006], th: 0.008,
    rim: [[0.013, 0xf8f8f6], [0.021, 0xf8b01c]], lanes: [0.5], under: 0xf4f0e6,
    paint: (q) => (q.rim === 0 ? mixHex(0xfafaf8, 0xeef0ee, q.r) : q.rim === 1 ? mixHex(0xfabc2c, 0xf4a010, q.r) : mixHex(0xd8dedc, 0xc8d0ce, q.r)),
    draw: (D) => bumps(D, 9, 3, 0.5, (t, v, r, i) => Math.abs(v) < 0.68 && D.blob(t, v, 0.0085, 0xffffff, { sides: 5, jag: 0.08, raise: 0.016 + 0.007 * r, seed: i, lift: 0.001 })),
    bw: 0.1, foot: 1.16, tail: [[-0.33, 0.052], [-0.42, 0.042], [-0.5, 0.014]], body: (q) => (q.k === 5 || q.k === 1 ? mixHex(0xf8b82c, 0xf4a81c, q.r) : mixHex(0xfafaf8, 0xe8eaea, q.r)),
    horn: { t: 0.18, v: 0.34, len: 0.19, cols: [0xf6f8f8, 0xffffff, 0xdce2e2, 0xffffff], fx: 0.2, out: 0.3, ridged: { r: 0.021, n: 6, sides: 5, stem: 0.38 } },
    gill: { t: 0.78, n: 8, r: 0.026, len: 0.1, back: 0.25, splay: 0.4, cols: [0xffffff, 0xe4eaea, 0xfafcfc] },
  },
  felimarepicta: {
    x1: -0.34, hw: 0.142, out: [[0, 1.02], [0.25, 1.02], [0.6, 0.98], [1, 0.86]], cap: [0.18, 0.2], H: [[0, 0.11], [0.3, 0.15], [0.62, 0.17], [0.8, 0.185], [1, 0.14]], E: [[0, 0.04], [0.5, 0.055], [1, 0.07]], dome: [2.8, 1.35], wave: [4, 0.09, 0.022], th: 0.009, n: 21,
    rim: [[0.0055, 0xf4c81c]], lanes: [0.4, 0.75], under: 0x4a68c0,
    paint: (q) => (q.rim === 0 ? mixHex(0xf6cc24, 0xecb81c, q.r) : [mixHex(0x24388e, 0x1c2e80, q.r), mixHex(0x2a40a0, 0x20348c, q.r), mixHex(0x3850b4, 0x2a40a0, q.r)][q.lane]),
    draw: ({ streak, blob, rnd }) => {
      for (let row = -4; row <= 4; row++) { // 細い黄の縦線：長い線と、とぎれて斑になる線が交互
        const v = row / 5;
        for (let i = 0; i < (row % 2 ? 7 : 2); i++) {
          const [a, l] = row % 2 ? [0.06 + 0.128 * i + 0.03 * rnd(i, row + 9), 0.045 + 0.04 * rnd(i, row + 19)] : [0.05 + 0.46 * i, 0.4];
          if (row === 0 && a + l > 0.7 && a < 0.85) { streak([[a, 0, 0.0008], [a + 0.12, 0, 0.0036], [0.7, 0, 0.001]], 0xf6cc24, { sub: 3 }); continue; }
          streak([[a, v, 0.0008], [a + l * 0.5, v + 0.02 * (rnd(i, row) - 0.5), 0.0034], [a + l, v, 0.0008]], 0xf6cc24, { sub: 3 });
        }
      }
      for (let i = 0; i < 26; i++) blob(0.06 + 0.88 * rnd(i, 31), 0.88 * (rnd(i, 32) * 2 - 1), 0.0045 + 0.004 * rnd(i, 33), 0xf4d040, { sides: 6, sx: 1.5, seed: i });
    },
    bw: 0.095, foot: 1.14, tail: [[-0.34, 0.075], [-0.42, 0.05], [-0.5, 0.014]], body: (q) => (q.k === 3 && q.h ? 0xe8c030 : mixHex(0x2c44a4, 0x1e3288, q.r)),
    horn: { t: 0.18, v: 0.36, len: 0.14, cols: [0x2c44a4, 0x1c2e80, 0x3c58b8, 0x182870], fx: 0.35, out: 0.28, ridged: { r: 0.021, n: 6, sides: 5, stem: 0.28 } },
    gill: { t: 0.76, n: 12, r: 0.036, len: 0.16, back: 0.45, open: 1, splay: 0.35, cols: [0xf0c828, 0x24388e, 0x1c2e80], collar: { r: 0.042, h: 0.018, hex: 0x2a40a0 } },
  },
};
export { bumps };
