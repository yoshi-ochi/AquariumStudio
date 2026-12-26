import { mixHex, line, loop, scatter } from './kit105.js';

/**
 * 第105弾：イロウミウシ属（Chromodoris）5種の寸法と色。項目は creatureSlugMantle.js、記載・出典・推定は docs/model/batches/105.md。
 * 背の断面はすそ広がり（dome [3, 1.4]）、平たいモンコウだけ低い丸屋根。
 */
const DOME = [3, 1.4];

export const CHROMO105 = {
  // ダイアナ：灰青色の背に白い細点が密。黒い太い線が頭から触角を通り、えらの後ろでつながる（とぎれがち）。正中に黒い斑の列。ふちは白く、黄色い斑が入る
  dianaumiushi: {
    x1: -0.43, hw: 0.152, out: [[0, 1.02], [0.3, 1.04], [0.65, 1], [1, 0.88]], cap: [0.19, 0.22], H: [[0, 0.16], [0.35, 0.19], [0.75, 0.205], [1, 0.17]], E: 0.052, dome: DOME, wave: [2.8, 0.05, 0.01], th: 0.01, n: 17,
    rim: [[0.013, 0xfbfaf6], [0.009, 0xfbfaf6]], lanes: [0.4, 0.8], under: 0xf6f6f4,
    paint: (q) => (q.rim >= 0 ? 0xfcfbf8 : [mixHex(0x8ba6c2, 0x7f9ab8, q.r), mixHex(0x94aec8, 0x86a1be, q.r), mixHex(0xa8bed2, 0x98b0c8, q.r)][q.lane]),
    draw: (D) => {
      const K = 0x121218;
      const half = [[0.055, 0], [0.075, 0.34], [0.14, 0.5], [0.28, 0.58], [0.45, 0.6], [0.6, 0.6], [0.75, 0.58], [0.87, 0.48], [0.935, 0.26], [0.95, 0]];
      loop(D, half, (t, v) => (Math.abs(t - 0.52 - 0.09 * Math.sign(v)) < 0.05 ? 0.0001 : 0.0078), K); // 左右で位置の違う細り＝とぎれかけ
      line(D, 0.02, 0.15, 0.36, 0.0068, K, { n: 4 });
      line(D, -0.01, 0.42, 0.55, 0.0074, K, { n: 3 });
      for (const [t, r] of [[0.61, 0.0095], [0.68, 0.008]]) D.blob(t, 0, r, K, { sides: 7, jag: 0.1, sx: 1.2 });
      scatter(D, 17, 4, 0.8, (t, v, r, i) => Math.abs(Math.abs(v) - 0.59) > 0.07 && Math.abs(v) > 0.07 && Math.abs(v) < 0.84 && D.blob(t, v, 0.0034 + 0.0016 * r, 0xf8fafc, { sides: 4, jag: 0.1, seed: i, lift: 0.0034 }));
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) D.blob(0.1 + 0.125 * i + 0.03 * D.rnd(i, s), s * 0.93, 0.0105, 0xf4c022, { sides: 6, jag: 0.2, seed: i + s, sx: 1.5 + 0.9 * D.rnd(i, s + 4), sz: 0.62, lift: 0.0034 }); // 白いふちに入る黄色い斑
      D.side.stripe(0.62, [0.06, 0.86], 0.0045, K);
    },
    bw: 0.1, foot: 1.16, body: (q) => (q.k <= 1 ? 0xfaf9f4 : mixHex(0xf6f7f6, 0xe6ebef, q.r)),
    horn: { t: 0.16, v: 0.42, len: 0.15, cols: [0xf6e6b0, 0xf0ae14, 0xf8cc40, 0xf0a80c], fx: 0.3, out: 0.2, ridged: { r: 0.021, n: 6, sides: 5, stem: 0.3 } },
    gill: { t: 0.79, n: 8, r: 0.03, len: 0.125, back: 0.45, fat: 1.2, base: 0xfdfcf8, cols: [0xf4bc20, 0xf8ce48, 0xf0a814] },
  },
  // ミスジアオイロ：細長いへら形で、張り出しが小さい。青白い背に細い黒線3本（ふちに沿って一周する線と、触角の間からえらへの正中線）。えらは5〜6葉と少ない
  misujiaoiro: {
    x1: -0.41, hw: 0.108, out: [[0, 1.2], [0.14, 1.16], [0.3, 0.98], [0.65, 0.96], [1, 0.9]], cap: [0.14, 0.18], H: [[0, 0.125], [0.35, 0.15], [0.78, 0.162], [1, 0.135]], E: 0.046, dome: DOME, wave: [1.8, 0.025, 0.005], th: 0.008, n: 18,
    rim: [[0.006, 0xffffff], [0.017, 0xd8e8f4], [0.0052, 0x121218]], lanes: [0.45, 0.8], under: 0xe6eff6,
    paint: (q) => (q.rim >= 0 ? [0xffffff, mixHex(0xdeebf5, 0xcfe1f0, q.r), 0x121218][q.rim] : [mixHex(0xc6dcf0, 0xbad4ec, q.r), mixHex(0xc0d8ee, 0xb2cee8, q.r), mixHex(0xd0e3f2, 0xc2d9ee, q.r)][q.lane]),
    draw: (D) => {
      line(D, 0, 0.13, 0.74, 0.0036, 0x121218, { n: 7, sub: 1 });
      D.side.stripe(0.72, [0.05, 0.9], 0.003, 0x121218);
      D.side.stripe(0.32, [0.08, 0.84], 0.0024, 0x121218);
    },
    bw: 0.077, foot: 1.12, body: (q) => mixHex(0xe4eef6, 0xcfe0ee, q.r),
    horn: { t: 0.15, v: 0.36, len: 0.13, cols: [0xf6ead0, 0xf0b878, 0xf8dcb0, 0xf0b060], fx: 0.3, out: 0.22, ridged: { r: 0.0175, n: 6, sides: 5, stem: 0.32 } },
    gill: { t: 0.82, n: 6, r: 0.022, len: 0.108, back: 0.3, open: 1.7, splay: 0.25, fat: 1.15, cols: [0xf4cc98, 0xf8dcb4, 0xf0ae68] },
  },
  // シボリイロ：ごく淡い青に暗青灰色のくすみ。太さのふぞろいな黒線5本（正中は途中で切れ、えらの前でひし形にふくらむ）。ふちは幅広い橙で、白が舌のように食いこむ
  shiboriiro: {
    x1: -0.45, hw: 0.165, out: [[0, 0.98], [0.35, 1.05], [0.7, 1], [1, 0.9]], cap: [0.23, 0.25], H: [[0, 0.16], [0.35, 0.195], [0.75, 0.205], [1, 0.165]], E: 0.05, dome: [2.8, 1.25], wave: [3.3, 0.05, 0.012], th: 0.009, n: 17,
    rim: [[0.029, 0xf49030], [0.009, 0xf2f6f8]], lanes: [0.5], under: 0xf6b06a,
    paint: (q) => (q.rim === 0 ? mixHex(0xf69a3c, 0xf08420, q.r) : q.rim === 1 ? 0xf4f8fa : mixHex(0xd4e3ee, 0xc4d7e6, q.r)),
    draw: (D) => {
      const K = 0x15151a;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++) D.blob(0.13 + 0.093 * i + 0.02 * (s > 0), s * 0.8, 0.0155, 0xf4f8fa, { sides: 7, jag: 0.12, seed: i + s, sx: 0.75, sz: 1.35 + 0.5 * D.rnd(i, s), lift: 0.0034 }); // 白い舌
        for (let i = 0; i < 6; i++) D.blob(0.2 + 0.125 * i, s * 0.22, 0.0135, mixHex(0x8ea6ba, 0xa0b6c8, D.rnd(i, s)), { sides: 7, jag: 0.2, seed: i, sx: 1.7, sz: 0.9, lift: 0.0026 }); // 色素の無い、暗青灰のくすみ
        const w = (k) => (t) => 0.0035 + 0.0055 * Math.abs(Math.sin(t * 13 + k + s * 0.8)); // ふぞろいな太さ
        line(D, (t) => s * (0.43 - 0.2 * Math.max(0, (t - 0.76) / 0.2) ** 2 + 0.02 * Math.sin(t * 15 + s)), 0.1, 0.95, w(0), K, { n: 11 });
        line(D, (t) => s * (0.7 + 0.015 * Math.sin(t * 11)), 0.08, 0.92, w(2), K, { n: 11 });
      }
      line(D, 0, 0.06, 0.3, 0.0052, K, { n: 4 });
      D.streak([[0.37, 0, 0.0008], [0.46, 0, 0.005], [0.54, 0, 0.0135], [0.62, 0, 0.005], [0.74, 0, 0.003]], K, { sub: 3, lift: 0.0042 });
      D.side.stripe(0.7, [0.03, 0.95], 0.0042, K);
      D.side.stripe(0.26, [0.1, 0.8], 0.003, K);
    },
    bw: 0.108, foot: 1.14, body: (q) => (q.k <= 1 ? mixHex(0xf69c40, 0xf2ae66, q.r) : mixHex(0xe4edf3, 0xd2e0ea, q.r)),
    horn: { t: 0.17, v: 0.3, len: 0.135, cols: [0xf8c890, 0xf08426, 0xf6a450, 0xee7c1c], fx: 0.25, out: 0.2, ridged: { r: 0.0225, n: 5, sides: 5, stem: 0.28 } },
    gill: { t: 0.8, n: 6, r: 0.032, len: 0.125, back: 0.3, open: 2, splay: 0.35, fat: 1.45, cols: [0xf28a2a, 0xf6a450, 0xf08020] },
  },
  // ホソスジイロ：黒い背に白い細線が密に縦走。いちばん外の白線は触角の前とえらの後ろでつながって一周。ふちは橙〜朱。触角とえらは赤く、白い細点
  hososujiiro: {
    x1: -0.4, hw: 0.136, out: [[0, 1.04], [0.25, 1.05], [0.6, 0.94], [1, 0.72]], cap: [0.17, 0.24], H: [[0, 0.145], [0.35, 0.175], [0.75, 0.185], [1, 0.15]], E: 0.048, dome: DOME, wave: [2.4, 0.05, 0.01], th: 0.009, n: 17,
    rim: [[0.0125, 0xf0702a], [0.008, 0x17151a], [0.0038, 0xf8f4e4]], lanes: [0.5], under: 0xf08a4a,
    paint: (q) => (q.rim >= 0 ? [mixHex(0xf47c30, 0xec5e20, q.r), 0x17151a, 0xf8f4e4][q.rim] : mixHex(0x17151a, 0x24212a, q.r)),
    draw: (D) => {
      const w = 0xf8f4e4;
      // 内側の線：正中1本と、左右5本ずつ。前後の端は外の輪に沿って寄る
      line(D, 0, 0.045, 0.72, 0.0026, w, { n: 6, sub: 1 });
      for (const s of [-1, 1]) for (let j = 1; j <= 5; j++) {
        const v = 0.142 * j;
        const [a, b] = [0.045 + 0.006 * j, 0.95 - 0.012 * j];
        line(D, (t) => s * (v + 0.05 * Math.exp(-(((t - 0.8) / 0.06) ** 2)) * (j < 3 ? 2 - 0.5 * j : 0)), a, b, 0.0026, w, { n: 8, sub: 1 });
      }
      D.side.stripe(0.68, [0.05, 0.93], 0.003, w);
      D.side.stripe(0.4, [0.08, 0.88], 0.0026, w);
      specks(D, 0xfcf6ee);
    },
    bw: 0.09, foot: 1.18, body: (q) => (q.k <= 1 ? mixHex(0xf47a30, 0xec6424, q.r) : mixHex(0x1a181e, 0x28252e, q.r)),
    horn: { t: 0.15, v: 0.36, len: 0.14, cols: [0xe85a30, 0xd8341c, 0xee6a40, 0xd02c14], fx: 0.3, out: 0.22, ridged: { r: 0.0195, n: 6, sides: 5, stem: 0.3 } },
    gill: { t: 0.79, n: 9, r: 0.027, len: 0.118, back: 0.45, fat: 1.15, cols: [0xdc3a1e, 0xe85634, 0xe04420] },
  },
  // モンコウ：平たい卵形で前がやや広い。真珠色の背に紫紅色の小斑が密。ふちへ淡黄色になり、淡い橙の細いふち。えらは8葉で小さい
  monkoumiushi: {
    x1: -0.455, hw: 0.162, out: [[0, 1.08], [0.3, 1.08], [0.65, 0.98], [1, 0.84]], cap: [0.3, 0.34], H: [[0, 0.1], [0.35, 0.13], [0.7, 0.134], [1, 0.102]], capH: [0.2, 0.22], E: 0.036, dome: [2.5, 1.15], wave: [2.2, 0.035, 0.008], th: 0.007, n: 17,
    rim: [[0.0055, 0xf4a850], [0.025, 0xf8ecb8]], lanes: [0.45, 0.8], under: 0xf6f0dc,
    paint: (q) => (q.rim === 0 ? mixHex(0xf6b05c, 0xf09a40, q.r) : q.rim === 1 ? mixHex(0xf9eec0, 0xf6e6aa, q.r) : [mixHex(0xf4f0ec, 0xe6e0e2, q.r), mixHex(0xf6f2ec, 0xeae6e2, q.r), mixHex(0xf8f3e2, 0xf2ecda, q.r)][q.lane]),
    draw: (D) => scatter(D, 11, 4, 0.75, (t, v, r, i) => {
      const k = (0.0072 + 0.0055 * r) * (1 - 0.25 * Math.abs(v));
      if (r > 0.45) D.blob(t, v * 0.92, k * 1.6, 0xe0bcd4, { sides: 6, jag: 0.2, seed: i, lift: 0.0028 }); // にじみ
      D.blob(t, v * 0.92, k, r > 0.5 ? 0x7c1f6e : 0x8e2a72, { sides: 6, jag: 0.22, seed: i + 60, lift: 0.0044 });
    }),
    bw: 0.1, foot: 1.12, body: (q) => mixHex(0xfaf6ee, 0xece6de, q.r),
    horn: { t: 0.16, v: 0.27, len: 0.115, cols: [0xf6e6c8, 0xc87828, 0xe0a050, 0xbc6a1c], fx: 0.2, out: 0.2, ridged: { r: 0.018, n: 7, sides: 5, stem: 0.26 } },
    gill: { t: 0.82, n: 8, r: 0.024, len: 0.082, back: 0.3, splay: 0.4, fat: 0.95, cols: [0xd08a38, 0xe4b068, 0xc07424] },
  },
};

