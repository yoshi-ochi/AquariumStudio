import { tracedParts } from '../creatureTraced.js';
import { GLASSCAT } from './glasscat90.js';

/** グラスキャット：輪郭のデータの体とひれを透ける膜にし、背骨・内臓の袋・目・ひげ（1つにまとまった部品）だけを不透明に残す */
function glasscat(c) {
  const parts = tracedParts(c, GLASSCAT.glasscat);
  const solid = parts[1 + GLASSCAT.glasscat.fins.length]; // 体・ひれ・そのほか・胸びれの順に並ぶ
  for (const g of parts) {
    g.userData.photo = true;
    if (g !== solid) Object.assign(g.userData, { clear: true, opacity: 0.34 });
  }
  return { parts, mode: 0 };
}

/** 第90弾（淡水魚B（金魚・グッピー・グラミー・コイの仲間・フグなど））の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md。ほかの24種は輪郭のデータ（creatureAnatomyPhoto90.js） */
export default {
  glasscat,
};
