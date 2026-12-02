import { mixHex } from './creatureSlugMantleChromo.js';

/**
 * 輪切り式のドーリス類の値：シラヒメ・シラナミイロ・コモン（Goniobranchus。第5弾）。
 * 項目は creatureSlugMantle.js の説明のとおり。色と模様は参考画像から読み取った。
 */

// シラナミイロウミウシの、背の中央の濃い所の輪郭（外套の内側の幅に対する割合）。
// 頭の先でとがり、触角のわきで矢じりの返しのように張り出す。その後ろに丸い出っぱりが片側3つ、えらのまわりでもう1つふくらんで閉じる
const COI = [[0.15, 0.06, 0.24], [0.35, 0.1, 0.3], [0.55, 0.1, 0.32], [0.745, 0.1, 0.28], [0.885, 0.055, 0.14]]; // 出っぱり [位置, 半幅, 張り出し]
const coiEdge = (t, s) => {
  const env = Math.min(1, Math.max(0, (t - 0.06) / 0.07), Math.max(0, (0.945 - t) / 0.05)) ** 0.8;
  const bump = COI.reduce((m, [c, w, a], j) => Math.max(m, Math.abs(t - c) < w ? a * (s > 0 || j % 2 ? 1 : 0.9) * (0.5 + 0.5 * Math.cos(((t - c) / w) * Math.PI)) ** 0.65 : 0), 0); // 丸い山と丸い谷。左右で張り出しを少し変える
  return env * (0.2 + bump);
};

