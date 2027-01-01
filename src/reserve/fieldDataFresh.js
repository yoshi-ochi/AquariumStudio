/**
 * 淡水域のフィールド（清流・河川）。項目の意味は fieldData.js・fieldDataLand.js の説明と同じ。足すもの：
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
};
