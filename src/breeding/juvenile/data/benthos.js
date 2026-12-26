/** ヒトデ・ウニ・ナマコ・貝・ゴカイなどの幼体（形の作り方は benthos.js）。色と大きさの元は docs/model/juvenile.md */
export const BENTHOS = {
  aohitode: { plan: 'star', stage: '稚ヒトデ', len: 0.001, c: [0xa8d0c8, 0x8abcc4, 0xe4ece0], r0: 0.15, w: 0.072, h: 0.12, d: [15, 0.018, 0xd4ece4] },
  onihitode: { plan: 'star', stage: '稚ヒトデ', len: 0.001, c: [0xe0a898, 0xd89484, 0xf0dcd0], r0: 0.23, w: 0.09, h: 0.13, spine: [25, 0.07, 0xf2d8c8] },
  manjuuhitode: { plan: 'star', stage: '稚ヒトデ', len: 0.004, c: [0xd8c8a0, 0xc8b488, 0xf0e8d4], r0: 0.27, w: 0.1, h: 0.1, d: [20, 0.02, 0xb08a5c] },
  gangaze: { plan: 'urchin', stage: '稚ウニ', len: 0.002, c: [0x54305e], r: 0.13, spine: [34, 0.32, 0xf0e8f0, 0x3a2048] },
  manamako: { plan: 'cucumber', stage: '稚ナマコ', len: 0.004, c: [0xe8dcc8, 0xf4ecdc, 0xe8b890], op: 0.94, tent: 5, wart: [10, 0.05, 0xc89a6c] },
  senjunamako: { plan: 'cucumber', stage: '稚ナマコ（推定）', len: 0.01, c: [0xf0c0c0, 0xf4d2d0, 0xe8a8a8], op: 0.94, h: 0.16, w: 0.17, tent: 6, legs: [4, 0.16], horn: [2, 0.1] },
  horagai: { plan: 'snail', stage: '稚貝（推定）', len: 0.003, c: [0xd89a4e, 0xb87630, 0xf0dcc0], turns: 3, tall: 0.62, r: 0.24 },
  honegai: { plan: 'snail', stage: '稚貝', len: 0.0015, c: [0xf0e4cc, 0xe0c8a0, 0xf4e8dc], turns: 2.4, tall: 0.44, r: 0.25, rib: 0xe4d0ac, canal: 0.24, spine: [6, 0.5] },
  anboina: { plan: 'snail', stage: '稚貝', len: 0.002, c: [0xf0d4c4, 0xb8604a, 0xf4e4dc], cone: true, siphon: 0xe8b8a0 },
  ibarakanzashi: { plan: 'tubeworm', stage: '着底した稚虫', len: 0.002, c: [0xeee8dc, 0xe8c8a8, 0xe0d4c0], pairs: 4, bend: 0.14 },
  satsumahaorimushi: { plan: 'tubeworm', stage: '着底した稚虫', len: 0.003, c: [0xf0ece0, 0xe89890, 0xf4d8d0], plume: 'red' },
  kairoudouketsu: { plan: 'sponge', stage: '幼体', len: 0.005, c: [0xf8f8f2, 0xe8e4d4] },
};
