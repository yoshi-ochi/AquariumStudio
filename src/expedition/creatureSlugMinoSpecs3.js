import { mixHex } from './creatureSlugMantleChromo.js';
import { rnd } from './creatureSlugMantleParts.js';
import { line, flecks } from './creatureSlugMinoSpecs.js';

/**
 * ミノウミウシ類の値（第15弾、2026-12-23、参照なし型）。項目は creatureSlugMino.js の説明のとおり（rhino.kind 'cup'：nodes = ceras の帯で、途中のふくらみを作る）。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　ゲーム用に変えた値・推定
 *   ガーベラミノ Sakuraeolis gerberina　　半透明の白に淡桃の内臓／ミノは円柱で先だけ小さく尖り、中は赤橙〜黄橙、先寄りに幅広い白い輪／触角と口触手は平滑で先が白　　列 9（推定）
 *   ネアカミノ Cratena sp. 1　　　　　　　半透明の黄白に白と黄褐の細点／ミノは橙で根元が赤、先の下がふくらみ白い縦線／眼と口触手の間に赤い斑／触角の中ほどと先に皿状の輪
 *   ヒブサミノ Caloria indica　　　　　　 半透明の白、頭は朱、背に白い縦線／ミノは根元から赤・青・黄白・白の帯／触角と口触手は中ほどに赤い帯、先は黄白　　　　　　　　群 5
 *   チゴミノ Favorinus japonicus　　　　　淡黄、背の正中に蛋白色の菱形の斑／ミノは長い紡錘形で赤、小結節、片側 7〜8 群／触角の中ほどに球状のふくらみ2個
 *   ツルガチゴミノ F. tsuruganus　　　　　透明で頭だけ淡黄／ミノは橙黄で先の外側が黒／触角は黒く、杯状のふくらみ2〜3個／口触手は細長く触角より長い、足の前の角は触角状　　体は透明を淡い白で表す
 *   ツツイシミノ Babakina indopacifica　　淡紫〜赤紫、頭と心臓の所は白み／ミノは短く密、先の少し下に体と同じ色の輪／触角は大きくふくらみ、根元が接する　　　　　　　　ミノの先の黄は推定
 *   オショロミノ Nella osyoro　　　　　　 白／ミノは暗褐の消化腺が透け、背側に白い線、先の近くに橙〜赤の輪　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　列 9（推定）
 *   オオミノ Aeolidia papillosa　　　　　 灰白〜灰褐に黒褐の斑／ミノは紡錘形で約17横列・各列12〜25本、背の正中の前半は裸／触角は円錐形／★頭に白い Y 字　　　　　　14 列、最大 5 本に間引き
 *   スパニッシュショール Flabellinopsis iodinea 鮮紫の体、ミノは橙、触角と口触手は緋　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　列 11（推定）
 *   オパレスセンス Hermissenda opalescens 半透明に橙の斑と青く光る線／ミノは橙で先が白、白い縦筋は無い／触角にひだ、★触角の間から頭へ橙の正中線　　　　　　　　　　　 束 6
 *   ペレグリナ Cratena peregrina　　　　　半透明の白、触角と口触手の間に橙赤の斑1対、触角は先半分が橙赤／ミノは赤褐〜紫赤で先が白、★蛍光の青い先／第1群は弧、後ろは列
 *   アフィニス Flabellina affinis　　　　 紫〜すみれ色／ミノも紫で、先だけ白／触角にひだ、口触手も紫　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　列 9（推定）
 */
const taper = (n, x, dx, cnt, ks) => Array.from({ length: n }, (_, i) => [x - dx * i, cnt(i), ks[i]]);
const FAT = { w: [[0, 0.03], [0.05, 0.06], [0.18, 0.062], [0.4, 0.07], [0.65, 0.054], [0.88, 0.02], [1, 0.003]], h: [[0, 0.026], [0.05, 0.06], [0.18, 0.07], [0.4, 0.078], [0.68, 0.054], [0.9, 0.02], [1, 0.004]] };

