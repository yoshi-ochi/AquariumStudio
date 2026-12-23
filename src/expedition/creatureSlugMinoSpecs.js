import { mixHex } from './creatureSlugMantleChromo.js';
import { rnd } from './creatureSlugMantleParts.js';

/**
 * ミノウミウシ類の値（第7弾、2026-12-23、参照なし型）。項目は creatureSlugMino.js の説明のとおり。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　ゲーム用に変えた値・推定
 *   アカエラミノ Sakuraeolis enosimensis 片側3群（約40・25・20本）の馬蹄形、赤褐、白い小斑、後ろへ寝る／頭と触角は橙黄で先が白　　　　本数を 17・11・9 に間引き、太くした
 *   サクラミノ Sakuraeolis sakuracea　　半透明白、桃色が透ける／ミノは不透明な桃白、槍形、馬蹄形の束／口触手が触角よりやや長い　　　本数 15・11・8（推定）
 *   サキシマミノ Samla takashigei　　　　青みの白、約8列、先の手前が橙褐、最先端は半透明／口触手はとても長い、触角は体長の約 1/6 で輪のひだ
 *   ケラマミノ Samla bicolor　　　　　　ミノは立つ、左右各4〜8束（前 3〜4 本・後ろ 1〜2 本）、先の手前に橙の輪、先は白／触角は櫛のひだ、先が橙
 *   セスジミノ Coryphellina sp. 4　　　　赤〜赤紫の縦線3本が頭から尾まで／ミノは群れごとに間があく、紫の帯、先は白／触角は粒の突起、赤紫　　群れ 6（推定）
 *   アデヤカミノ Coryphellina exoptata　　桃紫の体／ミノは根元 1/2〜2/3 が桃紫 → 濃い紫の輪 → クリーム黄、太い円柱形、直線の列／触角は橙、粒の突起
 *   ルージュミノ Launsina tanyae　　　　　桃紫、ミノは橙で先が赤、束は前から 7・4・2・2・2 本／触角は白 → 黄 → 橙、口触手の半分の長さ／口触手はマゼンタで先が白
 *   コザクラミノ Coryphella athadona　　　半透明白、背の正中に白線／ミノは橙赤が透け先が白／触角は平滑で長い　　　　　　　　　　　　　束の数 7（推定）
 */
const W = 0xffffff;
/** 正中線・わきの線。band は面の番号 */
const pale = (a, b) => (q) => mixHex(a, b, q.r);
/** 体の線：頭から尾まで。w は半幅の倍率 */
export const line = (B, v, hex, w = 0.0045, [a, b] = [0.03, 0.97]) => B.streak([[a, v, w * 0.4], [a + (b - a) * 0.15, v, w], [a + (b - a) * 0.5, v, w * 1.05], [a + (b - a) * 0.8, v, w * 0.8], [b, v * 0.6, w * 0.3]], hex, { sub: 4, lift: 0.0022 });
/** 面にちらばる小さな斑 */
export const flecks = (B, n, hex, { r = 0.005, t = [0.04, 0.9], v = 0.9, seed = 0, sx = 1.2, sz = 1 } = {}) => {
  for (let i = 0; i < n; i++) B.blob(t[0] + (t[1] - t[0]) * rnd(i, 51 + seed), v * (rnd(i, 52 + seed) * 2 - 1), r * (0.6 + 0.8 * rnd(i, 53 + seed)), Array.isArray(hex) ? hex[i % hex.length] : hex, { sides: 5, jag: 0.35, sx, sz, seed: i, lift: 0.002 });
};

