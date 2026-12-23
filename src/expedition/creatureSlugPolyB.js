import { V, mix, rnd, loft, ceras, feeler, finish } from './creatureSlugLoft.js';
import { plume, horns, lips, LIMA, GILL3 } from './creatureSlugTambja.js';
import { speck, sheath, gills } from './creatureSlugPolyA.js';
import { branch } from './creatureSlugMantlePhylli2.js';
import { grid } from './creatureSlugMantleVerconia.js';

/**
 * フジタウミウシ類の大型の種・レモンウミウシ・キヌハダウミウシ類（第14弾、2026-12-23、参照なし型）。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　　　記載の形と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   ハナサキ Triopha modesta　　　　　　　半透明の白。背に橙〜橙赤のいぼが正中線上に並ぶ／背のわきと頭の前に枝分かれした突起、先は鮮橙／触角のひだは橙、えらの先も橙　　突起 片側6
 *   カタリナ T. catalinae　　　　　　　　 ハナサキに似る。いぼは背に散在（区別は遺伝子による）　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　いぼの並びと数だけ変えた
 *   スルガリュウグウ Tambja pulcherrima　 黄〜橙に、黒くふち取られた水色〜青のいぼ／頭と足のふちに青い隆起線／触角は鉄紺、えらの軸は若緑〜青で葉は紫
 *   クロスジリュウグウ Nembrotha lineolata 淡黄に暗栗褐の細い縦条が多数、体側に途切れない3本／頭の前は赤褐／触角のさや・口触手・足のふち・尾端は青、えらは柄が青で葉は赤褐
 *   セトリュウグウ N. lorosae　　　　　　 クリーム色に暗褐の縦線（主線は頭から左右に走り、えらの後ろで正中に合流）／背に鮮橙の帯／触角とえらは深い赤橙、さや・口触手・足のふちは青紫
 *   セグロリュウグウ N. chamberlaini　　　 白、背の正中に暗褐〜黒の幅広い鞍／頭の背・触角・えら5枚とその基部は赤／足のふちは青紫、内側に黄の帯／触角の下に黄でふち取られた白い斑
 *   イシガキリュウグウ Tyrannodoris luteolineata 青黒に橙の縦線、触角・えらは黒／長い尾／★触角の間に乳緑色の模様　　　　　　　　　　　　　　　　　　　　　線 9 本
 *   リュウグウ Roboastra gracilis　　　　 細長くやや平たい。青灰に黄白の縦帯と顆粒。帯は触角の後ろで二分し、えらの両わきを回って再び合わさる／えら5枚
 *   レモン Notodoris citrina　　　　　　　均一なレモン色、皮は硬く粗い。前は頭をおおう円い葉／触角は単純な棒、えらは裙状の被い（3葉の弁）で守られる　　　　いぼの数
 *   アカボシ Gymnodoris alba　　　　　　　白に橙赤の円斑／えらは10枚の輪で外軸に橙の線／触角は小さく先が橙、★頭の前のふちは橙　　　　　　　　　　　　　　　 斑の数
 *   キイボキヌハダ G. impudica　　　　　　乳白に橙黄〜赤の大きめのいぼ／触角は同じ色、えらは大きく白で軸が橙　　　　　　　　　　　　　　　　　　　　　　　　 いぼの数
 */
const LONG = { w: [[0, 0.045], [0.05, 0.07], [0.14, 0.074], [0.38, 0.084], [0.56, 0.07], [0.78, 0.034], [1, 0.004]], h: [[0, 0.055], [0.05, 0.095], [0.14, 0.115], [0.4, 0.145], [0.56, 0.12], [0.78, 0.052], [1, 0.008]] };
const GYMNO = { w: [[0, 0.07], [0.04, 0.092], [0.2, 0.112], [0.5, 0.13], [0.75, 0.095], [0.9, 0.045], [1, 0.005]], h: [[0, 0.05], [0.05, 0.09], [0.2, 0.135], [0.5, 0.17], [0.75, 0.12], [0.9, 0.05], [1, 0.008]] };

