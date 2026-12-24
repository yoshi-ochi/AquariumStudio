/**
 * 30品種の色と型。色は品種の解説文から決めた（写真からは採っていない）。
 * base 背→腹の色、head [色, 強さ, 終わり]、kois なめらかな斑、blobs 片側だけの斑 [位置, 高さ, 半径, 色, 側, 番号]、
 * rim ブラックリム（うろこの縁）、lames うろこ1枚ごとのラメ、lit 体外光（w は背の幅）、cheek 透ける鰓、silver 鰓ぶたの銀、
 * finlight ヒレ光 [幅, 色]、finedge ひれの縁取り、fin・shape は spec.js の型
 */
const LAME_B = [0x7fc4ff, 0x4f9cf0, 0xa8dcff, 0x3f7fe0, 0x8fe0f0]; // 青ラメ
const LAME_M = [0x8ccfff, 0xf0d27a, 0xf0a48c, 0x9fe0b8, 0xc7b4f0, 0xe6eef2]; // 多色ラメ
const LAME_G = [0xf6e2a0, 0xf0c878, 0xfff0c8, 0xd8e8e0]; // 金・白のラメ
const [SHU, SUMI, SHIRO] = [0xd8501c, 0x23211f, 0xe2ded6];
const lame = (pal, dens, u1 = 0.62, k = 0.85, t0 = 0.1) => ({ pal, dens, u1, k, t0 });
const lit = (hex, w, t0, t1, k) => ({ hex, w, t0, t1, k });
const koi = (hex, seed, thr, soft, more) => ({ hex, seed, thr, soft, ...more });
/** ひれの色：背・尻・尾・胸・腹（省いたものは背びれと同じ） */
const fins = (d, { a = d, t = d, p = d, v = a } = {}) => ({ d, a, t, p, v });
const white = [[0, SHIRO], [1, 0xe2e0da]];
const black = { silver: 0, dark: true, gloss: 0.12, edge: 0.3 };