export const GONIO2 = {
  // シラヒメウミウシ（Goniobranchus sinensis）：細長い真っ白な体。ふちは外から、ごく細い青紫・えんじ色の線・橙黄色の帯。
  // 触角とえらは赤紫で、ひだが白い筋に見える。白い尾が外套の後ろへ伸びる
  shirahime: {
    x1: -0.38, hw: 0.132, out: [[0, 1], [0.25, 1.06], [0.5, 0.93], [0.75, 1.04], [1, 0.9]], cap: [0.2, 0.24], H: [[0, 0.15], [0.3, 0.19], [0.7, 0.2], [1, 0.16]], E: 0.04, dome: [4, 3], wave: [2.5, 0.05, 0.014], th: 0.01, n: 17,
    rim: [[0.004, 0xb8a4ec], [0.006, 0x8e1c34], [0.012, 0xf4a21e]], lanes: [0.5], under: 0xf6f2ee,
    paint: (q) => (q.rim === 0 ? 0xb8a4ec : q.rim === 1 ? mixHex(0x8e1c34, 0xa62a2a, q.r) : q.rim === 2 ? mixHex(0xf4a21e, 0xf6b430, q.r) : mixHex(0xfdfcfa, 0xf5f4f2, q.r)),
    bw: 0.085, foot: 1.12,
    body: (q) => (q.k === 0 ? 0xf2f0ee : mixHex(0xfbfaf8, 0xf1efef, q.r)),
    horn: { t: 0.14, v: 0.42, len: 0.17, cols: [0xf2e2e6, 0x9a2848, 0xd48ea2, 0x8c2040], fx: 0.2, out: 0.3, ridged: { r: 0.034, n: 6, stem: 0.2 } },
    gill: { t: 0.8, n: 7, r: 0.022, len: 0.1, back: 0.35, open: 1, splay: 0.25, fat: 1.25, fine: true, cols: [0xa8345a, 0xe0a0b0, 0x8c2040] },
  },
  // シラナミイロウミウシ（Goniobranchus coi）：幅の広い、平たい外套。背の中央の黄土色の所を黒い波形の線が囲み（白波の形）、
  // その外は淡いクリーム色で、線のくぼみごとに黒い点がある。ふちは白い帯と、いちばん外の細い紫の線。外套のふちは大きく波打つ。触角とえらは黄緑がかった黄土色
  shiranamiiro: {
    x1: -0.36, hw: 0.2, out: [[0, 0.9], [0.3, 1.05], [0.6, 1.02], [1, 0.85]], cap: [0.22, 0.25], H: [[0, 0.12], [0.3, 0.16], [0.75, 0.17], [1, 0.13]], E: 0.035, dome: [3.4, 2.6], wave: [3, 0.07, 0.024], th: 0.01, n: 15, cuts: Array.from({ length: 26 }, (_, i) => 0.09 + (0.85 * i) / 25),
    rim: [[0.005, 0x3f2a98], [0.028, 0xfbfaf4]], under: 0xf4f0f4,
    // 黒い線の太さは、輪郭が前後へ走る所（出っぱりの肩）でも細くならないように、傾きに合わせて広げる
    lanes: (t, s) => {
      const m = coiEdge(t, s);
      const slope = ((coiEdge(t + 0.006, s) - coiEdge(t - 0.006, s)) / 0.012) * 0.17;
      return [Math.max(0, m - 0.055 * Math.sqrt(1 + slope * slope)), m];
    },
    paint: (q) => (q.rim === 0 ? mixHex(0x3f2a98, 0x4a2ea8, q.r) : q.rim === 1 ? mixHex(0xfbfaf4, 0xf6f3ea, q.r) : q.lane === 2 ? mixHex(0xf3e4bc, 0xeedcac, q.r) : q.lane === 1 ? 0x17121c : mixHex(0xcfb676, 0xc4a866, q.r)),
    draw: ({ blob }) => {
      // 黒い点：線のくぼみ（出っぱりのあいだ）と、頭・尾の近く。大きさはふぞろい
      for (const s of [1, -1]) {
        [[0.09, 0.5, 0.008], [0.25, 0.5, 0.01], [0.452, 0.47, 0.014], [0.65, 0.47, 0.012], [0.815, 0.62, 0.008], [0.925, 0.45, 0.011]].forEach(([t, v, r], j) => blob(t, s * v, r, 0x17121c, { sides: 6, jag: 0.12, seed: j + s, sx: j === 3 && s > 0 ? 1.8 : 1.1 }));
      }
    },
    bw: 0.1, foot: 1.12,
    body: (q) => (q.k === 0 ? 0xf2f0ee : mixHex(0xfaf9f6, 0xf0eeec, q.r)),
    horn: { t: 0.17, v: 0.3, len: 0.16, cols: [0xdccd86, 0xb09c34, 0xcab85a, 0xd8c870], fx: 0.3, out: 0.3, ridged: { r: 0.024, n: 5, stem: 0.2 } },
    gill: { t: 0.8, n: 8, r: 0.03, len: 0.19, back: 0.3, open: 1, splay: 0.3, fat: 1.05, fine: true, cols: [0xb0a040, 0xd2c674, 0xeae2aa] },
  },
  // コモンウミウシ（Goniobranchus aureopurpureus）：白い背に黄色い丸い斑が散り、青みのある半透明のふちに紫の斑が一列に並ぶ。
  // 触角とえらは赤紫（ユーザーの指示、2026-12-02）。触角はひだが淡い筋に見え、えらは根元が白い
  komonumiushi: {
    x1: -0.43, hw: 0.15, out: [[0, 0.95], [0.3, 1.03], [0.7, 1], [1, 0.88]], cap: [0.2, 0.22], H: [[0, 0.13], [0.3, 0.17], [0.75, 0.18], [1, 0.14]], E: 0.04, dome: [4, 3], wave: [3, 0.04, 0.012], th: 0.01, n: 15,
    rim: [[0.005, 0xf6f6fc], [0.021, 0xe4e8fa]], lanes: [0.5], under: 0xeef0f8,
    paint: (q) => (q.rim === 0 ? 0xf6f6fc : q.rim === 1 ? mixHex(0xe2e6fa, 0xecf0fc, q.r) : mixHex(0xfdfcf8, 0xf6f5f0, q.r)),
    draw: ({ blob, rnd }) => {
      // 黄色い斑：背の白い所いっぱいに、大小ふぞろいに（写真で数えて約55個）
      for (let j = 0; j < 55; j++) {
        const k = Math.sqrt((j + 0.5) / 55) * 0.9;
        const a = j * 2.39996 + 0.7;
        blob(0.5 + 0.46 * k * Math.cos(a), 0.9 * k * Math.sin(a), 0.01 + 0.008 * rnd(j, 3), mixHex(0xf8d020, 0xf4b414, rnd(j, 4)), { sides: 5, jag: 0.16, seed: j, rot: rnd(j, 5) * 3, sx: 1.15 });
      }
      // ふちの紫の斑：片側15個＋前後の端（写真で数えて一周およそ34個）。淡い紫のにじみの上に濃い芯
      const spot = (t, v, j) => {
        blob(t, v, 0.016, 0x9a84e4, { sides: 6, jag: 0.1, seed: j, sx: 1.25, lift: 0.003 });
        blob(t, v, 0.0105, mixHex(0x5424b0, 0x4a1c9c, rnd(j, 8)), { sides: 5, jag: 0.1, seed: j + 50, sx: 1.25, lift: 0.0042 });
      };
      for (let j = 0; j < 15; j++) for (const s of [1, -1]) spot(0.07 + (0.86 * (j + 0.5 + 0.25 * s)) / 15, s * 0.91, j * 2 + s);
      [[0.022, 0.55], [0.022, -0.55], [0.978, 0.5], [0.978, -0.5]].forEach(([t, v], j) => spot(t, v, 40 + j));
    },
    bw: 0.09, foot: 1.12,
    body: (q) => (q.k === 0 ? 0xf2f2f6 : mixHex(0xfbfaf8, 0xf0f0f4, q.r)),
    horn: { t: 0.15, v: 0.36, len: 0.17, cols: [0xf0dcec, 0x8e2478, 0xcc8cc4, 0x7a1c68], fx: 0.3, out: 0.3, ridged: { r: 0.028, n: 6, stem: 0.2 } },
    gill: { t: 0.8, n: 8, r: 0.025, len: 0.11, back: 0.4, open: 1, splay: 0.3, fat: 1.25, fine: true, cols: [0x9a2c84, 0xc07ab8, 0x7a1c68], base: 0xf2e6f0 },
  },
};
