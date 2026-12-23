import { mixHex } from './creatureSlugMantleChromo.js';
import { rnd } from './creatureSlugMantleParts.js';
import { line, flecks } from './creatureSlugMinoSpecs.js';

/**
 * ミノウミウシ類の値（第7弾の続き、2026-12-23、参照なし型）。項目は creatureSlugMino.js の説明のとおり。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　ゲーム用に変えた値・推定
 *   ゴシキミノ Tenellia diversicolor　　　体は黄白、黄の斑と青白の斑／頭の背に四角い青白の大斑、中央を黄の細帯が横切る／ミノは片側 13〜14 列、暗緑に黒点と黄点、橙黄の帯 → 青白の帯／触角は口触手より長い　　13 列、1列 3〜4 本
 *   ユビワミノ Abronica purpureoanulata　　ミノは長い紡錘形、片側 11〜13 列・最大 4〜5 本、先の近くに紫の帯／触角と口触手に紫の帯2本ずつ／足のふちに紫の細線　　12 列
 *   イロミノ Spurilla braziliana　　　　　朱色、頭と背に白斑／心臓の所がふくらむ／ミノは紡錘形で先が内へ巻く、半透明の褐色〜黄白に青灰の斑、先は白／触角はひだ、先は白　　9 列（推定）
 *   イボヤギミノ Phestilla melanobrachia　　赤茶〜灰、背に白い粉／ミノは黒〜黒灰で緑がかった光沢、先だけ赤白、片側約 14 群・最大 12〜14 本　　　　　　　　　　　　　12 群、最大 5 本に間引き
 *   アカオニミノ Facelinidae sp. 7　　　　　体は橙色、ミノは白く不規則に曲がる／触角は平滑、根元は橙で先が白／口触手は長く白い　　　　　　　　　　　　　　　　　　束の数 7（推定）
 */
const YELLOW = 0xf2c42a;

