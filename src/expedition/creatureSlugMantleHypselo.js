import { mixHex } from './creatureSlugMantleChromo.js';

/**
 * 輪切り式のドーリス類の値：イロウミウシ属（Hypselodoris）。項目は creatureSlugMantle.js の説明のとおり。色と模様は参考画像から読み取った。
 * 体のつくり：外套は短く（頭のひさしが広く、えらの後ろで終わる）、背はえらへ向かって高くなる（えらの根元が盛り上がる）。その後ろへ長い尾（足）が伸びる。
 * 腹部は背が高く、外套のふちは体のわきの中ほどを通る（E の表：頭で低く、えらへ向かって上がる）。
 */
export const HYPSELO = {
  // シンデレラウミウシ（Hypselodoris apolegma）：紫ピンクの体。ふちは白く、内側の境は白い細かな点でにじむ（頭のひさしでは帯が広い）。
  // えらの根元は煙突のように高く盛り上がり（その後ろの外套は低いまま残る）、太い橙黄色のえらが後ろへ倒れて開く。触角は根元が紫、先が橙赤色。尾は長く、青みのある紫
  cinderella: {
    x1: -0.25, hw: 0.122, out: [[0, 1], [0.2, 1], [0.44, 0.8], [0.74, 0.74], [0.88, 0.7], [1, 0.6]], cap: [0.18, 0.14], capH: [0.15, 0.06],
    // 背はえらの根元だけが高い。えらの後ろで外套は低く薄くなり、白いふちのある後ろの端が尾の上に残る
    H: [[0, 0.1], [0.16, 0.118], [0.45, 0.14], [0.62, 0.19], [0.71, 0.25], [0.77, 0.25], [0.83, 0.165], [0.9, 0.135], [1, 0.128]], E: [[0, 0.03], [0.2, 0.05], [0.5, 0.075], [0.8, 0.1], [1, 0.105]], dome: [2.4, 1.15], wave: [5, 0.1, 0.014], th: 0.008, n: 16,
    rim: [[0.011, 0xfdfaff], [0.008, 0xe2bcee]], rimScale: [[0, 2.2], [0.25, 1.4], [0.5, 0.9], [1, 1]], lanes: [0.4, 0.75], under: 0xf2e2f8,
    paint: (q) => (q.rim === 0 ? 0xfdfaff : q.rim === 1 ? mixHex(0xe8c8f2, 0xcf8ce0, q.r) : [mixHex(0xb83ac0, 0xc044c6, q.r), mixHex(0xaa32b8, 0xb43cc0, q.r), mixHex(0xb040c4, 0xbc52cc, q.r)][q.lane]),
    draw: ({ blob, rnd }) => {
      // 白いふちの内側に散る白い点（境のにじみ）
      for (let j = 0; j < 40; j++) {
        const t = 0.04 + 0.9 * rnd(j, 1);
        blob(t, (j % 2 ? 1 : -1) * (0.6 + 0.2 * rnd(j, 2) - (t < 0.2 ? 0.25 * rnd(j, 4) : 0)), 0.0035 + 0.002 * rnd(j, 3), 0xfdfaff, { sides: 4, seed: j });
      }
    },
    bw: 0.092, foot: 1.12, bwT: [[0, 0.5], [0.07, 0.9], [0.2, 1], [0.55, 1], [0.76, 0.86], [0.9, 0.5], [1, 0.06]], tail: [[-0.25, 0.092], [-0.34, 0.08], [-0.44, 0.05], [-0.5, 0.014]],
    body: (q) => (q.k === 0 ? 0xb07ad8 : q.k === 1 ? 0xa860d8 : mixHex(mixHex(0x8a36c2, 0x9a44cc, q.r), 0x9a54dc, Math.max(0, (q.u - 0.6) * 1.6))),
    horn: { t: 0.2, v: 0.42, len: 0.13, cols: [0xb440c4, 0xf06a1a, 0xf4801e, 0xe85a14], fx: 0.35, out: 0.3, fat: 0.9 },
    gill: { t: 0.74, n: 8, r: 0.034, len: 0.2, back: 0.65, open: 1.5, splay: 0.5, fat: 1.45, fine: true, cols: [0xf2a81e, 0xf6c848, 0xf09018], base: 0xb848c8, collar: { r: 0.048, h: 0.035, hex: 0xb848c8, top: 0x9a38b4 } },
  },
  // ゾウゲイロウミウシ（Hypselodoris bullockii）：半透明の白い体。背の中央はわずかに桃色がかり、ふちへ青白くなる。ふちに不透明な白い細線。
  // 頭の先と尾の先が紫。触角とえらは、根元が赤紫で、先が黄金色。えらの根元は高く盛り上がる
  zougeiro: {
    x1: -0.2, hw: 0.126, out: [[0, 0.95], [0.25, 1], [0.6, 0.9], [1, 0.7]], cap: [0.2, 0.16], capH: [0.16, 0.12],
    H: [[0, 0.07], [0.2, 0.1], [0.5, 0.15], [0.7, 0.205], [0.85, 0.18], [1, 0.12]], E: [[0, 0.022], [0.3, 0.05], [0.7, 0.075], [1, 0.07]], dome: [2.2, 1.6], wave: [3, 0.05, 0.008], th: 0.007, n: 16,
    rim: [[0.0035, 0xffffff]], lanes: [0.35, 0.7], under: 0xeef0f6,
    // 頭の先は紫（前へ行くほど濃い）
    paint: (q) => mixHex(q.rim === 0 ? 0xffffff : [mixHex(0xf8eee6, 0xf6e6e2, q.r), mixHex(0xf5f1ee, 0xf1eeee, q.r), mixHex(0xeaeef5, 0xe2e8f2, q.r)][q.lane], 0x8f68f0, Math.max(0, 1 - q.t / 0.09) * 0.9),
    bw: 0.086, foot: 1.14, tail: [[-0.2, 0.062], [-0.34, 0.05], [-0.45, 0.03], [-0.5, 0.012]],
    body: (q) => mixHex(q.k === 1 ? 0xffffff : q.k === 0 ? 0xf0f0f4 : mixHex(0xeef0f5, 0xe6eaf2, q.r), 0x8f68f0, Math.min(1, Math.max(0, (q.u - 0.84) / 0.12)) * 0.9),
    horn: { t: 0.18, v: 0.4, len: 0.16, cols: [0xc02a78, 0xe8a020, 0xf2bc48, 0xe09818], fx: 0.5, out: 0.3 },
    gill: { t: 0.72, n: 6, r: 0.024, len: 0.17, back: 0.3, open: 1.2, splay: 0.3, fat: 1.25, fine: true, cols: [0xe8a020, 0xf2c050, 0xe09010], base: 0xc02a78, collar: { r: 0.04, h: 0.03, hex: 0xf4e4ec, top: 0xd87aa8 } },
  },
  // マダライロウミウシ（Hypselodoris tryoni）：クリーム色の体に、茶色のぼかしが雲のように広がる。黒紫の丸い斑が背の全体に散り（上からの写真の数に合わせて36個）、それぞれ白い輪に囲まれる。
  // ふちは青紫の細い線。頭のひさしは広く丸い。触角は紫がかった茶色、えらは淡い茶色で大きい
  madarairo: {
    x1: -0.36, hw: 0.135, out: [[0, 1.02], [0.25, 1], [0.6, 0.96], [1, 0.86]], cap: [0.18, 0.2], capH: [0.14, 0.12],
    H: [[0, 0.1], [0.3, 0.14], [0.6, 0.165], [0.8, 0.19], [1, 0.15]], E: [[0, 0.03], [0.3, 0.05], [1, 0.06]], dome: [2.6, 1.2], wave: [3, 0.06, 0.012], th: 0.009,
    rim: [[0.005, 0x5630c0], [0.012, 0xfaf4e6]], lanes: [0.4, 0.75], under: 0xe8e0f2,
    // 地：茶色（中ほどが濃く、ふちへ淡い）。白い所は斑のまわりに大きく貼るので、茶色は斑と斑のあいだに雲のように残る
    paint: (q) => (q.rim >= 0 ? [0x5630c0, mixHex(0xfaf4e6, 0xf4ead4, q.r)][q.rim] : [mixHex(0xb07a46, 0xa46c3a, q.r), mixHex(0xc49664, 0xb88450, q.r), mixHex(0xf6eeda, 0xf2e6cc, q.r)][q.lane]),
    draw: ({ blob, rnd }) => {
      for (const [t, v, r] of [[0.36, 0.1, 0.03], [0.5, 0.52, 0.026], [0.62, -0.14, 0.03], [0.5, -0.6, 0.024], [0.8, 0.12, 0.026], [0.22, -0.2, 0.024]]) blob(t, v, r, 0x7e4a22, { sides: 7, jag: 0.3, seed: t * 30, lift: 0.0024, sx: 1.3 }); // 濃い茶色の雲
      // 黒紫の斑（36個。背の全体に散る）と、それを囲む白い輪
      for (let j = 0; j < 36; j++) {
        const k = Math.sqrt((j + 0.5) / 36) * 0.86;
        const a = j * 2.39996 + 0.7;
        const [t, v, size] = [0.5 + 0.44 * k * Math.cos(a) + 0.02 * (rnd(j, 1) - 0.5), 0.94 * k * Math.sin(a) + 0.05 * (rnd(j, 2) - 0.5), 0.75 + 0.5 * rnd(j, 3)];
        blob(t, v, 0.026 * size, 0xfbf6e8, { sides: 7, jag: 0.16, seed: j, lift: 0.0032, sx: 1.1 });
        blob(t, v, 0.0105 * size, 0x280a2c, { sides: 6, jag: 0.1, seed: j + 40, lift: 0.0046, sx: 1.2 });
      }
    },
    bw: 0.095, foot: 1.14,
    body: (q) => (q.k === 0 ? 0xf2ece6 : q.k === 1 ? 0x6a44cc : mixHex(0xece6f2, 0xe2daec, q.r)),
    horn: { t: 0.15, v: 0.36, len: 0.14, cols: [0xe6dccf, 0x7a4a86, 0x9a70a4, 0x6a3c78], fx: 0.2, out: 0.2 },
    gill: { t: 0.8, n: 11, r: 0.03, len: 0.14, back: 0.55, fat: 1.2, fine: true, cols: [0xe8d2b0, 0xc09868, 0xf2e6d0], collar: { r: 0.042, h: 0.016, hex: 0xf2e6cc, top: 0xc49664 } },
  },
  // センテンイロウミウシ（Hypselodoris maculosa）：細長い体。淡いクリーム色の背に白い細い線が5本縦に走り、線のあいだに紫の点が並ぶ。
  // ふちからは茶色の丸い斑が内へ張り出して並び、斑の中にも紫の点。触角は白く、橙色の輪が2つ。えらは白っぽい。尾は紫で白い点
  senten: {
    x1: -0.24, hw: 0.088, out: [[0, 0.92], [0.3, 1], [0.7, 0.95], [1, 0.72]], cap: [0.16, 0.18], capH: [0.14, 0.12],
    H: [[0, 0.075], [0.3, 0.1], [0.7, 0.125], [0.87, 0.14], [1, 0.1]], E: [[0, 0.025], [0.3, 0.042], [1, 0.055]], dome: [2.6, 1.2], wave: [4, 0.04, 0.006], th: 0.007, n: 16,
    rim: [[0.007, 0xc8603a]], lanes: [0.33, 0.66], under: 0xf0e4dc,
    paint: (q) => (q.rim === 0 ? (q.t < 0.1 ? 0xd0562a : 0xc8603a) : mixHex(mixHex(0xf6ebdf, 0xf0e0d2, q.r), 0xb692e0, Math.max(0, (q.t - 0.9) * 7))),
    draw: ({ blob, streak, rnd }) => {
      // ふちの茶色い斑（左右で位置をずらす）と、その中の紫の点
      for (let j = 0; j < 15; j++) {
        const [s, t] = [j % 2 ? 1 : -1, 0.1 + 0.052 * j + 0.012 * rnd(j, 1)];
        blob(t, s * 0.78, 0.021 + 0.005 * rnd(j, 2), mixHex(0x8e3c26, 0xa64e2c, rnd(j, 3)), { sides: 7, seed: j, sx: 1.5, sz: 0.95, lift: 0.003 });
        blob(t, s * 0.74, 0.0068, 0x6a1a90, { sides: 5, seed: j + 50, lift: 0.0045 });
      }
      // 外套のふちに並ぶ小さな白い点
      for (let j = 0; j < 34; j++) blob(0.05 + 0.027 * j + 0.01 * rnd(j, 31), (j % 2 ? 1 : -1) * (0.9 + 0.06 * rnd(j, 32)), 0.0042 + 0.0016 * rnd(j, 33), 0xffffff, { sides: 5, seed: j + 90, lift: 0.0052 });
      for (const v of [0, 0.3, -0.3, 0.58, -0.58]) streak([[0.07, v * 0.7, 0], [0.14, v, 0.0028], [0.32, v + 0.03, 0.0032], [0.5, v - 0.02, 0.003], [0.68, v + 0.02, 0.0032], [0.82, v * 0.9, 0.0026], [0.92, v * 0.6, 0]], 0xffffff, { sub: 2, lift: 0.0034 });
      // 線のあいだの紫の点（淡い紫のにじみの上に、濃い芯）
      [0.15, -0.15, 0.44, -0.44].forEach((v, r) => {
        for (let j = 0; j < 7; j++) {
          const t = 0.14 + 0.108 * j + 0.03 * rnd(j, r + 5) + (r % 2 ? 0.04 : 0);
          blob(t, v + 0.04 * (rnd(j, r + 9) - 0.5), 0.0085, 0xb478cc, { sides: 5, seed: j + r * 8, lift: 0.0038 });
          blob(t, v + 0.04 * (rnd(j, r + 9) - 0.5), 0.0045, 0x6a1a90, { sides: 4, seed: j + r * 8, lift: 0.005 });
        }
      });
    },
    bw: 0.066, foot: 1.12, tail: [[-0.24, 0.05], [-0.36, 0.04], [-0.46, 0.024], [-0.5, 0.01]], bodyDots: { hex: 0xffffff, n: 22, r: 0.0055 },
    body: (q) => (q.u > 0.72 ? mixHex(0xb692e0, 0xa47cd8, q.r) : q.k === 0 ? 0xf2ece6 : q.k === 1 ? 0xe2cce8 : mixHex(0xf2e6de, 0xeadcd6, q.r)),
    horn: { t: 0.14, v: 0.42, len: 0.13, cols: [0xf8f2ec, 0xe06a24, 0xffffff, 0xe06a24], fx: 0.3, out: 0.3, fat: 1.1 },
    gill: { t: 0.87, n: 8, r: 0.022, len: 0.075, back: 0.3, open: 0.6, cols: [0xf6ece2, 0xfdf8f2, 0xe8a070], collar: { r: 0.03, h: 0.012, hex: 0xf2e4da, top: 0xd8b8a8 } },
  },
  // セリスイロウミウシ（Hypselodoris cerisae）：はちみつ色の体を、赤紫の線が網目に走る（縦に3本、そのあいだと、ふちへ向かう枝）。線の上に白い点。
  // ふちは薄紫で、頭のひさしで広い。えらは橙茶色で、黄色い盛り上がりの上に立つ。触角は橙茶色。尾の先は薄紫
  serisuiro: {
    x1: -0.3, hw: 0.13, out: [[0, 1], [0.3, 1.02], [0.7, 0.95], [1, 0.8]], cap: [0.18, 0.2], capH: [0.14, 0.12],
    H: [[0, 0.095], [0.35, 0.13], [0.65, 0.155], [0.8, 0.185], [1, 0.13]], E: [[0, 0.03], [0.3, 0.05], [1, 0.06]], dome: [2.6, 1.2], wave: [4, 0.09, 0.016], th: 0.008,
    rim: [[0.008, 0xb47ee0], [0.011, 0xc994e6], [0.011, 0xdcb0ea]], rimScale: [[0, 1.7], [0.2, 1.15], [0.5, 0.9], [1, 1]], lanes: [0.4, 0.75], under: 0xd8b4ec,
    // ふち：外から内へ、紫 → 桃色がかった薄紫へぼける。その上に、薄い黄色の斑が交互に並ぶ（draw）
    paint: (q) => (q.rim >= 0 ? [mixHex(0xb47ee0, 0xbe8ae4, q.r), mixHex(0xc994e6, 0xd2a0e8, q.r), mixHex(0xdcb0ea, 0xe6c0ee, q.r)][q.rim] : [mixHex(0xf2e070, 0xf4e88c, q.r), mixHex(0xf4ea98, 0xf6eeaa, q.r), mixHex(0xf6efb4, 0xf2e6a0, q.r)][q.lane]),
    draw: ({ blob, streak, rnd }) => {
      const wine = 0x8c1e58;
      const net = (pts) => streak(pts.map(([t, v, w]) => [t, v, w * 1.3]), wine, { sub: 2, lift: 0.004 });
      const long = (v, a, b, w) => Array.from({ length: 8 }, (_, i) => [a + ((b - a) * i) / 7, v + 0.06 * Math.sin(i * 1.9 + v * 9), i === 0 || i === 7 ? 0 : w + 0.0015 * rnd(i, 2 + v)]);
      const lines = [long(0, 0.1, 0.76, 0.0055), long(0.44, 0.14, 0.86, 0.0045), long(-0.44, 0.12, 0.88, 0.0045)];
      lines.forEach(net);
      // 横につなぐ枝と、ふちへ向かう枝
      for (let j = 0; j < 6; j++) {
        const t = 0.2 + 0.11 * j;
        for (const s of [1, -1]) {
          const tt = t + (s > 0 ? 0.03 : -0.02);
          if ((j + (s > 0)) % 2) net([[tt, s * 0.05, 0.004], [tt + 0.03, s * 0.24, 0.0032], [tt + 0.02, s * 0.42, 0.004]]);
          net([[tt + 0.04, s * 0.46, 0.004], [tt + 0.06, s * 0.64, 0.003], [tt + 0.05, s * 0.8, 0]]);
        }
      }
      // ふちの薄い黄色の斑：左右で互い違いに並び、内の濃い黄色から外の桃色へぼける（淡い色を下に大きく、黄色を上に小さく重ねる）
      for (let j = 0; j < 20; j++) {
        const [sd, t] = [j % 2 ? 1 : -1, 0.14 + 0.04 * j + 0.012 * rnd(j, 41)];
        blob(t, sd * 0.85, 0.021 + 0.004 * rnd(j, 42), 0xf0d6c4, { sides: 6, jag: 0.2, seed: j + 70, sx: 0.85, sz: 1.35, lift: 0.0026 });
        blob(t, sd * 0.8, 0.013 + 0.003 * rnd(j, 43), 0xf6ec9c, { sides: 6, jag: 0.2, seed: j + 80, sx: 0.85, sz: 1.3, lift: 0.0034 });
      }
      // 線の上の白い点
      lines.forEach((pts, k) => pts.slice(1, 7).forEach(([t, v], i) => blob(t + 0.02, v, 0.0048, 0xffffff, { sides: 5, seed: i + k * 9, lift: 0.0052 })));
      for (const [t, v] of [[0.34, 0.03], [0.5, -0.04], [0.62, 0.02]]) blob(t, v, 0.016, 0xa8642a, { sides: 7, seed: t * 20, sx: 1.6, sz: 0.6, lift: 0.0032 }); // 中央の線に沿う茶色のにじみ
    },
    bw: 0.09, foot: 1.14,
    body: (q) => (q.u > 0.9 ? 0xa870e0 : q.k === 0 ? 0xf4eed0 : q.k === 1 ? 0xc49ae8 : mixHex(0xf4ea98, 0xf0e088, q.r)),
    horn: { t: 0.15, v: 0.36, len: 0.13, cols: [0xe8a050, 0xb8501a, 0xc8601e, 0xa84414], fx: 0.3, out: 0.25, fat: 1.15 },
    gill: { t: 0.8, n: 9, r: 0.026, len: 0.115, back: 0.35, open: 0.9, fat: 1.25, cols: [0xd0681c, 0x9a3c14, 0xe88a30], collar: { r: 0.042, h: 0.032, hex: 0xf2e480, top: 0xd8b84a } },
  },
};
