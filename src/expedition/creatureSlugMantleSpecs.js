import { CHROMO } from './creatureSlugMantleChromo.js';
import { HYPSELO } from './creatureSlugMantleHypselo.js';
import { GONIO } from './creatureSlugMantleGonio.js';

/** 輪切り式（creatureSlugMantle.js）で作るドーリス類の値。id で引く */
export const MANTLE_SPEC = { ...CHROMO, ...HYPSELO, ...GONIO };
