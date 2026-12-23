import { buildBird } from './creatureBirdBuild.js';
import { SEA } from './creatureBirdSea.js';
import { FOWL } from './creatureBirdFowl.js';
import { WADE } from './creatureBirdWade.js';
import { SHORE } from './creatureBirdShore.js';
import { SONG } from './creatureBirdSong.js';
import { HUNT } from './creatureBirdHunt.js';
import { TROPIC } from './creatureBirdTropic.js';

/** 第56弾の鳥（種 → 寸法の表）。組み立ては creatureBirdBuild.js */
const BIRDS = { ...SEA, ...FOWL, ...WADE, ...SHORE, ...SONG, ...HUNT, ...TROPIC };
export const birdParts = (c, helpers) => BIRDS[c.id] && buildBird(BIRDS[c.id], helpers);
