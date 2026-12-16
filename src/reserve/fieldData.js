// 環境保護区のフィールド（中に入って泳いで見て回る海）の定義。データだけ。景色を作るのは fieldScenery.js
import { isMobile, QUALITY } from '../core/quality.js';

/** フィールドは 50m 四方。泳げるのは端から MARGIN 内側まで、底から FLOOR_GAP・水面から TOP_GAP 離れた範囲 */
export const FIELD = { size: 50, half: 25, margin: 1.2, floorGap: 1.1, topGap: 0.5 };

/** 1つのフィールドに出す群れ（インスタンス描画）の合計の上限（匹）。数そのものには上限が無く、超えた分は種の数の割合で間引いて見せる */
export const fieldSchoolMax = () => (isMobile || QUALITY.low ? 3000 : 10000);

/**
 * 区画 id → フィールド。
 *   depth：水深（m）。bed：底を描くか（外洋は底が見えない）
 *   fog：遠くがかすむ色、deep：見下ろした先の色、sky：水面の明るい所の色、near・far：かすみ始め・見えなくなる距離（m）
 *   sand：底の色（2色を混ぜる）、hill：底の起伏（m）、light：明るさ、rays：光の筋の濃さ、snow：漂う粒の数
 *   decor：置く物（順に置く。あとの物は前に置いた岩の上にも乗る）
 *     def：水槽内の置き物の定義 id（tanks/tankData.js。同じ形を拡大して使う）、n：数、scale：倍率の幅、seeds：形の種類
 *     at：'ring'（中心から r[0]〜r[1] m の輪）・'patch'（かたまり。patches 個の中心から pr m 以内）・'any'（全体）
 *     solid：岩（泳ぐ人が通り抜けない・ほかの物が上に乗る）、sink：地面に埋める割合
 */
export const FIELDS = {
  bay: {
    depth: 8, bed: true, fog: 0x55bfc9, deep: 0x2a8fa0, sky: 0xe9fbf6, near: 2, far: 38, sand: [0xefe3bd, 0xd2c08f], hill: 0.25, light: 1.3, rays: 0.1, snow: 260,
    decor: [
      { def: 'rock100_brown', n: 22, scale: [3, 8], seeds: 4, at: 'ring', r: [19, 31], solid: true, sink: 0.25 },
      { def: 'rock50_brown', n: 30, scale: [1.5, 4], seeds: 3, at: 'ring', r: [14, 28], solid: true, sink: 0.2 },
      { def: 'amamo', n: 420, scale: [1.6, 2.8], seeds: 3, at: 'patch', patches: 7, pr: 6.5, r: [0, 20] },
      { def: 'hondawara', n: 40, scale: [2, 3.5], seeds: 2, at: 'ring', r: [15, 26] },
    ],
  },
  reef: {
    depth: 12, bed: true, fog: 0x3aa9dc, deep: 0x1670b0, sky: 0xe6f9ff, near: 3, far: 46, sand: [0xf4ecd2, 0xdccfa6], hill: 0.3, light: 1.35, rays: 0.09, snow: 220,
    decor: [
      { def: 'rock100_base', n: 26, scale: [3, 7], seeds: 4, at: 'patch', patches: 8, pr: 5, r: [6, 22], solid: true, sink: 0.3 },
      { def: 'rock100', n: 16, scale: [2, 5], seeds: 4, at: 'patch', patches: 8, pr: 6, r: [6, 22], solid: true, sink: 0.3 },
      { def: 'acropora', n: 130, scale: [3, 7], seeds: 4, at: 'patch', patches: 8, pr: 6.5, r: [6, 22] },
      { def: 'porites', n: 70, scale: [2.5, 6], seeds: 3, at: 'patch', patches: 8, pr: 7, r: [6, 22] },
      { def: 'montipora', n: 70, scale: [3, 6], seeds: 3, at: 'patch', patches: 8, pr: 6.5, r: [6, 22] },
      { def: 'brain', n: 50, scale: [3, 6], seeds: 2, at: 'patch', patches: 8, pr: 7, r: [6, 22] },
      { def: 'pocillopora', n: 60, scale: [3, 5], seeds: 3, at: 'patch', patches: 8, pr: 6.5, r: [6, 22] },
      { def: 'sarcophyton', n: 40, scale: [3, 5], seeds: 2, at: 'patch', patches: 8, pr: 7, r: [6, 22] },
      { def: 'akayagi', n: 36, scale: [4, 7], seeds: 2, at: 'patch', patches: 8, pr: 6, r: [6, 22] },
    ],
  },
  kelp: {
    depth: 16, bed: true, fog: 0x2c8a78, deep: 0x154f4a, sky: 0xd9f5dc, near: 2, far: 34, sand: [0x8f8a72, 0x6b6a58], hill: 0.5, light: 1.05, rays: 0.13, snow: 320,
    decor: [
      { def: 'rock100_dark', n: 34, scale: [2.5, 7], seeds: 4, at: 'any', r: [3, 30], solid: true, sink: 0.3 },
      { def: 'rock100_gray', n: 26, scale: [1.5, 4], seeds: 4, at: 'any', r: [3, 30], solid: true, sink: 0.25 },
      { def: 'kelp', n: 150, scale: [6, 9.5], seeds: 4, at: 'patch', patches: 12, pr: 7, r: [4, 26] },
      { def: 'kajime', n: 130, scale: [2, 3.5], seeds: 3, at: 'any', r: [2, 28] },
      { def: 'konbu', n: 70, scale: [3, 5], seeds: 2, at: 'any', r: [2, 28] },
    ],
  },
  offshore: {
    depth: 40, bed: false, fog: 0x1565b0, deep: 0x04234f, sky: 0xcfeeff, near: 4, far: 60, sand: [0, 0], hill: 0, light: 1.1, rays: 0.16, snow: 420,
    decor: [],
  },
};
export const getField = (id) => FIELDS[id] ?? null;