export const MINO_C = {
  gerberamino: {
    x0: 0.39, foot: 1.18, paint: (q) => (q.k < 2 && q.t > 0.12 && q.t < 0.8 ? mixHex(0xf8dcd8, 0xf4ccca, q.r) : mixHex(0xfaf6f4, 0xeee6e4, q.r)),
    rows: taper(9, 0.245, 0.068, (i) => (i < 6 ? 5 : i < 8 ? 4 : 2), [0.85, 1, 1.05, 1.05, 1, 0.94, 0.84, 0.7, 0.55]), place: { v: [0.42, 0.88], th: [0.15, 1.35], lean: [-0.15, 0.95], jit: 0.2 },
    cer: { len: 0.185, r: 0.0125, sides: 4, bands: (q) => [[0, 0.6, 0xf4b49c], [0.3, 1, mixHex(0xee5a2c, 0xf07c34, q.r)], [0.68, 1, mixHex(0xf06a34, 0xf48c40, q.r)], [0.86, 0.95, 0xffffff], [0.92, 0.5, 0xf8e8e0], [1, 0, 0xffffff]] },
    rhino: { len: 0.15, r: 0.01, cols: [[0, 0xf6e8e4], [0.6, 0xffffff]] }, oral: { len: 0.18, r: 0.0125, cols: [[0, 0xf6e8e4], [0.6, 0xffffff]] }, corner: { len: 0.045, r: 0.008, hex: 0xf8f2f0 },
    draw: (B) => B.blob(0.05, 0, 0.014, 0xf0703c, { sides: 6, jag: 0.2, sx: 1.4 }), // 透けて見える赤橙の顎
  },
  neakamino: {
    x0: 0.38, foot: 1.15, paint: (q) => mixHex(0xfaf6e8, 0xeee8d4, q.r),
    shoes: [[0.2, 0.05, 13], [0.05, 0.045, 11, 0.95]], rows: taper(5, -0.06, 0.075, (i) => (i < 3 ? 4 : 2), [0.9, 0.84, 0.76, 0.64, 0.5]), place: { v: [0.4, 0.86], th: [0.2, 1.3], lean: [0.3, 0.95] },
    cer: { len: 0.165, r: 0.013, sides: 4, bands: (q) => [[0, 0.55, 0xf4d8c4], [0.28, 0.9, 0xd8341c], [0.66, 0.9, mixHex(0xf08a34, 0xf49c48, q.r)], [0.86, 1, q.j % 2 ? 0xffffff : 0xf8e0b8], [1, 0, 0xfcf6e8]] },
    rhino: { kind: 'cup', len: 0.165, r: 0.0125, nodes: [[0, 0.8, 0xf6efdc], [0.4, 0.7, 0xf6efdc], [0.48, 1.35, 0xf8f0d8], [0.55, 0.65, 0xf0e4c4], [0.68, 0.6, 0xf6efdc], [0.75, 1.15, 0xf8f0d8], [0.81, 0.5, 0xf0e4c4], [1, 0, 0xfcf6e4]] },
    oral: { len: 0.19, r: 0.0105, cols: [[0, 0xf6efdc], [0.6, 0xfaf0c0]] }, corner: { len: 0.05, r: 0.008, hex: 0xf6efdc }, eye: [0.115, 0.5],
    draw: (B) => { flecks(B, 46, [0xffffff, 0xffffff, 0xc89850], { r: 0.0055, seed: 3 }); for (const s of [-1, 1]) B.blob(0.06, s * 0.62, 0.0135, 0xe0381c, { sides: 7, jag: 0.25, sx: 1.6 }); },
  },
  hibusamino: {
    x0: 0.4, foot: 1.15, paint: (q) => (q.t < 0.17 ? mixHex(0xf06a34, 0xe85a24, q.r) : q.t < 0.26 && !q.last ? mixHex(0xf4a07c, 0xf8c4a8, q.r) : mixHex(0xfaf4ee, 0xeee4dc, q.r)),
    shoes: [[0.2, 0.058, 15], [0.04, 0.045, 11, 0.94], [-0.09, 0.036, 9, 0.84], [-0.2, 0.03, 7, 0.7], [-0.3, 0.024, 5, 0.52]], place: { v: [0.4, 0.88], th: [0.25, 1.3], lean: [0.35, 0.95] },
    cer: { len: 0.17, r: 0.0122, sides: 4, bend: [-0.1, 0.02, 0.12], bands: (q) => [[0, 0.6, 0xe8402c], [0.34, 1, mixHex(0xe4341c, 0xec5030, q.r)], [0.62, 0.95, mixHex(0x2c62d8, 0x4a86ec, q.r)], [0.82, 0.7, 0xf8dc6c], [1, 0, 0xffffff]] },
    rhino: { len: 0.155, r: 0.0105, cols: [[0, 0xf08c60], [0.38, 0xe03418], [0.62, 0xfaf0c8]] }, oral: { len: 0.2, r: 0.011, cols: [[0, 0xf08c60], [0.38, 0xe03418], [0.62, 0xfaf0c8]] }, corner: { len: 0.055, r: 0.008, hex: 0xfaf4ee },
    draw: (B) => line(B, 0, 0xffffff, 0.0062, [0.02, 0.92]),
  },
  chigomino: {
    x0: 0.38, foot: 1.18, paint: (q) => mixHex(0xf8eec0, 0xeee2a8, q.r), sole: 0xf6ecc8,
    shoes: [[0.21, 0.045, 11], [0.09, 0.04, 9, 1], [-0.02, 0.034, 9, 0.94]], rows: taper(4, -0.1, 0.075, (i) => (i < 2 ? 4 : 2), [0.86, 0.76, 0.62, 0.48]), place: { v: [0.42, 0.88], th: [0.25, 1.3], lean: [0.55, 1.1] },
    cer: { len: 0.175, r: 0.0155, sides: 4, bend: [-0.08, 0, 0], bands: (q) => [[0, 0.45, 0xf4c8a8], [0.22, 1, mixHex(0xe04a38, 0xd43c30, q.r)], [0.45, 0.82, 0xf07c60], [0.6, 0.95, mixHex(0xe04a38, 0xd43c30, q.r)], [0.8, 0.6, 0xf07c60], [1, 0, 0xfcf0e0]] },
    rhino: { kind: 'cup', len: 0.16, r: 0.0125, nodes: [[0, 0.75, 0xf4e8b8], [0.36, 0.65, 0xf4e8b8], [0.45, 1.4, 0xb8743c], [0.54, 0.7, 0xf4e8b8], [0.64, 1.3, 0xb8743c], [0.73, 0.6, 0xf4e8b8], [1, 0, 0xffffff]] },
    oral: { len: 0.2, r: 0.0105, cols: [[0, 0xf4e8b8], [0.5, 0xfffcf0]] }, corner: { len: 0.055, r: 0.008, hex: 0xf4e8b8 }, eye: [0.13, 0.5],
    draw: (B) => { for (let i = 0; i < 9; i++) B.blob(0.05 + 0.1 * i, 0, 0.0215 - 0.0013 * i, 0xffffff, { sides: 4, jag: 0, sx: 1.7, sz: 0.85, lift: 0.004 }); }, // 正中線の菱形の斑
  },
  tsurugachigomino: {
    x0: 0.36, foot: 1.15, paint: (q) => (q.t < 0.14 ? mixHex(0xf8e47c, 0xf4d85c, q.r) : mixHex(0xf8faf6, 0xe4ece8, q.r)),
    shoes: [[0.19, 0.045, 11], [0.07, 0.04, 9, 1], [-0.04, 0.034, 7, 0.92]], rows: taper(3, -0.12, 0.08, (i) => (i < 2 ? 3 : 2), [0.82, 0.68, 0.5]), place: { v: [0.42, 0.88], th: [0.25, 1.3], lean: [0.55, 1.1] },
    cer: { len: 0.175, r: 0.0135, sides: 4, bend: [-0.08, 0, 0], bands: (q) => [[0, 0.5, 0xfcecc0], [0.35, 1, mixHex(0xf8a81c, 0xf49810, q.r)], [0.76, 0.75, mixHex(0xf8b430, 0xf4a418, q.r)], [0.9, 0.45, 0x18161a], [1, 0, 0x18161a]] },
    rhino: { kind: 'cup', len: 0.17, r: 0.0135, nodes: [[0, 0.7, 0x1c1a1e], [0.32, 0.6, 0x1c1a1e], [0.42, 1.45, 0x2c2a30], [0.47, 0.6, 0x101014], [0.57, 1.35, 0x2c2a30], [0.62, 0.55, 0x101014], [0.72, 1.15, 0x2c2a30], [0.77, 0.5, 0x101014], [1, 0, 0x1c1a1e]] },
    oral: { len: 0.235, r: 0.0095, cols: [[0, 0xf8e47c], [0.35, 0xfafaf4]] }, corner: { len: 0.075, r: 0.008, hex: 0xf4f8f4 }, eye: [0.13, 0.5],
  },
  tsutsuishimino: {
    x0: 0.4, foot: 1.2, w: [[0, 0.03], [0.05, 0.055], [0.18, 0.054], [0.45, 0.058], [0.7, 0.042], [0.9, 0.016], [1, 0.003]],
    paint: (q) => (q.t < 0.1 ? mixHex(0xf8ecf8, 0xecdcf0, q.r) : mixHex(0xc47cd8, 0xb468cc, q.r)), sole: 0xd8a8e4,
    rows: taper(11, 0.23, 0.058, (i) => (i < 8 ? 4 : i < 10 ? 3 : 2), [0.8, 0.95, 1, 1.02, 1, 0.98, 0.94, 0.88, 0.8, 0.68, 0.52]), place: { v: [0.42, 0.9], th: [0.2, 1.35], lean: [0.2, 0.9], jit: 0.2 },
    cer: { len: 0.115, r: 0.0125, sides: 3, bands: (q) => [[0, 0.6, 0xb868d0], [0.3, 1, mixHex(0xb060c8, 0xc47cd8, q.r)], [0.62, 1, mixHex(0xf8f0fa, 0xecdcf0, q.r)], [0.78, 0.85, 0xa850c4], [1, 0, 0xf8dc6c]] },
    rhino: { kind: 'fold', x: 0.33, v: 0.13, len: 0.145, r: 0.026, out: 0.42, fx: 0.3, cols: [0xd8a0e4, 0xc884dc, 0xf0dcf4, 0xffffff], fold: { n: 7, sides: 6, stem: 0.14, taper: 0.45 } },
    oral: { len: 0.13, r: 0.0125, cols: [[0, 0xc47cd8], [0.6, 0xffffff]] }, corner: { len: 0.05, r: 0.009, hex: 0xd8a8e4 },
    draw: (B) => B.blob(0.34, 0, 0.034, 0xf8ecf8, { sides: 9, jag: 0.2, sx: 1.7, lift: 0.004 }), // 心臓の所の白み
  },
  oshoromino: {
    x0: 0.4, foot: 1.2, paint: (q) => mixHex(0xf8f4ec, 0xeae2d6, q.r),
    rows: taper(9, 0.23, 0.07, (i) => (i < 6 ? 4 : i < 8 ? 3 : 2), [0.8, 0.95, 1.02, 1.05, 1, 0.92, 0.82, 0.7, 0.52]), place: { v: [0.46, 0.88], th: [0.15, 1.25], lean: [0.1, 0.8] },
    cer: { len: 0.16, r: 0.0155, sides: 4, bands: (q) => [[0, 0.5, 0xe8dccc], [0.4, 1, mixHex(0x5c3a28, 0x6e4832, q.r)], [0.68, 0.85, q.j === 0 ? 0xf8f4ec : mixHex(0x68442e, 0x7c543a, q.r)], [0.8, 0.62, 0xee5c1c], [1, 0, 0xffffff]] },
    rhino: { len: 0.15, r: 0.0115, cols: [[0, 0xf4e8d8], [0.4, 0xf0a068], [0.72, 0xffffff]] }, oral: { len: 0.115, r: 0.0105, cols: [[0, 0xf4e8d8], [0.6, 0xffffff]] },
    draw: (B) => { line(B, 0, 0xffffff, 0.0055, [0.03, 0.95]); flecks(B, 26, 0xffffff, { r: 0.0055, seed: 4 }); },
  },
  oomino: {
    x0: 0.42, ...FAT, w: FAT.w.map(([t, w]) => [t, w * 1.2]), foot: 1.2, paint: (q) => mixHex(0xc8b8a4, 0xb4a28e, q.r), sole: 0xd8ccbc,
    rows: taper(14, 0.265, 0.049, (i) => (i < 9 ? 5 : i < 12 ? 4 : 2), [0.72, 0.86, 0.96, 1, 1.03, 1.05, 1.04, 1, 0.96, 0.9, 0.82, 0.74, 0.62, 0.48]), place: { v: [0.52, 0.93], th: [0.35, 1.35], lean: [0.45, 1.05], jit: 0.3 },
    cer: { len: 0.145, r: 0.0125, sides: 3, bend: [-0.1, -0.04, 0.05], bands: (q) => [[0, 0.65, 0xa08c76], [0.4, 1, mixHex(0x8c7862, 0xa8947c, q.r)], [0.78, 0.7, mixHex(0xb8a48c, 0x9c8870, q.r)], [1, 0, 0xf4ecde]] },
    rhino: { len: 0.115, r: 0.0145, cols: [[0, 0xa08c76], [0.6, 0xd8ccbc]] }, oral: { len: 0.15, r: 0.0145, cols: [[0, 0xb4a28e], [0.5, 0xf0e8da]] }, corner: { len: 0.05, r: 0.01, hex: 0xc8b8a4 },
    draw: (B) => { flecks(B, 44, 0x4c3a2c, { r: 0.0065, v: 0.6, seed: 5 }); B.streak([[0.0, 0.5, 0.004], [0.06, 0.16, 0.007], [0.12, 0, 0.009], [0.2, 0, 0.004]], 0xfaf6ee, { sub: 3, lift: 0.004 }); B.streak([[0.0, -0.5, 0.004], [0.06, -0.16, 0.007], [0.12, 0, 0.008]], 0xfaf6ee, { sub: 3, lift: 0.004 }); }, // 頭の白い Y 字
  },
  spanishshawl: {
    x0: 0.38, foot: 1.12, paint: (q) => mixHex(0x8a3cdc, 0x7630cc, q.r), sole: 0x9c58e4,
    rows: taper(11, 0.23, 0.056, (i) => (i < 7 ? 5 : i < 9 ? 4 : i < 10 ? 3 : 2), [0.82, 0.95, 1.02, 1.05, 1.05, 1, 0.95, 0.88, 0.78, 0.66, 0.5]), place: { v: [0.42, 0.88], th: [0.1, 1.2], lean: [0.1, 0.85], jit: 0.24 },
    cer: { len: 0.185, r: 0.0115, sides: 3, bands: (q) => [[0, 0.6, 0xe06a2c], [0.4, 1, mixHex(0xf47c18, 0xf8902c, q.r)], [0.82, 0.6, mixHex(0xf88c24, 0xf4a040, q.r)], [1, 0, 0xfcb45c]] },
    rhino: { kind: 'fold', len: 0.15, r: 0.0165, cols: [0x9c48d0, 0xd82434, 0xf0606c, 0xe83040], fold: { n: 8, stem: 0.3 } }, oral: { len: 0.21, r: 0.0125, cols: [[0, 0x8a3cdc], [0.3, 0xb438b0], [0.55, 0xd8306c]] }, corner: { len: 0.06, r: 0.009, hex: 0x9c58e4 },
  },
  opalescens: {
    x0: 0.4, foot: 1.18, ...FAT, paint: (q) => (q.last ? mixHex(0xe4f0fa, 0xd4e4f4, q.r) : mixHex(0xf0f4f8, 0xdce6ee, q.r)), sole: 0xe8f0f6,
    shoes: [[0.18, 0.062, 17], [0.02, 0.05, 13, 1], [-0.12, 0.042, 11, 0.9]], rows: taper(4, -0.2, 0.065, (i) => (i < 2 ? 4 : 2), [0.84, 0.72, 0.58, 0.45]), place: { v: [0.44, 0.9], th: [0.25, 1.3], lean: [0.3, 0.95], jit: 0.24 },
    cer: { len: 0.165, r: 0.0118, sides: 3, bands: (q) => [[0, 0.6, 0xe8b88c], [0.4, 1, mixHex(0xc87434, 0xb86428, q.r)], [0.8, 0.8, mixHex(0xf48c1c, 0xf8a030, q.r)], [1, 0, 0xffffff]] },
    rhino: { kind: 'fold', len: 0.125, r: 0.0145, cols: [0xe8eef4, 0xa8c8ec, 0xf0f6fc, 0xffffff], fold: { n: 7, stem: 0.26 } }, oral: { len: 0.21, r: 0.0115, cols: [[0, 0x5ca4f4], [0.5, 0xb8d8fa], [0.8, 0xffffff]] }, corner: { len: 0.06, r: 0.0085, hex: 0x7cb8f8 },
    draw: (B) => {
      const BL = 0x3c94f4;
      B.streak([[0.0, 0, 0.004], [0.08, 0, 0.0095], [0.17, 0, 0.007], [0.24, 0, 0.002]], 0xf47c14, { sub: 3, lift: 0.004 });
      for (let i = 0; i < 4; i++) B.streak([[0.32 + 0.13 * i, 0, 0.002], [0.375 + 0.13 * i, 0, 0.009 - 0.0014 * i], [0.43 + 0.13 * i, 0, 0.002]], 0xf49030, { sub: 3, lift: 0.004 });
      for (const s of [-1, 1]) { B.streak([[0.0, s * 0.45, 0.003], [0.1, s * 0.3, 0.0048], [0.3, s * 0.27, 0.0048], [0.6, s * 0.22, 0.0042], [0.96, s * 0.03, 0.002]], BL, { sub: 4, lift: 0.005 }); line(B, s * 0.92, BL, 0.0042, [0.02, 0.97]); }
    },
  },
  peregrina: {
    x0: 0.38, foot: 1.12, paint: (q) => mixHex(0xfaf8f4, 0xeae8e4, q.r),
    shoes: [[0.19, 0.058, 13]], rows: taper(8, 0.075, 0.062, (i) => (i < 4 ? 4 : i < 6 ? 3 : 2), [1, 0.98, 0.94, 0.88, 0.8, 0.7, 0.58, 0.45]), place: { v: [0.42, 0.88], th: [0.2, 1.3], lean: [0.2, 0.95] },
    cer: { len: 0.17, r: 0.0115, sides: 4, bands: (q) => [[0, 0.55, 0xe8c4c4], [0.35, 1, mixHex(0x8c2c50, 0x7c2458, q.r)], [0.72, 0.85, mixHex(0x7a2460, 0x902c58, q.r)], [0.86, 0.6, 0x3c8cf0], [1, 0, 0xffffff]] },
    rhino: { len: 0.16, r: 0.0105, cols: [[0, 0xf8f4f0], [0.45, 0xf0601c], [0.85, 0xf8a070]] }, oral: { len: 0.23, r: 0.0105, cols: [[0, 0xf8f4f0], [0.5, 0xffffff]] }, corner: { len: 0.06, r: 0.008, hex: 0xf8f6f2 }, eye: [0.15, 0.5],
    draw: (B) => { for (const s of [-1, 1]) B.blob(0.075, s * 0.55, 0.0185, 0xf0601c, { sides: 8, jag: 0.12, sx: 1.7, lift: 0.004 }); },
  },
  affinis: {
    x0: 0.38, foot: 1.12, paint: (q) => mixHex(0xb060dc, 0x9c4ccc, q.r), sole: 0xc48ce4,
    rows: taper(9, 0.225, 0.066, (i) => (i < 5 ? 5 : i < 7 ? 4 : i < 8 ? 3 : 2), [0.85, 0.98, 1.04, 1.04, 1, 0.92, 0.82, 0.68, 0.52]), place: { v: [0.44, 0.9], th: [0.15, 1.35], lean: [0.05, 0.85], jit: 0.24 },
    cer: { len: 0.165, r: 0.0115, sides: 3, bands: (q) => [[0, 0.6, 0xb878dc], [0.45, 1, mixHex(0xa04cd0, 0xb464dc, q.r)], [0.82, 0.75, mixHex(0x7c2cb8, 0x8c38c4, q.r)], [0.9, 0.5, 0xffffff], [1, 0, 0xf4e4fc]] },
    rhino: { kind: 'fold', len: 0.15, r: 0.0145, cols: [0xb060dc, 0x9440c8, 0xd0a0ec, 0xe4c8f4], fold: { n: 8, stem: 0.26 } }, oral: { len: 0.21, r: 0.0112, cols: [[0, 0xa854d4], [0.65, 0xd8b0f0]] }, corner: { len: 0.06, r: 0.0085, hex: 0xb878dc },
    draw: (B) => flecks(B, 14, 0xc890ea, { r: 0.007, seed: rnd(1, 2) * 4 }),
  },
};
