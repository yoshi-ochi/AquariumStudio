/** 鳥のひな（ペンギンは penguins.js、形の作り方は chick.js）。色と大きさの元は docs/model/juvenile.md */

// ---- 早成性：綿羽で歩く ----
const duck = (len, c, hc, o = {}) => ({ plan: 'chick', stage: 'ひな', len, body: [0.36, 0.23, 0.22], pitch: 0.12, belly: 1.1, c, hc, neck: [0.33, 0.3, 0.105], head: 0.155, bill: ['duck', 0.15, 0.06, 0x4a4238, 0x8a6a58], eye: 0.034, legs: [0.13, 0.024, 0x6a5a40], foot: 'web', toe: 0.13, wing: 0.62, tail: [0.12, c[0]], fluff: [16, 0.06], ...o });
const wader = (len, c, o = {}) => ({ plan: 'chick', stage: 'ひな', len, body: [0.27, 0.205, 0.19], pitch: 0.2, belly: 1.06, c, neck: [0.23, 0.27, 0.09], head: 0.14, bill: ['long', 0.17, 0.022, 0x2a2624], eye: 0.036, legs: [0.3, 0.018, 0x8a7a68], foot: 'toe', toe: 0.12, wing: 0.55, fluff: [14, 0.05], ...o });
const crane = (len, c, o = {}) => ({ plan: 'chick', stage: 'ひな', len, body: [0.27, 0.185, 0.165], pitch: 0.24, c, neck: [0.24, 0.36, 0.062], head: 0.108, bill: ['long', 0.15, 0.03, 0xd8a088], eye: 0.026, legs: [0.4, 0.026, 0xc09080], foot: 'toe', toe: 0.14, wing: 0.7, fluff: [16, 0.055], ...o });
const gull = (len, c, o = {}) => ({ plan: 'chick', stage: 'ひな', len, body: [0.3, 0.22, 0.21], pitch: 0.24, c, neck: [0.25, 0.26, 0.105], head: 0.155, bill: ['cone', 0.15, 0.038, 0x3a3230, 0xd8b8a0], eye: 0.036, legs: [0.17, 0.024, 0xc09a90], foot: 'web', toe: 0.12, wing: 0.7, fluff: [18, 0.065], ...o });
// ---- 半晩成性：綿羽の玉 ----
const puff = (len, c, o = {}) => ({ plan: 'chick', stage: 'ひな', len, body: [0.3, 0.27, 0.27], pitch: 0.6, c, neck: [0.17, 0.33, 0.14], head: 0.17, bill: ['cone', 0.12, 0.04, 0x2a2624], eye: 0.034, legs: [0.07, 0.03, 0x5a5250], foot: 'web', toe: 0.12, wing: 0.7, fluff: [34, 0.1], ...o });
const raptor = (len, c, o = {}) => ({ plan: 'chick', stage: 'ひな', len, body: [0.29, 0.24, 0.24], pitch: 0.75, c, neck: [0.14, 0.38, 0.13], head: 0.175, bill: ['hook', 0.13, 0.05, 0xd8b850, 0x2a2624], billTip: 1, eye: 0.042, ev: 0.36, legs: [0.1, 0.034, 0xe0b850], foot: 'toe', toe: 0.13, wing: 0.8, fluff: [28, 0.085], ...o });
const heron = (len, c, o = {}) => ({ plan: 'chick', stage: 'ひな', len, body: [0.27, 0.19, 0.17], pitch: 0.55, c, neck: [0.17, 0.44, 0.055], ess: 0.05, head: 0.115, bill: ['long', 0.2, 0.034, 0xd8c070, 0x8a7a50], eye: 0.028, iris: 0xe0d090, legs: [0.22, 0.026, 0x8a9a70], foot: 'toe', toe: 0.15, wing: 0.7, tuft: [40, 0.1, c[0], 0.012], ...o });
// ---- 晩成性：裸で口を開けてねだる ----
const SKIN = [0xe09a88, 0xe8a694, 0xeab4a0];
const nest = (len, down, mouth, o = {}) => ({ plan: 'chick', stage: 'ひな', len, body: [0.27, 0.2, 0.19], pitch: 0.35, belly: 1.14, c: SKIN, neck: [0.2, 0.27, 0.075], head: 0.155, bill: ['gape', 0.17, 0.095, 0xf4d458, mouth], gape: 0.62, eye: -0.044, legs: [0.1, 0.02, 0xe0a490], foot: 'fold', wing: 0.6, wingC: 0xd89080, tuft: down ? [22, 0.13, down, 0.011] : null, ...o });
const parrot = (len, down, o = {}) => nest(len, down, 0, { body: [0.27, 0.225, 0.21], head: 0.17, bill: ['parrot', 0.1, 0.062, 0xecd4c0, 0xe0c0a8], eye: -0.045, legs: [0.1, 0.028, 0xe0a898], ...o });


