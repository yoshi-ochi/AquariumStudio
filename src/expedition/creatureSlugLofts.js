import { MINO } from './creatureSlugMino.js';
import { janolus, doto } from './creatureSlugJanolus.js';

/** 種ごとに作るウミウシ（第7弾から。共通の部品は creatureSlugLoft.js）：id → 形を返す関数。ここに無い種は、体形ごとの元の作り方（creatureSoft.js）で作る */
export const SLUG_LOFTS = { ...MINO, koyanagi: janolus, hanayagi: janolus, matsukasa: doto };