/** 触角とえらに散る白い細点（小さな三角） */
function specks(D, hex) {
  const { t, v, len, fx, out: o, ridged } = D.S.horn;
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const f = 0.4 + 0.055 * i;
    const a = i * 2.4;
    const c = D.P(t, s * v);
    const k = Math.hypot(fx, 1, o);
    const r = ridged.r * (1.02 - 0.45 * ((f - 0.3) / 0.7) ** 1.5);
    const p = (e, h) => c.clone().set(c.x + (fx / k) * len * (f + h) + Math.cos(a + e) * r, c.y - 0.006 + (len * (f + h)) / k, c.z + (s * o * len * (f + h)) / k + Math.sin(a + e) * r);
    D.out.push([p(-0.16, 0), p(0.16, 0), p(0, 0.035), hex]);
  }
  const g = D.S.gill;
  const c = D.P(g.t, 0);
  for (let i = 0; i < g.n; i++) for (const [o, u] of [[1.1, 0.35], [1.25, 0.5], [1.05, 0.7]]) { // 鰓葉の外側
    const a = ((i + 0.5) / g.n - 0.5) * (Math.PI * 2 - 1.2);
    const l = g.len * (0.86 + 0.28 * D.rnd(i, 5)) * (0.85 + 0.15 * Math.cos(a));
    const q = (b, h) => { const k = g.r * o + 0.25 * l * (u + h) + 0.017; return c.clone().set(c.x + Math.cos(a + b) * k - g.back * l * (u + h), c.y - 0.006 + l * (u + h), Math.sin(a + b) * k); };
    D.out.push([q(-0.05, 0), q(0.05, 0), q(0, 0.05), hex]);
  }
}