const triopha = (out, warts) => {
  const [W, OR] = [0xfaf6ee, 0xf47820];
  const B = loft(out, { w: [[0, 0.085], [0.05, 0.105], [0.18, 0.1], [0.42, 0.115], [0.65, 0.09], [0.84, 0.042], [1, 0.005]], h: [[0, 0.05], [0.05, 0.095], [0.18, 0.14], [0.42, 0.185], [0.65, 0.14], [0.84, 0.06], [1, 0.008]], n: 19, foot: 1.12, sole: 0xf4eee2, paint: (q) => mix(W, 0xe6e2d8, q.r) });
  warts(B, OR);
  for (let i = 0; i < 9; i++) { const a = -1.3 + 0.325 * i; branch(out, V(0.475 + 0.035 * Math.cos(a), 0.05, 0.085 * Math.sin(a)), V(Math.cos(a), 0.3, 1.1 * Math.sin(a)), 0.07, 0.01, [W, W, OR], { n: 4, sides: 3, seed: i, twig: 0.5 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) branch(out, B.P(0.17 + 0.105 * i, s * 0.6).add(V(0, -0.006, 0)), V(0.1 - 0.08 * i, 0.9, s), 0.08 - 0.004 * i, 0.0145, [W, W, OR], { n: 4, sides: 3, seed: i + s, twig: 0.48 });
  horns(B, out, 0.13, 0.36, 0.12, 0.022, [W, OR, 0xf8a058, OR], { n: 7 });
  gills(B, out, 0.6, [[0.7, 0, 0.12], [0.25, 0.75, 0.12], [-0.4, 0.55, 0.11], [0.25, -0.75, 0.12], [-0.4, -0.55, 0.11]], 0.038, [W, 0xffffff, OR]);
};
const wart = (B, t, v, r, a, b, o = {}) => B.blob(t, v, r, a, { sides: 7, jag: 0.12, raise: r * 0.8, cap: 0.6, top: b, seed: t * 40 + v, ...o });

const MAKE = {
  hanasakiumiushi: (out) => triopha(out, (B, OR) => {
    for (let i = 0; i < 9; i++) wart(B, 0.13 + 0.052 * i + (i > 7 ? 0.2 : 0), 0.05 * (i % 2 ? 1 : -1), 0.0135, OR, 0xf89448); // 正中線の列
    for (let i = 0; i < 5; i++) wart(B, 0.7 + 0.052 * i, 0, 0.0095, OR, 0xf89448);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) wart(B, 0.2 + 0.085 * i + 0.03 * rnd(i, s + 3), s * (0.3 + 0.12 * rnd(i, s + 5)), 0.0105, OR, 0xf89448);
  }),
  catalinae: (out) => triopha(out, (B, OR) => { for (const [t, v, r] of grid(10, 3, rnd, 0.95)) if (t > 0.04 && t < 0.93 && Math.hypot((t - 0.6) * 8, v * 1.6) > 0.55) wart(B, t, v * 0.9, (0.0085 + 0.0075 * r) * (t > 0.75 ? 0.7 : 1), r > 0.6 ? 0xf05c18 : OR, 0xf89040); }),
  surugaryugu(out) {
    const BLUE = 0x2c68d0;
    const B = loft(out, { ...LIMA, n: 20, foot: 1.14, sole: 0xf0a83c, paint: (q) => (q.last ? BLUE : mix(0xf8b828, 0xf0a01c, q.r)) });
    for (const [t, v, r] of grid(11, 3, rnd, 0.6)) { if (t < 0.05 || t > 0.95) continue; const k = (0.0105 + 0.006 * r) * (t > 0.75 ? 0.66 : 1); B.blob(t, v * 0.88, k * 1.4, 0x141420, { sides: 8, jag: 0.12, seed: t * 40, lift: 0.0022 }); wart(B, t, v * 0.88, k, 0x3c84e0, 0x78b8f4, { lift: 0.0042 }); }
    B.streak([[0.075, -0.95, 0.003], [0.03, -0.55, 0.006], [0.018, 0, 0.0066], [0.03, 0.55, 0.006], [0.075, 0.95, 0.003]], BLUE, { sub: 4, lift: 0.005 });
    horns(B, out, 0.12, 0.42, 0.12, 0.021, [0x1c2c50, 0x142040, 0x34486c, 0x101830]);
    plume(B, out, 0.46, GILL3, 0.04, [0x5cb880, 0x6a4ab0, 0x9068cc]);
    lips(B, out, 0.045, 0.014, [[0, 0xf0a01c], [0.5, BLUE]]);
  },
  kurosujiryugu(out) {
    const [BR, BL] = [0x4c2618, 0x3c5cd4];
    const B = loft(out, { ...LIMA, n: 20, foot: 1.14, sole: 0x5070d8, paint: (q) => (q.last || q.t > 0.95 ? BL : q.t < 0.035 && q.k > 0 ? 0x8c3c20 : mix(0xf6eebc, 0xecde9c, q.r)) });
    for (let j = -6; j <= 6; j++) { // 細い縦条：体側の3本は途切れず尾まで、背の線はところどころで切れる
      const v = j * 0.135;
      if (Math.abs(j) >= 4) B.streak([[0.05, v * 0.95, 0.002], [0.3, v, 0.0045], [0.6, v, 0.0042], [0.88, v * 0.92, 0.0012]], BR, { sub: 4 });
      else for (const [a, b] of [[0.07, 0.24], [0.26, 0.43], [0.52, 0.7], [0.72, 0.9]]) { const e = 0.03 * (rnd(j + 9, a * 9) - 0.5); B.streak([[a + e, v, 0.001], [(a + b) / 2, v * 1.03, 0.0044], [b + e, v * 0.95, 0.001]], BR, { sub: 3 }); }
    }
    for (let i = 0; i < 3; i++) B.streak([[0.045 + 0.022 * i, -0.5 + 0.12 * i, 0.001], [0.04 + 0.022 * i, 0, 0.0038], [0.045 + 0.022 * i, 0.5 - 0.12 * i, 0.001]], 0x8c3c20, { sub: 3, lift: 0.0045 });
    sheath(B, out, 0.12, 0.42, 0.042, 0.025, BL, 0x6c8cf0);
    horns(B, out, 0.12, 0.42, 0.13, 0.021, [BL, 0x8c3420, 0xb85c40, 0x6c2414], { out: 0.4, stem: 0.34 });
    plume(B, out, 0.46, GILL3, 0.042, [BL, 0x9c4028, 0xc06a4c]);
    lips(B, out, 0.05, 0.016, [[0, BL]]);
  },
  setoryugu(out) {
    const [BR, PU, RD] = [0x5c3426, 0x4a34a4, 0xe0401c];
    const B = loft(out, { ...LIMA, n: 20, foot: 1.14, sole: 0x6c58b8, paint: (q) => (q.last || q.t > 0.94 ? PU : q.t < 0.03 ? PU : q.t > 0.04 && Math.abs(q.t - 0.47) > 0.05 && q.t < 0.8 && q.k === 0 ? mix(0xf88428, 0xf09a3c, q.r) : mix(0xf8f0dc, 0xecdfc0, q.r)) });
    for (const s of [-1, 1]) {
      B.streak([[0.04, s * 0.4, 0.004], [0.12, s * 0.66, 0.0075], [0.35, s * 0.52, 0.0075], [0.55, s * 0.42, 0.007], [0.68, s * 0.16, 0.006], [0.76, 0, 0.005]], BR, { sub: 4 }); // 主線
      B.streak([[0.14, s * 0.28, 0.0015], [0.28, s * 0.27, 0.0052], [0.41, s * 0.25, 0.0015]], BR, { sub: 3 });
      B.streak([[0.16, s * 0.82, 0.0015], [0.4, s * 0.78, 0.0055], [0.7, s * 0.72, 0.0045], [0.88, s * 0.6, 0.0012]], BR, { sub: 4 });
    }
    B.streak([[0.75, 0, 0.0045], [0.85, 0, 0.0045], [0.95, 0, 0.0015]], BR, { sub: 2 });
    sheath(B, out, 0.12, 0.42, 0.045, 0.026, PU, 0x6c54cc);
    horns(B, out, 0.12, 0.42, 0.14, 0.022, [PU, RD, 0xf07850, 0xc83014], { n: 8, out: 0.4, stem: 0.32 });
    plume(B, out, 0.47, GILL3, 0.044, [PU, RD, 0xf07850]);
    lips(B, out, 0.05, 0.016, [[0, PU]]);
  },
  seguroryugu(out) {
    const [K, RD, PU, Y] = [0x1c1618, 0xe03820, 0x4a48c0, 0xf4cc30];
    const B = loft(out, { ...LIMA, n: 22, foot: 1.16, sole: 0x8078c8, paint: (q) => (q.last ? PU : q.t < 0.12 && q.k < 2 ? mix(RD, 0xd03018, q.r) : q.t < 0.04 ? PU : Math.abs(q.t - 0.47) < 0.045 && q.k < 2 ? RD : q.t > 0.93 ? RD : q.k < (q.t > 0.8 ? 1 : 2) && q.t > 0.14 ? mix(K, 0x2c2224, q.r) : mix(0xfaf6f0, 0xe8e2da, q.r)) });
    for (const s of [-1, 1]) {
      B.streak([[0.05, s * 0.76, 0.002], [0.2, s * 0.77, 0.0055], [0.5, s * 0.77, 0.0055], [0.8, s * 0.74, 0.002]], Y, { sub: 4 });
      for (let i = 0; i < 9; i++) B.streak([[0.17 + 0.07 * i, s * 0.52, 0.001], [0.2 + 0.07 * i, s * 0.6, 0.0022], [0.24 + 0.07 * i, s * 0.66, 0.0008]], 0xb8aca4, { sub: 1 }); // 縦のしわ
      B.blob(0.15, s * 0.6, 0.021, Y, { sides: 6, jag: 0.05, sx: 1.4, lift: 0.0045 }); B.blob(0.15, s * 0.6, 0.014, 0xffffff, { sides: 6, jag: 0.05, sx: 1.4, lift: 0.006 });
    }
    horns(B, out, 0.12, 0.4, 0.13, 0.022, [RD, 0xc82c14, 0xf07050, 0xe03820], { n: 7 });
    plume(B, out, 0.47, GILL3, 0.046, [RD, 0xe85038, 0xf48c6c]);
    lips(B, out, 0.05, 0.016, [[0, PU]]);
  },
  ishigakiryugu(out) {
    const [OR, N] = [0xf49a1c, 0x101828];
    const B = loft(out, { ...LONG, n: 22, foot: 1.12, sole: 0x18243a, paint: (q) => mix(N, 0x1c2a42, q.r) });
    for (let j = -4; j <= 4; j++) { const v = j * 0.215; B.streak([[0.03 + 0.012 * Math.abs(j), v * 0.95, 0.0025], [0.3, v, 0.0062], [0.6, v, 0.0052], [0.97 - 0.02 * Math.abs(j), v * 0.9, 0.0012]], j % 2 ? OR : 0xf8b030, { sub: 5 }); }
    B.streak([[0.075, -0.3, 0.002], [0.09, 0, 0.0075], [0.075, 0.3, 0.002]], 0xa8d4a8, { sub: 3, lift: 0.0055 }); // 触角の間の乳緑色の模様
    horns(B, out, 0.12, 0.42, 0.12, 0.02, [N, 0x0c1018, 0x2c3a54, 0x0c1018]);
    plume(B, out, 0.42, [[0.75, 0, 0.14], [0.1, 0.78, 0.14], [0.1, -0.78, 0.14]], 0.042, [0x0c1018, 0x24304a, 0x101828]);
    lips(B, out, 0.075, 0.016, [[0, N], [0.4, 0x24304a]]);
  },
  ryuguumiushi(out) {
    const [Y, G] = [0xf4ecb4, 0x3c5068];
    const B = loft(out, { ...LONG, h: LONG.h.map(([t, h]) => [t, h * 0.82]), w: LONG.w.map(([t, w]) => [t, w * 1.1]), n: 22, foot: 1.12, sole: 0xe8e0b0, paint: (q) => mix(G, 0x30445a, q.r) });
    const line = (p, w = 1) => B.streak(p.map(([t, v, k = 1]) => [t, v, 0.0078 * w * k]), Y, { sub: 4 });
    line([[0.16, 0, 0.6], [0.24, 0, 1.3], [0.3, 0, 1.2]]);
    for (const s of [-1, 1]) line([[0.29, s * 0.02], [0.38, s * 0.24], [0.48, s * 0.27], [0.58, s * 0.14], [0.66, s * 0.02]]); // えらの両わきを回る
    line([[0.65, 0, 1.2], [0.8, 0], [0.97, 0, 0.3]]);
    for (const s of [-1, 1]) for (const [v, w] of [[0.44, 1], [0.66, 0.85], [0.86, 0.7]]) line([[0.05, v * s * 0.9, 0.4], [0.3, v * s], [0.62, v * s, 0.9], [0.92, v * s * 0.8, 0.25]], w);
    speck(B, 20, 3, 0.0052, () => Y);
    for (let i = 0; i < 14; i++) B.blob(0.02 + 0.09 * rnd(i, 7), 0.8 * (rnd(i, 8) * 2 - 1), 0.006, Y, { sides: 5, seed: i });
    horns(B, out, 0.12, 0.42, 0.12, 0.0205, [G, 0x34485e, 0x6480a0, 0x28384c], { n: 6 });
    plume(B, out, 0.47, GILL3.map(([a, b, l]) => [a, b, l * 0.82]), 0.032, [0x3c5478, 0x5c7ca8, 0x7898c0]);
    lips(B, out, 0.06, 0.015, [[0, G]]);
  },
  lemonumiushi(out) {
    const Y = 0xf6e02c;
    const B = loft(out, { w: [[0, 0.09], [0.05, 0.12], [0.25, 0.135], [0.5, 0.15], [0.7, 0.13], [0.88, 0.07], [1, 0.012]], h: [[0, 0.05], [0.06, 0.1], [0.25, 0.17], [0.5, 0.225], [0.7, 0.18], [0.88, 0.08], [1, 0.016]], n: 19, foot: 0.96, sole: 0xf0dc50, sec: [[0, 1], [0.42, 0.95], [0.78, 0.78], [1, 0.42], [0.92, 0.2]], paint: (q) => (q.k === 3 ? mix(0xf0d420, 0xe6c818, q.r) : mix(Y, 0xeed41c, q.r)) });
    for (const [t, v, r] of grid(13, 5, rnd, 0.8)) if (t > 0.03 && t < 0.96 && Math.hypot((t - 0.62) * 7, v * 1.6) > 0.72) B.blob(t, v * 0.92, 0.0085 + 0.006 * r, 0xecd020, { sides: 5, jag: 0.2, raise: 0.008 + 0.006 * r, top: 0xfcf070, seed: t * 40 + v, lift: 0.001 }); // 硬く粗い皮のいぼ
    for (const s of [-1, 1]) ceras(out, B.P(0.17, s * 0.34).add(V(0, -0.006, 0)), V(0.2, 1, s * 0.35), 0.125, 0.0165, [[0, 1.25, Y], [0.2, 0.85, Y], [0.7, 0.9, 0xf0d420], [0.92, 0.6, 0xd8b030], [1, 0, 0xc89c28]], { sides: 6 }); // 単純な棒の触角
    // えらと、それを守る3葉の弁
    plume(B, out, 0.63, [[-0.3, 0, 0.09], [-0.5, 0.6, 0.085], [-0.5, -0.6, 0.085], [-0.9, 0.3, 0.08], [-0.9, -0.3, 0.08]], 0.03, [0xe0c020, 0xf4e460, 0xb89030]);
    for (const [v, z] of [[0, 0], [0.27, 1], [-0.27, -1]]) {
      const c = B.P(0.575, v).add(V(0, -0.008, 0));
      const d = V(-0.35, 1, z * 0.18).normalize();
      const side = V(z * 0.55, 0, 1).normalize();
      const at = (u, k) => c.clone().addScaledVector(d, 0.105 * u).addScaledVector(side, k * 0.045 * Math.sqrt(Math.max(0, 1 - u ** 3 * 0.92))).add(V(-0.022 * k * k, 0, 0));
      for (let i = 0; i < 3; i++) for (let k = -1; k < 1; k += 0.5) out.push([at(i / 3, k), at(i / 3, k + 0.5), at((i + 1) / 3, k), i === 2 ? 0xfcee68 : Y], [at(i / 3, k + 0.5), at((i + 1) / 3, k + 0.5), at((i + 1) / 3, k), i === 2 ? 0xf8e650 : 0xeed41c]);
    }
    for (let i = 0; i < 9; i++) { const a = -1.2 + 0.3 * i; const p = V(0.475 + 0.04 * Math.cos(a), 0.045, 0.088 * Math.sin(a)); out.push([p.clone().add(V(0.012, 0, 0.012)), p.clone().add(V(0.012, 0, -0.012)), p.clone().add(V(0.004, 0.016, 0)), 0xfcf070]); }
  },
  akaboshiumiushi(out) {
    const OR = 0xf0501c;
    const B = loft(out, { ...GYMNO, n: 19, foot: 1.08, sole: 0xf6f2ec, paint: (q) => (q.t < 0.02 && q.k > 1 && q.k < 4 ? 0xf47830 : mix(0xfcfaf6, 0xe8e6e0, q.r)) });
    for (const [t, v, r] of grid(9, 3, rnd, 0.6)) if (t > 0.05 && t < 0.95 && Math.hypot((t - 0.6) * 8, v * 1.7) > 0.8) B.blob(t, v * 0.88, (0.0115 + 0.008 * r) * (t > 0.8 ? 0.65 : 1), r > 0.5 ? OR : 0xf46428, { sides: 9, jag: 0.1, seed: t * 40 + v });
    B.streak([[0.03, -0.75, 0.002], [0.016, 0, 0.0055], [0.03, 0.75, 0.002]], 0xf47830, { sub: 4, lift: 0.0045 });
    B.streak([[0.88, 0, 0.001], [0.94, 0, 0.004], [0.99, 0, 0.001]], 0xf47830, { sub: 2 });
    horns(B, out, 0.12, 0.34, 0.095, 0.0165, [0xf8f4ee, 0xf0e4d8, 0xffffff, OR], { n: 5 });
    plume(B, out, 0.6, Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.2832; return [Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.085]; }), 0.022, [0xf47830, 0xffffff, 0xf8f0e8]);
  },
  kiibokinuhada(out) {
    const OR = 0xf4a41c;
    const B = loft(out, { ...GYMNO, n: 19, foot: 1.08, sole: 0xf4ecdc, paint: (q) => mix(0xfaf4e6, 0xeae2d0, q.r) });
    for (const [t, v, r] of grid(11, 4, rnd, 0.7)) if (t > 0.04 && t < 0.95 && Math.hypot((t - 0.6) * 7, v * 1.7) > 0.8) wart(B, t, v * 0.9, (0.0125 + 0.0065 * r) * (t > 0.8 ? 0.65 : 1), r > 0.35 ? OR : 0xf08418, 0xf8c044);
    horns(B, out, 0.12, 0.34, 0.11, 0.02, [0xf6ecd8, 0xe88c14, 0xf8bc50, OR], { n: 7 });
    plume(B, out, 0.6, Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.2832; return [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.125]; }), 0.032, [OR, 0xffffff, 0xf8f2e6]);
    for (const s of [-1, 1]) feeler(out, [V(0.48, 0.035, s * 0.05), V(0.5, 0.03, s * 0.075), V(0.5, 0.024, s * 0.098)], 0.012, 0.006, [[0, 0xf4ecdc]], { sides: 4 });
  },
};
export const POLY_B = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
