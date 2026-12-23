import { mixHex } from './creatureSlugMantleChromo.js';

/**
 * 輪切り式のドーリス類の値（第6弾、2026-12-23、参照なし型）：イロウミウシ科の、線の少ない種。項目は creatureSlugMantle.js の説明のとおり。
 * 色・模様・突起の数は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）の記載から決めた。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   シラユキ Verconia nivalis　　　　　全長 8〜15mm／ふちに黄の細線（とぎれる）／背の中央に橙黄の小斑／えら 7〜9 葉、白　　小斑の数 11、幅／長さ 0.36
 *   シロウサギ Verconia simplex　　　　全長 19mm／淡い桃色、ふちは白、赤い細線／背の後ろ寄りに赤斑1つ／えら 8 葉　　　　　幅／長さ 0.36
 *   アカテンイロ Ardeadoris cruenta　　全長 41mm／中央は淡黄 → 白い帯の内側に赤い円斑の列 → 深い黄の帯 → 白い細線　　　　　赤斑の数 片側 11
 *   メレンゲ Ardeadoris egretta　　　　22〜70mm／白、ふちは大きく波打つ、不透明な白い帯と橙金色のふち／えらは後ろが開いた弧　波の数 5
 *   レンゲ Mexichromis multituberculata 20〜50mm／黄白の地、先が紫の円錐の突起、小さな突起が混じる／ふちに橙の帯と紫の斑　　突起の数 大 23・小 26
 *   イガグリ Cadlinella ornatissima　　15〜35mm／背は黄色、楕円の白い突起の先が桃〜赤／触角は白く長い、えらも白　　　　　　突起の数 約 60
 */
const DOME = [3, 1.4];

/** 背に立つ円錐の突起：根元から先へ色が変わる（面に貼る輪 → 肩 → 先） */
const cone = ({ on, out }, t, v, r, h, base, top, sides = 6, waist = 0.5, at = 0.62) => {
  const c = on(t, v, 0);
  const n = on(t, v, 1).sub(c).normalize();
  const x = n.clone().set(1, 0, 0).addScaledVector(n, -n.x).normalize();
  const z = n.clone().cross(x);
  const ring = (k, up) => Array.from({ length: sides }, (_, i) => c.clone().addScaledVector(n, up).addScaledVector(x, Math.cos((i / sides) * 6.2832) * r * k).addScaledVector(z, Math.sin((i / sides) * 6.2832) * r * k));
  const [a, b, tip] = [ring(1, -0.004), ring(waist, h * at), c.clone().addScaledVector(n, h)];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    out.push([a[i], a[j], b[i], base], [a[j], b[j], b[i], base], [b[i], b[j], tip, top]);
  }
};
/** 三角格子にならべた点（ふちの内側だけ）。[t, v, 乱数] */
const grid = (nt, nv, rnd, jt = 0.3) => {
  const list = [];
  for (let i = 0; i < nt; i++) for (let j = -nv; j <= nv; j++) {
    const v = (j + (i % 2) * 0.5 - 0.25) / (nv + 0.5);
    if (Math.abs(v) < 0.97) list.push([(i + 0.5 + (rnd(i * 9 + j, 31) - 0.5) * jt) / nt, v + ((rnd(i * 9 + j, 32) - 0.5) * jt) / nv, rnd(i * 9 + j, 33)]);
  }
  return list;
};

