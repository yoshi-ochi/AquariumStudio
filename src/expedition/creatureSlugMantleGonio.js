import { V, tube } from './creatureSlug.js';
import { mixHex } from './creatureSlugMantleChromo.js';

/**
 * 輪切り式のドーリス類の値：フジナミ・キカモヨウ・チリメン（Goniobranchus）と、ミアミラ（Miamira）。
 * 項目は creatureSlugMantle.js の説明のとおり。色と模様は参考画像から読み取った。
 */
export const GONIO = {
  // フジナミウミウシ（Goniobranchus fidelis）：クリーム色の背を、幅広い赤橙色の帯がふち取る。帯の内側の境は大きな波形で、
  // 白い所が丸い舌のように帯へ垂れ、そのあいだへ橙色が山になって上がる（左右対称に片側5つ。うち2つは背の中央近くまで深く入る）。境に赤紫の細い線。触角とえらは青みのある黒灰色で、触角は前へ長く倒れる
  fujinami: {
    x1: -0.4, hw: 0.14, out: [[0, 1], [0.5, 1.04], [1, 0.9]], cap: [0.2, 0.22], H: [[0, 0.15], [0.4, 0.2], [0.75, 0.22], [1, 0.17]], E: 0.045, dome: [2.2, 0.95], wave: [3, 0.04, 0.01], th: 0.01, n: 35,
    rim: [[0.02, 0xf0581a], [0.004, 0x8a1a40]], lanes: [0.45], under: 0xf2f0f0,
    // 橙色の帯の内側の波：左右対称。片側に山が5つで、そのうち2つが背の中央近くまで深く入りこむ（[位置, 幅, 高さ]）
    rimScale: (t) => 1 + [[0.19, 0.055, 1.3], [0.36, 0.085, 4.7], [0.58, 0.085, 4.3], [0.74, 0.05, 1.4], [0.86, 0.045, 1.2]].reduce((m, [c, w, a]) => Math.max(m, Math.abs(t - c) < w ? a * Math.cos(((t - c) / w) * Math.PI * 0.5) ** 0.8 : 0), 0),
    paint: (q) => (q.rim === 0 ? mixHex(0xf46a1e, 0xea4c14, q.r) : q.rim === 1 ? 0x8a1a40 : q.lane ? mixHex(0xfaf8ec, 0xf6f2dc, q.r) : mixHex(0xf4f0c8, 0xf0eab8, q.r)),
    bw: 0.095, foot: 1.12,
    body: (q) => (q.k === 0 ? 0xf0eeee : mixHex(0xf6f4f2, 0xeceaec, q.r)),
    horn: { t: 0.14, v: 0.36, len: 0.2, cols: [0xb8c0cc, 0x2c3444, 0x3c4658, 0x242a38], fx: 0.75, out: 0.25, fat: 1.1 },
    gill: { t: 0.8, n: 5, r: 0.022, len: 0.14, back: 0.7, open: 1.6, splay: 0.3, fat: 1.7, fine: true, cols: [0x4a5460, 0x6a7480, 0x2c3444] },
  },
  // キカモヨウウミウシ（Goniobranchus geometricus）：黒紫の地に、薄紫の盛り上がった丸いいぼが大小たくさん、すき間なく並び、黒い所は網目に残る。ふちは白く幅広い。
  // 触角は白い柄に黄緑色のこん棒、えらは白く先が黄緑色
  kikamoyo: {
    x1: -0.42, hw: 0.13, out: [[0, 1], [0.5, 1.03], [1, 0.9]], cap: [0.2, 0.22], H: [[0, 0.11], [0.5, 0.14], [0.8, 0.15], [1, 0.12]], E: 0.04, dome: [2.4, 1.1], wave: [3, 0.05, 0.01], th: 0.01,
    rim: [[0.017, 0xf6f2fa], [0.007, 0xcdbfdc]], lanes: [0.5], under: 0xf2eef6,
    paint: (q) => (q.rim === 0 ? mixHex(0xf8f4fb, 0xeee8f4, q.r) : q.rim === 1 ? mixHex(0xcdbfdc, 0x9a86ac, q.r) : mixHex(0x2a1430, 0x44203a, q.r)),
    draw: ({ blob, rnd }) => {
      // 薄紫のいぼ：中くらいの丸いいぼをすき間なく並べ、そのあいだを小さないぼで埋める（黒い地は細い網目に残る）
      for (let j = 0; j < 30; j++) {
        const k = Math.sqrt((j + 0.5) / 30) * 0.8;
        const a = j * 2.39996 + 0.4;
        const r = 0.027 + 0.012 * rnd(j, 3);
        blob(0.5 + 0.44 * k * Math.cos(a), 0.92 * k * Math.sin(a), r, mixHex(0xcfbfe2, 0xbfaed6, rnd(j, 4)), { sides: 5, jag: 0.14, seed: j, rot: rnd(j, 9) * 3, raise: r * 0.45, cap: 0.6, top: mixHex(0xf2ebf8, 0xe6daf0, rnd(j, 6)), lift: 0.002 });
      }
      for (let j = 0; j < 52; j++) {
        const k = Math.sqrt((j + 0.5) / 52) * 0.88;
        const a = j * 2.39996 + 2.1;
        blob(0.5 + 0.45 * k * Math.cos(a), 0.94 * k * Math.sin(a), 0.01 + 0.006 * rnd(j, 7), mixHex(0xe4d8f0, 0xd2c2e4, rnd(j, 8)), { sides: 4, rot: rnd(j, 5) * 3, seed: j + 60, raise: 0.006, lift: 0.0022 });
      }
      // 触角より前と、えらより後ろにも並ぶ
      [[0.065, 0.02], [0.1, 0.34], [0.1, -0.3], [0.9, 0.06], [0.87, -0.36], [0.88, 0.38], [0.94, -0.04]].forEach(([t, v], j) => {
        const r = 0.02 + 0.006 * rnd(j, 13);
        blob(t, v, r, mixHex(0xcfbfe2, 0xbfaed6, rnd(j, 14)), { sides: 5, jag: 0.14, seed: j + 100, raise: r * 0.45, cap: 0.6, top: mixHex(0xf2ebf8, 0xe6daf0, rnd(j, 16)), lift: 0.002 });
      });
      [[0.045, 0.3], [0.045, -0.26], [0.13, 0.04], [0.135, 0.62], [0.13, -0.6], [0.085, 0.62], [0.08, -0.58], [0.845, 0.12], [0.84, 0.64], [0.85, -0.62], [0.92, 0.32], [0.925, -0.34], [0.965, 0.1], [0.96, -0.2]].forEach(([t, v], j) => {
        blob(t, v, 0.009 + 0.005 * rnd(j, 17), mixHex(0xe4d8f0, 0xd2c2e4, rnd(j, 18)), { sides: 4, rot: rnd(j, 15) * 3, seed: j + 120, raise: 0.006, lift: 0.0022 });
      });
    },
    bw: 0.09, foot: 1.12,
    body: (q) => (q.k === 0 ? 0xf2eef4 : mixHex(0xf4f0f8, 0xe6dcee, q.r)),
    horn: { t: 0.15, v: 0.36, len: 0.15, cols: [0xeeeee6, 0xc8d44a, 0xb4c83c, 0xe0d830], fx: 0.3, out: 0.3 },
    gill: { t: 0.8, n: 6, r: 0.022, len: 0.115, back: 0.4, open: 1, splay: 0.3, fat: 1.35, fine: true, cols: [0xf2f2ea, 0xfafaf4, 0xb4c83c] },
  },
  // チリメンウミウシ（Goniobranchus reticulatus）：幅の広い、丸く盛り上がった体。白地に赤い細かな網目が全面に広がり、所により濃い赤・橙・黄橙のむらになる。
  // 網目のすき間は白い小さな点に見える。ふちは白く、赤い所が歯のように食いこむ。触角とえらは淡い橙茶色
  chirimen: {
    x1: -0.42, hw: 0.2, out: [[0, 0.95], [0.4, 1.05], [0.8, 0.96], [1, 0.8]], cap: [0.26, 0.3], H: [[0, 0.12], [0.5, 0.17], [0.8, 0.18], [1, 0.13]], E: 0.04, dome: [2.2, 1.05], wave: [4, 0.06, 0.012], th: 0.01, n: 17,
    rim: [[0.021, 0xffffff]], lanes: [0.4, 0.75], under: 0xf6f4f4,
    // 地：背の中央は黄橙色、わきへ橙赤色。その上に、濃い赤・橙のふぞろいなむらと、白い点を貼る
    paint: (q) => (q.rim === 0 ? (q.r > 0.6 ? 0xffffff : 0xf8f4f4) : [mixHex(0xeea084, 0xe88e70, q.r), mixHex(0xe4826a, 0xdc7058, q.r), mixHex(0xd9664c, 0xd0563e, q.r)][q.lane]),
    draw: ({ blob, streak, rnd }) => {
      // 濃い赤・橙のむら（大きさも形もふぞろい。わきに多い）
      for (let j = 0; j < 30; j++) {
        const k = Math.sqrt((j + 0.5) / 30) * 0.84;
        const a = j * 2.39996 + 1;
        const deep = rnd(j, 11) < 0.25 + 0.6 * k;
        blob(0.5 + 0.44 * k * Math.cos(a), 0.94 * k * Math.sin(a), (deep ? 0.02 : 0.026) + 0.02 * rnd(j, 12), deep ? mixHex(0xc44430, 0xb83826, rnd(j, 13)) : mixHex(0xeeae94, 0xea9c80, rnd(j, 13)), { sides: 6, jag: 0.42, seed: j, rot: rnd(j, 14) * 3, sx: 0.8 + 0.6 * rnd(j, 15), lift: deep ? 0.003 : 0.0024 });
      }
      // ふちへ食いこむ赤い歯
      for (let j = 0; j < 26; j++) blob(0.07 + 0.034 * j + 0.01 * rnd(j, 1), (j % 2 ? 1 : -1) * (0.86 + 0.03 * rnd(j, 2)), 0.008 + 0.003 * rnd(j, 3), mixHex(0xc23a22, 0xd9603a, rnd(j, 4)), { sides: 4, seed: j, sz: 1.7, sx: 0.8, lift: 0.0034 });
      // 網目のすき間の白い点（大小）
      for (let j = 0; j < 110; j++) {
        const k = Math.sqrt((j + 0.5) / 110) * 0.82;
        const a = j * 2.39996;
        blob(0.5 + 0.44 * k * Math.cos(a), 0.98 * k * Math.sin(a), 0.0038 + 0.0045 * rnd(j, 5), 0xfdf8f2, { sides: 4, seed: j + 40, rot: rnd(j, 6) * 3, lift: 0.004 });
      }
      // 濃い赤の網の線（むらの境をなぞる）
      for (const [a, b, v] of [[0.14, 0.5, 0.52], [0.42, 0.86, -0.56], [0.2, 0.6, -0.28], [0.5, 0.9, 0.3]]) {
        streak(Array.from({ length: 6 }, (_, i) => [a + ((b - a) * i) / 5, v + 0.09 * Math.sin(i * 2.1 + v * 7), i === 0 || i === 5 ? 0 : 0.0032]), 0xb02a18, { sub: 2, lift: 0.0036 });
      }
    },
    bw: 0.13, foot: 1.1,
    body: (q) => (q.k === 0 ? 0xf4f2f2 : mixHex(0xfbf9f8, 0xf0ecec, q.r)),
    horn: { t: 0.17, v: 0.36, len: 0.12, cols: [0xf4ece0, 0xd8a060, 0xe6b878, 0xcc9450], fx: 0.2, out: 0.25, fat: 1.2 },
    gill: { t: 0.8, n: 8, r: 0.028, len: 0.1, back: 0.4, open: 1, splay: 0.3, fat: 1.25, fine: true, cols: [0xf6efe6, 0xc8762a, 0xfaf4ee] },
  },
  // ミアミラウミウシ（Miamira flavicostata）：外套のふちが、頭のひさしと左右2対の丸い葉になって大きく張り出し、垂れ下がる。葉のふちは乳白色。
  // 背は赤紫がかったあずき色で、橙色の筋が縦に走って網目になり、こぶが盛り上がる。えらは羽のように大きく、その後ろに角が立つ。
  // 腹部と長い尾は薄紫で、黄色い丸い斑が散る。触角は橙赤色で、根元にさやがある
  miamira: {
    x1: -0.22, hw: 0.132, out: [[0, 1], [0.1, 1.05], [0.2, 0.7], [0.33, 1.28], [0.46, 0.7], [0.62, 1.32], [0.78, 0.72], [0.9, 0.8], [1, 0.62]], cap: [0.12, 0.1], capH: [0.12, 0.08],
    H: [[0, 0.08], [0.2, 0.12], [0.45, 0.155], [0.7, 0.17], [1, 0.16]], E: [[0, 0.03], [0.2, 0.07], [0.33, 0.034], [0.46, 0.078], [0.62, 0.038], [0.78, 0.088], [1, 0.1]], dome: [2.4, 1.2], wave: [5, 0.03, 0.012], th: 0.008, n: 25,
    rim: [[0.004, 0xf6e7a8], [0.026, 0xf8f2e0]], rimScale: [[0, 1.2], [0.2, 0.6], [0.33, 1.6], [0.46, 0.6], [0.62, 1.7], [0.78, 0.6], [1, 0.8]], lanes: [0.36, 0.7], under: 0xf2ecdc,
    paint: (q) => {
      const lobe = q.t < 0.15 || (q.t > 0.25 && q.t < 0.41) || (q.t > 0.54 && q.t < 0.7);
      if (q.rim === 0) return lobe ? 0xf6e7a8 : 0xf0a030;
      if (q.rim === 1) return lobe ? mixHex(0xf8f2e0, 0xf2e8cc, q.r) : mixHex(0x7c3aa0, 0x8a3048, q.r);
      return q.lane === 2 ? mixHex(0x8a3a78, 0x7a2c50, q.r) : mixHex(0x9a3a52, 0x80283e, q.r);
    },
    draw: ({ blob, streak, out, P }) => {
      const gold = 0xf09a28;
      const net = (pts) => streak(pts, gold, { sub: 2, lift: 0.004 });
      net([[0.07, 0, 0], [0.16, 0.06, 0.006], [0.3, -0.05, 0.008], [0.44, 0.07, 0.007], [0.58, -0.04, 0.008], [0.7, 0.03, 0.006], [0.78, 0, 0]]);
      for (const s of [1, -1]) {
        net([[0.1, s * 0.3, 0], [0.2, s * 0.4, 0.006], [0.33, s * 0.5, 0.008], [0.47, s * 0.38, 0.006], [0.62, s * 0.5, 0.008], [0.76, s * 0.36, 0.006], [0.9, s * 0.2, 0]]);
        net([[0.33, s * 0.5, 0.006], [0.34, s * 0.66, 0.006], [0.33, s * 0.8, 0]]); // 葉へ向かう枝
        net([[0.62, s * 0.5, 0.006], [0.63, s * 0.68, 0.006], [0.62, s * 0.82, 0]]);
        net([[0.09, s * 0.3, 0.005], [0.06, s * 0.52, 0.005], [0.05, s * 0.72, 0]]);
        net([[s > 0 ? 0.24 : 0.38, s * 0.04, 0.005], [s > 0 ? 0.26 : 0.4, s * 0.22, 0.005], [s > 0 ? 0.25 : 0.41, s * 0.42, 0.005]]); // 横につなぐ枝
        net([[s > 0 ? 0.52 : 0.68, s * 0.02, 0.005], [s > 0 ? 0.54 : 0.69, s * 0.2, 0.005], [s > 0 ? 0.53 : 0.7, s * 0.4, 0.005]]);
        for (const t of [0.23, 0.44, 0.52, 0.74]) blob(t, s * 0.66, 0.011, 0x4aa4f6, { sides: 5, seed: t * 40 + s, sx: 1.4, lift: 0.0036 }); // 葉のつけ根の青い斑
      }
      // こぶ：すそはあずき色、上は橙色
      for (const [t, v, r, h] of [[0.2, 0.0, 0.026, 0.022], [0.45, 0.04, 0.036, 0.042], [0.6, -0.08, 0.022, 0.018]]) blob(t, v, r, 0x8a3048, { sides: 6, seed: t * 10, raise: h, cap: 0.5, top: 0xe88a2a, lift: 0.002 });
      // えらの後ろの角：太い根元から後ろ上へ立つ
      const b = P(0.94, 0);
      tube(out, [[b.clone().add(V(0.01, -0.01, 0)), 0.04, 0x8a3048], [b.clone().add(V(-0.025, 0.06, 0)), 0.03, 0x8a3048], [b.clone().add(V(-0.05, 0.11, 0)), 0.016, 0xb85a2e], [b.clone().add(V(-0.07, 0.145, 0)), 0, gold]], 4);
    },
    bw: 0.096, foot: 1.14, tail: [[-0.22, 0.095], [-0.34, 0.075], [-0.45, 0.04], [-0.5, 0.014]],
    body: (q) => (q.k === 0 ? 0xd8c8f0 : q.k === 1 ? 0x8ea0ee : q.k >= 4 && q.u > 0.72 ? mixHex(0x8a3048, 0xb8602e, q.r) : mixHex(0xa88ae0, 0xb89cea, q.r)),
    bodyDots: { hex: 0xf2c830, n: 26, r: 0.011 },
    horn: { t: 0.13, v: 0.42, len: 0.14, cols: [0x7a3ab0, 0xf05a1a, 0xf4701e, 0xe84a12], fx: 0.3, out: 0.25, fat: 1.2, sheath: 0xf0a030 },
    gill: { t: 0.8, n: 5, r: 0.026, len: 0.2, back: 0.3, open: 1.4, splay: 0.4, fat: 1.7, fine: true, cols: [0xf6e6de, 0xf0d0c4, 0xfbf3ee], base: 0xb8604a },
  },
};