export const MINO_A = {
  akaeramino: {
    x0: 0.38, foot: 1.2,
    paint: (q) => (q.t < 0.13 || (q.last && q.t < 0.2) ? mixHex(0xf49a2c, 0xee8a1c, q.r) : q.k <= 1 && q.t < 0.8 ? mixHex(0xf8d8b0, 0xf4c890, q.r) : mixHex(0xf8f4ee, 0xeee8e0, q.r)),
    shoes: [[0.2, 0.062, 17], [0.02, 0.05, 11, 0.88], [-0.14, 0.042, 9, 0.7]], place: { lean: [0.6, 1.0], th: [0.3, 1.3] },
    cer: { len: 0.2, r: 0.0125, sides: 4, bend: [-0.22, -0.02, 0], bands: (q) => { const c = mixHex(0xa84a34, 0x8e3424, q.r); return [[0, 0.6, c], [0.35, 1, c], [0.5, 0.95, q.r > 0.45 ? 0xf6ece2 : c], [0.8, 0.62, mixHex(0xb85a40, 0xa04430, q.r)], [1, 0, 0xfaf4ee]]; } },
    rhino: { len: 0.13, r: 0.0105, cols: [[0, 0xf49a2c], [0.72, W]] }, oral: { len: 0.13, r: 0.011, cols: [[0, 0xf49a2c], [0.72, W]] }, corner: { len: 0.045, r: 0.008, hex: 0xf4a23c },
  },
  sakuramino: {
    x0: 0.38, foot: 1.2,
    paint: (q) => (q.k <= 1 && q.t > 0.1 && q.t < 0.75 ? mixHex(0xf8c4cc, 0xf4b0bc, q.r) : mixHex(0xfaf4f2, 0xf2e6e6, q.r)),
    shoes: [[0.2, 0.06, 15], [0.03, 0.05, 11, 0.9], [-0.13, 0.042, 8, 0.72]], place: { lean: [0.4, 0.85], th: [0.25, 1.3] },
    cer: { len: 0.2, r: 0.0145, bend: [-0.12, 0, 0], bands: (q) => { const c = mixHex(0xfad4da, 0xf4b8c4, q.r); return [[0, 0.5, 0xf8e4e4], [0.3, 1, c], [0.62, 0.82, mixHex(0xfce4e6, 0xf8ccd4, q.r)], [1, 0, 0xfff6f4]]; } },
    rhino: { len: 0.13, r: 0.0095, cols: [[0, 0xf6e6e4], [0.55, 0xfffaf8]] }, oral: { len: 0.155, r: 0.01, cols: [[0, 0xf6e6e4], [0.55, 0xfffaf8]] }, corner: { len: 0.04, r: 0.007, hex: 0xf8eeec },
  },
  sakishimamino: {
    x0: 0.36, w: [[0, 0.016], [0.05, 0.034], [0.2, 0.036], [0.45, 0.04], [0.7, 0.028], [0.9, 0.011], [1, 0.002]],
    paint: pale(0xe4eef8, 0xd4e2f2), sole: 0xeef4fa,
    rows: [[0.24, 5], [0.18, 5, 1.05], [0.1, 5, 1.05], [0.03, 4, 1], [-0.05, 4, 0.92], [-0.12, 3, 0.82], [-0.19, 3, 0.7], [-0.25, 2, 0.58]], place: { v: [0.4, 0.82], th: [0.35, 1.25], lean: [0.1, 0.6] },
    cer: { len: 0.17, r: 0.0125, bend: [-0.12, 0, 0], bands: (q) => [[0, 0.55, 0xdfeaf6], [0.35, 1, mixHex(0xf6fafe, 0xe8f0f8, q.r)], [0.62, 0.95, 0xf8fbfe], [0.86, 0.6, mixHex(0xe07420, 0xc8601a, q.r)], [1, 0, 0xe4eef6]] },
    rhino: { kind: 'fold', len: 0.15, r: 0.0125, cols: [0xe8f0f8, 0xe8a070, 0xf4f8fc, 0xfaf6f0], fold: { n: 8, stem: 0.2 }, fx: 0.35 }, oral: { len: 0.27, r: 0.0095, fwd: 0.5, out: 0.8, cols: [[0, 0xdce8f4], [0.3, 0xf8fbfe]] }, corner: { len: 0.09, r: 0.007, hex: 0xeaf2fa },
    draw: (B) => flecks(B, 26, 0xffffff, { r: 0.006, sx: 1.8 }),
  },
  keramamino: {
    x0: 0.36, w: [[0, 0.016], [0.05, 0.034], [0.2, 0.036], [0.45, 0.038], [0.7, 0.027], [0.9, 0.011], [1, 0.002]],
    paint: (q) => (q.k === 0 ? mixHex(0xffffff, 0xf4f8fc, q.r) : mixHex(0xe0eaf4, 0xd0deec, q.r)), sole: 0xeef4fa,
    rows: [[0.24, 4], [0.215, 3, 0.85], [0.13, 4, 1.05], [0.105, 2, 0.9], [0.03, 3], [-0.06, 3, 0.9], [-0.14, 2, 0.78], [-0.21, 2, 0.62], [-0.27, 1, 0.5]], place: { v: [0.4, 0.8], th: [0.15, 1.05], lean: [-0.05, 0.4] },
    cer: { len: 0.185, r: 0.013, bands: (q) => [[0, 0.6, 0xd8e6f4], [0.3, 0.95, mixHex(0xe4eef8, 0xd4e4f2, q.r)], [0.62, 0.95, 0xf8fbfe], [0.7, 0.9, 0xffffff], [0.86, 0.68, mixHex(0xfa8a14, 0xf07808, q.r)], [1, 0, 0xffffff]] },
    rhino: { kind: 'fold', len: 0.13, r: 0.014, cols: [0xeaf2f8, 0xf4f6f4, 0xdae4ec, 0xf8b050], fold: { n: 8, stem: 0.22 } }, oral: { len: 0.2, r: 0.0095, cols: [[0, 0xdce8f4], [0.35, 0xffffff]] }, corner: { len: 0.07, r: 0.007, hex: 0xeef4fa },
    draw: (B) => { line(B, 0, 0xffffff, 0.007); flecks(B, 20, 0xffffff, { r: 0.006, seed: 3 }); },
  },
  sesujimino: {
    x0: 0.36, w: [[0, 0.016], [0.05, 0.034], [0.2, 0.036], [0.45, 0.04], [0.7, 0.028], [0.9, 0.012], [1, 0.002]],
    paint: pale(0xf8e8ee, 0xf0d8e2), sole: 0xf8ecf0,
    rows: [[0.255, 4, 0.9], [0.225, 4], [0.125, 4, 1.05], [0.1, 3, 0.95], [0.01, 4], [-0.015, 2, 0.9], [-0.1, 3, 0.85], [-0.19, 3, 0.7], [-0.265, 2, 0.55]], place: { v: [0.42, 0.8], th: [0.3, 1.2], lean: [0.15, 0.7] },
    cer: { len: 0.165, r: 0.011, bend: [-0.1, 0, 0], bands: (q) => [[0, 0.6, 0xf4d4d8], [0.35, 1, mixHex(0xf4a08c, 0xf08a90, q.r)], [0.68, 0.85, mixHex(0xf2a494, 0xee929a, q.r)], [0.88, 0.5, 0x8a34b4], [1, 0, 0xffffff]] },
    rhino: { kind: 'papilla', len: 0.125, r: 0.0095, dots: 0xc83a78, cols: [[0, 0xd8709c], [0.4, 0xcc4882], [0.88, 0xe07aa4]] }, oral: { len: 0.2, r: 0.0085, cols: [[0, 0xf4dce6], [0.5, 0xf4c8dc], [0.8, 0xe0a0d0]] }, corner: { len: 0.075, r: 0.0065, hex: 0xf2dce6 },
    draw: (B) => { line(B, 0, 0xd41e5c, 0.0052, [0.01, 0.99]); for (const s of [-1, 1]) line(B, s * 0.74, 0xcc1c60, 0.0046, [0.02, 0.98]); },
  },
  adeyakamino: {
    x0: 0.36, w: [[0, 0.018], [0.05, 0.04], [0.2, 0.044], [0.45, 0.046], [0.7, 0.033], [0.9, 0.013], [1, 0.002]],
    paint: pale(0xc47ad8, 0xb264cc), sole: 0xcc90dc,
    rows: [[0.255, 4, 0.92], [0.215, 5], [0.17, 5, 1.05], [0.075, 5, 1.05], [0.025, 4], [-0.025, 4, 0.95], [-0.085, 3, 0.85], [-0.145, 3, 0.75], [-0.21, 2, 0.62]], place: { v: [0.42, 0.84], th: [0.25, 1.25], lean: [0.1, 0.65] },
    cer: { len: 0.165, r: 0.013, bend: [-0.08, 0, 0], bands: (q) => [[0, 0.8, 0xc070d8], [0.5, 1, mixHex(0xc87ee0, 0xb868d4, q.r)], [0.7, 1, 0x5a1a9c], [0.86, 0.85, mixHex(0xfaeeb0, 0xf8e28a, q.r)], [1, 0, 0xfae89a]] },
    rhino: { kind: 'papilla', len: 0.13, r: 0.0115, dots: 0xf6c83a, cols: [[0, 0xf0701c], [0.5, 0xf4801c], [0.9, 0xf69a2c]] }, oral: { len: 0.2, r: 0.0105, cols: [[0, 0xb866d0], [0.64, 0xf8eaa8]] }, corner: { len: 0.085, r: 0.008, hex: 0xb866d0, tip: 0x9a4cc0 },
  },
  rujumino: {
    x0: 0.36, w: [[0, 0.016], [0.05, 0.033], [0.2, 0.034], [0.45, 0.036], [0.7, 0.024], [0.9, 0.01], [1, 0.002]],
    paint: pale(0xe07ac8, 0xd066b8), sole: 0xe49ad0,
    // 束ごとに低い盛り上がりから出る：前から 7・4・2・2・2・2 本
    rows: [[0.245, 4, 1.0], [0.215, 3, 0.9], [0.09, 3, 1.05], [0.065, 1, 0.85], [-0.03, 2, 0.98], [-0.12, 2, 0.88], [-0.2, 2, 0.74], [-0.27, 2, 0.58]], place: { v: [0.36, 0.86], th: [0.25, 1.35], lean: [0.05, 0.6] },
    cer: { len: 0.145, r: 0.0165, bands: (q) => [[0, 0.55, 0xf08a5a], [0.35, 1, mixHex(0xf88424, 0xf07418, q.r)], [0.76, 0.72, mixHex(0xfa9034, 0xf47c20, q.r)], [1, 0, 0xdc1e1c]] },
    rhino: { kind: 'fold', len: 0.1, r: 0.0125, cols: [0xfdf6f2, 0xf8d838, 0xfae878, 0xf08424], fold: { n: 7, stem: 0.32 } }, oral: { len: 0.21, r: 0.0095, cols: [[0, 0xd0309c], [0.6, 0xffffff]] }, corner: { len: 0.075, r: 0.0065, hex: 0xd45cb8 },
    draw: (B) => {
      for (const s of [-1, 1]) for (const [x, r] of [[0.23, 0.024], [0.08, 0.021], [-0.03, 0.016], [-0.12, 0.015], [-0.2, 0.013]]) B.blob(B.T(x), s * 0.62, r, 0xd870c0, { sides: 8, jag: 0.1, raise: 0.01, sx: 1.2 });
      flecks(B, 14, 0xffffff, { r: 0.0035, v: 0.75, t: [0.3, 0.95] });
    },
  },
  kozakuramino: {
    x0: 0.37, foot: 1.18,
    paint: pale(0xfaf4f0, 0xf0e6e0), sole: 0xf8f0ec,
    rows: [[0.24, 5, 0.92], [0.19, 5], [0.11, 5, 1.02], [0.03, 4, 1], [-0.05, 4, 0.92], [-0.13, 3, 0.8], [-0.21, 3, 0.66]], place: { v: [0.38, 0.84], th: [0.3, 1.25], lean: [0.2, 0.75] },
    cer: { len: 0.17, r: 0.0125, bend: [-0.08, 0, 0], bands: (q) => [[0, 0.55, 0xf6d8cc], [0.35, 1, mixHex(0xf06a44, 0xe85436, q.r)], [0.78, 0.7, mixHex(0xf2785a, 0xea6444, q.r)], [1, 0, 0xffffff]] },
    rhino: { len: 0.15, r: 0.0092, cols: [[0, 0xf6eae4], [0.5, 0xffffff]] }, oral: { len: 0.13, r: 0.0092, cols: [[0, 0xf6eae4], [0.35, 0xffffff]] }, corner: { len: 0.04, r: 0.007, hex: 0xf8f0ec },
    draw: (B) => { line(B, 0, 0xffffff, 0.0075, [0.02, 0.99]); flecks(B, 16, 0xffffff, { r: 0.004 }); },
  },
};