export const BIRDS = {
  // 水鳥
  magamo: duck(0.12, [0x54442c, 0x7a6438, 0xf0d468], [0x4a3c28, 0xf0d060, 0xf4dc78], { hz: [[0.3, 0.92, 0.36, 0.5, 0x3a2e20]], s: [[0.3, 0.26, 0.055, 0xf0d060], [0.66, 0.26, 0.05, 0xf0d060]] }),
  oshidori: duck(0.11, [0x4a3c30, 0x6a5844, 0xf2e6c0], [0x44362c, 0xeed690, 0xf4e4b0], { head: 0.17, hz: [[0.05, 0.62, 0.34, 0.46, 0x3a2e24], [0.1, 0.5, 0.58, 0.68, 0x5a4838]], s: [[0.3, 0.25, 0.045, 0xecd8a0], [0.66, 0.26, 0.04, 0xecd8a0]] }),
  tomoegamo: duck(0.1, [0x54432e, 0x705c40, 0xe6cc90], [0x46382a, 0xe0c080, 0xecd49c], { hz: [[0.15, 0.9, 0.36, 0.47, 0x3a2e22], [0.2, 0.7, 0.6, 0.7, 0x5a4834]], s: [[0.32, 0.26, 0.04, 0xe4cc90], [0.66, 0.26, 0.036, 0xe4cc90]] }),
  magan: duck(0.2, [0x7a7444, 0x9c9454, 0xe8dc80], [0x7a7648, 0xe0d478, 0xeee498], { neck: [0.33, 0.36, 0.09], head: 0.14, bill: ['duck', 0.12, 0.05, 0x4a4844, 0xb0a490], legs: [0.16, 0.028, 0x5a5c48] }),
  oohakucho: duck(0.32, [0xb8b8b8, 0xcacac8, 0xeeeeea], [0xb8b8b8, 0xc8c8c6, 0xdcdcd8], { neck: [0.32, 0.44, 0.075], ess: 0.05, head: 0.13, bill: ['duck', 0.15, 0.05, 0xe0a0a0, 0x4a4040], legs: [0.13, 0.03, 0xd8a09c], fluff: [24, 0.07] }),
  kokucho: duck(0.25, [0xa4a4a6, 0xb4b4b6, 0xd4d4d2], [0xa4a4a6, 0xb0b0b2, 0xc8c8c8], { neck: [0.31, 0.42, 0.078], ess: 0.05, head: 0.13, bill: ['duck', 0.14, 0.05, 0x3a3638, 0xc8b8b4], legs: [0.13, 0.03, 0x4a484a], wingC: 0xc4c4c6, fluff: [24, 0.07] }),
  kanmurikaitsuburi: duck(0.12, [0x5a5654, 0x7a7470, 0xf0ece4], [0x2a2624, 0xf0ece4, 0xf4f0ea], { neck: [0.3, 0.34, 0.075], neckC: [0xf0ece4, 0x3a3432], head: 0.13, z: [[0.1, 0.95, 0.12, 0.24, 0xb8b0a8], [0.1, 0.95, 0.38, 0.5, 0xb8b0a8]], hz: [[0.05, 0.75, 0.14, 0.26, 0xf0ece4], [0.05, 0.7, 0.42, 0.54, 0x3a3432]], hs: [[0.86, 0.3, 0.03, 0xd84838]], bill: ['cone', 0.13, 0.036, 0xe0b0a0, 0x3a3230], legs: [0.08, 0.026, 0x6a6a68], hip: -0.16 }),
  flamingo: crane(0.28, [0xc4c2bc, 0xd2d0ca, 0xe8e6e0], { body: [0.26, 0.2, 0.185], neck: [0.22, 0.33, 0.07], ess: 0.04, head: 0.125, bill: ['cone', 0.13, 0.044, 0xd89080, 0x4a3a38], legs: [0.27, 0.04, 0xe08a80], foot: 'web', toe: 0.12, fluff: [26, 0.07] }),
  // 海鳥
  umineko: gull(0.18, [0xb0a088, 0xbcae96, 0xe4dccc], { d: [[12, 0.036, 0x4a4036, 0.1, 0.9, 0.05, 0.6]], hd: [[5, 0.03, 0x4a4036, 0.1, 0.6, 0.05, 0.6]] }),
  yurikamome: gull(0.14, [0xc09a60, 0xcca874, 0xeadcba], { d: [[12, 0.034, 0x4a3624, 0.1, 0.9, 0.05, 0.62]], hd: [[6, 0.028, 0x4a3624, 0.1, 0.7, 0.05, 0.6]], bill: ['cone', 0.14, 0.034, 0xe0a898, 0x3a2e2a], legs: [0.18, 0.022, 0xe0a898] }),
  ajisashi: gull(0.11, [0xb8a88c, 0xc6b89c, 0xf0ece2], { d: [[10, 0.026, 0x3a3230, 0.1, 0.9, 0.05, 0.5]], hd: [[5, 0.022, 0x3a3230, 0.1, 0.7, 0.05, 0.5]], bill: ['cone', 0.16, 0.03, 0xe08868, 0x3a2e2a], legs: [0.1, 0.022, 0xe88858] }),
  puffin: puff(0.16, [0x4a484a, 0x545254, 0xe8e6e2], { hc: [0x444244, 0x4c4a4c, 0x5a585a], legs: [0.06, 0.028, 0xa09090] }),
  etopirika: puff(0.18, [0x2e2a2a, 0x363232, 0x4a4646], { bill: ['cone', 0.13, 0.05, 0x2a2624], legs: [0.06, 0.03, 0x5a4a4a] }),
  albatross: puff(0.45, [0xecebe6, 0xf2f1ec, 0xf8f7f4], { body: [0.34, 0.3, 0.3], bill: ['hook', 0.21, 0.04, 0xd8b8ac, 0xc0a098], legs: [0.05, 0.032, 0xd0b8b0], fluff: [44, 0.12] }),
  aoashi: puff(0.35, [0xf0f0ec, 0xf4f4f0, 0xfafaf8], { neck: [0.18, 0.37, 0.12], head: 0.15, bill: ['long', 0.2, 0.045, 0x7a8890, 0x5a666e], hs: [[0.8, 0.45, 0.05, 0x5a5e64]], iris: 0xd8d8c0, legs: [0.08, 0.034, 0xa8bcc8], fluff: [36, 0.11] }),
  gunkandori: puff(0.4, [0xf0ede6, 0xf6f4ee, 0xfaf9f6], { neck: [0.18, 0.35, 0.12], head: 0.15, bill: ['hook', 0.26, 0.038, 0xb0bcc8, 0x9aa6b2], wingC: 0x4a4648, legs: [0.04, 0.024, 0xc8b0a8], fluff: [32, 0.11] }),
  nettaicho: puff(0.22, [0xb8b8b6, 0xcacac8, 0xeeeeea], { bill: ['cone', 0.16, 0.04, 0x2a2826], legs: [0.04, 0.024, 0xa8b8c0], fluff: [40, 0.12] }),
  umiu: heron(0.3, [0x342c2a, 0x3c3432, 0x5a504c], { body: [0.32, 0.2, 0.18], neck: [0.16, 0.42, 0.06], head: 0.11, bill: ['hook', 0.17, 0.028, 0xc8b4a8, 0xa89488], iris: 0x5a6a5a, legs: [0.1, 0.03, 0x3a3634], foot: 'web', tuft: null, fluff: [28, 0.06] }),
  pelican: heron(0.4, [0x3e322c, 0x4a3c34, 0x6a5c54], { body: [0.33, 0.24, 0.22], neck: [0.2, 0.38, 0.07], head: 0.12, hc: [0x4a3c34, 0xc09c90, 0xd0a898], bill: ['shoe', 0.27, 0.046, 0xc8a8a0, 0x8a7470], iris: 0x3a2c24, legs: [0.12, 0.036, 0xa89088], foot: 'web', tuft: null, fluff: [30, 0.07] }),
  // ツル・コウノトリ・サギ・トキ
  tancho: crane(0.3, [0xa86838, 0xc08448, 0xe4c08c], { legs: [0.36, 0.032, 0xc09888] }),
  kanmurizuru: crane(0.26, [0xc89038, 0xd8a850, 0xf0d898], { z: [[0.1, 0.9, 0, 0.12, 0x9a6828]], legs: [0.36, 0.03, 0x9a8a80] }),
  kounotori: crane(0.35, [0xeeece6, 0xf6f4f0, 0xfcfcfa], { pitch: 0.4, bill: ['long', 0.18, 0.036, 0xe89858, 0xd88048], legs: [0.22, 0.032, 0xe0a090], fluff: [30, 0.07] }),
  shoebill: crane(0.4, [0xa8acb0, 0xb4b8bc, 0xc8ccce], { pitch: 0.55, neck: [0.17, 0.36, 0.09], head: 0.16, bill: ['shoe', 0.24, 0.105, 0xc8a8a0, 0xa88c88], iris: 0xc8ccc0, eye: 0.034, legs: [0.18, 0.034, 0x5a5c60], fluff: [34, 0.08] }),
  daisagi: heron(0.32, [0xf2f2ec, 0xf6f6f0, 0xd8e0a8], { hc: [0xf2f2ec, 0xc8d498, 0xd4dca4], neckC: 0xdce0b8, crest: [8, 0.1, 0xfafaf6] }),
  aosagi: heron(0.32, [0x8a8c90, 0xa0a2a4, 0xe0e0dc], { neckC: 0xb0b2b2, bill: ['long', 0.2, 0.036, 0x5a5850, 0xc8b070], crest: [10, 0.12, 0x7a7c80] }),
  herasagi: heron(0.3, [0xf4f2ee, 0xf6f0ea, 0xeac0ac], { hc: [0xf4f2ee, 0xeac0ac, 0xeab8a4], neckC: 0xf0dcd0, bill: ['spoon', 0.2, 0.046, 0xe8a078, 0xe89868], legs: [0.18, 0.03, 0xe8a888] }),
  toki: heron(0.28, [0x9a9a9c, 0xa8a8aa, 0xc0c0c0], { hc: [0xa0a0a0, 0xe0a848, 0xe4b058], neckC: 0xa8a8aa, bill: ['long', 0.19, 0.034, 0x3a3432], bend: 0.05, legs: [0.18, 0.03, 0xc08050] }),
  shojotoki: heron(0.22, [0x2a2628, 0x322e30, 0x4a4446], { neckC: 0x322e30, bill: ['long', 0.17, 0.034, 0xe0a898, 0xe0a898], bend: 0.03, hs: [[0.94, 0.5, 0.03, 0x2a2628]], iris: 0x3a2c28, legs: [0.18, 0.028, 0xd8a090] }),
  // シギ・チドリ
  seitakashigi: wader(0.13, [0xb0a084, 0xc0b296, 0xf2eee4], { legs: [0.42, 0.02, 0xb8a098], d: [[9, 0.024, 0x2e2822, 0.1, 0.9, 0.02, 0.4]], hz: [[0.05, 0.72, 0, 0.1, 0x3a322a]], hd: [[3, 0.02, 0x2e2822, 0.1, 0.6, 0.2, 0.4]] }),
  daishakushigi: wader(0.18, [0xc8a870, 0xd4b884, 0xeee0c0], { bill: ['long', 0.2, 0.026, 0x4a4248], bend: 0.02, legs: [0.32, 0.028, 0x8a98a0], d: [[14, 0.036, 0x4a3a28, 0.1, 0.92, 0.02, 0.55]], hz: [[0.05, 0.75, 0, 0.12, 0x4a3a28]] }),
  kyojoshigi: wader(0.09, [0xa89a7c, 0xb8aa8c, 0xf2eee4], { bill: ['cone', 0.11, 0.028, 0x2a2624], legs: [0.2, 0.024, 0xc89858], d: [[14, 0.034, 0x2e2820, 0.08, 0.92, 0.02, 0.5]], hz: [[0.45, 0.95, 0.34, 0.46, 0x2e2820]] }),
  herashigi: wader(0.065, [0xb08c5c, 0xc4a070, 0xf4f0e6], { head: 0.155, bill: ['spoon', 0.13, 0.05, 0x26221f], legs: [0.2, 0.02, 0x26221f], d: [[15, 0.032, 0x32281c, 0.08, 0.92, 0.02, 0.5]], hz: [[0.2, 0.95, 0.36, 0.46, 0x32281c]] }),
  tageri: wader(0.1, [0x9a8a6c, 0xa89878, 0xf4f0e8], { bill: ['cone', 0.09, 0.024, 0x2a2624], legs: [0.28, 0.022, 0x9a8a80], z: [[0.84, 0.98, 0.3, 1, 0x2e2822]], d: [[15, 0.034, 0x2e2820, 0.08, 0.8, 0.02, 0.5]], hc: [0x8a7858, 0xb0a080, 0xf4f0e8], hz: [[0, 0.24, 0, 1, 0xf4f0e8]], hd: [[4, 0.024, 0x2e2820, 0.3, 0.7, 0.02, 0.3]], neckC: 0xf4f0e8 }),
  raicho: wader(0.09, [0xc09448, 0xd8b468, 0xf2e2a0], { body: [0.29, 0.24, 0.22], bill: ['cone', 0.085, 0.034, 0x3a322c], legs: [0.13, 0.034, 0xe8d8a8], z: [[0.1, 0.92, 0, 0.18, 0x5a3c20], [0.1, 0.85, 0.36, 0.46, 0x6a4a28]], hz: [[0.1, 0.62, 0, 0.18, 0x5a3420], [0.12, 0.5, 0.42, 0.52, 0x3a281c]] }),
  kujaku: wader(0.13, [0xb08c54, 0xd0b07c, 0xf0e2bc], { neck: [0.22, 0.33, 0.075], head: 0.125, bill: ['cone', 0.09, 0.034, 0xd8a890], legs: [0.3, 0.028, 0xd0a088], wingC: 0x9a7848, z: [[0.1, 0.92, 0, 0.13, 0x6a4c2c], [0.1, 0.85, 0.32, 0.42, 0x7a5a34]], hz: [[0.02, 0.5, 0.0, 0.3, 0x6a4c2c]], crest: [3, 0.035, 0x7a5a38] }),
  // 猛禽・フクロウ
  oowashi: raptor(0.35, [0xdcdad4, 0xe8e6e2, 0xf6f5f2], { bill: ['hook', 0.17, 0.066, 0xc8b060, 0x3a3836], legs: [0.11, 0.042, 0xe8c050] }),
  misago: raptor(0.2, [0xb89c78, 0xd8c8ac, 0xf4f0e8], { z: [[0.1, 0.92, 0, 0.1, 0xf0e8d8], [0.1, 0.92, 0.1, 0.24, 0x6a5038]], hc: [0xe8dcc8, 0xf0e8d8, 0xf6f2ea], hz: [[0.1, 0.9, 0.34, 0.5, 0x4a382a]], iris: 0xe88830, bill: ['hook', 0.12, 0.046, 0x3a3838, 0x26221f], legs: [0.1, 0.036, 0xa8b4bc] }),
  hayabusa: raptor(0.2, [0xeae8e4, 0xf2f0ee, 0xfaf9f7], { bill: ['hook', 0.1, 0.048, 0xb0bcc4, 0x6a7a88], ring: 0xb8c8d0, legs: [0.1, 0.038, 0xe4d490], toe: 0.15 }),
  shirofukurou: raptor(0.2, [0x8a8884, 0x9a9894, 0xaaa8a4], { neck: [0.1, 0.36, 0.17], head: 0.2, face: 0xe8e6e2, iris: 0xf0c830, eye: 0.05, pk: 0.55, et: 0.76, ev: 0.42, bill: ['hook', 0.07, 0.036, 0x2a2826], legs: [0.07, 0.05, 0xd8d6d2], fluff: [38, 0.09] }),
  menfukurou: raptor(0.18, [0xeeeae4, 0xf4f2ee, 0xfaf9f7], { neck: [0.1, 0.38, 0.13], head: 0.18, face: 0xf4ece0, iris: 0x1a1618, eye: 0.034, et: 0.76, ev: 0.42, bill: ['hook', 0.12, 0.036, 0xe8cfc0, 0xdcbcac], legs: [0.1, 0.034, 0xe0b8a8], fluff: [38, 0.09] }),
  // 小鳥（巣で育つ裸のひな）
  barnswallow: nest(0.05, 0x9a9a9c, 0xf0a030),
  jobitaki: nest(0.05, 0x5a5654, 0xf0a838),
  kibitaki: nest(0.045, 0x8a7a68, 0xf0ac40),
  ooruri: nest(0.055, 0x4e4a4c, 0xf0a840, { c: [0xc88878, 0xd49888, 0xdca894] }),
  mejiro: nest(0.04, null, 0xe86038, { c: [0x9aa060, 0xd8a888, 0xe8b49c], tuft: [12, 0.06, 0x8a9a50, 0.012] }),
  suzume: nest(0.045, null, 0xe87048, { bill: ['gape', 0.17, 0.112, 0xf6d23c, 0xe87048], wingC: 0xa8887a, tuft: [10, 0.05, 0x9a8470, 0.013] }),
  kirenjaku: nest(0.06, null, 0xe02828, { bill: ['gape', 0.18, 0.105, 0xf4ecc0, 0xe02828], c: [0xb09888, 0xdca894, 0xe8b4a0], crest: [4, 0.05, 0x9a8a7c], tuft: [12, 0.06, 0x9a8a7c, 0.013] }),
  sankocho: nest(0.045, null, 0xf0a840, { c: [0xa8786a, 0xd89c88, 0xeabaa8], tuft: [10, 0.06, 0x7a5848, 0.013] }),
  yatsugashira: nest(0.08, 0xf6f4f0, 0xe04838, { bill: ['gape', 0.23, 0.08, 0xf4eee0, 0xe04838], tuft: [28, 0.12, 0xf6f4f0, 0.011], wingC: 0xd8986a }),
  shimaenaga: puff(0.06, [0x3e3430, 0xc8b8b4, 0xf6f4f2], { stage: '巣立ちびな', body: [0.27, 0.25, 0.25], pitch: 0.3, neck: [0.17, 0.2, 0.19], head: 0.2, hc: [0xf4f2f0, 0x4a3e3a, 0xf6f4f2], hz: [[0.05, 0.95, 0.2, 0.52, 0x4a3e3a]], ring: 0xe86a50, eye: 0.032, ev: 0.42, bill: ['cone', 0.05, 0.026, 0x26221f], legs: [0.12, 0.014, 0x3a2e2a], foot: 'toe', toe: 0.08, tail: [0.24, 0x3a302c], wingC: 0x4a403c, fluff: [22, 0.055] }),
  kawasemi: nest(0.07, null, 0, { stage: 'ひな（羽が鞘に入ったころ）', c: [0x3a7a84, 0x5a98a0, 0xe09860], hc: [0x34707a, 0x4a8a94, 0xe8b090], bill: ['long', 0.22, 0.036, 0x3a3836, 0xe8e4e0], eye: 0.036, legs: [0.07, 0.02, 0xb87868], wingC: 0x34707c, tuft: [52, 0.075, 0x4a98a4, 0.014] }),
  waraikawasemi: nest(0.18, null, 0, { stage: 'ひな（羽が鞘に入ったころ）', c: [0x7a6a5c, 0xd8b8a4, 0xf0e4d8], hc: [0x8a7868, 0xe0ccba, 0xf0e4d8], head: 0.19, bill: ['long', 0.22, 0.058, 0x3a3432, 0xc8a898], eye: 0.036, legs: [0.08, 0.026, 0xd8a898], wingC: 0x6a5a4e, tuft: [56, 0.085, 0xb8aca0, 0.014] }),
  // インコ・オウム・オオハシ
  rurikongou: parrot(0.2, null, { tuft: [16, 0.07, 0xd8d4d0, 0.01], bill: ['parrot', 0.14, 0.078, 0xeee0d4, 0xdcc8b8], legs: [0.12, 0.032, 0xd0a898] }),
  okameinko: parrot(0.08, 0xf4dc58, { tuft: [64, 0.13, 0xf4dc58, 0.018] }),
  kibatan: parrot(0.16, 0xf0e8a0, { tuft: [60, 0.12, 0xf0e498, 0.018], bill: ['parrot', 0.12, 0.072, 0xd8ccc4, 0xc8b8b0], legs: [0.11, 0.03, 0xc8a8a4] }),
  sekiseiinko: parrot(0.05, 0xe8e6e4, { tuft: [30, 0.07, 0xe8e6e4, 0.012] }),
  onioohashi: parrot(0.15, null, { bill: ['duck', 0.24, 0.075, 0xf0dca8, 0xe8c890], tuft: null, legs: [0.1, 0.034, 0xd0a898] }),
};
