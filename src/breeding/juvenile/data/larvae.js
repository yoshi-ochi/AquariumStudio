/**
 * 魚の幼体7：透きとおった浮遊期の姿で見せる種（値の意味は larva.js。出典は docs/model/juvenile-sources.md）。
 * 親の形になる前の、体が透ける時期が記録で確かめられた種だけを入れる。
 */
const GLASS = [0xe4f0f4, 0xeef6f8, 0xf6fafa];
const BONE = 0xf6fafa;
const INK = 0x3a3c44;

/** レプトセファルス：柳の葉の形。high 体高（全長比）、tail 尾の先の太さ（ウツボは丸く、ほかは細い） */
const lepto = (len, high, o = {}) => {
  const [h, e] = [high / 2, (o.tail ?? 0.3) * (high / 2)];
  return {
    plan: 'larva', stage: 'レプトセファルス', len, L: 0.965, c: GLASS, op: 0.4, cols: 44, bone: BONE, gut: [0xdfe6e2, 0.0045, o.anus ?? 0.7], lip: 0xc4ccd0,
    body: [[0, 0.004, 0.003, 0.003], [0.03, 0.013, 0.011, 0.009], [0.07, 0.019, 0.017, 0.01], [0.16, h * 0.56, h * 0.56, 0.01], [0.32, h * 0.88, h * 0.88, 0.011], [0.52, h, h, 0.011], [0.72, h * 0.9, h * 0.9, 0.009], [0.88, lerpTail(h, e, 0.55), lerpTail(h, e, 0.55), 0.006], [1, e, e, 0.003]],
    eye: [0.042, 0.4, 0.0095], iris: 0x8e989e, myo: [46, 0xffffff, 0.016, 0.1, 0.95],
    D: [o.dorsal ?? 0.5, 1, 0.012], A: [o.anus ?? 0.7, 1, 0.012], C: [0.022, Math.max(0.016, e * 2), 0], P: [0.085, 0.55, 0.018, 0.016, 0.5], ...o.x,
  };
};
const lerpTail = (h, e, k) => h * k + e * (1 - k);
const dots = (n, v, r, t0, t1) => Array.from({ length: n }, (_, i) => [t0 + ((t1 - t0) * i) / (n - 1), v, r, INK]);
const moray = (len, o = {}) => lepto(len, 0.155, { tail: 0.62, anus: 0.62, dorsal: 0.3, ...o });

/** ニザダイ類のアクロヌルス：円盤形の透明な体に、銀色の腹 */
const acronurus = (len, high = 0.56, o = {}) => {
  const h = high / 2;
  return {
    plan: 'larva', stage: 'アクロヌルス（透明な稚魚）', len, L: 0.8, c: [0xd4e2e4, 0xe8f0f0, 0xf4f8f8], op: 0.42, bone: 0xf0f0ea, lip: 0xa8b0b0,
    body: [[0, 0.012, 0.012, 0.01], [0.06, h * 0.4, h * 0.36, 0.028], [0.16, h * 0.78, h * 0.72, 0.045], [0.32, h, h * 0.98, 0.052], [0.52, h * 0.97, h * 0.96, 0.046], [0.74, h * 0.66, h * 0.64, 0.032], [0.9, h * 0.25, h * 0.25, 0.016], [1, h * 0.17, h * 0.17, 0.01]],
    eye: [0.17, 0.36, 0.036], iris: 0xc8cccc, sac: [0.28, -h * 0.44, 0.085, h * 0.3, 0.015, 0xd8dee0], myo: [13, 0xffffff, 0.03, 0.4, 0.95],
    D: [0.2, 0.93, 0.075], A: [0.42, 0.93, 0.07], C: [0.19, 0.26, 0.25], P: [0.3, 0.58, 0.13, 0.1, 0.55], ...o,
  };
};

/** 変態前のヒラメ・カレイ：左右対称で、目は両側に1つずつ */
const flat = (len, high, o = {}) => {
  const h = high / 2;
  return {
    plan: 'larva', stage: '変態前の仔魚（左右対称）', len, L: 0.86, c: [0xe2ecea, 0xeef4f2, 0xf6f9f8], op: 0.4, bone: BONE, lip: 0xb0b8b4,
    body: [[0, 0.014, 0.014, 0.012], [0.07, h * 0.62, h * 0.58, 0.032], [0.2, h * 0.92, h * 0.98, 0.036], [0.38, h, h, 0.028], [0.62, h * 0.82, h * 0.82, 0.02], [0.85, h * 0.42, h * 0.42, 0.012], [1, h * 0.17, h * 0.17, 0.007]],
    eye: [0.12, 0.36, 0.027], iris: 0xa8aca0, sac: [0.25, -h * 0.44, 0.055, h * 0.32, 0.01, 0xdcd8c8], myo: [20, 0xffffff, 0.024, 0.34, 0.95],
    D: [0.12, 0.96, 0.06], A: [0.34, 0.96, 0.06], C: [0.14, 0.12, 0], P: [0.25, 0.55, 0.07, 0.07, 0.6], ...o,
  };
};