export const LOOKS = {
  mdYokihi: { base: [[0, 0xd8561c], [0.35, 0xe06420], [0.7, 0xe88040], [1, 0xecb084]], fins: fins(0xe87c3c, { t: 0xe26a28, p: 0xeca068 }), iris: 0xd8b070 },
  mdMiyukiTekkamen: { base: [[0, 0x46606e], [0.3, 0x6f8c98], [0.65, 0xb8c8c8], [1, 0xdcdcd4]], fins: fins(0xb8ccd0, { p: 0xccd8d8 }), iris: 0xd0dcdc, lit: lit(0xbce6f2, 0.5, 0, 0.9, 0.72) },
  mdTotenko: { shape: 'hikari', base: [[0, 0xe07030], [0.3, 0xd8521a], [0.7, 0xe06a28], [1, 0xe89458]], fins: fins(0xe67834, { t: 0xdc5c1c, p: 0xeca068 }), iris: 0xd8b070, lit: lit(0xe8b070, 0.2, 0.2, 0.62, 0.35) },
  mdMorpho: { fin: 'morpho', base: [[0, 0x44627c], [0.3, 0x6a8aa0], [0.65, 0xb0c4cc], [1, 0xdcdcd6]], fins: fins(0x9cc0d4, { p: 0xb8d4e0 }), iris: 0xd0dcdc, lit: lit(0xb0def2, 0.42, 0.03, 0.9, 0.7), finlight: [0.2, 0xd8f0f6] },
  mdOrochi: { ...black, base: [[0, 0x1c1c20], [0.5, 0x232327], [1, 0x2e2d30]], fins: fins(0x26262a, { p: 0x323236 }), iris: 0x111114, lip: 0x2a2a2e },
  mdOrangeLameDaruma: { shape: 'daruma', base: [[0, 0xdc6a20], [0.4, 0xe67c2c], [0.75, 0xeca060], [1, 0xf0c8a0]], fins: fins(0xe88c44, { p: 0xeca86c }), iris: 0xd8b070, lames: [lame(LAME_G, 0.34, 0.5, 0.8)] },
  mdSapphire: { nodorsal: true, base: [[0, 0x1a1e2a], [0.45, 0x262c3a], [0.8, 0x4a525e], [1, 0x808890]], fins: fins(0x5a6470, { p: 0x808a94 }), iris: 0x8896a0, lip: 0x343a48, silver: 0.16, lames: [lame(LAME_B, 0.56, 0.62)] },
  mdMariageLong: { fin: 'longfusa', base: [[0, 0x6c8c9e], [0.35, 0x9ab4be], [0.7, 0xccd6d6], [1, 0xe0e0da]], fins: fins(0xb4ccd8, { p: 0xccdce0 }), iris: 0xd0dce0, lit: lit(0xc4eaf4, 0.46, 0.03, 0.88, 0.62), finlight: [0.26, 0xeef4f4] },
  mdRyushoHoshi: { shape: 'hikari', fin: 'hirenaga', base: [[0, 0xd04c1c], [0.4, 0xd8602a], [0.75, 0xdc7c48], [1, 0xe4ac88]], rim: 0.8, fins: fins(0xd85a28, { t: 0xd04c1e, p: 0xe08850 }), iris: 0xc88a58, cheek: [0xc83c28, 0.6], finedge: [0.12, 0x2a1612] },
  mdReiwaKuroLame: { base: [[0, 0x20222c], [0.45, 0x303440], [0.8, 0x565a62], [1, 0x8c8c90]], fins: fins(0xd0602c, { t: 0xd8642a, a: 0xc8582c, p: 0xd88858 }), iris: 0x8e9aa2, lip: 0x3a3e4a, silver: 0.16, tailTint: 0xc85a2c, lames: [lame(LAME_B, 0.46, 0.6)] },

  mdShukogiku: { fin: 'longfin', base: white, kois: [koi(SHU, 3, -0.12, 0.05, { u1: 0.78 }), koi(SUMI, 8, 0.42, 0.04, { u1: 0.66, t0: 0.2 })], blobs: [[0.36, 0.34, 0.034, SHU, 1, 2], [0.6, 0.4, 0.026, SUMI, -1, 5]], head: [SHU, 0.85, 0.15], fins: fins(0xe0d4c8, { t: 0xe0b49c, p: 0xe0d8d0 }), iris: 0xd0cabc, lit: lit(0xb8e0ec, 0.44, 0.2, 0.88, 0.6), finlight: [0.16, 0xc4e0e8] },
  mdGoshikiR: { base: [[0, 0x3a201a], [0.4, 0x50281c], [0.75, 0x6a3622], [1, 0x8a5a40]], rim: 0.92, rimhex: 0x100e0e, silver: 0.1, kois: [koi(0xc04a1e, 5, 0.35, 0.12, { u1: 0.7, t0: 0.25 })], head: [0xd84a18, 0.95, 0.2], fins: fins(0xd4501e, { t: 0xd84e1c, p: 0xdc7030 }), iris: 0xa87048, cheek: [0xc83c1c, 0.5], finedge: [0.09, 0x1c1210] },
  mdSakaide: { base: white, kois: [koi(SHU, 11, -0.05, 0.05, { u1: 0.8 }), koi(SUMI, 4, 0.28, 0.04, { u1: 0.74, t0: 0.18 })], blobs: [[0.44, 0.38, 0.03, SUMI, 1, 1], [0.66, 0.36, 0.024, SHU, -1, 4], [0.3, 0.42, 0.024, SHU, -1, 3]], head: [SHU, 0.8, 0.17], fins: fins(0xe0d6cc, { t: 0xe0c0ac }), iris: 0xd0cabc, lames: [lame(LAME_M, 0.3, 0.52, 0.8, 0.16)] },
  mdRedcliff: { fin: 'kiss', base: [[0, 0xd85426], [0.45, 0xdc6838], [0.75, 0xe0a688], [1, 0xe2d8d0]], kois: [koi(SHIRO, 6, 0.22, 0.06, { u0: 0.3, t0: 0.28 })], fins: fins(0xdc7a4c, { t: 0xdc7040, a: 0xe0946c, p: 0xe0a888 }), iris: 0xd4b890, lit: lit(0xb4dcec, 0.48, 0.14, 0.86, 0.6), finlight: [0.22, 0xe2ecec] },
  mdUlysses: { base: [[0, 0x24262e], [0.45, 0x34363c], [0.8, 0x7c7468], [1, 0xc0b4a4]], kois: [koi(0xc8903c, 7, 0.3, 0.08, { u0: 0.18, u1: 0.66, t0: 0.2 })], head: [0xd8a49c, 0.92, 0.19], fins: fins(0xb0a48c, { p: 0xd0c0ac }), iris: 0xb8b4ac, cheek: [0xd08078, 0.5], lames: [lame(LAME_B, 0.5, 0.56, 0.88, 0.17)] },
  mdSaboten: { base: [[0, 0x1e4636], [0.4, 0x2e5c46], [0.75, 0x5c7e66], [1, 0x9cae98]], fins: fins(0x6c9480, { p: 0x94b0a0 }), iris: 0xa4b8a4, lip: 0x3c6450, silver: 0.2, lit: lit(0x5cb48c, 0.38, 0.02, 0.9, 0.55), lames: [lame([0x6cc49c, 0x4ca884, 0x9cdcb8, 0x88c8d0], 0.5, 0.58, 0.8, 0.05)] },
  mdNeptune: { base: [[0, 0x24427c], [0.4, 0x34568c], [0.75, 0x6484a4], [1, 0xa0b4c0]], head: [0x2454b8, 0.85, 0.26], fins: fins(0x7c98b0, { p: 0xa0b4c0 }), iris: 0xa0b8c8, lip: 0x2c5cb4, silver: 0.2, gloss: 0.34, lames: [lame(LAME_B, 0.66, 0.78, 0.85, 0.01)] },
  mdBobu: { shape: 'semi', base: [[0, 0x1c2430], [0.45, 0x2a3644], [0.8, 0x4a5a68], [1, 0x7c8890]], fins: fins(0x4c5c6c, { p: 0x74848e }), iris: 0x8898a0, lip: 0x36424e, silver: 0.14, edge: 0.24, lit: lit(0x86c8e0, 0.46, 0.02, 0.9, 0.66) },
  mdYozakura: { base: [[0, 0x262a3a], [0.45, 0x383c4a], [0.8, 0x74747c], [1, 0xb4acac]], head: [0xdca4a4, 0.92, 0.2], fins: fins(0x9c98a0, { p: 0xc4b8b8 }), iris: 0xb8b4b4, cheek: [0xd08488, 0.55], lames: [lame(LAME_M, 0.42, 0.58, 0.88, 0.18)] },
  mdMebina: { base: [[0, 0x4a2418], [0.4, 0x64301c], [0.75, 0x8c5034], [1, 0xb48c70]], rim: 0.86, silver: 0.1, kois: [koi(0xc85c24, 9, 0.3, 0.12, { u1: 0.75, t0: 0.22 })], head: [0xdc6c24, 0.92, 0.21], fins: fins(0xa06040, { t: 0xa85c38, p: 0xc48c64 }), iris: 0xb08c64 },

  mdKirameki: { base: [[0, 0x402420], [0.4, 0x5c3020], [0.75, 0x885034], [1, 0xb48c70]], rim: 0.82, silver: 0.1, kois: [koi(0xc85c24, 2, 0.28, 0.12, { u1: 0.75, t0: 0.22 })], head: [0xdc6820, 0.88, 0.19], fins: fins(0xa06844, { t: 0xa8603c, p: 0xc4906c }), iris: 0xb08c64, lit: lit(0x8cd0ec, 0.4, 0.1, 0.9, 0.66) },
  mdOuka: { base: white, kois: [koi(SHU, 6, -0.1, 0.05, { u1: 0.72 })], blobs: [[0.52, 0.42, 0.03, SHU, 1, 2], [0.7, 0.38, 0.024, SHU, -1, 6]], head: [SHU, 0.88, 0.18], fins: fins(0xe0dcd6, { t: 0xe0ccbe }), iris: 0xd0cabc, lames: [lame([...LAME_B, 0xd8ecf4], 0.66, 0.34)] },
  mdUnshuSanshoku: { base: [[0, 0xe2e0da], [1, 0xe2e2de]], kois: [koi(0xdc4c14, 1, 0.02, 0.035, { u1: 0.86 }), koi(0x1a1918, 10, 0.32, 0.03, { u1: 0.8, t0: 0.15 })], blobs: [[0.4, 0.4, 0.032, 0xdc4c14, 1, 3], [0.58, 0.36, 0.026, 0x1a1918, -1, 1], [0.72, 0.44, 0.022, 0x1a1918, 1, 5]], head: [0xdc4c14, 0.9, 0.13], fins: fins(0xe0dcd4, { t: 0xdca488 }), iris: 0xd0ccc4 },
  mdBlackDiamond: { ...black, base: [[0, 0x17171a], [0.5, 0x1f1f23], [1, 0x2c2c30]], fins: fins(0x26262a, { p: 0x34343a }), iris: 0x121215, lip: 0x2a2a2e, lames: [lame([0xc8dcec, 0x94c0e8, 0xe4e8ec, 0xb0b8dc], 0.36, 0.6, 0.88, 0.06)] },
  mdBeniazami: { base: [[0, 0xb04018], [0.4, 0xc4501e], [0.75, 0xd07440], [1, 0xdca888]], rim: 0.92, rimhex: 0x1a1210, silver: 0.14, head: [0xe04c14, 0.95, 0.2], fins: fins(0xd06434, { t: 0xcc5828, p: 0xdc8c58 }), iris: 0xb87c50, finedge: [0.08, 0x2c1a14] },
  mdMidnightFrill: { ...black, fin: 'frill', base: [[0, 0x17171b], [0.5, 0x202025], [1, 0x303036]], fins: fins(0x2a2d36, { p: 0x424854 }), iris: 0x18181c, lip: 0x2a2a30, finlight: [0.28, 0x9cc4d8], web: 0.62 },
  mdRyunohitomi: { fin: 'hirenaga', base: [[0, 0xdcc8c0], [0.4, 0xe2d2ca], [1, 0xe2dcd6]], fins: fins(0xdcdcda, { p: 0xe0dcd8 }), iris: 0xdca8a0, pupil: 0xb01c24, cheek: [0xd8948c, 0.5], lit: lit(0xb4dcf0, 0.52, 0.03, 0.9, 0.7), finlight: [0.12, 0xc0dcea] },
  // 龍鱗：フレーミングラメ（虹色素胞がうろこの縁を縁取る）の全身カガミ鱗
  mdRyurin: { fin: 'longfin', base: [[0, 0x9a6c22], [0.35, 0xa87828], [0.7, 0xc49844], [1, 0xe0cca0]], fins: fins(0xc89448, { p: 0xd8b070 }), iris: 0xd8c07c, frame: true, gloss: 0.3, lames: [lame([0xffecb0, 0xf4d880, 0xfff6dc, 0xf4d8a8], 1.4, 0.95, 0.95, 0.14)] },
  mdKinkaku: { fin: 'hirenaga', base: [[0, 0xc88c24], [0.4, 0xd8a034], [0.75, 0xdeb868], [1, 0xe2d0a8]], kois: [koi(0x1e1a16, 12, 0.24, 0.05, { u1: 0.62, t0: 0.12 })], blobs: [[0.34, 0.44, 0.024, 0x1e1a16, 1, 2], [0.62, 0.42, 0.026, 0x1e1a16, -1, 4]], fins: fins(0xd4a858, { p: 0xdcc084 }), iris: 0x4a90d0, eyeTop: 0xa8d8f8 },
  mdKuroyume: { ...black, base: [[0, 0x1a1a1e], [0.45, 0x26262a], [0.8, 0x3a3634], [1, 0x5a5048]], fins: fins(0xd4a83c, { t: 0xd8ac38, a: 0xcca03c, p: 0xdcc070 }), iris: 0x121216, lip: 0x2c2c30, cheek: [0x7c2c28, 0.55], tailTint: 0xb88c34 },
};
