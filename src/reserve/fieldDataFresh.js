/**
 * 淡水域のフィールド（清流・河川・湖・熱帯の大河）。項目の意味は fieldData.js・fieldDataLand.js の説明と同じ。足すもの：
 *   fresh：淡水の種だけが入る（parcelFit.js）
 *   land.far・farBack：西の対岸の水ぎわ（中心から西へ m）と、その奥の丘の高さ（m）
 *   flow：川の流れ。dir は流れて行く向き（度。水槽の「水の流れ」と同じ決まりで、-90 が手前 +z）、speed は水面の模様と漂う粒の速さ（m/秒）、
 *     strength は生き物が頭を上流へ向ける強さ（0〜1）。riffle は早瀬の白い筋の濃さ（0〜1）
 */
export const FRESH_FIELDS = {
  stream: {
    fresh: true,
    depth: 1.5, bed: true, fog: 0x7fbcb0, deep: 0x3b6f66, sky: 0xf0fbf2, near: 2, far: 30, sand: [0x9a9382, 0x625d50], hill: 0, light: 1.35, rays: 0.06, snow: 50,
    sea: { hs: 0.03, len: [0.9, 2.8], n: 4, wind: 1.57, spread: 0.9, steep: 0.2 },
    air: { top: 0x4f97dc, horizon: 0xdcebe6, haze: [50, 230], shallow: 0x8fcabb, deep: 0x3f8378, wind: [0.5, 3], clear: 0.42, sun: [0.35, 0.8, 0.45] },
    shore: { kind: 'deck', sand: 0xa79f8c, grass: 0x5d8a3e, rock: 0x7b776c },
    land: { r: 13, x0: 4, rise: 0.22, back: 4.5, slope: 1.6, far: 15.5, farBack: 8 },
    flow: { dir: -90, speed: 0.9, strength: 0.9, riffle: 0.75 },
    patch: 0.8,
    start: { from: [-7, 1.9, 12], to: [1, -0.2, -3] },
    decor: [
      // 川の中の大きな石（魚が下流の陰に付く）と、川原の石
      { def: 'rock100_gray', n: 18, scale: [0.9, 2], seeds: 4, at: 'rect', area: [[-13, 2, -24, 24]], solid: true, sink: 0.35 },
      { def: 'rock50_gray', n: 22, scale: [0.6, 1.6], seeds: 3, at: 'rect', area: [[-15, 3, -25, 25]], solid: true, sink: 0.35 },
      { def: 'rock100_gray', n: 16, scale: [1.2, 3], seeds: 4, at: 'rect', area: [[-19, -15.5, -26, 26], [3, 6, -26, -13], [3, 6, 13, 26]], solid: true, sink: 0.4 },
      { def: 'cobble', n: 900, scale: [2.5, 6], seeds: 3, at: 'rect', area: [[-15, 6, -26, 26]] },
    ],
    extras: [
      { kind: 'broadleaf', n: 110, scale: [0.9, 1.7], area: [[17, 42, -42, 42], [7, 17, -42, -16], [7, 17, 16, 42], [-44, -19, -42, 42]] },
      { kind: 'conifer', n: 70, scale: [0.9, 1.6], area: [[24, 52, -50, 50], [-54, -25, -50, 50]] },
      { kind: 'fern', n: 150, scale: [0.7, 1.5], area: [[11, 19, -24, 24], [-22, -17.5, -26, 26]] },
      { kind: 'tuft', n: 150, scale: [0.7, 1.3], color: 0x7aa04a, area: [[6, 15, -18, 18], [-20, -16.5, -26, 26]] },
      { kind: 'log', n: 5, scale: [0.7, 1.2], area: [[4, 9, -13, 13], [-14, -9, -20, 20]] },
    ],
    skyline: { color: 0x557a5c, snow: null, peaks: [[3.14, 0.9, 42], [2.4, 0.7, 34], [3.9, 0.7, 36], [0.4, 0.8, 30], [5.3, 0.7, 32]] },
  },
  river: {
    fresh: true,
    depth: 5, bed: true, fog: 0x6b8a5e, deep: 0x2c4430, sky: 0xeef6df, near: 1.5, far: 24, sand: [0x8d7f5f, 0x5e5541], hill: 0, light: 1.2, rays: 0.07, snow: 380,
    sea: { hs: 0.05, len: [1.5, 5], n: 4, wind: 1.4, spread: 0.8, steep: 0.18 },
    air: { top: 0x5596db, horizon: 0xe0ebea, haze: [70, 300], shallow: 0x7b9a6c, deep: 0x3f5f45, wind: [1, 5], clear: 0.84, sun: [-0.35, 0.7, 0.55] },
    shore: { kind: 'deck', sand: 0x8f8160, grass: 0x6c953f, rock: 0x78705d },
    land: { r: 15, x0: 7, rise: 0.22, back: 1.6, slope: 2.2, far: 26, farBack: 2.4 },
    flow: { dir: -90, speed: 0.45, strength: 0.6, riffle: 0 },
    patch: 0.75,
    start: { from: [-10, 2.4, 13], to: [6, 0, -3] },
    decor: [
      { def: 'rock100_brown', n: 12, scale: [1.5, 3.5], seeds: 4, at: 'rect', area: [[-22, 3, -24, 24]], solid: true, sink: 0.4 },
      { def: 'vallisneria', n: 150, scale: [2, 4], seeds: 3, at: 'rect', area: [[-1, 4, -24, 24], [-23, -17, -24, 24]] },
      { def: 'bigwood_log', n: 7, scale: [2, 3.5], seeds: 2, at: 'rect', area: [[-20, 3, -22, 22]], sink: 0.2 },
    ],
    extras: [
      { kind: 'willow', n: 44, scale: [0.9, 1.5], area: [[18, 40, -46, 46], [9, 18, -46, -19], [9, 18, 19, 46], [-50, -29, -46, 46]] },
      { kind: 'reed', n: 210, scale: [0.7, 1.25], area: [[7.5, 12, -40, -17], [7.5, 12, 17, 40], [-33, -26.5, -44, 44]] },
      { kind: 'cattail', n: 26, scale: [0.8, 1.2], area: [[6.6, 8, -15, -9], [6.6, 8, 9, 15]] },
      { kind: 'tuft', n: 240, scale: [0.8, 1.6], color: 0x78a243, area: [[9, 18, -17, 17]] },
      { kind: 'log', n: 6, scale: [0.8, 1.4], area: [[7, 12, -14, 14]] },
    ],
    skyline: { color: 0x66806f, snow: null, peaks: [[3.3, 0.8, 16], [2.5, 0.6, 12], [4.2, 0.7, 14]] },
  },
  lake: {
    fresh: true,
    depth: 14, bed: true, fog: 0x4f9a94, deep: 0x1d4f55, sky: 0xeaf7f2, near: 2.5, far: 36, sand: [0xa79e84, 0x716a55], hill: 0.35, light: 1.2, rays: 0.11, snow: 260,
    sea: { hs: 0.1, len: [1.5, 7], n: 5, wind: 0.8, spread: 0.9, steep: 0.25 },
    air: { top: 0x4a8fda, horizon: 0xdbe9f2, haze: [70, 320], shallow: 0x4d9c98, deep: 0x1f5f70, wind: [1.5, 6], clear: 0.78, sun: [0.4, 0.7, -0.5] },
    shore: { kind: 'lake', sand: 0xb5a783, grass: 0x6a9346, rock: 0x7d7768 },
    coast: { w: 16, n: 16, rise: 0.25, wob: 1.8, shelf: [4, 1], steep: 6, back: 4, flare: 30 },
    patch: 0.7,
    start: { from: [13, 3.2, 18], to: [-9, 0.2, -9] },
    decor: [
      { def: 'rock100_gray', n: 22, scale: [1.5, 4], seeds: 4, at: 'rect', area: [[-8, 24, -8, 24]], solid: true, sink: 0.35 },
      { def: 'vallisneria', n: 260, scale: [3, 6], seeds: 3, at: 'patch', patches: 9, pr: 4.5, r: [0, 10] },
      { def: 'bigwood_log', n: 7, scale: [2, 4], seeds: 2, at: 'rect', area: [[-8, 22, -8, 22]], sink: 0.15 },
      { def: 'cobble', n: 160, scale: [3, 6], seeds: 3, at: 'rect', area: [[-8, 24, -8, 24]] },
    ],
    extras: [
      { kind: 'reed', n: 130, scale: [0.7, 1.2], area: [[-17.5, -14.5, -14, 2], [-17.5, -14.5, 12, 26], [4, 26, -17.5, -14.5]] },
      { kind: 'willow', n: 14, scale: [0.9, 1.4], area: [[-28, -21, -24, 24], [-20, 26, -28, -21]] },
      { kind: 'broadleaf', n: 80, scale: [0.9, 1.6], area: [[-52, -27, -50, 24], [-26, 24, -52, -27]] },
      { kind: 'conifer', n: 46, scale: [0.9, 1.5], area: [[-64, -36, -60, 10], [-34, 10, -64, -36]] },
      { kind: 'tuft', n: 170, scale: [0.8, 1.6], color: 0x78a243, area: [[-26, -18, -26, 26], [-18, 26, -26, -18]] },
      { kind: 'log', n: 5, scale: [0.7, 1.3], area: [[-20, -17, -14, 20], [-14, 20, -20, -17]] },
    ],
    skyline: { color: 0x5c7c86, snow: null, peaks: [[0.5, 0.9, 20], [1.3, 0.8, 15], [5.6, 0.9, 24], [3.9, 1, 46], [3.1, 0.8, 36], [4.7, 0.9, 34]] },
  },
  amazon: {
    fresh: true,
    depth: 7, bed: true, fog: 0x7a6a38, deep: 0x33290f, sky: 0xf6efd2, near: 1.5, far: 24, sand: [0x86714a, 0x57482c], hill: 0, light: 1.15, rays: 0.1, snow: 420,
    sea: { hs: 0.04, len: [1.5, 5], n: 4, wind: 1.4, spread: 0.8, steep: 0.16 },
    air: { top: 0x5f9fd6, horizon: 0xe3ecdf, haze: [40, 220], shallow: 0x94814a, deep: 0x5c4c26, wind: [0.5, 4], clear: 0.9, sun: [0.3, 0.85, 0.35] },
    shore: { kind: 'deck', sand: 0x8c6d47, grass: 0x4d8a37, rock: 0x77654a },
    land: { r: 16, x0: 8, rise: 0.22, back: 1.6, slope: 1.4, far: 27, farBack: 1.8 },
    flow: { dir: -90, speed: 0.3, strength: 0.35, riffle: 0 },
    patch: 0.85,
    start: { from: [-9, 2.6, 14], to: [5, 0.6, -4] },
    decor: [
      { def: 'bigwood_log', n: 10, scale: [2.5, 4.5], seeds: 2, at: 'rect', area: [[-22, 4, -22, 22]], sink: 0.15 },
      { def: 'bigwood_root', n: 9, scale: [3, 5], seeds: 2, at: 'rect', area: [[-22, 4, -22, 22]], sink: 0.1 },
    ],
    extras: [
      // 水に浸かった森（雨季の川。幹は底から立つ）
      { kind: 'kapok', n: 13, scale: [0.95, 1.3], solid: 'tree', area: [[-24, -14, -24, -8], [-24, -15, 5, 24], [-6, 5, -24, -12]] },
      { kind: 'kapok', n: 48, scale: [0.8, 1.35], area: [[20, 48, -46, 46], [10, 20, -46, -20], [10, 20, 20, 46], [-54, -31, -46, 46]] },
      { kind: 'palm', n: 54, scale: [0.9, 1.6], area: [[17, 32, -40, 40], [10, 17, -40, -18], [10, 17, 18, 40], [-42, -29, -42, 42]] },
      { kind: 'banana', n: 90, scale: [0.9, 1.5], area: [[16, 24, -26, 26], [10, 16, -26, -16], [10, 16, 16, 26], [-36, -28, -36, 36]] },
      { kind: 'victoria', n: 13, scale: [0.9, 1.5], float: true, area: [[0, 6, -13, -3], [1, 6.5, 5, 14], [-13, -7, -9, 1]] },
      { kind: 'tuft', n: 170, scale: [0.9, 1.8], color: 0x5f9a3d, area: [[9.5, 17, -17, 17]] },
      { kind: 'log', n: 5, scale: [0.9, 1.5], area: [[8, 13, -14, 14]] },
    ],
  },
};
