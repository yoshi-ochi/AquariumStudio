// 環境保護区のフィールド（中に入って泳いで見て回る海）の定義。データだけ。景色を作るのは fieldScenery.js
import { isMobile, QUALITY } from '../core/quality.js';
import { SEA_FIELDS } from './fieldDataSea.js';
import { LAND_FIELDS } from './fieldDataLand.js';
import { FRESH_FIELDS } from './fieldDataFresh.js';
import { WILD_FIELDS } from './fieldDataWild.js';
import { iceRelief } from './fieldIce.js';
import { coastInterior } from './fieldCoast.js';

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
 *   sea：水面の波（fieldWaves.js の makeWaves）。hs：有義波高 m、len：波長の幅 m、n：波の数、wind：風の向き rad、spread：向きのばらつき rad、
 *        steep：尖り（Σ Q·k·A）、swell：遠くから来るうねり、surf：岸に寄せて砕ける波の高さ m（fieldShore.js。サンゴ礁は外から来るうねりが礁の縁で砕ける）。値は WMO の海面状態（穏やか Hs 0〜0.5m・小さな波 0.5〜1.25m）を 50m のフィールドに合わせて決めた
 *   air：水の上。top・horizon：空の色（真上・地平）、haze：遠くのかすみ（m）、shallow・deep：上から見た水の色（浅い・深い）、wind：風速の幅 [弱, 強] m/s（fieldWeather.js。波の高さと白波が風で変わる）、clear：真上から見た水面の不透明さ（小さいほど底が透ける）、sun：太陽の向き [x, y, z]
 *   shore：陸の形（fieldLand.js）。'cove'（入り江を囲む浜と丘）・'cay'（サンゴ礁の小さな砂の島）・'rocky'（岩の海岸と崖）・null（陸なし）
 *        sand・grass・rock：陸の色
 *   coast：フィールドの西と北の端に沿うL字の陸（fieldCoast.js）。生き物が上がって歩ける
 */
