/**
 * 陸域のフィールド（産卵の浜・マングローブ・湿原・海鳥の断崖）。項目の意味は fieldData.js の FIELDS の説明と同じ。足すもの：
 *   land：陸と水の分け方。生き物は中心の ±r m の中で暮らす。x0 より東（+x）が陸（水面から rise m）、西が水
 *     back：暮らす範囲の外側の陸の盛り上がり（m）。cliff：true なら切り立つ。slope：水底から陸へ上がる幅（m。省くと 0.9）
 *     生き物には水槽の陸（interior.land）として渡すので、歩く・上がる・泳ぐは水槽と同じ動き（fieldTerrain.js の地面と合わせる）
 *   start：入ったときの立ち位置と向く先 [x, y, z]（y は水面からの高さ）
 *   patch：平らな陸に生える草のまだらの量（0〜1）
 *   birds：景色として飛ぶ鳥（seabirdData.js の型と羽数。保護している生き物とは別）
 *   area は [x0, x1, z0, z1]
 */
export const LAND_FIELDS = {
  beach: {
    depth: 3, bed: true, fog: 0x4fbfd0, deep: 0x1f7f9a, sky: 0xf0fbff, near: 3, far: 40, sand: [0xf0e2bb, 0xd6c393], hill: 0, light: 1.4, rays: 0.08, snow: 90,
    sea: { hs: 0.07, len: [2, 7], n: 4, wind: 0.0, spread: 0.8, steep: 0.2, surf: 0.3 },
    air: { top: 0x3f8fe0, horizon: 0xdaeefa, haze: [70, 300], shallow: 0x67d6d2, deep: 0x1f8fb4, wind: [1.5, 5], clear: 0.55, sun: [-0.45, 0.75, -0.4] },
    shore: { kind: 'deck', sand: 0xf2e3b9, grass: 0x6d9a48, rock: 0xa39a85 },
    land: { r: 15, x0: -1, rise: 0.22, back: 2.6, slope: 2 },
    patch: 0,
    start: { from: [-9, 2.4, 9], to: [4, 0, -1] },
    decor: [
      { def: 'rock50_brown', n: 14, scale: [1, 2.6], seeds: 3, at: 'rect', area: [[-20, -3, -22, -15], [-20, -3, 15, 22]], solid: true, sink: 0.3 },
    ],
    extras: [
      { kind: 'pandanus', n: 26, scale: [0.8, 1.5], area: [[17, 26, -26, 26], [6, 22, -26, -18], [6, 22, 18, 26]] },
      { kind: 'tuft', n: 150, scale: [0.8, 1.6], color: 0x7da04e, area: [[13, 20, -18, 18]] },
      { kind: 'log', n: 7, scale: [0.6, 1.3], area: [[10, 15, -14, 14], [1, 12, 15.5, 18]] },
      { kind: 'nest', n: 5, scale: [0.9, 1.2], area: [[7, 11, -10, 10]] },
    ],
  },
  mangrove: {
    depth: 1.6, bed: true, fog: 0x6f8f62, deep: 0x2f4a34, sky: 0xeaf6e0, near: 1, far: 22, sand: [0x8a7a58, 0x5f5440], hill: 0, light: 1.25, rays: 0.07, snow: 420,
    sea: { hs: 0.025, len: [1.5, 4], n: 3, wind: 1.1, spread: 1.0, steep: 0.12 },
    air: { top: 0x5a98d8, horizon: 0xdbe9e4, haze: [50, 200], shallow: 0x7d9a6c, deep: 0x42603f, wind: [1, 4], clear: 0.78, sun: [0.3, 0.8, 0.45] },
    shore: { kind: 'deck', sand: 0x8b7452, grass: 0x55803c, rock: 0x6f6553 },
    land: { r: 14, x0: 3, rise: 0.2, back: 0.8, slope: 1.6 },
    patch: 0.25,
    start: { from: [-9, 2.2, 10], to: [4, 0, -2] },
    decor: [],
    extras: [
      { kind: 'mangrove', n: 90, scale: [0.8, 1.5], area: [[-26, 26, -26, -15], [-26, 26, 15, 26], [15, 26, -15, 15], [-26, -16, -15, 15]] },
      { kind: 'mangrove', n: 7, scale: [0.55, 0.8], area: [[-12, 2, -13, -8], [6, 13, 6, 13], [-13, -9, 4, 12]] },
      { kind: 'spikes', n: 60, scale: [0.8, 1.3], area: [[1, 14, -14, 14], [-14, 1, -15, -10]] },
      { kind: 'log', n: 6, scale: [0.6, 1.1], area: [[-10, 12, -13, 13]] },
    ],
  },
  wetland: {
    depth: 0.7, bed: true, fog: 0x7a9268, deep: 0x3c5236, sky: 0xeef7e8, near: 1, far: 18, sand: [0x7c6d4c, 0x55492f], hill: 0, light: 1.3, rays: 0.05, snow: 260,
    sea: { hs: 0.015, len: [1.5, 3.5], n: 3, wind: 0.9, spread: 1.2, steep: 0.1 },
    air: { top: 0x5f9fde, horizon: 0xe2eef2, haze: [70, 300], shallow: 0x7f9b76, deep: 0x46604a, wind: [1, 5], clear: 0.72, sun: [-0.2, 0.7, 0.65] },
    shore: { kind: 'deck', sand: 0x84764e, grass: 0x6f9a3f, rock: 0x7a735f },
    land: { r: 14, x0: 3, rise: 0.18, back: 0.6, slope: 1.2 },
    patch: 0.85,
    start: { from: [-10, 2.4, 10], to: [3, 0, -2] },
    decor: [],
    extras: [
      { kind: 'reed', n: 230, scale: [0.7, 1.25], area: [[-30, 30, -28, -15], [-30, 30, 15, 28], [15, 30, -15, 15], [-30, -17, -15, 15]] },
      { kind: 'reed', n: 12, scale: [0.5, 0.8], area: [[-13, -8, -12, -6], [8, 13, 7, 12]] },
      { kind: 'cattail', n: 40, scale: [0.8, 1.2], area: [[-14, 2, -14, -10], [-14, 2, 10, 14], [-15, -12, -10, 10]] },
      { kind: 'lily', n: 46, scale: [0.8, 1.4], float: true, area: [[-13, 0, -11, -3], [-12, 1, 4, 11]] },
      { kind: 'tuft', n: 260, scale: [0.7, 1.5], color: 0x78a243, area: [[5, 15, -15, 15]] },
      { kind: 'log', n: 4, scale: [0.6, 1], area: [[-9, 10, -12, 12]] },
    ],
    skyline: { color: 0x55706a, snow: null, peaks: [[3.3, 0.7, 14], [2.6, 0.5, 10], [1.4, 0.6, 12], [4.4, 0.4, 9]] },
  },
  cliff: {
    depth: 6, bed: true, fog: 0x2f7f98, deep: 0x123c52, sky: 0xdff4fb, near: 2, far: 34, sand: [0x82807a, 0x595a58], hill: 0, light: 1.2, rays: 0.12, snow: 260,
    sea: { hs: 0.09, len: [3, 11], n: 5, wind: 0.2, spread: 0.6, steep: 0.3, surf: 0.8 },
    air: { top: 0x5288c8, horizon: 0xdbe7ee, haze: [70, 280], shallow: 0x3b929e, deep: 0x14516a, wind: [4, 10], clear: 0.85, sun: [-0.55, 0.65, -0.35] },
    shore: { kind: 'deck', sand: 0x8f897c, grass: 0x6a8a48, rock: 0x6d6760 },
    land: { r: 15, x0: 2, rise: 0.25, back: 15, cliff: true },
    patch: 0.12,
    start: { from: [-13, 3.5, 12], to: [8, 1.5, -5] },
    birds: { gull: 9, tern: 6, cormorant: 3 },
    decor: [
      // 崖の下の落石（崖の面に置くと浮いて見えるので、裾だけ）
      { def: 'rock100_gray', n: 36, scale: [1.4, 3.2], seeds: 4, at: 'rect', area: [[15, 16.5, -15, 15], [3, 15, -16.5, -15.5], [3, 15, 15.5, 16.5]], solid: true, sink: 0.4 },
      { def: 'rock50_brown', n: 30, scale: [0.8, 2], seeds: 3, at: 'rect', area: [[2, 16, -16, -12], [2, 16, 12, 16]], solid: true, sink: 0.3 },
      { def: 'rock100_dark', n: 16, scale: [2, 4.5], seeds: 4, at: 'rect', area: [[-22, -4, -22, -12], [-22, -4, 14, 22]], solid: true, sink: 0.3 },
      { def: 'kajime', n: 60, scale: [2, 3.5], seeds: 3, at: 'rect', area: [[-22, -2, -22, -8], [-22, -2, 9, 22]] },
    ],
    extras: [
      { kind: 'stack', n: 5, scale: [0.8, 1.5], solid: true, area: [[-23, -18, -23, -10], [-6, 4, -24, -20], [-24, -19, 6, 20]] },
      { kind: 'seanest', n: 26, scale: [0.8, 1.3], area: [[9, 15, -14, -7], [9, 15, 7, 14]] },
      { kind: 'tuft', n: 90, scale: [0.6, 1.2], color: 0x6f8f4a, area: [[11, 15, -15, 15]] },
    ],
    skyline: { color: 0x4c6373, snow: null, peaks: [[5.2, 0.5, 14], [4.7, 0.25, 9]] },
  },
};
