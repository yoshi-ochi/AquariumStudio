/**
 * 干潟・熱帯雨林・南極の氷原のフィールド。項目の意味は fieldData.js・fieldDataLand.js・fieldDataFresh.js の説明と同じ。足すもの：
 *   tide：潮の満ち引き。high は満潮で水が増える高さ（m。干潮が depth）、period は1回りの秒数。生き物が泳ぐ範囲は干潮の水で決める
 *   land.flat：暮らす範囲の外も、水の筋が走る平らな泥が続く
 *   polar：南極の海と氷の上で暮らせる種だけが入る（parcelFit.js）
 */
export const WILD_FIELDS = {
  tidalflat: {
    depth: 1.3, bed: true, fog: 0x8ba79b, deep: 0x4d665f, sky: 0xf4f6ee, near: 1.5, far: 20, sand: [0x8f8673, 0x665e50], hill: 0, light: 1.25, rays: 0.04, snow: 300,
    sea: { hs: 0.02, len: [1.2, 4], n: 4, wind: 0.1, spread: 0.8, steep: 0.12 },
    air: { top: 0x6a9fd4, horizon: 0xf1e6d6, haze: [80, 320], shallow: 0x9db0a2, deep: 0x5d7c7a, wind: [1.5, 5], clear: 0.5, sun: [-0.6, 0.4, 0.3] },
    shore: { kind: 'deck', sand: 0x948973, grass: 0x8b9a4c, rock: 0x8d8570 },
    land: { r: 16, x0: -6, rise: 0.08, back: 1.1, slope: 1.6, flat: true },
    tide: { high: 0.34, period: 240 },
    patch: 0,
    start: { from: [-11, 2.3, 12], to: [5, 0, -3] },
    decor: [
      { def: 'rock50_brown', n: 10, scale: [0.7, 1.6], seeds: 3, at: 'rect', area: [[2, 16, -24, -17], [4, 18, 17, 24]], solid: true, sink: 0.45 },
      { def: 'cobble', n: 60, scale: [1.5, 3], seeds: 3, at: 'rect', area: [[-6, 20, -22, 22]], sink: 0.35 },
    ],
    extras: [
      { kind: 'burrow', n: 90, scale: [0.9, 1.5], area: [[-5, 16, -16, 16]] },
      // 塩生植物（ハママツナ・アッケシソウ）の赤い帯と、奥のヨシ原
      { kind: 'tuft', n: 640, scale: [0.6, 1.1], color: 0xb4503c, area: [[17, 24, -40, 40]] },
      { kind: 'tuft', n: 160, scale: [0.6, 1.1], color: 0x8fa04a, area: [[22, 30, -40, 40]] },
      { kind: 'reed', n: 210, scale: [0.8, 1.3], area: [[28, 42, -54, 54]] },
      { kind: 'log', n: 5, scale: [0.6, 1.1], area: [[8, 20, -20, 20]] },
    ],
    skyline: { color: 0x74868e, snow: null, peaks: [[3.3, 0.8, 11], [2.6, 0.6, 8], [4.4, 0.9, 15], [5.1, 0.6, 9]] },
  },
  rainforest: {
    fresh: true,
    depth: 1.4, bed: true, fog: 0x6c8a5a, deep: 0x2d4427, sky: 0xe6f6dc, near: 1, far: 18, sand: [0x86754f, 0x574a31], hill: 0, light: 1.15, rays: 0.05, snow: 160,
    sea: { hs: 0.02, len: [0.9, 3], n: 4, wind: 1.57, spread: 0.9, steep: 0.15 },
    air: { top: 0x93bccb, horizon: 0xcfe0cb, haze: [10, 95], shallow: 0x7f9060, deep: 0x41512f, wind: [0.3, 2], clear: 0.62, sun: [0.25, 0.9, 0.3] },
    shore: { kind: 'deck', sand: 0x5f4a33, grass: 0x4c8536, rock: 0x6b5d45 },
    land: { r: 14, x0: -5, rise: 0.2, back: 3.2, slope: 1.3, far: 15, farBack: 3.5 },
    flow: { dir: -90, speed: 0.5, strength: 0.5, riffle: 0.35 },
    patch: 0.95,
    start: { from: [-9, 2.2, 12], to: [3, 1.2, -4] },
    decor: [
      { def: 'rock100_gray', n: 9, scale: [0.8, 1.8], seeds: 4, at: 'rect', area: [[-14, -6, -23, 23]], solid: true, sink: 0.35 },
      { def: 'cobble', n: 170, scale: [2, 4.5], seeds: 3, at: 'rect', area: [[-15, -3, -24, 24]] },
    ],
    extras: [
      { kind: 'kapok', n: 6, scale: [0.85, 1.15], solid: 'tree', area: [[1, 13, -14, -9], [9, 14, -8, 8], [3, 13, 10, 14]] },
      { kind: 'kapok', n: 74, scale: [0.9, 1.5], solid: 'tree', area: [[16, 46, -46, 46], [-1, 16, -46, -17], [-1, 16, 17, 46], [-46, -19, -46, 46]] },
      { kind: 'palm', n: 70, scale: [0.8, 1.5], area: [[15, 32, -34, 34], [-2, 15, -34, -16], [-2, 15, 16, 34], [-32, -18, -34, 34]] },
      { kind: 'banana', n: 130, scale: [0.8, 1.5], area: [[14, 24, -26, 26], [-2, 14, -26, -14], [-2, 14, 14, 26], [-26, -17.5, -28, 28]] },
      { kind: 'fern', n: 260, scale: [0.9, 1.9], area: [[-3, 16, -16, -8], [7, 16, -8, 8], [-3, 16, 8, 16], [-22, -17, -24, 24]] },
      { kind: 'log', n: 6, scale: [0.9, 1.7], area: [[-3, 13, -13, 13]] },
    ],
  },
  antarctic: {
    polar: true,
    depth: 12, bed: true, fog: 0x2f7f9c, deep: 0x0b2f47, sky: 0xe8f6fc, near: 3, far: 42, sand: [0x8296a0, 0x53666f], hill: 0, light: 1.25, rays: 0.1, snow: 420,
    sea: { hs: 0.08, len: [2.5, 9], n: 4, wind: 1.2, spread: 0.8, steep: 0.2 },
    air: { top: 0x5a9be0, horizon: 0xe3eff7, haze: [80, 330], shallow: 0x3f9db4, deep: 0x134a66, wind: [2, 8], clear: 0.82, sun: [-0.5, 0.4, 0.45] },
    shore: { kind: 'ice', sand: 0xf2f7fa, grass: 0xf0f6fa, rock: 0xd2e6ef },
    // nests：ペンギンの営巣地（糞で赤茶けた地面）[x, z, 半径, 濃さ]
    land: { r: 16, x0: -2, rise: 0.3, back: 9, cliff: true, slope: 0.6, nests: [[9.5, -9, 5.2, 1], [10.5, 9, 4.6, 0.9]] },
    start: { from: [-12, 3.2, 13], to: [7, 0.8, -5] },
    decor: [
      { def: 'rock100_dark', n: 16, scale: [1.5, 4], seeds: 4, at: 'rect', area: [[-24, -6, -24, 24]], solid: true, sink: 0.35 },
      // ペンギンが巣に使う小石の原
      { def: 'cobble', n: 150, scale: [1.5, 3], seeds: 3, at: 'rect', area: [[5, 14, -13, -5], [6, 14, 5, 13]] },
      { def: 'rock50_dark', n: 16, scale: [0.6, 1.6], seeds: 3, at: 'rect', area: [[5, 15.5, -15, -5], [6, 15.5, 5, 15]], solid: true, sink: 0.4 },
    ],
    extras: [
      { kind: 'floes', n: 84, r: 80, glow: 0x9db9c6 },
      { kind: 'iceberg', glow: 0x6d8794, n: 18, scale: [1.3, 5], float: true, area: [[-120, -44, -85, 85], [-44, -28, -75, -36], [-44, -28, 38, 75]] },
      // 棚氷のすそに崩れた氷塊と、海氷に押されて立った氷の列（どちらも生き物の来ない端）
      { kind: 'serac', glow: 0x6d8794, n: 42, scale: [0.5, 1.5], below: 1.4, area: [[16.6, 18.5, -17, 17], [0, 17, -18.5, -16.6], [0, 17, 16.6, 18.5]] },
      { kind: 'pressure', glow: 0x6d8794, n: 12, scale: [0.6, 1.3], area: [[-1, 15, -17, -16.3], [-1, 15, 16.3, 17]] },
    ],
    skyline: { color: 0x8ba6b8, snow: 0xf7fbfd, peaks: [[1.6, 0.9, 40], [2.2, 0.8, 32], [0.9, 0.8, 30], [3, 0.5, 15]] },
  },
};