export const FIELDS = {
  bay: {
    depth: 8, bed: true, fog: 0x55bfc9, deep: 0x2a8fa0, sky: 0xe9fbf6, near: 2, far: 38, sand: [0xefe3bd, 0xd2c08f], hill: 0.25, light: 1.3, rays: 0.1, snow: 260,
    sea: { hs: 0.12, len: [1.5, 7], n: 4, wind: 0.6, spread: 1.2, steep: 0.25, surf: 0.35 },
    air: { top: 0x4a95dd, horizon: 0xd4ecf6, haze: [60, 260], shallow: 0x6cd0c4, deep: 0x23899a, wind: [1.5, 6], clear: 0.62, sun: [0.35, 0.8, -0.5] },
    shore: { kind: 'cove', sand: 0xeadcb4, grass: 0x6f9a4c, rock: 0x8a8173 },
    coast: { w: 16, n: 16, rise: 0.25, wob: 1.5, shelf: [3, 0.9], steep: 5, back: 3, flare: 26 },
    extras: [
      { kind: 'tuft', n: 170, scale: [0.8, 1.6], color: 0x7da04e, area: [[-34, -21, -34, 26], [-21, 26, -34, -21]] },
      { kind: 'log', n: 6, scale: [0.6, 1.2], area: [[-23, -19, -20, 22], [-18, 22, -23, -19]] },
    ],
    decor: [
      { def: 'rock100_brown', n: 22, scale: [3, 8], seeds: 4, at: 'ring', r: [19, 31], solid: true, sink: 0.25 },
      { def: 'rock50_brown', n: 30, scale: [1.5, 4], seeds: 3, at: 'ring', r: [14, 28], solid: true, sink: 0.2 },
      { def: 'amamo', n: 420, scale: [1.6, 2.8], seeds: 3, at: 'patch', patches: 7, pr: 6.5, r: [0, 20] },
      { def: 'hondawara', n: 40, scale: [2, 3.5], seeds: 2, at: 'ring', r: [15, 26] },
    ],
  },
  reef: {
    depth: 12, bed: true, fog: 0x3aa9dc, deep: 0x1670b0, sky: 0xe6f9ff, near: 3, far: 46, sand: [0xf4ecd2, 0xdccfa6], hill: 0.3, light: 1.35, rays: 0.09, snow: 220,
    sea: { hs: 0.14, len: [2, 8], n: 4, wind: -0.4, spread: 1.0, steep: 0.25, surf: 0.9 },
    air: { top: 0x3a8ee6, horizon: 0xd2eefa, haze: [70, 300], shallow: 0x58dce2, deep: 0x1a8fc6, wind: [2, 7], clear: 0.55, sun: [-0.3, 0.85, -0.45] },
    shore: { kind: 'cay', sand: 0xf6efd8, grass: 0x6fa553, rock: 0xbfb49c },
    coast: { w: 16.5, n: 16.5, rise: 0.3, wob: 1.8, shelf: [3, 0.9], steep: 5, back: 1.6, flare: 14, wide: 28 },
    extras: [
      { kind: 'pandanus', n: 22, scale: [0.8, 1.4], area: [[-36, -26, -36, 24], [-26, 24, -36, -26]] },
      { kind: 'tuft', n: 110, scale: [0.8, 1.5], color: 0x7da04e, area: [[-34, -23, -34, 24], [-23, 24, -34, -23]] },
      { kind: 'log', n: 5, scale: [0.6, 1.1], area: [[-23, -19.5, -20, 20], [-18, 20, -23, -19.5]] },
    ],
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
    sea: { hs: 0.5, len: [4, 16], n: 6, wind: 2.2, spread: 0.55, steep: 0.45, surf: 1.3 },
    air: { top: 0x6f9cc4, horizon: 0xdde7ee, haze: [50, 220], shallow: 0x3a978c, deep: 0x15515a, wind: [4, 10], clear: 0.82, sun: [0.5, 0.6, -0.6] },
    shore: { kind: 'rocky', sand: 0x8f897d, grass: 0x56693f, rock: 0x66625c },
    coast: { w: 16, n: 16.5, rise: 0.3, wob: 2, shelf: [2.4, 0.8], steep: 4.5, back: 7, flare: 30 },
    extras: [
      { kind: 'tuft', n: 120, scale: [0.6, 1.2], color: 0x66803f, area: [[-36, -23, -36, 26], [-23, 26, -36, -23]] },
      { kind: 'log', n: 6, scale: [0.6, 1.2], area: [[-23, -19, -20, 22], [-18, 22, -23, -19]] },
    ],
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
    sea: { hs: 0.35, len: [5, 16], n: 5, wind: 1.0, spread: 0.7, steep: 0.45, swell: { hs: 0.9, len: [28, 48], dir: 0.75 } },
    air: { top: 0x2f72d4, horizon: 0xc7e0f3, haze: [80, 340], shallow: 0x1d63a8, deep: 0x0b3a76, wind: [5, 12], clear: 0.9, sun: [0.2, 0.75, -0.6] },
    shore: null,
    decor: [],
  },
  ...SEA_FIELDS,
  ...LAND_FIELDS,
  ...FRESH_FIELDS,
  ...WILD_FIELDS,
};
export const getField = (id) => FIELDS[id] ?? null;

/** 生き物に渡す入れ物の形（水槽の interior と同じ）。陸域は、水槽の「陸」（海獣水槽の interior.land）と同じ形で陸を伝える */
export function fieldInterior(f) {
  if (f.coast) return coastInterior(f);
  if (!f.land) return { shape: 'box', halfW: FIELD.half, halfD: FIELD.half, floorY: f.bed ? f.hill * 1.5 + 0.25 : 0, waterTop: f.ceil ?? f.depth };
  const { r, x0, rise } = f.land;
  // 泳ぐ範囲は水ぎわ（x0）の手前 0.05m まで。離すと、陸の足場へ水から上がれなくなる（lifeShore.js の landSpots）。
  // tankLife.js は swim.halfW を 0.86 倍して使うので、そのぶん広く渡す
  const cx = (x0 - r) / 2;
  return {
    shape: 'box', halfW: r, halfD: r, floorY: 0.05, waterTop: f.depth,
    swim: { cx, halfW: (x0 - 0.05 - cx) / 0.86 },
    land: { x0, x1: r, hz: r, y: f.depth + rise, relief: f.polar ? iceRelief(f) : null, nests: f.land.nests ?? null }, // relief：陸の起伏（足の高さ）
  };
}
