/** 両生類の幼生・子と、爬虫類の子（形の作り方は reptile.js）。色と大きさの元は docs/model/juvenile.md */
const axo = (c, gill, o = {}) => ({ plan: 'newt', stage: '幼体', len: 0.04, c, slim: 0.062, headW: 0.105, gill, gillL: 0.15, fin: c[1], finH: 0.07, finTo: 0.24, eye: 0.017, ex: 0.24, legL: 0.085, ...o });
const larva = (len, c, o = {}) => ({ plan: 'newt', stage: '幼生', len, c, gill: 0xc05848, fin: c[2], finH: 0.06, eye: 0.018, legL: 0.085, legR: 0.85, ...o });
const seaTurtle = (len, c, o = {}) => ({ plan: 'turtle', stage: '子ガメ', len, limb: 'flipper', shell: [0.27, 0.22, 0.1], head: 0.088, neck: 0.75, c, flip: 1, tail: 0.03, ...o });
const pond = (len, c, o = {}) => ({ plan: 'turtle', stage: '子ガメ', len, shell: [0.27, 0.25, 0.13], stand: 0.1, head: 0.085, c, ...o });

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
  // ---- トカゲ・ワニ ----
  yamori: { plan: 'lizard', stage: '幼体', len: 0.05, c: [0x8a8072, 0x9c9284, 0xdcd6ca], tail: 0.42, tr: 0.5, f: 0.05, head: [0.19, 0.078, 0.048], legL: 0.12, pad: 0xc8beae, z: [[0.06, 0.12, 0, 0.7, 0x4a4238], [0.19, 0.25, 0, 0.7, 0x4a4238], [0.32, 0.37, 0, 0.7, 0x4a4238], [0.46, 0.5, 0, 0.5, 0x5a5044], [0.6, 0.64, 0, 0.5, 0x5a5044], [0.74, 0.77, 0, 0.5, 0x5a5044]], eye: 0.028, iris: 0xc8b890 },
  leopa: { plan: 'lizard', stage: '幼体', len: 0.09, c: [0xf0c838, 0xf4d458, 0xfaf4e4], tail: 0.38, tr: 0.95, f: 0.056, head: [0.21, 0.08, 0.058], legL: 0.12, legs: 0xf0dca0, z: [[0, 0.06, 0, 1, 0xf4f0ea], [0.06, 0.13, 0, 0.8, 0x32242c], [0.13, 0.2, 0, 1, 0xf4f0ea], [0.2, 0.28, 0, 0.8, 0x32242c], [0.28, 0.34, 0, 1, 0xf4f0ea], [0.42, 0.52, 0, 0.62, 0x3a2830], [0.62, 0.72, 0, 0.62, 0x3a2830], [0.84, 0.93, 0, 0.42, 0x3a2830]], eye: 0.027, iris: 0xc8b088 },
  futoago: { plan: 'lizard', stage: '幼体', len: 0.1, c: [0xa08c70, 0xb4a084, 0xe8dcc4], tail: 0.5, tr: 0.55, f: 0.06, head: [0.17, 0.088, 0.058], legL: 0.13, z: [[0.52, 0.56, 0, 0.4, 0x6a5640], [0.63, 0.67, 0, 0.4, 0x6a5640], [0.74, 0.78, 0, 0.4, 0x6a5640], [0.1, 0.16, 0, 0.6, 0x7a664e], [0.24, 0.3, 0, 0.6, 0x7a664e], [0.38, 0.43, 0, 0.6, 0x7a664e]], s: [[0.6, 0.2, 0.012, 0xecdcb8], [0.7, 0.2, 0.012, 0xecdcb8], [0.79, 0.2, 0.01, 0xecdcb8]], beard: 0xc8b494, eye: 0.022, iris: 0xd89848 },
  mizuootokage: { plan: 'lizard', stage: '幼体', len: 0.3, c: [0x26241f, 0x302c26, 0xd8c890], tail: 0.56, tr: 0.6, f: 0.042, head: [0.15, 0.044, 0.038], neck: 0.03, legL: 0.11, z: [[0.05, 0.085, 0, 1, 0xecc840], [0.14, 0.175, 0, 1, 0xecc840], [0.23, 0.265, 0, 1, 0xecc840], [0.32, 0.355, 0, 1, 0xecc840], [0.41, 0.445, 0, 1, 0xecc840], [0.955, 0.97, 0, 0.7, 0xe8d8a0]], d: [], s: [0.56, 0.62, 0.68, 0.74].flatMap((t) => [[t, 0.12, 0.009, 0xf0d050], [t, 0.34, 0.01, 0xf0d050], [t, 0.56, 0.009, 0xf0d050]]), eye: 0.015, iris: 0x8a5a30 },
  saltwatercroc: { plan: 'lizard', stage: '子ワニ', len: 0.28, c: [0xc8b468, 0xd8c680, 0xf4ecc8], croc: 0xa89858, tail: 0.47, tr: 0.7, f: 0.056, head: [0.21, 0.068, 0.056], legL: 0.11, z: [[0.08, 0.12, 0, 0.75, 0x3a3420], [0.2, 0.24, 0, 0.75, 0x3a3420], [0.32, 0.36, 0, 0.75, 0x3a3420], [0.44, 0.48, 0, 0.7, 0x3a3420], [0.58, 0.62, 0, 0.7, 0x3a3420]], d: [[14, 0.009, 0x3a3420, 0.3, 0.8, 0.1, 0.6]], eye: 0.021, iris: 0xd8c050 },
  mississippiwani: { plan: 'lizard', stage: '子ワニ', len: 0.2, c: [0x26261f, 0x32322a, 0xeee6c4], croc: 0x1e1e1a, tail: 0.47, tr: 0.7, f: 0.054, head: [0.2, 0.076, 0.054], legL: 0.105, z: [[0.09, 0.115, 0, 0.8, 0xe4cc50], [0.18, 0.205, 0, 0.8, 0xe4cc50], [0.27, 0.295, 0, 0.8, 0xe4cc50], [0.36, 0.385, 0, 0.8, 0xe4cc50], [0.46, 0.485, 0, 0.72, 0xe4cc50], [0.57, 0.595, 0, 0.72, 0xe4cc50], [0.68, 0.7, 0, 0.72, 0xe4cc50]], eye: 0.021, iris: 0xc8b048 },
  // ---- ヘビ ----
  seguroumihebi: { plan: 'snake', stage: '幼体', len: 0.25, c: [0x1e1e22, 0xe8cc48, 0xeed868], paddle: [0xeed868, 0x26262a], f: 0.022, headW: 1.15 },
  seakrait: { plan: 'snake', stage: '幼体', len: 0.4, c: [0x7aa4c4, 0x90b4d0, 0xe8e4d0], bands: [22, 0x1e222c, 0.45], paddle: [0x7aa4c4, 0x1e222c], seg: 44, f: 0.02, snout: 0xd8d8c0, headW: 1.1 },
  ooanaconda: { plan: 'snake', stage: '幼体', len: 0.75, c: [0x5a6238, 0x6e7444, 0xd8c880], d: [[18, 0.014, 0x23231a, 0.12], [16, 0.01, 0x23231a, 0.5], [16, 0.005, 0xe0c040, 0.5]], f: 0.022, headW: 1.4, head: 0x6e6a40, waves: 1.6, mode: 0 },
  // ---- カメ ----
  akaumigame: seaTurtle(0.046, [0x6e4e34, 0x7e5c40, 0xc8b08c], { keel: 0x8c6a4c, keels: 3, keelH: 0.024, skin: 0x5e4634, head: 0.1, seam: 0x5a4030, edge: 0x8a6c50 }),
  aoumigame: seaTurtle(0.05, [0x26282c, 0x32363a, 0xf4f2ea], { skin: 0x2a2c30, edge: 0xf0ede4, flipEdge: 0xf0ede4, plastron: 0xf4f2ea, beak: 0x3a3c40, seam: 0x1e2024, flip: 1.1 }),
  osagame: { ...seaTurtle(0.061, [0x202226, 0x202226, 0x3a3c40]), shell: [0.27, 0.2, 0.095], taper: 0.3, lines: [0xf0ede6, [-0.66, -0.33, 0, 0.33, 0.66]], pyramid: 0, edge: 0xe8e6de, flipEdge: 0xf0ede6, flip: 1.5, skin: 0x26282c, plastronSpot: 0xd8d4cc, head: 0.082 },
  ishigame: pond(0.035, [0xb07c3c, 0xc08c48, 0x2a2622], { keel: 0xd8a050, keelH: 0.02, edge: 0xe09a40, edge2: 0x3a302a, saw: 0.05, tail: 0.17, skin: 0x5a4a38, cheek: 0xe0b060, seam: 0x8a5c2c, iris: 0x2a221c }),
  kamitsukigame: pond(0.03, [0x2e2a26, 0x3a342e, 0x3a342e], { shell: [0.24, 0.225, 0.12], keel: 0x4a423a, keels: 3, keelH: 0.05, saw: 0.09, tail: 0.3, tailSaw: 0x4a423a, skin: 0x322c28, head: 0.115, beak: 0x4a4238, edge: 0x4a4238, plastronSpot: 0xd8d0c0, iris: 0xc8a860, eye: 0.26 }),
  kezume: pond(0.044, [0xdcc08a, 0xe8d2a2, 0xe8d8b0], { shell: [0.33, 0.29, 0.2], column: true, legR: 0.055, seam: 0xb8945c, edge: 0xc8a46c, saw: 0.035, skin: 0xdcc494, claw: 0xf0e4c8, ribs: 0xf0deb4, tail: 0.03, pyramid: 0.02, stand: 0.12, head: 0.09, iris: 0x2a221c }),
  aldabrazougame: pond(0.07, [0x3a3a3c, 0x4a4a4c, 0x4a4a4c], { shell: [0.33, 0.28, 0.23], column: true, legR: 0.06, seam: 0x2a2a2c, skin: 0x4c4a48, claw: 0x2e2c2a, ribs: 0x505052, tail: 0.03, pyramid: 0.025, stand: 0.14, head: 0.088, neck: 1.1, iris: 0x1e1a18 }),
};
