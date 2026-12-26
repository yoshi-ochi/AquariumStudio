/** エビ・カニ・グソクムシ・カブトガニの子（形の作り方は crust.js）。色と大きさの元は docs/model/juvenile.md */
const krill = (len, c, dot, o = {}) => ({ plan: 'shrimp', stage: '稚エビ', len, c, size: 0.052, y: 0, d: [[16, 0.009, dot]], ant: 0.34, antR: 0.005, legs: 4, legR: 0.005, reach: 0.06, swim: c[2], hump: 0.04, eye: 0.026, op: 0.82, ...o });
const lob = (len, c, o = {}) => ({ plan: 'shrimp', stage: '稚エビ', len, c, size: 0.07, legs: 4, hump: 0.015, ant: 0.36, eye: 0.022, ...o });
const baby = (len, c, o = {}) => ({ plan: 'crab', stage: '稚ガニ', len, c, ...o });
const LIMPID = [0xd8ecee, 0xc4e0e4, 0xe4f2f2];

export const CRUSTS = {
  // ---- エビ ----
  iseebi: { ...lob(0.022, LIMPID), stage: 'ガラスエビ（プエルルス）', size: 0.062, flat: 1.35, ant: 0.5, antR: 0.014, antHex: 0xe8dcc8, op: 0.72, legR: 0.0075, eyeHex: 0x3a2c28, d: [[6, 0.007, 0xd89880]], stalk: 0.012 },
  gosikiebi: lob(0.04, [0x2a78c0, 0x4a96d4, 0x2a5a98], { bands: [2, 4, 6], ant: 0.5, antR: 0.016, antHex: 0xf6f6f2, legBand: 0xf0f0ea, d: [[8, 0.012, 0xf4f4f0]], stalk: 0.012, fan: 0x3a8ad0 }),
  semiebi: lob(0.03, [0x9a5a40, 0xb87858, 0xa8684a], { flat: 1.8, size: 0.085, plate: [0.1, 0.13, 0xa8644a], ant: 0, d: [[14, 0.016, 0x6a3a2a], [8, 0.012, 0xd0a080]], reach: 0.1, eyeZ: 0.5, y: 0.09 }),
  uchiwaebi: lob(0.025, [0xb89878, 0xc8aa8a, 0xb89878], { flat: 2.1, size: 0.098, plate: [0.11, 0.2, 0xc4a484], ant: 0, d: [[14, 0.014, 0x7a5a42]], reach: 0.1, eyeZ: 0.5, y: 0.08 }),
  akazaebi: lob(0.025, [0xf0b090, 0xe88c68, 0xf4c4a8], { bands: [2, 4], claw: [0.24, 0.022, 0xf0a888], clawTip: 0xfaf0e8, ant: 0.42, ros: 0.08, eye: 0.026 }),
  americazarigani: lob(0.012, [0x8a8260, 0x6e684a, 0xa09874], { size: 0.08, claw: [0.15, 0.028, 0x8a8260], d: [[12, 0.012, 0x565238]], ant: 0.42, ros: 0.05, eye: 0.026 }),
  americanlobster: lob(0.018, [0x6a6e44, 0x5a5e3a, 0x7e8054], { size: 0.076, claw: [0.19, 0.036, 0x747848], ant: 0.4, ros: 0.05, eye: 0.024 }),
  otohime: lob(0.012, [0xf8f4f0, 0xe88c80, 0xf4ece8], { size: 0.056, bands: [1, 3, 5], claw: [0.15, 0.018, 0xf4e4e0], armHex: 0xe89488, ant: 0.44, antR: 0.006, antHex: 0xffffff, legR: 0.007 }),
  furisodeebi: lob(0.01, [0xf8f2f0, 0xc87aa4, 0xf4ecec], { size: 0.074, d: [[7, 0.03, 0xc884b0]], claw: [0.17, 0.052, 0xecd0e0], clawTip: 0xc87aa4, ant: 0.16, hump: 0.05, eye: 0.024, legBand: 0x8a90c4, stalk: 0.014 }),
  nishikiteppouebi: lob(0.01, [0xf4ecea, 0x9a7484, 0xe8dcdc], { size: 0.07, bands: [0, 2, 4, 6], d: [[10, 0.013, 0x8a6474]], claw: [0.13, 0.026, 0xd8c0c4, 1.35], ant: 0.4, eye: 0.017 }),
  isoginchakuebi: lob(0.009, [0xdcecee, 0xccdfe4, 0xd8e4f0], { size: 0.056, op: 0.68, d: [[5, 0.02, 0xffffff]], ant: 0.42, antR: 0.005, antHex: 0xffffff, hump: 0.075, legR: 0.006, legBand: 0x8a7ac0, claw: [0.09, 0.01, 0xd8dcf0], eye: 0.024 }),
  monhanashako: lob(0.02, [0x8a9a68, 0x74864e, 0xa8b488], { stage: '稚シャコ', size: 0.066, hump: 0, raptor: 0xb0b888, scale: 0xc4cc9c, ant: 0.2, stalk: 0.034, eye: 0.036, eyeHex: 0x4a5a48, legs: 3, fan: 0x9aa878, fanW: 1.2 }),
  sakuraebi: krill(0.015, [0xf4dcdc, 0xf0cccc, 0xf4dcdc], 0xe05858, { ant: 0.5 }),
  shiroebi: krill(0.02, [0xf4e8ec, 0xf0dce4, 0xf6ecf0], 0xe07884, { ros: 0.07 }),
  krill: krill(0.015, [0xe8ece8, 0xe0e4e0, 0xecdcd4], 0xd84a38, { size: 0.05, eye: 0.033, d: [[18, 0.011, 0xe04a38]] }),
  // ---- カニ ----
  zuwai: baby(0.02, [0xd8a474, 0xf0e0cc, 0xdcac80], { w: 0.17, l: 0.17, front: 'tri', spine: [10, 0.03, 0xe0b88c], reach: 0.3, legR: 0.014, claw: [0.12, 0.022], eye: 0.032, ros: 0.03 }),
  benizuwai: baby(0.02, [0xe88060, 0xf4d8cc, 0xea8c6c], { w: 0.17, l: 0.17, front: 'tri', spine: [12, 0.045, 0xf0a080], reach: 0.32, legR: 0.014, claw: [0.12, 0.02], eye: 0.036, ros: 0.03 }),
  kegani: baby(0.015, [0xc89c68, 0xf0e0c4, 0xd0a878], { w: 0.17, l: 0.2, h: 0.1, hair: 0x8a6438, spine: [12, 0.022, 0xb88850], reach: 0.24, legR: 0.018, claw: [0.12, 0.028], d: [[7, 0.02, 0xa87c4c]] }),
  taraba: baby(0.008, [0xa04834, 0xe0b8a0, 0xa85440], { w: 0.17, l: 0.18, front: 'tri', legs: 3, spine: [14, 0.13, 0xb8604a], reach: 0.3, legR: 0.018, claw: [0.12, 0.03], tail: 0.06, ros: 0.08 }),
  takaashi: baby(0.03, [0xe08c54, 0xf4dcc0, 0xe89c68], { w: 0.14, l: 0.18, h: 0.1, front: 'tri', spine: [14, 0.1, 0xe8a878], reach: 0.36, legR: 0.013, claw: [0.14, 0.02], legBand: 0xf4d8bc, crown: [[-0.06, 0.05, 0.09, 0x8aa060], [0.02, -0.06, 0.08, 0xc8b45c], [-0.1, -0.04, 0.07, 0xb87058]], ros: 0.09 }),
  shiomaneki: baby(0.008, [0x8a7c68, 0xd8ccb4, 0x9a8c76], { w: 0.2, l: 0.13, front: 'sq', stalk: 0.09, claw: [0.1, 0.02, 0xb8a888], d: [[8, 0.018, 0x5e5444]], reach: 0.24, eye: 0.022 }),
  kinchakugani: baby(0.008, [0xf0d8cc, 0xf8f0ea, 0xf4dcd0], { w: 0.18, l: 0.15, d: [[8, 0.026, 0xe89868], [6, 0.012, 0x4a3a34]], claw: [0.1, 0.018], pom: 0xf8f4ec, reach: 0.22, legBand: 0xe8a878 }),
  heikegani: baby(0.008, [0x8a6a4c, 0xc8b090, 0x957556], { w: 0.17, l: 0.17, h: 0.07, last: 0.45, legs: 4, claw: [0.09, 0.02], reach: 0.3, d: [[4, 0.034, 0x6e5238]], crown: null }),
  goemonkoshioriebi: baby(0.01, [0xf4f0e8, 0xfaf8f4, 0xf6f2ec], { stage: '幼体', w: 0.12, l: 0.17, h: 0.07, tail: 0.13, claw: [0.24, 0.026], clawIn: 0.15, legs: 3, reach: 0.22, eyeHex: 0xf0e8e0, eye: 0.016, ant: 0.2, ros: 0.05 }),
  yashigani: baby(0.012, [0xf0e4d8, 0xf6efe6, 0xe8b8a4], { stage: '貝殻を背負う幼体', w: 0.085, l: 0.14, h: 0.07, legs: 2, reach: 0.27, legR: 0.02, legBand: 0xb0705a, claw: [0.1, 0.034, 0xe8c8b4], shell: [0xb8a488, 0x8a7458], ant: 0.24, stalk: 0.05, d: [[4, 0.018, 0x9a6a54]], y: 0.13 }),
  okayadokari: baby(0.01, [0xd8c8b4, 0xece4d8, 0xdcccba], { stage: '貝殻を背負う幼体', w: 0.085, l: 0.14, h: 0.07, legs: 2, reach: 0.26, legR: 0.02, claw: [0.1, 0.036, 0xd8c4ac, 0.75], shell: [0xe8dcc4, 0xc0a47c], ant: 0.22, stalk: 0.055, y: 0.13 }),
  // ---- そのほか ----
  ogusoku: { plan: 'isopod', stage: 'マンカ幼体', len: 0.025, c: [0xc4bccc, 0xa89eb4, 0xd8d0d8] },
  daiougusoku: { plan: 'isopod', stage: 'マンカ幼体', len: 0.06, c: [0xd4ccd4, 0xb8aeba, 0xe0dade] },
  kabutogani: { plan: 'horseshoe', stage: '三葉虫型の幼生', len: 0.008, c: [0xe4d8b8, 0xb8a478, 0xd0c098], tail: 0.05 },
};
