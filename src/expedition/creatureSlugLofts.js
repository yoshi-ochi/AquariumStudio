import { MINO } from './creatureSlugMino.js';
import { janolus, doto } from './creatureSlugJanolus.js';
import { TAMBJA } from './creatureSlugTambja.js';
import { BORNELLA } from './creatureSlugBornella.js';
import { SAP } from './creatureSlugSap.js';
import { HEAD } from './creatureSlugHead.js';
import { HARE } from './creatureSlugHare.js';
import { ARMINA } from './creatureSlugArmina.js';
import { POLY_A } from './creatureSlugPolyA.js';
import { POLY_B } from './creatureSlugPolyB.js';
import { CLADO } from './creatureSlugClado.js';
import { SAP_B } from './creatureSlugSapB.js';
import { HEAD_B } from './creatureSlugHeadB.js';
import { BLADE } from './creatureSlugBlade.js';
import { POLY_C } from './creatureSlugPolyC.js';
import { HEAD_C } from './creatureSlugHeadC.js';
import { SAP_C } from './creatureSlugSapC.js';
import { BIG_CERAS } from './creatureSlugBigCeras.js';
import { misugai } from './creatureSlugHydatina.js';

/** 種ごとに作るウミウシ（第7弾から。共通の部品は creatureSlugLoft.js）：id → 形を返す関数。ここに無い種は、体形ごとの元の作り方（creatureSoft.js）で作る */
export const SLUG_LOFTS = { ...MINO, ...TAMBJA, ...BORNELLA, ...SAP, ...HEAD, ...HARE, ...ARMINA, ...POLY_A, ...POLY_B, ...BLADE, ...CLADO, ...SAP_B, ...HEAD_B, ...POLY_C, ...HEAD_C, ...SAP_C, ...BIG_CERAS, misugai, koyanagi: janolus, hanayagi: janolus, matsukasa: doto };
