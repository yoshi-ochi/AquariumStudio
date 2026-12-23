/**
 * 海域のフィールド（海山・クジラの回廊・流氷の海・海溝の縁）。項目の意味は fieldData.js の FIELDS の説明と同じ。足すもの：
 *   terrain：底の形を丸ごと決める（fieldTerrain.js）。abyss：深い所ほど溶け込む色（崖の下の暗がり）
 *   extras：景色の部品（fieldExtras.js）。skyline：水平線の山や島。startY：入るときの高さ（底から m。省くと 5 まで）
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
    extras: [{ kind: 'krill', swarms: 7, n: 520 }],
    startY: 30, // クジラとオキアミのいる深さから始める
    skyline: { color: 0x3d5f7a, snow: null, peaks: [[-0.5, 0.5, 12], [-0.34, 0.2, 7], [2.3, 0.35, 9]] },
  },
  icefloe: {
    depth: 16, bed: true, fog: 0x2f6f7e, deep: 0x0a2733, sky: 0xe4f4f6, near: 2, far: 36, sand: [0x6f7068, 0x4a4c48], hill: 0.45, light: 1.2, rays: 0.09, snow: 620,
    sea: { hs: 0.08, len: [3, 9], n: 4, wind: 1.6, spread: 0.8, steep: 0.2 },
    air: { top: 0x93aec4, horizon: 0xe8eff3, haze: [60, 250], shallow: 0x3f7f8c, deep: 0x17414f, wind: [2, 6], clear: 0.88, sun: [0.5, 0.35, -0.75] },
    shore: null,
    decor: [
      { def: 'rock100_dark', n: 30, scale: [1.5, 5], seeds: 4, at: 'any', r: [3, 30], solid: true, sink: 0.35 },
      { def: 'konbu', n: 130, scale: [3, 6], seeds: 2, at: 'patch', patches: 8, pr: 5, r: [4, 26] },
      { def: 'tengusa', n: 90, scale: [2, 4], seeds: 2, at: 'any', r: [2, 28] },
    ],
    extras: [{ kind: 'floes', n: 110, r: 75 }],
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
};