export const VERCONIA = {
  shirayuki: {
    x1: -0.4, hw: 0.168, out: [[0, 1], [0.35, 1.04], [0.7, 1], [1, 0.9]], cap: [0.24, 0.26], H: [[0, 0.13], [0.35, 0.17], [0.75, 0.178], [1, 0.14]], E: 0.05, dome: DOME, wave: [2.4, 0.05, 0.01], th: 0.009,
    rim: [[0.007, 0xf4c020], [0.02, 0xfdfdfb]], lanes: [0.5], under: 0xf6f6f4,
    paint: (q) => (q.rim === 0 ? (q.r < 0.2 ? 0xfafaf6 : mixHex(0xf4c020, 0xf6cc3a, q.r)) : mixHex(0xfdfdfc, 0xf0f1f3, q.r * 0.9)),
    draw: ({ blob }) => [[0.27, 0.12], [0.35, -0.26], [0.42, 0.24], [0.48, -0.08], [0.55, 0.36], [0.57, -0.34], [0.64, 0.1], [0.7, -0.2], [0.73, 0.28], [0.22, -0.16], [0.88, 0.05]].forEach(([t, v], i) => blob(t, v, 0.0085 + 0.004 * ((i * 0.37) % 1), i % 3 ? 0xf2ae1c : 0xf0981a, { seed: i, sides: 6 })),
    bw: 0.115, foot: 1.12, body: (q) => mixHex(0xffffff, 0xeef0f2, q.r * 0.8),
    horn: { t: 0.17, v: 0.36, len: 0.17, cols: [0xfafaf6, 0xf2a01c, 0xf6b83a, 0xee901a], fx: 0.25, out: 0.25, ridged: { r: 0.021, n: 5, sides: 5, stem: 0.34 } },
    gill: { t: 0.8, n: 8, r: 0.026, len: 0.095, back: 0.35, cols: [0xffffff, 0xf0f2f4, 0xfaf6e8] },
  },
  shirousagi: {
    x1: -0.4, hw: 0.165, out: [[0, 1], [0.5, 1.02], [1, 0.95]], cap: [0.26, 0.28], H: [[0, 0.14], [0.35, 0.185], [0.7, 0.19], [1, 0.15]], E: 0.046, dome: [2.4, 1], wave: [2, 0.03, 0.006], th: 0.008,
    rim: [[0.0065, 0xea3a22], [0.022, 0xfffafa]], lanes: [0.4, 0.75], under: 0xfaeeee,
    paint: (q) => (q.rim === 0 ? (q.r < 0.16 ? 0xfdf4f2 : mixHex(0xe8381e, 0xf0502c, q.r)) : q.rim === 1 ? mixHex(0xfffcfb, 0xfdf0ef, q.r) : [mixHex(0xf8cfcc, 0xf9d8d4, q.r), mixHex(0xf9dcd9, 0xfbe4e1, q.r), mixHex(0xfcebe9, 0xfdf2f0, q.r)][q.lane]),
    draw: ({ blob }) => { blob(0.6, 0.02, 0.026, 0xea4028, { sides: 9, jag: 0.12, sx: 1.25 }); },
    bw: 0.11, foot: 1.1, body: (q) => mixHex(0xfdeeec, 0xf8dfdc, q.r * 0.8),
    horn: { t: 0.18, v: 0.34, len: 0.2, cols: [0xfdf2f0, 0xee4a26, 0xf47a4a, 0xe83c1e], fx: 0.15, out: 0.22, ridged: { r: 0.024, n: 6, sides: 5, stem: 0.4, taper: 0.55 } },
    gill: { t: 0.8, n: 8, r: 0.024, len: 0.1, back: 0.3, base: 0xfdf0ee, cols: [0xf26a44, 0xee4e2c, 0xe83c1e] },
  },
  akateniro: {
    x1: -0.43, hw: 0.2, out: [[0, 0.98], [0.3, 1.05], [0.7, 1], [1, 0.9]], cap: [0.24, 0.26], H: [[0, 0.12], [0.35, 0.15], [0.75, 0.16], [1, 0.13]], E: [[0, 0.06], [0.5, 0.05], [1, 0.062]], dome: [2.8, 1.3], wave: [4, 0.09, 0.022], th: 0.011, n: 21,
    rim: [[0.0055, 0xffffff], [0.016, 0xf0b420], [0.016, 0xeca614], [0.034, 0xfbfaf4]], lanes: [0.55], under: 0xf2d680,
    paint: (q) => (q.rim >= 0 ? [0xffffff, mixHex(0xf2bc2a, 0xf0b01c, q.r), mixHex(0xeca614, 0xe89c10, q.r), mixHex(0xfdfcf8, 0xf4f2ea, q.r)][q.rim] : q.lane ? mixHex(0xf4e6b0, 0xf0dc9a, q.r) : mixHex(0xecd488, 0xe6ca78, q.r)),
    draw: ({ blob, rnd }) => {
      // 赤い円斑：白い帯の内側に沿って一周。大きさは少しふぞろい
      for (const s of [-1, 1]) for (let i = 0; i < 11; i++) {
        const t = 0.09 + 0.083 * i;
        blob(t, s * (0.57 - 0.34 * Math.abs((i - 5) / 5.4) ** 3), 0.0125 + 0.005 * rnd(i, s + 40), rnd(i, s + 41) < 0.4 ? 0xc81a1e : 0xdc2426, { seed: i + s * 20, sides: 7, jag: 0.12 });
      }
    },
    bw: 0.115, foot: 1.14, body: (q) => (q.k <= 1 ? mixHex(0xf2d890, 0xecca70, q.r) : mixHex(0xfaf4dc, 0xf0e6c0, q.r)),
    horn: { t: 0.17, v: 0.3, len: 0.15, cols: [0xf2c080, 0xb05a20, 0xd88a48, 0xffffff], fx: 0.25, out: 0.25, ridged: { r: 0.021, n: 5, sides: 5, stem: 0.32 } },
    gill: { t: 0.8, n: 10, r: 0.03, len: 0.12, back: 0.35, cols: [0xffffff, 0xe6cf9c, 0xf8f0dc] },
  },
  merenge: {
    x1: -0.43, hw: 0.205, out: [[0, 1], [0.3, 1.05], [0.7, 1.02], [1, 0.94]], cap: [0.22, 0.24], H: [[0, 0.13], [0.35, 0.155], [0.75, 0.165], [1, 0.135]], E: [[0, 0.075], [0.5, 0.07], [1, 0.08]], dome: [3.4, 1.7], wave: [5.4, 0.13, 0.036], th: 0.011, n: 29,
    rim: [[0.009, 0xf4a81c], [0.034, 0xffffff]], lanes: [0.5], under: 0xf2f0ea,
    paint: (q) => (q.rim === 0 ? mixHex(0xf6b428, 0xf09c16, q.r) : q.rim === 1 ? mixHex(0xffffff, 0xf8f8f6, q.r) : q.lane ? mixHex(0xdfe5ea, 0xd2dae1, q.r) : mixHex(0xe9edf0, 0xdce2e7, q.r)),
    draw: ({ blob, rnd }) => { for (const s of [-1, 1]) for (let i = 0; i < 12; i++) blob(0.12 + 0.07 * i, s * (0.62 + 0.05 * rnd(i, s + 7)), 0.011, 0xffffff, { seed: i, sx: 0.6, sz: 1.5, jag: 0.4 }); }, // 外套腺の、樹枝状の白い集まり
    bw: 0.105, foot: 1.16, body: (q) => mixHex(0xfbfbfa, 0xe8ebee, q.r * 0.8),
    horn: { t: 0.18, v: 0.27, len: 0.15, cols: [0xf4f5f6, 0xe2e6ea, 0xffffff, 0xffffff], fx: 0.25, out: 0.25, ridged: { r: 0.02, n: 6, sides: 5, stem: 0.32 } },
    gill: { t: 0.8, n: 11, r: 0.036, len: 0.15, back: 0.35, open: 0.9, splay: 0.35, fine: true, cols: [0xffffff, 0xdfe4e8, 0xf8f8f6] },
  },
  renge: {
    x1: -0.42, hw: 0.18, out: [[0, 0.98], [0.4, 1.04], [1, 0.92]], cap: [0.24, 0.26], H: [[0, 0.13], [0.35, 0.17], [0.75, 0.175], [1, 0.14]], E: 0.05, dome: [2.6, 1.1], wave: [3, 0.05, 0.01], th: 0.009, n: 19,
    rim: [[0.012, 0xf0a04a], [0.012, 0xf6cf96]], lanes: [0.5], under: 0xf4e2c8,
    paint: (q) => (q.rim === 0 ? (q.i % 3 === 0 ? 0xa048c0 : mixHex(0xf2a850, 0xee9a40, q.r)) : q.rim === 1 ? mixHex(0xf8dcb0, 0xf6d09a, q.r) : mixHex(0xfaf4e8, 0xf2e8da, q.r)),
    draw: (D) => {
      // 大きな円錐の突起（先が紫）：中央に5つ、左右に2列ずつ。そのあいだに小さな突起
      const big = [[0.24, 0], [0.38, 0.05], [0.52, -0.04], [0.65, 0.05], [0.93, 0]];
      for (const s of [-1, 1]) big.push([0.08, s * 0.3], [0.3, s * 0.36], [0.45, s * 0.42], [0.6, s * 0.4], [0.75, s * 0.42], [0.2, s * 0.68], [0.36, s * 0.74], [0.52, s * 0.76], [0.68, s * 0.74]);
      big.forEach(([t, v], i) => cone(D, t, v, 0.026 - 0.006 * Math.abs(v), 0.05 - 0.016 * Math.abs(v), mixHex(0xfdf8f0, 0xf4e8ec, D.rnd(i, 3)), mixHex(0x9a34c0, 0x7a28a8, D.rnd(i, 4)), 6, 0.6, 0.5));
      for (const s of [-1, 1]) for (let i = 0; i < 13; i++) cone(D, 0.1 + 0.066 * i, s * ([0.2, 0.56, 0.86][i % 3] + 0.03 * D.rnd(i, 8)), 0.011, 0.017, 0xf8eef2, 0xb060cc, 4);
    },
    bw: 0.11, foot: 1.14, body: (q) => (q.k === 1 ? 0xc080d8 : mixHex(0xfaf4ea, 0xf0e6dc, q.r)),
    horn: { t: 0.15, v: 0.34, len: 0.16, cols: [0xf8f0e8, 0xa040c4, 0xc070dc, 0x8a2cb0], fx: 0.2, out: 0.25, ridged: { r: 0.022, n: 5, sides: 5, stem: 0.36 } },
    gill: { t: 0.82, n: 8, r: 0.026, len: 0.11, back: 0.35, base: 0xfaf2ea, cols: [0xc684de, 0xb060cc, 0x8a30b4] },
  },
  igaguri: {
    x1: -0.44, hw: 0.21, out: [[0, 0.98], [0.45, 1.04], [1, 0.95]], cap: [0.32, 0.34], H: [[0, 0.13], [0.35, 0.17], [0.7, 0.17], [1, 0.13]], E: 0.045, dome: [2.4, 1], wave: [2, 0.03, 0.006], th: 0.008, n: 15,
    rim: [[0.016, 0xfaf4d8]], lanes: [0.5], under: 0xf8f2dc,
    paint: (q) => (q.rim === 0 ? mixHex(0xfdfaec, 0xf8f0cc, q.r) : mixHex(0xf4d848, 0xf0cc30, q.r)),
    draw: (D) => {
      for (const [t, v, r] of grid(11, 3, D.rnd, 0.75)) {
        const edge = Math.abs(v) * Math.sqrt(1);
        if (t < 0.05 || t > 0.95 || (Math.abs(t - 0.84) < 0.05 && Math.abs(v) < 0.24) || (Math.abs(t - 0.16) < 0.045 && Math.abs(Math.abs(v) - 0.32) < 0.12)) continue; // えらと触角の所は空ける
        cone(D, t, v, 0.0175, 0.046 + 0.012 * r - 0.012 * edge, 0xfffdf6, r < 0.5 ? 0xf0508c : 0xe83c6a, 5, 0.86, 0.68);
      }
    },
    bw: 0.12, foot: 1.12, body: (q) => mixHex(0xfdfaf0, 0xf2ecda, q.r),
    horn: { t: 0.16, v: 0.32, len: 0.19, cols: [0xfdfaf2, 0xffffff, 0xe8e4da, 0xffffff], fx: 0.2, out: 0.25, ridged: { r: 0.02, n: 6, sides: 5, stem: 0.34 } },
    gill: { t: 0.84, n: 8, r: 0.026, len: 0.11, back: 0.3, cols: [0xffffff, 0xeeeae0, 0xffffff] },
  },
};
export { cone, grid };
