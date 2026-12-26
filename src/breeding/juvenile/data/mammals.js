/**
 * 海獣・水辺の獣の赤ちゃん（成体の立体モデルから作る。書き方は derive.js）。色と大きさの元は docs/model/juvenile.md。
 * 比率は「頭が相対的に大きく、吻と背びれが短い」という向きだけを使う（数値を確かめられる論文が見つからなかったので、どれも1〜2割までの推定）。
 */
const baby = (len, o) => ({ plan: 'derive', stage: '赤ちゃん', len, ...o });
/** アザラシの産毛（白〜淡い灰） */
const LANUGO = [0xd6d0c2, 0xe0dbcf, 0xe6e3dc];

export const MAMMALS = {
  // ---- イルカ・クジラ ----
  bandou: baby(1.05, { sub: 2, shift: { 1: [0, -0.022, 0], 2: [0, 0.012, 0], 3: [0, 0.012, 0], 4: [0, 0.012, 0], 5: [0, 0.012, 0] }, head: [0.2, 1.06], snout: [0.42, 0.85], up: [[-0.14, 0.1, 0.112, 0.85]], c: [0x737f8b, 0x8d99a4, 0xd9d6d2], eye: [0.414, 0.019, 0.011], z: [[0.42, 0.45, 0.14, 0.7, 0xa9b3bb], [0.52, 0.55, 0.14, 0.7, 0xa9b3bb], [0.61, 0.638, 0.14, 0.62, 0xa9b3bb]] }),
  shiroiruka: baby(1.55, { sub: 2, dropPart: [1], shift: { 2: [0, 0.022, 0], 3: [0, 0.022, 0], 4: [0, 0.022, 0], 5: [0, 0.022, 0] }, head: [0.2, 1.05], c: [0x7a7672, 0x868280, 0x9c9892], eye: [0.357, 0.049, 0.012] }),
  hashinagairuka: baby(0.78, { sub: 1, head: [0.2, 1.06], snout: [0.4, 0.78], up: [[-0.14, 0.1, 0.09, 0.85]], ramp: [0x5e6872, 0x929ca4, 0xe2e0de], fc: 0x5a646e, eye: [0.352, 0.014, 0.01] }),
  kamairuka: baby(0.92, { head: [0.2, 1.06], up: [[-0.14, 0.12, 0.1, 0.8]], ramp: [0x565e66, 0x8e979e, 0xe6e4e0] }),
  sunameri: baby(0.78, { sub: 1, head: [0.25, 1.06], c: [0x4c5258, 0x5a6066, 0x80868a], eye: [0.445, 0.013, 0.01] }),
  hanagondou: baby(1.3, { head: [0.2, 1.05], up: [[-0.14, 0.1, 0.11, 0.82]], dropSmall: [-0.6, 0.36], c: [0x7c7874, 0x918d88, 0xddd6ca], fc: 0x5e5a58, z: [[0.55, 0.72, 0.84, 1, 0xf2ece2]] }),
  shachi: baby(2.3, { head: [0.2, 1.05], up: [[-0.12, 0.14, 0.13, 0.5]], ramp: [0x1c1d20, 0x232427, 0xe2ae74] }),
  amazondolphin: baby(0.8, { head: [0.2, 1.06], snout: [0.38, 0.85], ramp: [0x5a6068, 0x737a81, 0x9a9c9e] }),
  ikkaku: baby(1.6, { drop: [[0.45, 3, -0.2, 0.2]], dropFew: 6, head: [0.2, 1.05], c: [0x6a727c, 0x79828b, 0x9ea3a7] }),
  kobiregondou: baby(1.6, { head: [0.2, 1.03], up: [[-0.1, 0.2, 0.1, 0.85]], c: [0x474b51, 0x52565c, 0x84878a] }),
  irowakeiruka: baby(0.65, { sub: 0, head: [0.2, 1.05], ramp: [0x4c4846, 0x5e5a58, 0xa09c98], eye: [0.396, 0, 0.0085] }),
  zatoukujira: baby(4.3, { head: [0.2, 0.97], ramp: [0x4e545c, 0x6a7078, 0xe4e2de] }),
  makkoukujira: baby(4, { snout: [0.2, 0.9], dropPart: [2, 7, 8, 9, 10, 15, 16, 17], ramp: [0x5e5c5a, 0x7a7674, 0xd4d0cc] }),
  // ---- 海牛類 ----
  jugon: baby(1.1, { head: [0.2, 1.08], ramp: [0xb8a68c, 0xd0c0a6, 0xe4dac8], eye: [0.375, 0.03, 0.008], tiny: 0.02 }),
  manatee: baby(1.2, { head: [0.25, 1.08], ramp: [0x3a3c40, 0x4c4e52, 0x66686c], eye: [0.42, 0.002, 0.008] }),
  amazonmanatee: baby(0.9, { head: [0.25, 1.08], ramp: [0x34363a, 0x42444a, 0xe0bdb4], eye: [0.42, 0.004, 0.008] }),
  africanmanatee: baby(1, { head: [0.25, 1.08], ramp: [0xaa9e88, 0xc4b8a0, 0xdcd4c2], eye: [0.42, 0.002, 0.009] }),
  // ---- アザラシ ----
  gomafuazarashi: baby(0.85, { head: [0.3, 1.1, 0.06], c: LANUGO, eye: [0.432, 0.095, 0.017], keep: [[0.478, 0.52, 0.055, 0.09]] }),
  tategotoazarashi: baby(0.85, { head: [0.3, 1.1, 0.03], dropSmall: [-0.6, 0.36], c: [0xdcd4ba, 0xe4ddc8, 0xe8e4d8] }),
  wamonazarashi: baby(0.62, { head: [0.3, 1.1], tiny: 0.08, dropSmall: [-0.6, 0.38], c: LANUGO }),
  baikalazarashi: baby(0.68, { head: [0.3, 1.08], c: [0xcdc9c2, 0xd9d6d0, 0xe2dfda], eye: [0.436, 0.009, 0.02], keep: [[0.485, 0.52, -0.012, 0.012]] }),
  kurakakeazarashi: baby(0.9, { head: [0.3, 1.1, 0.03], dropSmall: [-0.6, 0.3], c: LANUGO }),
  weddellseal: baby(1.45, { head: [0.3, 1.1, 0.03], tiny: 0.06, dropSmall: [-0.6, 0.38], c: [0x7c766e, 0x9a958c, 0xbab6ae] }),
  // ---- アシカ・オットセイ・セイウチ ----
  todo: baby(1, { head: [0.3, 1.1, 0.02], c: [0x2a2220, 0x322826, 0x3a302c] }),
  otaria: baby(0.8, { head: [0.3, 1.08, 0.02], c: [0x1f1b1b, 0x272121, 0x312927] }),
  minamiottosei: baby(0.62, { head: [0.3, 1.1, 0.02], c: [0x241e1c, 0x2c2422, 0x362c28] }),
  seiuchi: baby(1.1, { head: [0.3, 1.08], drop: [[0.4, 0.52, -0.25, -0.03]], dropSmall: [-0.6, 0.38], ramp: [0x6a5e56, 0x84786e, 0x9c9084] }),
  // ---- 四つ足 ----
  rakko: baby(0.6, { head: [0.28, 1.1, 0.06], ramp: [0x8c6e4a, 0xb89868, 0xdcc49c] }),
  ookawauso: baby(0.33, { head: [0.3, 1.14, 0.18, 0.08], tail: [-0.2, 0.78], ramp: [0x4a342a, 0x5e4436, 0xe4d8c0], dark: 0.14 }),
  kotsumekawauso: baby(0.16, { head: [0.3, 1.16, 0.15, 0.07], tail: [-0.2, 0.75], ramp: [0x7a6e64, 0x938779, 0xccc2b4], dark: 0.14 }),
  kapibara: baby(0.32, { eye: [0.405, 0.455, 0.022], head: [0.22, 1.1, 0.35, 0.2], ramp: [0x7a5030, 0x96683f, 0xb48c5e], dark: 0.14 }),
  amerikabiibaa: baby(0.38, { head: [0.25, 1.1, 0.12, 0.05], tail: [-0.2, 0.85], tint: [0x7a4c30, 0.3] }),
  kamonohashi: baby(0.3, { snout: [0.34, 0.92], tint: [0x6a4c3a, 0.2] }),
  kobitokaba: baby(0.5, { head: [0.25, 1.08, 0.28, 0.16], low: [[-0.6, 0.6, 0.12, 1.1]], ramp: [0x463f3f, 0x5e5452, 0xa8847c], dark: 0.13 }),
  hokkyokuguma: baby(0.7, { head: [0.22, 1.12, 0.4, 0.25], snout: [0.42, 0.85] }),
};