/** アンコウ類の仔魚：ふくらんだ透明な皮の中に、小さな体が見える */
const balloon = (len, o = {}) => ({
  plan: 'larva', len, L: 0.72, c: [0xe4ecee, 0xf0f5f5, 0xf8fafa], op: 0.34, bone: null, fin: 0xeaf0f0, lip: 0x8a7c6c,
  body: [[0, 0.05, 0.05, 0.05], [0.06, 0.15, 0.15, 0.13], [0.2, 0.25, 0.26, 0.21], [0.42, 0.29, 0.3, 0.235], [0.64, 0.24, 0.25, 0.19], [0.84, 0.12, 0.13, 0.09], [1, 0.045, 0.045, 0.025]],
  inner: [0.6, 0xdcc8a8], eye: [0.2, 0.38, 0.034], iris: 0x9aa4a4, sac: [0.42, -0.08, 0.1, 0.09, 0.09, 0xb8a080],
  D: [0.76, 0.95, 0.07, 0.3], A: [0.78, 0.95, 0.06, 0.3], C: [0.26, 0.24, 0], P: [0.42, 0.52, 0.17, 0.19, 0.75], ...o,
});

export const LARVAE = {
  // ---- うなぎ系（レプトセファルスの時期をもつ、ウナギ目とフウセンウナギ目） ----
  utsubo: moray(0.075, { x: { s: dots(9, 0.97, 0.0028, 0.12, 0.6) } }),
  zebrautsubo: moray(0.08),
  torautsubo: moray(0.075, { x: { s: dots(6, 0.97, 0.0028, 0.15, 0.6) } }),
  dokuutsubo: moray(0.09),
  hanahige: moray(0.08, { tail: 0.55 }),
  chinanago: lepto(0.08, 0.12, { anus: 0.8, x: { s: dots(12, 0.5, 0.0026, 0.2, 0.92) } }),
  nishikianago: lepto(0.08, 0.12, { anus: 0.8, x: { s: dots(10, 0.5, 0.0026, 0.2, 0.92) } }),
  shigiunagi: lepto(0.25, 0.075, { tail: 0.1, anus: 0.9, x: { L: 0.8, bill: 0.03, thread: 0.13, C: null, myo: [60, 0xffffff, 0.01, 0.08, 0.95] } }),
  fukurounagi: lepto(0.04, 0.27, { tail: 0.08, anus: 0.62, x: { L: 0.88, thread: 0.08, C: null, sac: [0.4, -0.105, 0.03, 0.02, 0.008, 0xd8d0bc], myo: [38, 0xffffff, 0.03, 0.12, 0.9] } }),
  // ---- ニザダイ科 ----
  nanyouhagi: acronurus(0.028),
  bluetang: acronurus(0.028, 0.6),
  hirenagahagi: acronurus(0.03),
  namidakurohagi: acronurus(0.03),
  nijihagi: acronurus(0.032, 0.52),
  kiirohagi: acronurus(0.03, 0.62, { D: [0.18, 0.93, 0.1], A: [0.4, 0.93, 0.095] }),
  nizadai: acronurus(0.035, 0.5),
  tenguhagi: acronurus(0.05, 0.44),
  miyakotenguhagi: acronurus(0.05, 0.46),
  // ---- ヒラメ・カレイ ----
  hirame: flat(0.012, 0.32, { rays: [0, 1, 2, 3, 4].map((i) => [0.13 + i * 0.02, -0.03 - i * 0.02, 0.17 - Math.abs(i - 1.5) * 0.025, 0.0032, 0xe8dcc0]), s: [[0.55, 0.06, 0.007, 0xc89048], [0.75, 0.06, 0.007, 0xc89048], [0.6, 0.94, 0.007, 0xc89048]] }),
  makogarei: flat(0.009, 0.27, { s: dots(7, 0.94, 0.005, 0.4, 0.92) }),
  magarei: flat(0.009, 0.25, { s: dots(6, 0.94, 0.005, 0.4, 0.92) }),
  // ---- アンコウ類 ----
  chochin: balloon(0.012, { stage: '仔魚（透明な皮がふくらむ）', s: [[0.5, 0.12, 0.012, 0x5a4a40], [0.64, 0.16, 0.01, 0x5a4a40]], rays: [[0.13, 0.02, 0.05, 0.007, 0xd8c8ac]] }),
  pelicanankou: balloon(0.01, { stage: '仔魚（透明な皮がふくらむ）', inner: [0.56, 0xd4c4ac], s: [[0.4, 0.1, 0.012, 0x4a4040], [0.54, 0.12, 0.012, 0x4a4040], [0.88, 0.5, 0.012, 0x4a4040]], rays: [[0.13, 0.02, 0.05, 0.007, 0xd8c8ac]] }),
  akagutsu: balloon(0.012, { stage: '浮遊期の仔魚（透明な皮がふくらむ）', L: 0.76, inner: [0.62, 0xe4c0a4], fin: 0xf4e4d8, pec: 0xf0d8c0, C: [0.2, 0.15, 0], P: [0.4, 0.55, 0.3, 0.36, 0.95] }),
};