export const MINO_B = {
  goshikimino: {
    x0: 0.4, foot: 1.2, w: [[0, 0.024], [0.05, 0.05], [0.18, 0.052], [0.45, 0.058], [0.7, 0.044], [0.9, 0.018], [1, 0.003]], h: [[0, 0.022], [0.05, 0.056], [0.18, 0.064], [0.45, 0.068], [0.7, 0.05], [0.9, 0.02], [1, 0.004]],
    paint: (q) => mixHex(0xf8f2d4, 0xf0e6bc, q.r),
    rows: Array.from({ length: 13 }, (_, i) => [0.225 - 0.05 * i, i < 9 ? 4 : i < 11 ? 3 : 2, [0.72, 0.88, 1, 1.04, 1.04, 1.02, 1, 0.96, 0.9, 0.82, 0.74, 0.64, 0.52][i]]), place: { v: [0.5, 0.88], th: [0.15, 1.2], lean: [0.15, 0.95] },
    cer: { len: 0.14, r: 0.0135, sides: 3, bend: [-0.08, 0, 0], bands: (q) => [[0, 0.6, 0x3a5a2c], [0.34, 1, mixHex(0x2c5030, 0x1e3a26, q.r)], [0.56, 1, q.r > 0.55 ? 0xc8b03c : 0x24422a], [0.8, 0.75, mixHex(0xf4a424, 0xf0b428, q.r)], [1, 0, 0xd8ecfa]] },
    rhino: { len: 0.19, r: 0.0115, fx: 0.4, cols: [[0, 0xf4e8b8], [0.45, YELLOW], [0.75, 0xe4f0fa]] }, oral: { len: 0.1, r: 0.01, cols: [[0, 0xf4e8b8], [0.5, 0xe4f0fa]] },
    draw: (B) => {
      // 頭の背の四角い青白の大斑と、それを横切る黄の細帯
      B.blob(0.09, 0, 0.042, 0xdcecf8, { sides: 4, jag: 0.06, rot: 0.785, sx: 1.05, sz: 1 });
      B.streak([[0.095, -0.62, 0.004], [0.09, 0, 0.0052], [0.095, 0.62, 0.004]], YELLOW, { sub: 3, lift: 0.006 });
      flecks(B, 34, [YELLOW, 0xf4ca3c, 0xd4e6f4], { r: 0.0085, t: [0.17, 0.95], sx: 1.5, seed: 2 });
    },
  },
  yubiwamino: {
    x0: 0.38, foot: 1.2,
    paint: (q) => (q.last ? mixHex(0xf6f4f0, 0xeeeae6, q.r) : mixHex(0xf6f4ee, 0xe8e4dc, q.r)), sole: 0xf6f4f0,
    rows: Array.from({ length: 12 }, (_, i) => [0.24 - 0.052 * i, i < 7 ? 4 : i < 9 ? 3 : i < 11 ? 2 : 1, [0.8, 0.95, 1, 1.05, 1.05, 1, 0.98, 0.92, 0.84, 0.74, 0.62, 0.5][i]]), place: { v: [0.46, 0.86], th: [0.15, 1.2], lean: [0.1, 0.8] },
    cer: { len: 0.155, r: 0.0135, sides: 3, bands: (q) => [[0, 0.5, 0xeae2d8], [0.4, 1, mixHex(0x8a5c40, 0x744830, q.r)], [0.68, 0.8, mixHex(0x946a4c, 0x7c5238, q.r)], [0.76, 0.7, 0xf8f4ee], [0.88, 0.46, 0x8a34c0], [1, 0, 0xfaf8f4]] },
    rhino: { len: 0.15, r: 0.01, cols: [[0, 0xf6f4ee], [0.3, 0x9040c4], [0.42, 0xfaf8f4], [0.62, 0x9040c4], [0.76, 0xfaf8f4]] }, oral: { len: 0.13, r: 0.0095, cols: [[0, 0xf6f4ee], [0.3, 0x9040c4], [0.42, 0xfaf8f4], [0.62, 0x9040c4], [0.76, 0xfaf8f4]] },
    draw: (B) => { flecks(B, 32, [0xffffff, 0xffffff, 0xf6e8a0], { r: 0.0062, sx: 1.5 }); for (const s of [-1, 1]) line(B, s * 0.93, 0x9448c8, 0.0026, [0.04, 0.96]); },
  },
  iromino: {
    x0: 0.4, foot: 1.22, w: [[0, 0.03], [0.05, 0.06], [0.18, 0.062], [0.4, 0.07], [0.65, 0.054], [0.88, 0.02], [1, 0.003]], h: [[0, 0.028], [0.05, 0.062], [0.18, 0.07], [0.34, 0.088], [0.46, 0.08], [0.7, 0.054], [0.9, 0.02], [1, 0.004]],
    paint: (q) => (q.last ? mixHex(0xf08a5c, 0xec7a4a, q.r) : mixHex(0xe85a2c, 0xde4a22, q.r)), sole: 0xf4a884,
    rows: Array.from({ length: 9 }, (_, i) => [0.24 - 0.07 * i, i < 6 ? 5 : i < 8 ? 4 : 3, [0.78, 0.95, 1.05, 1.08, 1.04, 0.96, 0.86, 0.74, 0.58][i]]), place: { v: [0.52, 0.9], th: [0.15, 1.3], lean: [0.15, 0.9] },
    cer: { len: 0.165, r: 0.0175, sides: 3, bend: [-0.1, 0.06, 0.42], bands: (q) => [[0, 0.55, 0xb87850], [0.3, 1, mixHex(0xa07452, 0x8c6446, q.r)], [0.55, 0.92, q.r > 0.5 ? 0xaab4bc : 0xc4a07c], [0.8, 0.6, mixHex(0xdcc49c, 0xccac84, q.r)], [1, 0, 0xffffff]] },
    rhino: { kind: 'fold', len: 0.11, r: 0.0165, cols: [0xe85a2c, 0xe4603a, 0xf4b090, 0xffffff], fold: { n: 7, stem: 0.24 } }, oral: { len: 0.17, r: 0.0125, cols: [[0, 0xe85a2c], [0.75, 0xf4a888]] }, corner: { len: 0.05, r: 0.01, hex: 0xe86a3c },
    draw: (B) => { B.blob(0.07, 0, 0.026, 0xfdf6ee, { sides: 7, jag: 0.35, sx: 1.4 }); for (let i = 0; i < 15; i++) B.blob(0.17 + 0.05 * i, 0.42 * (rnd(i, 61) * 2 - 1), 0.008 + 0.009 * rnd(i, 62), 0xfdf4ec, { jag: 0.4, seed: i, sx: 1.3, sides: 6 }); },
  },
  iboyagimino: {
    x0: 0.42, foot: 1.25, w: [[0, 0.03], [0.05, 0.062], [0.18, 0.062], [0.45, 0.068], [0.7, 0.052], [0.9, 0.022], [1, 0.004]], h: [[0, 0.024], [0.05, 0.052], [0.18, 0.056], [0.45, 0.06], [0.7, 0.046], [0.9, 0.02], [1, 0.004]],
    paint: (q) => (q.last ? mixHex(0xc8805c, 0xb87050, q.r) : mixHex(0xa8644a, 0x94563e, q.r)), sole: 0xd09878,
    rows: Array.from({ length: 12 }, (_, i) => [0.25 - 0.056 * i, i < 8 ? 5 : i < 10 ? 4 : 3, [0.7, 0.86, 0.98, 1.05, 1.05, 1.02, 1, 0.94, 0.86, 0.76, 0.64, 0.5][i]]), place: { v: [0.46, 0.9], th: [0.2, 1.35], lean: [0.2, 0.95] },
    cer: { len: 0.155, r: 0.0135, sides: 3, bend: [-0.12, 0, 0], bands: (q) => [[0, 0.6, 0x3a3230], [0.45, 1, mixHex(0x262a28, 0x3a463e, q.r)], [0.86, 0.5, 0x2a322c], [1, 0, 0xf4c4b4]] },
    rhino: { len: 0.13, r: 0.0125, cols: [[0, 0xa8644a], [0.6, 0xe8c4ac]] }, oral: { len: 0.14, r: 0.0125, cols: [[0, 0xa8644a], [0.6, 0xe8c4ac]] },
    draw: (B) => flecks(B, 40, [0xf4e8dc, 0xe8d4c4], { r: 0.006, v: 0.6, t: [0.02, 0.9] }),
  },
  akaonimino: {
    x0: 0.38, foot: 1.15,
    paint: (q) => mixHex(0xf47a24, 0xea6816, q.r), sole: 0xf4924c,
    rows: [[0.24, 5, 0.86], [0.2, 5], [0.12, 5, 1.05], [0.04, 5, 1.05], [-0.04, 4, 0.96], [-0.12, 4, 0.86], [-0.2, 3, 0.7], [-0.27, 2, 0.55]], place: { v: [0.4, 0.86], th: [0.1, 1.3], lean: [0.1, 0.7], jit: 0.4 },
    // ミノは白く、1本ずつちがう向きに曲がる
    cer: { len: 0.18, r: 0.012, sides: 4, bend: [-0.14, 0.02, 0.1], wild: 1.1, bands: (q) => [[0, 0.7, 0xf8d8c0], [0.25, 1, mixHex(0xfdf8f2, 0xf2e8e0, q.r)], [0.5, 0.92, mixHex(0xffffff, 0xf4ece6, q.r)], [0.76, 0.66, 0xfcf6f0], [1, 0, 0xffffff]] },
    rhino: { len: 0.14, r: 0.0105, cols: [[0, 0xf47a24], [0.5, 0xffffff]] }, oral: { len: 0.2, r: 0.0105, cols: [[0, 0xfaf2ea], [0.4, 0xffffff]] }, corner: { len: 0.055, r: 0.008, hex: 0xf48a3c },
  },
};
