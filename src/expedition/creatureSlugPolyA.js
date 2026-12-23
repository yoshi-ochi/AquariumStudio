import { V, mix, rnd, loft, ceras, feeler, finish } from './creatureSlugLoft.js';
import { ridged } from './creatureSlugMantleParts.js';
import { plume, horns, lips, frill } from './creatureSlugTambja.js';
import { branch } from './creatureSlugMantlePhylli2.js';

/**
 * フジタウミウシ類とネコジタウミウシ類（第13弾、2026-12-23、参照なし型）：外套のふちが張り出さず、背のふちに突起が並ぶ小型の種。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。高さ／幅は型の既定 0.85。
 *   種（学名）　　　　　　　　　　　　　　記載の形と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   ツノザヤ Thecacera picta　　　　　　　黄白。チョコ色の帯＝えらの前の背中央・体側の下半からさやと突起の下半・体側・足のふち／触角・突起・足の前角・尾の先は橙黄／えら7枚
 *   ミズタマ T. pennigera　　　　　　　　 半透明の白に橙〜黄の斑と黒い斑／さやから立つ触角、えら5枚、えらの後ろに長い円錐の突起1対／足の前縁は角状　　　　　斑の数
 *   コトヒメ Goniodoridella borealis　　 半透明の白。黄＝外套のふち・背の正中の隆起線（両わきに短い線）・触角の先・後ろの長い突起の先／えら3枚　　　　　　　突起の数
 *   ネコジタ Pelagella castanea　　　　　 赤褐〜濃褐に白い斑と線、外套のふちは隆起して突起が並ぶ／触角は褐色に白い線、えら8本前後が星形　　　　　　　　　　　斑の数
 *   ハゴロモ Ancula gibbosa　　　　　　　 半透明の白。橙黄の縦線（触角の間、尾の正中）／触角の外側に2対の細い突起、えらの周りに冠状の突起、先は橙黄　　　　　　突起 片側5
 *   ベッコウヒカリ Plocamopherus sp.　　 黄褐に褐色の小点が密。側突起3対、前2対は円錐で先が小さく分かれピンク、3対目は球状の発光瘤／触角はピンク／尾は左右に平たく高い
 *   ヒカリウミウシ P. tilesii　　　　　　 灰褐に暗紫褐の小点（集まって三角の大斑）と金黄の丸い大斑／頭幕に短い飾り 20〜25 本／尾びれは高い（体高 2cm に対し 2.5cm）
 *   エダウミウシ Kaloplocamus albopunctatus 橙に赤い細点と白斑／頭の前に樹枝状の突起8本、背のわきに4対（クリーム色の小枝、先は橙赤）／えら3葉
 *   カンザシ Limacia ornata　　　　　　　 黄白に橙の細点／柄のある突起7対、頭の前に4〜5本、背に約12個の小さな結節／触角の先は朱　　　　　　　　　　　　　　　 頭の突起 4
 *   ヤグルマ Crimora lutea　　　　　　　　鮮黄。外套のふちに黒い小突起 20〜25 個、背の中央に約9個、尾の隆起に3〜4個／えら3枚／★触角のこん棒が黒い型
 *   フジタウミウシ Polycera fujitai　　　 黄白の地がほぼ見えないほど、黒い斑と黄褐〜暗色の不規則な縞／頭幕に指状の突起6〜10本、背のふちに小突起の列（先は淡黄）／えら7枚、触角は黒く先が白
 */
