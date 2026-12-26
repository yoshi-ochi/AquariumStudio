/** 両生類の幼生・子と、爬虫類の子（形の作り方は reptile.js）。色と大きさの元は docs/model/juvenile.md */
const axo = (c, gill, o = {}) => ({ plan: 'newt', stage: '幼体', len: 0.04, c, slim: 0.062, headW: 0.105, gill, gillL: 0.15, fin: c[1], finH: 0.07, finTo: 0.24, eye: 0.017, ex: 0.24, legL: 0.085, ...o });
const larva = (len, c, o = {}) => ({ plan: 'newt', stage: '幼生', len, c, gill: 0xc05848, fin: c[2], finH: 0.06, eye: 0.018, legL: 0.085, legR: 0.85, ...o });
const young = (stage, len, o) => ({ plan: 'derive', stage, len, ...o });

export const REPTILES = {
  // ---- 両生類 ----
  oosanshouuo: larva(0.04, [0x26221f, 0x302a26, 0x4a423c], { slim: 0.066, headW: 0.12, trunk: 1.05, gill: 0x6a4038, gillL: 0.07, fin: 0x3a342e, eye: 0.011, ex: 0.2, legL: 0.06, iris: 0x3a342e }),
  akahara: larva(0.02, [0x9a8258, 0xb49a6c, 0xe8dcb8], { z: [[0.1, 0.92, 0.18, 0.3, 0x5a4630]], d: [[12, 0.01, 0x4a3a28]], gill: 0xd07858 }),
  shiriken: larva(0.02, [0x8a7450, 0xa88e64, 0xe4d4ac], { z: [[0.1, 0.94, 0.14, 0.3, 0x4a3a26]], d: [[8, 0.011, 0xd0bc8c]], gill: 0xc86a50, finH: 0.068 }),
  firesalamander: larva(0.03, [0x5e564c, 0x766c5e, 0xc8bca4], { slim: 0.068, d: [[16, 0.012, 0x342e28]], s: [[0.66, 0.6, 0.02, 0xe8d880], [0.36, 0.6, 0.02, 0xe8d880]], gill: 0x9a5848, legL: 0.1, legR: 1 }),
  axolotl: axo([0x6a6238, 0x827848, 0xb8ac80], 0x9a4a48, { d: [[22, 0.009, 0x2e2a1c]], iris: 0xd8b850 }),
  axolotl_albino: axo([0xf4dcd4, 0xf8e4dc, 0xfcf0ea], 0xe85a6a, { iris: 0xf0a0a0, pupil: 0xc83040 }),
  axolotl_gold: axo([0xf0d27a, 0xf4dc94, 0xfaf0cc], 0xf08a80, { d: [[14, 0.008, 0xf8ecb8]], iris: 0xf0b070, pupil: 0xb84838 }),
  axolotl_black: axo([0x2a2c36, 0x343642, 0x4c4e5a], 0x5a3a48, { iris: 0x14141a }),
  horaimori: larva(0.03, [0xe8cfc4, 0xf0dcd2, 0xf6e8e2], { slim: 0.046, headW: 0.072, trunk: 1.5, gill: 0xe05858, gillL: 0.075, eye: 0.012, iris: 0x3a2c30, legL: 0.055, legR: 0.7, toes: 3, d: [[10, 0.007, 0xb89a90]] }),
  nihonamagaeru: { plan: 'tadpole', stage: 'オタマジャクシ', len: 0.033, c: [0x6a6440, 0x8a825a, 0xe8e6dc], fin: 0xb8b08c, th: 0.16, d: [[16, 0.009, 0xd8c070]], finSpot: 0x5a5236, ex: 0.42, eye: 0.034, et: 0.86 },
  akameamagaeru: { plan: 'tadpole', stage: 'オタマジャクシ', len: 0.045, c: [0x8a7c64, 0xa09078, 0xd8d0bc], fin: 0xc8bca0, th: 0.12, iris: 0xf0d040, eye: 0.036, legs: 0x8aa060 },
  dartfrog: { plan: 'tadpole', stage: 'オタマジャクシ', len: 0.025, c: [0x343438, 0x424246, 0x6a6a6e], fin: 0x6a6a72, th: 0.095, fat: 0.14, iris: 0x8a8a90, legs: 0x3a4a7a },
  komorigaeru: { plan: 'froglet', stage: '子ガエル', len: 0.025, c: [0x6a5642, 0x7e6a54, 0xb8a488], flat: 2.2, star: true, legs: 0x6a5642, web: 0x8a7660, eye: 0.018, ex: 0.12, et: 0.86, iris: 0x2a221c, d: [[12, 0.014, 0x4a3a2c]] },
  // ---- トカゲ・ワニ（ここから下は成体の立体モデルから作る。書き方は derive.js。比率は、頭が相対的に大きく吻が短い向きに1〜2割までの推定） ----
  yamori: young('幼体', 0.05, { eyes: [[1, 2, 26, 27], 1.1], head: [0.3, 1.1, 0.03, 0.01], ramp: [0x5a5248, 0x8f8678, 0xd8d0c2], z: [[0.06, 0.1, 0, 0.7, 0x4a4238], [0.17, 0.21, 0, 0.7, 0x4a4238], [0.28, 0.32, 0, 0.7, 0x4a4238]] }),
  leopa: young('幼体', 0.09, { eyes: [[1, 2, 26, 27], 1.1], head: [0.28, 1.1, 0.04, 0.01], tail: [-0.12, 0.92], tiny: 0.08, c: [0xe8c034, 0xeccb52, 0xf0e8d8], z: [[0, 0.05, 0, 1, 0xe8e4de], [0.05, 0.12, 0, 0.85, 0x32242c], [0.12, 0.19, 0, 1, 0xe8e4de], [0.19, 0.26, 0, 0.85, 0x32242c], [0.26, 0.32, 0, 1, 0xe8e4de], [0.4, 0.49, 0, 0.6, 0x3a2830], [0.59, 0.68, 0, 0.6, 0x3a2830], [0.79, 0.83, 0, 0.5, 0x3a2830]] }),
  futoago: young('幼体', 0.1, { head: [0.28, 1.08, 0.1, 0.05], ramp: [0x7a664e, 0xb0a084, 0xe4d8c0] }),
  mizuootokage: young('幼体', 0.3, { head: [0.32, 1.1, 0.05, 0.02], ramp: [0x1e1d1a, 0x3a362c, 0xecc840] }),
  saltwatercroc: young('子ワニ', 0.28, { head: [0.28, 1.1, 0.03, 0.01], snout: [0.36, 0.82], ramp: [0x7a6c40, 0xb8a560, 0xece4c0], z: [0.06, 0.15, 0.24, 0.33, 0.42, 0.52, 0.62, 0.72].map((t) => [t, t + 0.035, 0, 0.7, 0x3a3420]), d: [[14, 0.007, 0x3a3420, 0.4, 0.78, 0.2, 0.6]] }),
  mississippiwani: young('子ワニ', 0.2, { head: [0.28, 1.1, 0.03, 0.01], snout: [0.36, 0.85], ramp: [0x1e1e19, 0x2e2e27, 0xe0d8b8], z: [0.05, 0.12, 0.19, 0.26, 0.33, 0.4, 0.49, 0.58, 0.67].map((t) => [t, t + 0.016, 0, 0.75, 0xdcc44c]) }),
  // ---- ヘビ ----
  seguroumihebi: young('幼体', 0.25, { head: [0.44, 1.12] }),
  seakrait: young('幼体', 0.4, { head: [0.44, 1.12] }),
  ooanaconda: young('幼体', 0.75, { head: [0.4, 1.12], tiny: 0.001 }),
  // ---- カメ（ウミガメのふ化子は、甲羅に対して頭と前ひれが大きい：アカウミガメの計測） ----
  akaumigame: young('子ガメ', 0.046, { sub: 1, cut: [9, -0.6, 0.27, 0.012], head: [0.24, 1.18], out: [[0.05, 0.4, 0.2, 1.12]], ramp: [0x4a3428, 0x6e4e34, 0x8e6c4c] }),
  aoumigame: young('子ガメ', 0.05, { sub: 1, cut: [9, -0.6, 0.27, 0.012], head: [0.24, 1.15], out: [[0.05, 0.4, 0.2, 1.15]], c: [0x26282c, 0x3a3c40, 0xeae6dc], part: { 1: 0x2a2c30, 3: 0x2a2c30, 5: 0x2a2c30, 7: 0x2a2c30, 2: 0xe6e2d8, 4: 0xe6e2d8, 6: 0xe6e2d8, 8: 0xe6e2d8 } }),
  osagame: young('子ガメ', 0.061, { head: [0.3, 1.12], out: [[0.0, 0.45, 0.18, 1.2]] }),
  ishigame: young('子ガメ', 0.035, { head: [0.3, 1.15, 0.12, 0.06], tail: [-0.36, 1.3], ramp: [0x6a4a26, 0xb07c3c, 0xdca654] }),
  kamitsukigame: young('子ガメ', 0.03, { head: [0.26, 1.12, 0.1, 0.05], tail: [-0.26, 1.25], ramp: [0x242120, 0x37322c, 0x5a5444] }),
  kezume: young('子ガメ', 0.044, { head: [0.36, 1.15, 0.15, 0.1], h: 0.92, ramp: [0xa07c4c, 0xdcc08a, 0xf0e0ba] }),
  aldabrazougame: young('子ガメ', 0.07, { head: [0.34, 1.12, 0.3, 0.2], h: 0.95, ramp: [0x262628, 0x3e3e40, 0x5a5a5c] }),
};
