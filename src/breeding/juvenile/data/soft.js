/** クラゲ・イカ・タコの幼体（形の作り方は soft.js）。色と大きさの元は docs/model/juvenile.md */
const E = 'エフィラ';
const eph = (len, c, o = {}) => ({ plan: 'jelly', type: 'ephyra', stage: E, len, c, ...o });
const med = (len, c, o = {}) => ({ plan: 'jelly', type: 'medusa', stage: '稚クラゲ', len, c, ...o });
const larva = (len, c, o) => ({ plan: 'ceph', stage: 'ふ化したばかりの子', len, c, ...o });
/** 浮遊するタコの幼生：丸い胴・大きな目・ごく短い8本の腕・色素胞の点 */
const octo = (len, o = {}) => larva(len, [0xf0ddc8, 0xecd6c0, 0xf8ece0], { mantle: [0.42, 0.2, 0.4], head: 0.15, arms: [8, 0.2, 0.034], eye: 0.075, iris: 0x8fa8b0, up: true, curl: 0.55, gut: 0xb06a3a, op: 0.9, d: [[14, 0.016, 0x9a3a22], [5, 0.015, 0x7a2a1a, 1]], ...o });

export const SOFT = {
  // ---- クラゲ ----
  mizukurage: eph(0.003, [0xf2d9c0, 0xf0c8a4, 0xe8b088], { rim: 0xc8703a, gut: 0xf4e4d4, op: 0.8 }),
  akakurage: eph(0.003, [0xe8a08c, 0xdc7c68, 0xd0604e], { rim: 0xa03428, gut: 0xf0c0b0, stalk: 0.17, cut: 0.8 }),
  takokurage: eph(0.004, [0xc89458, 0xb87a3c, 0xa8682c], { gut: 0xd8b080, cut: 0.35, h: 0.13 }),
  seanettle: eph(0.004, [0xe8c890, 0xdcb06a, 0xd09a4e], { rim: 0xa86a28, gut: 0xf4e4c4, stalk: 0.2, cut: 0.7 }),
  bluejelly: eph(0.004, [0xeef0dc, 0xe4e8cc, 0xe8dca0], { gut: 0xf4ecc0, op: 0.72, cut: 0.6 }),
  echizenkurage: eph(0.003, [0xf0e8dc, 0xe4d4c0, 0xdcc4a8], { gut: 0xf8f0e4, op: 0.76, cut: 1, stalk: 0.1 }),
  amakusakurage: eph(0.004, [0xc8684c, 0xb4503a, 0xa03c2a], { gut: 0xe0a088, cut: 1.1, stalk: 0.16 }),
  sakasakurage: eph(0.004, [0xb89a68, 0xa8864e, 0x98743c], { gut: 0xd8c49c, h: 0.07, cut: 0.4, stalk: 0.1 }),
  kitayuureikurage: eph(0.005, [0xf0c898, 0xe0a468, 0xc8784a], { gut: 0xe8b48c, cut: 0.9, stalk: 0.15, rim: 0x8a4a2a }),
  purplestriped: med(0.02, [0xf2c4cc, 0xeaaab8, 0xf8e0e2], { h: 0.36, r: 0.42, wave: 0.12, sides: 16, tents: [8, 0.55, 0x7a1c34], tw: 0.014, arms: [4, 0.42, 0.05, 0xf6d6d8], gut: 0xe898a4, gutR: 0.1 }),
  hanagasakurage: med(0.006, [0xdcecee, 0xc4dcdc, 0xe8b0a0], { h: 0.36, r: 0.42, wave: 0, sides: 12, gut: 0xe89a70, gutR: 0.07, tents: [12, 0.2, 0xd060b0], tw: 0.013, rim: 0xb8e070 }),
  owankurage: med(0.004, [0xdcf2f2, 0xc8ecec, 0xe4f8f8], { h: 0.4, r: 0.4, wave: 0, sides: 12, gut: 0xe8f4ec, gutR: 0.07, tents: [8, 0.5, 0xc4ecec], tw: 0.01, rim: 0xa8f0d8, op: 0.66 }),
  benikurage: med(0.001, [0xe8f2f4, 0xd8eaee, 0xe85a40], { h: 0.5, r: 0.36, wave: 0, sides: 10, gut: 0xd8301c, gutR: 0.16, tents: [8, 0.42, 0xf0dcd4], tw: 0.014, rim: 0xd02c22, op: 0.68 }),
  habukurage: { plan: 'jelly', type: 'box', stage: '稚クラゲ', len: 0.0018, c: [0xdceef4, 0xc8e4ee, 0xe8f4f4], gut: 0xf0f0dc, tents: [4, 0.42, 0xd8e0ee], op: 0.66 },
  katsuonoeboshi: { plan: 'jelly', type: 'float', stage: '幼い群体', len: 0.002, c: [0xc8e4f8, 0x9cc8f0, 0x5a7ae0], crest: 0xe0a8dc, tents: [2, 0.7, 0x3c62d8], op: 0.86 },

  // ---- タコ ----
  madako: octo(0.003),
  mizudako: octo(0.009, { c: [0xf2d4b8, 0xeec8a8, 0xfae8d8], arms: [8, 0.26, 0.036], gut: 0x9a4a28, d: [[18, 0.016, 0xb04a24], [6, 0.015, 0x903818, 1]] }),
  mimicoctopus: octo(0.004, { mantle: [0.4, 0.17, 0.5], arms: [8, 0.27, 0.026], c: [0xeedfcc, 0xe8d6c0, 0xf6ecdf], d: [[10, 0.014, 0x7a4a30], [4, 0.013, 0x7a4a30, 1]] }),
  mejirodako: octo(0.004, { mantle: [0.42, 0.23, 0.35], eye: 0.09, c: [0xecd2b6, 0xe6c8aa, 0xf6e8d8], d: [[20, 0.013, 0x6e3222], [5, 0.014, 0x6e3222, 1]] }),
  aoigai: octo(0.0012, { mantle: [0.44, 0.22, 0.2], arms: [8, 0.14, 0.032], eye: 0.09, iris: 0xa8c0d0, c: [0xf0dcdc, 0xeed0d0, 0xfaf0f0], gut: 0xd89070, d: [[12, 0.02, 0xc85a4a], [5, 0.018, 0xc85a4a, 1]] }),
  murasakidako: octo(0.002, { mantle: [0.4, 0.26, 0.15], arms: [8, 0.18, 0.03], eye: 0.09, iris: 0xe8a860, c: [0xe8d4dc, 0xe4c8d2, 0xf4eaee], gut: 0xc07868, d: [[9, 0.022, 0xd8863a], [9, 0.016, 0x7a3a52], [5, 0.016, 0x7a3a52, 1]] }),
  mendako: { plan: 'dumbo', stage: 'ふ化した子', len: 0.01, c: [0xf0a894, 0xf4bcaa, 0xf8d8cc], fin: 0xf4b8a6 },
  vampire: larva(0.02, [0xd8b4b0, 0xd0a4a2, 0xe6ccc8], { mantle: [0.44, 0.19, 0.3], head: 0.15, arms: [8, 0.24, 0.026], eye: 0.08, iris: 0x7aa0d8, web: 0xc89a98, webK: 2, curl: 0.9, fins: [['side', 0.17, 0.3, 0.2], ['side', 0.2, 0.72, 0.26]], fin: 0xe4c4c0, op: 0.86, gut: 0x8a4a44 }),

  // ---- イカ ----
  surume: larva(0.0015, [0xf0e2d6, 0xecdacc, 0xf8f0e8], { stage: 'リンコトウチオン幼生', mantle: [0.52, 0.17, 0.25], head: 0.11, arms: [6, 0.09, 0.022], snout: 0.24, eye: 0.062, iris: 0x90a8b4, fins: [['side', 0.075, 0.9, 0.16]], op: 0.88, d: [[13, 0.018, 0xa83e28], [3, 0.015, 0x8a2e1e, 1]], gut: 0xc89068 }),
  hotaruika: larva(0.0015, [0xe8d4d0, 0xe4ccc8, 0xf4e8e4], { mantle: [0.46, 0.19, 0.25], head: 0.14, arms: [8, 0.14, 0.024], tent: 0.2, eye: 0.08, iris: 0x6a9ac8, fins: [['side', 0.09, 0.86, 0.2]], op: 0.9, d: [[12, 0.017, 0x9a3434], [4, 0.015, 0x9a3434, 1]], gut: 0x9a5a48 }),
  daiou: larva(0.008, [0xeee4dc, 0xeadcd4, 0xf6f0ea], { stage: '稚イカ（推定）', mantle: [0.5, 0.15, 0.3], head: 0.12, arms: [8, 0.17, 0.02], tent: 0.24, eye: 0.075, iris: 0x7088a0, fins: [['side', 0.08, 0.86, 0.2]], op: 0.84, d: [[8, 0.016, 0xb85a44]], gut: 0xd09880 }),
  daiouhouzukiika: larva(0.02, [0xe8f0f0, 0xe0e8ea, 0xf4f8f8], { stage: '稚イカ（推定）', mantle: [0.54, 0.21, 0.3], head: 0.1, arms: [8, 0.12, 0.018], tent: 0.24, eye: 0.075, iris: 0xe8c878, fins: [['end', 0.09, 0.9, 0.16]], op: 0.7, gut: 0xd87848, d: [[10, 0.013, 0xc07050]] }),
  mizuhikiika: larva(0.02, [0xe8c0ac, 0xe4b49e, 0xf2d8ca], { stage: '稚イカ（推定）', mantle: [0.36, 0.11, 0.3], head: 0.1, arms: [10, 0.36, 0.013], curl: 0.8, eye: 0.055, fins: [['side', 0.27, 0.6, 0.72]], fin: 0xf0d8cc, op: 0.92 }),
  kouika: larva(0.01, [0xb08a64, 0xa88058, 0xe8d8c4], { mantle: [0.52, 0.22, 0.25], flat: 0.62, head: 0.16, arms: [8, 0.17, 0.034], eye: 0.07, iris: 0xd8c890, pk: 0.5, fins: [['rim', 0.05]], fin: 0xe4d6c4, curl: 0.2, d: [[18, 0.024, 0x7a5236], [10, 0.02, 0xe0c8a4]] }),
  hanaika: larva(0.01, [0x6a2c22, 0x8a3a2a, 0xe8a8b0], { mantle: [0.46, 0.26, 0.2], flat: 0.72, head: 0.18, arms: [8, 0.2, 0.05], eye: 0.07, iris: 0xe8d070, fins: [['rim', 0.055]], fin: 0xf0d040, arm: 0xd8506a, armBand: 0x7a2032, curl: 0.3, papilla: 0xf0c030, d: [[10, 0.045, 0xf0c838], [8, 0.034, 0xf4ece0]] }),
  mimiika: larva(0.005, [0xd8b490, 0xd0a880, 0xf0e0cc], { mantle: [0.36, 0.25, 0.1], head: 0.19, arms: [8, 0.16, 0.034], eye: 0.09, iris: 0xc8d8c0, fins: [['side', 0.14, 0.5, 0.42]], fin: 0xf2e6d8, d: [[24, 0.02, 0x5a3428], [8, 0.02, 0xd89a30], [5, 0.018, 0x5a3428, 1]] }),
  oumugai: { plan: 'nautilus', stage: 'ふ化したばかりの子', len: 0.025, c: [0xf4ead8, 0x9a5a38, 0xf0dcc4] },
};
