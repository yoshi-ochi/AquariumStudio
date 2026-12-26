/** ペンギンの綿羽のひな（形の作り方は chick.js）。色と大きさの元は docs/model/juvenile.md */
const penguin = (len, c, hc, o = {}) => ({
  plan: 'chick', stage: 'ひな', len, body: [0.4, 0.235, 0.235], pitch: 1.36, belly: 1.1, c, hc, neck: [0.03, 0.46, 0.13], head: 0.15,
  bill: ['cone', 0.12, 0.032, 0x26221f], eye: 0.03, ev: 0.36, legs: [0.03, 0.045, 0x3a3432], foot: 'web', toe: 0.12, stance: 0.42, hip: 0.02, flip: 0.36, wingC: c[0], tail: [0.08, c[0]], fluff: [34, 0.07], ...o,
});
export const PENGUINS = {
  emperorpenguin: penguin(0.4, [0xa4aab0, 0xb4bac0, 0xd4d8da], [0x26262a, 0xf4f4f2, 0xf4f4f2], { hz: [[0, 0.34, 0, 1, 0x26262a], [0.9, 1, 0, 1, 0x26262a]], hfluff: 0x26262a, neckC: 0x3a3a3e }),
  kingpenguin: penguin(0.6, [0x5e3e26, 0x6a4830, 0x785438], [0x58381f, 0x644228, 0x6a4a30], { body: [0.42, 0.26, 0.26], bill: ['cone', 0.16, 0.026, 0x26221f], neck: [0.03, 0.48, 0.14], fluff: [52, 0.095] }),
  adelie: penguin(0.3, [0x4a4644, 0x54504e, 0x625e5a], [0x3a3634, 0x423e3c, 0x4a4644], { bill: ['cone', 0.09, 0.034, 0x2a2624], legs: [0.03, 0.045, 0x8a6a64] }),
  humboldt: penguin(0.28, [0x6a625c, 0x8a827a, 0xe8e4de], [0x5e5650, 0x7a726a, 0xdcd8d2], { bill: ['cone', 0.11, 0.04, 0x2e2826] }),
  magellanpenguin: penguin(0.28, [0x5c6068, 0x747a82, 0xe4e4e2], [0x565a62, 0x8a8e94, 0xe0e0de], { bill: ['cone', 0.11, 0.038, 0x2a2826] }),
  capepenguin: penguin(0.27, [0x7a6050, 0x907666, 0xe6dcd0], [0x705848, 0x846a5a, 0xd4c6b8], { bill: ['cone', 0.11, 0.036, 0x26221f], legs: [0.03, 0.045, 0x5a4644] }),
  galapenguin: penguin(0.22, [0x6e6256, 0x887c70, 0xeae6de], [0x64584e, 0x7a6e62, 0xd8d0c6], { bill: ['cone', 0.115, 0.034, 0x2a2624], legs: [0.03, 0.045, 0x8a7068] }),
  kogatapenguin: penguin(0.17, [0x5e4c40, 0x74604f, 0xf0ece6], [0x584638, 0x6c5848, 0xe0d8ce], { bill: ['cone', 0.1, 0.03, 0x3a3230], legs: [0.03, 0.042, 0xe0b8b0] }),
  rockhopper: penguin(0.22, [0x4e4642, 0x5a524c, 0xf2f0ec], [0x463e3a, 0x504844, 0xd0cac4], { bill: ['cone', 0.09, 0.038, 0x5a4034], legs: [0.03, 0.045, 0xdca8a0] }),
};
