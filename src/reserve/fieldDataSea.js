/**
 * 海域のフィールド（海山・クジラの回廊・流氷の海・海溝の縁・深海）。項目の意味は fieldData.js の FIELDS の説明と同じ。足すもの：
 *   terrain：底の形を丸ごと決める（fieldTerrain.js）。abyss：深い所ほど溶け込む色（崖の下の暗がり）
 *   extras：景色の部品（fieldExtras.js）。skyline：水平線の山や島。startY：入るときの高さ（底から m。省くと 5 まで）
 *   sunless：日の光が届かない（水面・光の筋・太陽を描かず、泳ぐ人のライトで照らす。深海の種だけが入る）。ceil：泳げる高さの上限（底から m）
 *   room：洞窟の高さ（m）。生き物はこの高さに収まる、水から出ない種だけが入る（parcelFit.js）
 */
export const SEA_FIELDS = {
  seamount: {
    depth: 22, bed: true, fog: 0x11608f, deep: 0x041a36, sky: 0xd4f0ff, near: 3, far: 50, sand: [0x8d8a80, 0x5d5c58], hill: 0.3, light: 1.15, rays: 0.12, snow: 900,
    sea: { hs: 0.4, len: [5, 16], n: 5, wind: -1.2, spread: 0.7, steep: 0.4, swell: { hs: 0.6, len: [24, 44], dir: -1.0 } },
    air: { top: 0x2f72d4, horizon: 0xc7e0f3, haze: [80, 340], shallow: 0x1f6fa4, deep: 0x0c3d70, wind: [4, 10], clear: 0.9, sun: [-0.25, 0.8, -0.5] },
    shore: null,
    terrain: { kind: 'guyot', edge: 27.5 },
    abyss: 0x031226,
    decor: [
      // 中ほどの尖った岩（根）。流れの当たる所にヤギ・ウミトサカが付く
      { def: 'rock100_dark', n: 26, scale: [3, 7.5], seeds: 4, at: 'patch', patches: 5, pr: 3.5, r: [4, 17], solid: true, sink: 0.2 },
      { def: 'rock100_gray', n: 40, scale: [1.2, 3], seeds: 4, at: 'any', r: [0, 28], solid: true, sink: 0.3 },
      { def: 'akayagi', n: 90, scale: [3.5, 8], seeds: 2, at: 'patch', patches: 5, pr: 5, r: [4, 17] },
      { def: 'junceella', n: 110, scale: [3, 7], seeds: 2, at: 'patch', patches: 5, pr: 6, r: [4, 17] },
      { def: 'tubastraea', n: 70, scale: [3, 6], seeds: 3, at: 'patch', patches: 5, pr: 4, r: [4, 17] },
      { def: 'sarcophyton', n: 30, scale: [3, 5], seeds: 2, at: 'ring', r: [3, 24] },
    ],
  },
  whale: {
    depth: 45, bed: false, fog: 0x14558f, deep: 0x021a3c, sky: 0xd2ecff, near: 5, far: 75, sand: [0, 0], hill: 0, light: 1.15, rays: 0.2, snow: 320,
    sea: { hs: 0.3, len: [5, 15], n: 5, wind: 0.3, spread: 0.6, steep: 0.4, swell: { hs: 1.3, len: [36, 64], dir: 0.2 } },
    air: { top: 0x3b86de, horizon: 0xd6e9f6, haze: [90, 380], shallow: 0x2269a0, deep: 0x0c3668, wind: [4, 11], clear: 0.92, sun: [0.45, 0.55, -0.7] },
    shore: null,
    decor: [],
    startY: 30, // クジラのいる深さから始める
    skyline: { color: 0x3d5f7a, snow: null, peaks: [[-0.5, 0.5, 12], [-0.34, 0.2, 7], [2.3, 0.35, 9]] },
  },
  icefloe: {
    depth: 16, bed: true, fog: 0x2f6f7e, deep: 0x0a2733, sky: 0xe4f4f6, near: 2, far: 36, sand: [0x6f7068, 0x4a4c48], hill: 0.45, light: 1.2, rays: 0.09, snow: 620,
    sea: { hs: 0.08, len: [3, 9], n: 4, wind: 1.6, spread: 0.8, steep: 0.2 },
    air: { top: 0x93aec4, horizon: 0xe8eff3, haze: [60, 250], shallow: 0x3f7f8c, deep: 0x17414f, wind: [2, 6], clear: 0.88, sun: [0.5, 0.35, -0.75] },
    shore: { kind: 'ice', sand: 0xf3f8fb, grass: 0xe9f1f6, rock: 0x8d9aa3 },
    coast: { w: 15, n: 15.5, rise: 0.3, wob: 1.6, shelf: [1.5, 0.9], steep: 4.5, back: 5 },
    decor: [
      { def: 'rock100_dark', n: 30, scale: [1.5, 5], seeds: 4, at: 'any', r: [3, 30], solid: true, sink: 0.35 },
    ],
    extras: [{ kind: 'floes', n: 80, r: 75, ridge: 60 }],
    skyline: { color: 0x6d8494, snow: 0xf4f8fa, peaks: [[3.14, 0.9, 30], [2.6, 0.6, 22], [3.75, 0.7, 26], [2.05, 0.4, 14], [4.35, 0.45, 16]] },
  },
  trench: {
    depth: 30, bed: true, fog: 0x0d3f66, deep: 0x01060f, sky: 0xbfe2f5, near: 3, far: 52, sand: [0x77746a, 0x4c4b48], hill: 0.35, light: 1.05, rays: 0.1, snow: 700,
    sea: { hs: 0.35, len: [5, 16], n: 5, wind: 2.6, spread: 0.7, steep: 0.4, swell: { hs: 0.7, len: [30, 52], dir: 2.4 } },
    air: { top: 0x2c66bb, horizon: 0xbcd6ea, haze: [80, 340], shallow: 0x195a92, deep: 0x08305c, wind: [4, 11], clear: 0.92, sun: [0.3, 0.75, -0.55] },
    shore: null,
    terrain: { kind: 'trench', edge: 26.5 },
    abyss: 0x01050c,
    decor: [
      // 縁に沿った岩の段（西と北）
      { def: 'rock100_dark', n: 30, scale: [2.5, 6], seeds: 4, at: 'rect', area: [[-27, -23, -26, 26], [-26, 26, -27, -23]], solid: true, sink: 0.35 },
      { def: 'rock100_gray', n: 40, scale: [1, 3.5], seeds: 4, at: 'any', r: [3, 26], solid: true, sink: 0.35 },
      { def: 'junceella', n: 50, scale: [3, 6], seeds: 2, at: 'rect', area: [[-25, -20, -24, 24], [-24, 24, -25, -20]] },
      { def: 'tubastraea', n: 40, scale: [2.5, 5], seeds: 3, at: 'rect', area: [[-25, -20, -24, 24], [-24, 24, -25, -20]] },
    ],
  },
  deep: {
    sunless: true, ceil: 24,
    depth: 60, bed: true, fog: 0x04121f, deep: 0x01050b, sky: 0x6ba6cc, near: 2, far: 30, sand: [0x8a8578, 0x5a5850], hill: 0.5, light: 0.5, rays: 0, snow: 520,
    sea: { hs: 0.1, len: [5, 16], n: 1, wind: 0, spread: 0, steep: 0 },
    air: { top: 0x04121f, horizon: 0x04121f, haze: [2, 30], shallow: 0x04121f, deep: 0x01050b, wind: [0, 1], clear: 1, sun: [0, 1, 0.1] },
    shore: null,
    startY: 3.5,
    decor: [
      { def: 'rock100_dark', n: 30, scale: [2, 6], seeds: 4, at: 'patch', patches: 6, pr: 5, r: [7, 23], solid: true, sink: 0.35 },
      { def: 'rock100_lava', n: 36, scale: [1, 3.5], seeds: 4, at: 'any', r: [3, 28], solid: true, sink: 0.45 },
      { def: 'rock50_dark', n: 60, scale: [0.6, 1.8], seeds: 3, at: 'any', r: [0, 28], solid: true, sink: 0.4 },
    ],
    extras: [{ kind: 'vents', groups: 4, n: 15, r: [8, 18], scale: [0.7, 1.9] }],
  },
  cave: {
    sunless: true, ceil: 8.6, room: 9,
    depth: 24, bed: true, fog: 0x0a1f26, deep: 0x020a0d, sky: 0x8fc4cf, near: 3, far: 40, sand: [0xb5a585, 0x857659], hill: 0.45, light: 0.75, rays: 0, snow: 160,
    sea: { hs: 0.1, len: [5, 16], n: 1, wind: 0, spread: 0, steep: 0 },
    air: { top: 0x0a1f26, horizon: 0x0a1f26, haze: [3, 40], shallow: 0x0a1f26, deep: 0x020a0d, wind: [0, 1], clear: 1, sun: [0, 1, 0.1] },
    shore: null,
    startY: 3.2,
    terrain: { kind: 'cave', edge: 23.8, wall: 15 },
    abyss: 0x0a1f26,
    decor: [
      { def: 'rock100_brown', n: 26, scale: [1.5, 4], seeds: 4, at: 'rect', area: [[-25, -19, -24, 24], [19, 25, -24, 24], [-20, 20, -25, -19]], solid: true, sink: 0.35 },
      { def: 'rock50_brown', n: 26, scale: [0.6, 1.8], seeds: 3, at: 'any', r: [2, 24], solid: true, sink: 0.35 },
    ],
    extras: [{ kind: 'cave', roof: 9.4, n: 130, up: 46, pillars: 8, hole: [-6, -7, 3.2] }],
  },
};