const SLIM = { w: [[0, 0.05], [0.05, 0.074], [0.16, 0.08], [0.42, 0.096], [0.62, 0.078], [0.82, 0.038], [1, 0.004]], h: [[0, 0.055], [0.05, 0.1], [0.16, 0.13], [0.42, 0.165], [0.6, 0.135], [0.82, 0.062], [1, 0.008]] };
const speck = (B, n, row, r, pick, o = {}) => { for (let i = 0; i < n; i++) B.blob(0.03 + 0.93 * rnd(i, row), 0.88 * (rnd(i, row + 1) * 2 - 1), r * (0.75 + 0.5 * rnd(i, row + 2)), pick(i), { sides: 5, seed: i, ...o }); };
/** 紡錘形の突起。cols = [根元, 中, 先] */
const finger = (B, out, t, v, dir, len, r, [a, b, c], bend = null) => ceras(out, B.P(t, v).add(V(0, -0.006, 0)), dir, len, r, [[0, 0.7, a], [0.35, 1, a], [0.72, 0.85, b], [0.92, 0.5, c], [1, 0, c]], { sides: 5, bend });
/** 触角のさや：先の開いた筒 */
const sheath = (B, out, t, v, len, r, hex, rim) => { for (const s of [-1, 1]) ceras(out, B.P(t, s * v).add(V(0, -0.008, 0)), V(0.2, 1, s * 0.4), len, r, [[0, 0.95, hex], [0.75, 1, hex], [1, 1.12, rim], [0.86, 0.55, rim]], { sides: 6 }); };
/** 左右に平たい、背の高い尾びれ */
const sail = (B, out, [t0, t1], h, hexOf, n = 7) => {
  const at = (u, f) => { const t = t0 + (t1 - t0) * u; const p = B.P(t, 0); return p.add(V(-0.03 * f, h * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.06)) ** 0.8 * f - 0.004, 0)); };
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) for (const s of [-1, 1]) {
    const [a, b, c, d] = [[i, k], [i + 1, k], [i, k + 1], [i + 1, k + 1]].map(([x, y]) => at(x / n, y / 2).add(V(0, 0, s * 0.006 * (1 - y / 2))));
    out.push([a, b, d, hexOf(i, k, 0)], [a, d, c, hexOf(i, k, 1)]);
  }
};
/** 先だけ色の付くえら。cols = [軸, 葉, 先] */
export const gills = (B, out, t, list, w, [a, b, c]) => {
  plume(B, out, t, list, w, [a, b, mix(b, a, 0.14)]);
  const o = B.P(t, 0).add(V(0, -0.008, 0));
  for (const [fx, fz, l] of list) { const d = V(fx, 1, fz).normalize(); ceras(out, o.clone().add(V(fx * 0.012, 0, fz * 0.02)).addScaledVector(d, l * 0.84), d, l * 0.24, w * 0.24, [[0, 0.7, c], [0.45, 1, c], [1, 0, c]], { sides: 4 }); }
};
const FIVE = (l) => [[0.7, 0, l], [0.25, 0.72, l], [-0.4, 0.55, l * 0.9], [0.25, -0.72, l], [-0.4, -0.55, l * 0.9]];

