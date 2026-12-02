import { Fine } from './creatureFine.js';
import { LEN, X0, Y0 } from './creatureDangoData.js';
import { buildBody, buildCrest } from './creatureDangoBody.js';
import { buildFins, buildPectorals, buildDisc, buildEyes, buildMouth, buildTubes, buildDots } from './creatureDangoParts.js';

/**
 * ダンゴウオの精密モデル（ユーザーの指示で、モデリングの条件をすべて外して作り込んだ種。2026-12-02）。
 * ほかの種のような面ごとの塗り分け・面の数の目安・写真のトレースは使わず、細かい格子のなめらかな曲面に
 * 明暗と模様を頂点ごとに焼き込む。寸法と色は creatureDangoData.js、体は creatureDangoBody.js、部品は creatureDangoParts.js。
 * 離れて見るときは、粗いトレース版（creatureAnatomyPhoto27.js）に切り替わる（creatureBuilder.js）。
 */
const toModel = ([x, y, z]) => [0.5 - (x - X0) / LEN, -(y - Y0) / LEN, z / LEN];

/** sex：'male'（緑・とさかが高い）／'female'（桃色・とさかが低い）。返すのは [不透明の部品, 透ける膜] */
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
  buildFins(solid, film, sex);
  buildPectorals(solid, film, sex);
  return [solid.toGeometry(), film.toGeometry({ clear: true, opacity: 0.55 })];
}
