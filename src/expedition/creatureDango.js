import { Fine } from './creatureFine.js';
import { LEN, X0, Y0 } from './creatureDangoData.js';
import { buildBody, buildCrest } from './creatureDangoBody.js';
import { buildFins, buildPectorals, buildDisc, buildEyes, buildMouth, buildTubes, buildDots } from './creatureDangoParts.js';

/**
 * ダンゴウオのモデル（ユーザーの指示で、ほかの種と別の作り方にした種。2026-12-02）。
 * 写真のトレースと面ごとの塗り分けは使わず、なめらかな曲面に明暗と模様を頂点ごとに焼き込む。面の数は約2000枚。
 * 顔は可愛く見せる配分にしてある（大きな目・小さく上がった口・ほおの赤み）。
 * 寸法と色は creatureDangoData.js、体は creatureDangoBody.js、部品は creatureDangoParts.js。
 */
const toModel = ([x, y, z]) => [0.5 - (x - X0) / LEN, -(y - Y0) / LEN, z / LEN];

/** sex：'male'（緑・とさかが高い）／'female'（桃色・とさかが低い）。返すのは [不透明の部品, 透ける膜（ひれ）] */
export function dangoParts(sex = 'male') {
  const solid = new Fine(toModel);
  const film = new Fine(toModel);
  buildBody(solid, sex);
  buildCrest(solid, sex);
  buildDisc(solid, sex);
  buildEyes(solid, sex);
  buildMouth(solid, sex);
  buildTubes(solid, sex);
  buildDots(solid, sex);
  buildFins(film, sex);
  buildPectorals(film, sex);
  return [solid.toGeometry(), film.toGeometry({ clear: true, opacity: 0.6 })];
}