const MAKE = {
  tsunozaya(out) {
    const [CH, OR, W] = [0x4a2416, 0xf6a420, 0xfaf4e0];
    const B = loft(out, { ...SLIM, n: 20, foot: 1.14, sole: 0xf6eed4, paint: (q) => (q.last ? CH : q.k === 3 && q.t > 0.08 && q.t < 0.86 ? CH : q.t > 0.94 ? OR : mix(W, 0xeee4c4, q.r)) });
    B.streak([[0.17, 0, 0.002], [0.24, 0, 0.012], [0.36, 0, 0.012], [0.42, 0, 0.003]], CH, { sub: 3 });
    B.streak([[0.56, 0, 0.002], [0.7, 0, 0.007], [0.88, 0, 0.003]], CH, { sub: 3 });
    for (const s of [-1, 1]) {
      B.streak([[0.13, s * 0.72, 0.004], [0.16, s * 0.56, 0.009], [0.21, s * 0.5, 0.003]], CH, { sub: 2, lift: 0.004 }); // さやの外の三日月
      finger(B, out, 0.51, s * 0.48, V(-0.55, 0.85, s * 0.5), 0.2, 0.02, [CH, W, OR], V(-0.02, 0.03, 0)); // えらの後ろの突起
      feeler(out, [V(0.47, 0.03, s * 0.045), V(0.5, 0.024, s * 0.075), V(0.505, 0.018, s * 0.105)], 0.014, 0.008, [[0, W], [0.45, OR]], { sides: 4 }); // 足の前の角
    }
    sheath(B, out, 0.12, 0.44, 0.075, 0.023, CH, W);
    horns(B, out, 0.12, 0.44, 0.15, 0.018, [W, OR, 0xf8c464, OR], { stem: 0.45, n: 5, out: 0.4 });
    gills(B, out, 0.43, [[0.75, 0, 0.115], ...[-1, 1].flatMap((s) => [[0.5, s * 0.5, 0.11], [0.05, s * 0.8, 0.1], [-0.4, s * 0.6, 0.09]])], 0.024, [CH, W, OR]);
  },
  mizutamaumiushi(out) {
    const [OR, K] = [0xf49420, 0x1c1814];
    const B = loft(out, { ...SLIM, n: 20, foot: 1.14, sole: 0xf4f0e6, paint: (q) => mix(0xfaf8f2, 0xe8e6de, q.r) });
    for (let i = 0; i < 34; i++) { const [t, v] = [0.05 + 0.09 * (Math.floor(i / 4) + 0.5 * (i % 2)) + 0.03 * rnd(i, 1), 0.8 * (((i % 4) - 1.5) / 1.5) + 0.3 * (rnd(i, 2) - 0.5)]; if (t < 0.92) B.blob(t, v, (0.0095 + 0.0085 * rnd(i, 3)) * (t > 0.75 ? 0.7 : 1), i % 3 ? OR : 0xf8b83c, { sides: 7, jag: 0.25, seed: i }); }
    speck(B, 34, 5, 0.0046, () => K, { lift: 0.0045 });
    for (const s of [-1, 1]) {
      finger(B, out, 0.51, s * 0.46, V(-0.55, 0.85, s * 0.55), 0.24, 0.0205, [0xf6f2ea, 0xfaf6ee, 0xf8c040], V(-0.02, 0.035, 0));
      feeler(out, [V(0.47, 0.03, s * 0.045), V(0.5, 0.024, s * 0.08), V(0.5, 0.018, s * 0.115)], 0.014, 0.006, [[0, 0xf6f2ea], [0.6, OR]], { sides: 4 });
    }
    sheath(B, out, 0.12, 0.44, 0.075, 0.023, 0xf6f2ea, OR);
    horns(B, out, 0.12, 0.44, 0.15, 0.018, [0xf6f2ea, 0xf0dcae, 0xfaf4e4, 0xf8c040], { stem: 0.45, n: 5, out: 0.4 });
    gills(B, out, 0.43, FIVE(0.115), 0.028, [0xf4eee2, 0xfcfaf4, OR]);
  },
  kotohime(out) {
    const Y = 0xf6d22c;
    const B = loft(out, { w: [[0, 0.06], [0.05, 0.09], [0.2, 0.105], [0.45, 0.115], [0.65, 0.088], [0.83, 0.036], [1, 0.004]], h: [[0, 0.05], [0.05, 0.085], [0.2, 0.115], [0.45, 0.14], [0.65, 0.105], [0.83, 0.045], [1, 0.008]], n: 18, foot: 1.12, sole: 0xf2f2ec, paint: (q) => mix(0xf8f8f4, 0xe4e8e4, q.r) });
    B.streak([[0.13, 0, 0.002], [0.25, 0, 0.0075], [0.45, 0, 0.0075], [0.58, 0, 0.002]], Y, { sub: 3, lift: 0.007 });
    for (const s of [-1, 1]) B.streak([[0.24, s * 0.3, 0.001], [0.34, s * 0.32, 0.005], [0.46, s * 0.3, 0.001]], Y, { sub: 3, lift: 0.005 });
    frill(B, out, 0.6, [0.03, 0.72], 16, 0.02, 0.022, (i, h) => (h ? Y : 0xf0f0ea));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) finger(B, out, 0.1 + 0.105 * i, s * 0.62, V(0, 0.8, s), 0.045, 0.0085, [0xf8f8f4, 0xf8f8f4, Y]);
      finger(B, out, 0.66, s * 0.4, V(-0.95, 0.55, s * 0.4), 0.27, 0.0155, [0xf8f8f4, 0xfcfcfa, Y], V(-0.02, 0.045, 0));
      ceras(out, B.P(0.13, s * 0.36).add(V(0, -0.006, 0)), V(0.3, 1, s * 0.35), 0.15, 0.0145, [[0, 0.8, 0xf6f6f2], [0.6, 1, 0xfcfcfa], [0.88, 0.8, Y], [1, 0, Y]], { sides: 5 }); // なめらかな棒の触角
    }
    plume(B, out, 0.58, [[0.7, 0, 0.085], [0, 0.75, 0.085], [0, -0.75, 0.085]], 0.026, [0xf0f0ea, 0xffffff, 0xf4eec0]);
  },
  nekojita(out) {
    const B = loft(out, { w: [[0, 0.075], [0.05, 0.108], [0.2, 0.13], [0.45, 0.14], [0.68, 0.1], [0.85, 0.045], [1, 0.005]], h: [[0, 0.055], [0.05, 0.095], [0.2, 0.13], [0.45, 0.158], [0.68, 0.112], [0.85, 0.05], [1, 0.008]], n: 19, foot: 1.18, sole: 0xc08a68, paint: (q) => (q.last ? mix(0xa45e3c, 0x945232, q.r) : mix(0x8e452a, 0x783822, q.r)) });
    speck(B, 34, 1, 0.0062, () => 0xf8f0e4, { jag: 0.4 });
    B.streak([[0.17, 0, 0.0015], [0.32, 0.03, 0.0042], [0.52, 0, 0.0015]], 0xf4eadc, { sub: 3, lift: 0.005 });
    B.streak([[0.68, 0, 0.001], [0.82, 0, 0.004], [0.96, 0, 0.001]], 0xf4eadc, { sub: 3, lift: 0.004 });
    for (let i = 0; i < 36; i++) B.blob(0.1 + 0.5 * rnd(i, 7), 0.48 * (rnd(i, 8) * 2 - 1), 0.0075, 0x9c5234, { sides: 4, raise: 0.013, top: i % 3 ? 0xb06a48 : 0xf4e4d0, seed: i, lift: 0 }); // 猫の舌のようなざらつき
    frill(B, out, 0.56, [0.02, 0.72], 20, 0.034, 0.026, (i, h) => (h ? 0xb87450 : 0x8e452a));
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) finger(B, out, 0.055 + 0.062 * i, s * 0.6, V(0, 1, s * 0.8), 0.046, 0.0085, [0x9c5234, 0xb87450, 0xf8ecdc]); // ふちの突起
    horns(B, out, 0.12, 0.36, 0.135, 0.021, [0x8e452a, 0x783822, 0xf0dcc8, 0xf4e4d0], { n: 7 });
    plume(B, out, 0.58, Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.2832; return [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.095]; }), 0.024, [0x7a3a24, 0xa86444, 0xf0dcc8]);
    lips(B, out, 0.05, 0.017, [[0, 0x8e452a], [0.6, 0xc89470]]);
  },
  hagoromo(out) {
    const [W, Y] = [0xf8f8f4, 0xf8ac24];
    const B = loft(out, { w: [[0, 0.045], [0.05, 0.064], [0.18, 0.066], [0.42, 0.082], [0.62, 0.06], [0.82, 0.026], [1, 0.003]], h: [[0, 0.05], [0.05, 0.085], [0.18, 0.105], [0.42, 0.14], [0.62, 0.1], [0.82, 0.042], [1, 0.007]], n: 19, foot: 1.14, sole: 0xf0f0ec, paint: (q) => mix(W, 0xe2e8e4, q.r) });
    B.streak([[0.04, 0, 0.002], [0.12, 0, 0.0055], [0.22, 0, 0.005], [0.32, 0, 0.001]], Y, { sub: 3, lift: 0.004 });
    B.streak([[0.6, 0, 0.002], [0.75, 0, 0.0055], [0.97, 0, 0.002]], Y, { sub: 3, lift: 0.004 });
    for (const s of [-1, 1]) {
      B.streak([[0.2, s * 0.8, 0.001], [0.4, s * 0.84, 0.0035], [0.7, s * 0.8, 0.001]], Y, { sub: 3, lift: 0.004 });
      finger(B, out, 0.12, s * 0.62, V(0.75, 0.75, s * 0.5), 0.09, 0.0085, [W, W, Y]); finger(B, out, 0.145, s * 0.66, V(0.1, 0.7, s * 0.9), 0.09, 0.0085, [W, W, Y]); // 触角の外側の突起2対
      for (let i = 0; i < 5; i++) finger(B, out, 0.355 + 0.048 * i, s * (0.5 + 0.05 * Math.sin(i * 1.6)), V(0.55 - 0.32 * i, 1, s * 0.75), 0.145 - 0.008 * Math.abs(i - 2), 0.0125, [W, 0xffffff, Y], V(0, 0.01, -s * 0.03)); // えらを囲む冠
      feeler(out, [V(0.48, 0.035, s * 0.035), V(0.505, 0.03, s * 0.065), V(0.51, 0.024, s * 0.09)], 0.011, 0.006, [[0, W], [0.6, Y]], { sides: 4 });
    }
    horns(B, out, 0.13, 0.36, 0.125, 0.018, [W, 0xe8ece8, 0xffffff, 0xffffff], { n: 6 });
    gills(B, out, 0.45, [[0.7, 0, 0.1], [-0.2, 0.75, 0.1], [-0.2, -0.75, 0.1]], 0.03, [W, 0xffffff, Y]);
  },
  bekkouhikari(out) {
    const [BR, PK] = [0x7a4420, 0xf08ca0];
    const B = loft(out, { w: [[0, 0.085], [0.04, 0.095], [0.16, 0.078], [0.4, 0.088], [0.6, 0.066], [0.8, 0.026], [1, 0.004]], h: [[0, 0.045], [0.05, 0.09], [0.16, 0.13], [0.4, 0.165], [0.6, 0.13], [0.8, 0.06], [1, 0.008]], n: 20, foot: 1.12, sole: 0xe0b070, paint: (q) => (q.k < 2 ? mix(0xc88640, 0xb87634, q.r) : mix(0xdca058, 0xce904a, q.r)) });
    speck(B, 90, 1, 0.0046, (i) => (i % 4 ? BR : 0xf6e6c4));
    for (let i = 0; i < 12; i++) feeler(out, [-1, 0.4, 1].map((u) => { const a = -1.3 + (2.6 * i) / 11; return V(0.485 + (0.022 + 0.018 * (u + 1)) * Math.cos(a), 0.045 + 0.008 * u, (0.078 + 0.016 * (u + 1)) * Math.sin(a)); }), 0.0075, 0.004, [[0, 0xdca058], [0.6, PK]], { sides: 3, m: 1 }); // 頭幕のふち飾り
    for (const s of [-1, 1]) {
      for (const [t, l] of [[0.26, 0.06], [0.38, 0.062]]) { B.blob(t, s * 0.62, 0.032, BR, { sides: 8, jag: 0.3, seed: t * 9 }); branch(out, B.P(t, s * 0.6).add(V(0, -0.006, 0)), V(0, 1, s * 0.75), l, 0.017, [0xc88640, 0xdca058, PK], { n: 3, twig: 0.42, seed: t * 7 }); }
      B.blob(0.53, s * 0.62, 0.034, BR, { sides: 8, jag: 0.3, seed: 4 });
      ceras(out, B.P(0.53, s * 0.55).add(V(0, -0.006, 0)), V(-0.1, 1, s * 0.8), 0.075, 0.024, [[0, 0.6, 0xc88640], [0.35, 0.6, 0xdca058], [0.65, 1, PK], [0.9, 0.65, 0xf8b0bc], [1, 0, 0xf8b0bc]], { sides: 7 }); // 球状の発光瘤
    }
    sail(B, out, [0.6, 0.99], 0.12, (i, k, h) => (k ? mix(0xe8b878, 0xdca058, h) : mix(0xce904a, BR, 0.35 * h)));
    horns(B, out, 0.14, 0.36, 0.105, 0.02, [0xce904a, 0xe87c94, 0xf8b4c0, PK], { n: 6 });
    gills(B, out, 0.47, FIVE(0.115), 0.032, [BR, 0xdca058, 0xf4d8a4]);
  },
  hikariumiushi(out) {
    const [PU, G] = [0x4a2c3a, 0xf4bc1c];
    const B = loft(out, { w: [[0, 0.11], [0.04, 0.12], [0.16, 0.092], [0.4, 0.1], [0.6, 0.074], [0.8, 0.028], [1, 0.004]], h: [[0, 0.04], [0.05, 0.085], [0.16, 0.135], [0.4, 0.185], [0.6, 0.145], [0.8, 0.065], [1, 0.008]], n: 20, foot: 1.1, sole: 0xc8b8a8, paint: (q) => mix(0xc4b4a4, 0xb0a090, q.r) });
    speck(B, 110, 1, 0.0046, () => PU);
    const wedge = (t0, t1, hw, n, seed) => { for (let i = 0; i < n; i++) { const u = rnd(i, seed); B.blob(t0 + (t1 - t0) * u, hw * (1 - u) * (rnd(i, seed + 1) * 2 - 1), 0.0125 * (1.1 - 0.4 * u), PU, { sides: 7, jag: 0.45, seed: i, lift: 0.0042 }); } };
    wedge(0.17, 0.06, 0.4, 12, 11); wedge(0.22, 0.38, 0.45, 14, 13); // 触角の間と、その後ろの三角
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; const t = 0.07 + 0.068 * Math.floor(i / 2) + 0.03 * rnd(i, 21); const v = s * (0.42 + 0.46 * rnd(i, 22)); const r = (0.0125 + 0.006 * rnd(i, 23)) * (t > 0.7 ? 0.65 : 1); B.blob(t, v, r * 1.22, 0x8a5a1c, { sides: 8, jag: 0.1, seed: i, lift: 0.0045 }); B.blob(t, v, r, G, { sides: 8, jag: 0.1, seed: i, lift: 0.0062 }); }
    for (let i = 0; i < 21; i++) { const a = -1.4 + 0.14 * i; const p = V(0.485 + 0.05 * Math.cos(a), 0.034, 0.108 * Math.sin(a)); feeler(out, [p, p.clone().add(V(0.016 * Math.cos(a), 0.002, 0.018 * Math.sin(a))), p.clone().add(V(0.03 * Math.cos(a), 0.008, 0.036 * Math.sin(a)))], 0.008, 0.004, [[0, 0xb0a090], [0.55, i % 3 ? G : 0xf4e8d0]], { sides: 3, m: 1 }); }
    for (const s of [-1, 1]) for (const [t, l] of [[0.24, 0.055], [0.38, 0.06], [0.53, 0.07]]) branch(out, B.P(t, s * 0.58).add(V(0, -0.006, 0)), V(0, 1, s * 0.8), l, 0.0165, [0xb0a090, 0x8a6a68, 0xffffff], { n: 4, twig: 0.45, seed: t * 9 });
    sail(B, out, [0.58, 0.99], 0.15, (i, k, h) => (k ? mix(0xd8c8b4, 0xc4b4a4, h) : mix(0xb8a898, PU, 0.4 * h)));
    horns(B, out, 0.14, 0.34, 0.105, 0.021, [0xc4b4a4, PU, 0x6a4654, 0xffffff], { n: 7 });
    plume(B, out, 0.46, FIVE(0.13), 0.04, [PU, 0xc4b0a0, 0xe8dccc]);
  },
  edaumiushi(out) {
    const [OR, RD, CR] = [0xf28a34, 0xe84c1c, 0xfaeccc];
    const B = loft(out, { ...SLIM, n: 19, foot: 1.12, sole: 0xf4a45c, paint: (q) => mix(0xf4923c, 0xe87e2c, q.r) });
    speck(B, 60, 1, 0.0042, () => RD); speck(B, 34, 5, 0.007, () => 0xfcf6ea, { jag: 0.4 });
    for (let i = 0; i < 8; i++) { const a = -1.25 + (2.5 * i) / 7; branch(out, V(0.47 + 0.03 * Math.cos(a), 0.055, 0.06 * Math.sin(a)), V(Math.cos(a), 0.35, 1.1 * Math.sin(a)), 0.085, 0.0095, [OR, CR, RD], { n: 4, sides: 3, seed: i }); }
    for (const s of [-1, 1]) [[0.2, 0.13], [0.33, 0.14], [0.47, 0.15], [0.62, 0.135]].forEach(([t, l], i) => branch(out, B.P(t, s * 0.52).add(V(0, -0.006, 0)), V(0.25 - 0.22 * i, 1, s * 0.8), l, 0.0165, [OR, CR, RD], { n: 6, twig: 0.36, seed: i + s }));
    horns(B, out, 0.13, 0.34, 0.135, 0.02, [OR, 0xf07428, 0xf8b070, RD], { n: 6 });
    plume(B, out, 0.5, [[0.7, 0, 0.115], [-0.1, 0.75, 0.115], [-0.1, -0.75, 0.115]], 0.036, [OR, 0xf8b878, CR]);
  },
  kanzashi(out) {
    const [W, OR] = [0xfaf2d4, 0xf07c1c];
    const B = loft(out, { w: [[0, 0.07], [0.05, 0.1], [0.2, 0.115], [0.45, 0.12], [0.68, 0.09], [0.85, 0.04], [1, 0.005]], h: [[0, 0.055], [0.05, 0.09], [0.2, 0.12], [0.45, 0.142], [0.68, 0.1], [0.85, 0.045], [1, 0.008]], n: 18, foot: 1.12, sole: 0xf4ecd0, paint: (q) => mix(W, 0xeee2b8, q.r) });
    speck(B, 90, 1, 0.0056, (i) => (i % 3 ? OR : 0xf69a3c));
    for (let i = 0; i < 12; i++) B.blob(0.2 + 0.07 * Math.floor(i / 2) + 0.03 * (i % 2), (i % 2 ? 1 : -1) * 0.22, 0.0085, W, { sides: 5, raise: 0.012, cap: 0.6, top: 0xfffae8, seed: i }); // 規則的に並ぶ小さな結節
    const club = (p, d, l) => ceras(out, p, d, l, 0.0165, [[0, 0.45, W], [0.35, 0.5, W], [0.72, 1, 0xfcf4dc], [0.92, 0.7, OR], [1, 0, OR]], { sides: 5 });
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) club(B.P(0.09 + 0.098 * i, s * 0.6).add(V(0, -0.006, 0)), V(0.4 - 0.16 * i, 0.55, s), 0.125 - 0.004 * i);
    for (const a of [-0.9, -0.3, 0.3, 0.9]) club(V(0.49, 0.05, 0.05 * a), V(1, 0.3, a), 0.1);
    horns(B, out, 0.13, 0.36, 0.13, 0.02, [W, 0xf0c868, 0xfaf0c4, 0xf0441c], { n: 6 });
    gills(B, out, 0.6, [[0.7, 0, 0.09], [0.1, 0.75, 0.09], [0.1, -0.75, 0.09], [-0.7, 0, 0.08]], 0.026, [W, 0xfffbec, OR]);
  },
  yaguruma(out) {
    const [Y, K] = [0xf6d61c, 0x1c1810];
    const B = loft(out, { w: [[0, 0.07], [0.05, 0.1], [0.2, 0.112], [0.45, 0.118], [0.68, 0.085], [0.85, 0.04], [1, 0.005]], h: [[0, 0.055], [0.05, 0.095], [0.2, 0.13], [0.45, 0.158], [0.68, 0.11], [0.85, 0.05], [1, 0.008]], n: 18, foot: 1.12, sole: 0xf4dc50, paint: (q) => mix(0xf8dc28, 0xecc814, q.r) });
    const tip = (t, v, d, l, two) => { const p = B.P(t, v).add(V(0, -0.005, 0)); for (const e of two ? [-0.35, 0.35] : [0]) ceras(out, p, d.clone().add(V(e, 0, 0)), l, 0.0085, [[0, 0.95, 0x6a5a10], [0.3, 1, K], [0.8, 0.65, K], [1, 0, K]], { sides: 4 }); };
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) tip(0.03 + 0.062 * i, s * (i ? 0.6 : 0.35), V(0.3 - 0.05 * i, 0.8, s * 0.9), 0.058, i % 3 === 1);
    [[0.2, 0], [0.25, 0.26], [0.29, -0.24], [0.36, 0.06], [0.42, 0.3], [0.44, -0.28], [0.51, 0], [0.27, 0], [0.48, 0.2], [0.72, 0], [0.79, 0.05], [0.86, 0], [0.92, 0]].forEach(([t, v], i) => tip(t, v, V(0, 1, 0), 0.05, i % 4 === 1));
    sheath(B, out, 0.13, 0.36, 0.035, 0.022, Y, 0xfae86c);
    horns(B, out, 0.13, 0.36, 0.125, 0.0195, [Y, K, 0x3a3420, K], { n: 6 });
    gills(B, out, 0.6, [[0.65, 0, 0.1], [-0.2, 0.75, 0.1], [-0.2, -0.75, 0.1]], 0.034, [0xf0cc14, 0xfae86c, K]);
  },
  fujitaumiushi(out) {
    const [K, TIP] = [0x24201c, 0xf6e69c];
    const B = loft(out, { ...SLIM, n: 22, foot: 1.12, sole: 0xf2e8c4, paint: (q) => (q.last ? mix(0xe8dcae, 0xd0be88, q.r) : q.r < 0.42 ? mix(0x5a4a30, 0x483a28, q.r) : mix(0xb09a62, 0xd8c88c, q.r)) });
    for (let i = 0; i < 26; i++) { const [t, v] = [0.04 + 0.86 * rnd(i, 1), 0.8 * (rnd(i, 2) * 2 - 1)]; B.streak([[t - 0.05, v, 0.0012], [t, v + 0.08 * (rnd(i, 3) - 0.5), 0.0062], [t + 0.055, v + 0.04, 0.0012]], i % 3 ? 0x3a3024 : 0x9a7c3c, { sub: 2 }); } // 不規則な縞
    speck(B, 80, 5, 0.0058, () => K, { lift: 0.0045 });
    for (let i = 0; i < 8; i++) { const a = -1.2 + (2.4 * i) / 7; finger(B, out, 0.0, 0.8 * Math.sin(a), V(Math.cos(a), 0.25, 1.1 * Math.sin(a)), 0.085, 0.0105, [0x8a7448, 0xd8c88c, TIP]); } // 頭幕の指状の突起
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) finger(B, out, 0.1 + 0.068 * i, s * 0.55, V(0, 1, s * 0.8), 0.042, 0.0095, [0x6a5636, 0xb8a268, TIP]);
    for (let i = 0; i < 9; i++) finger(B, out, 0.18 + 0.085 * i + (i > 3 ? 0.08 : 0), i % 2 && i < 4 ? 0.2 : 0, V(0, 1, 0), 0.03, 0.0085, [0x6a5636, 0xb8a268, TIP]);
    horns(B, out, 0.13, 0.36, 0.135, 0.019, [0x4a3e2c, K, 0x3c342a, 0xffffff], { stem: 0.42, n: 5 });
    gills(B, out, 0.47, [[0.75, 0, 0.115], ...[-1, 1].flatMap((s) => [[0.5, s * 0.5, 0.11], [0, s * 0.8, 0.1], [-0.4, s * 0.6, 0.09]])], 0.026, [K, 0xb8a268, TIP]);
  },
};
export const POLY_A = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
export { finger, speck, SLIM, FIVE, sheath, ridged };
