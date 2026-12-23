import * as a from './frogs83a.js';
import * as b from './frogs83b.js';
import * as c from './frogs83c.js';
import * as n from './newts83.js';

/** 第83弾（両生類30種）の組み立て（id → 関数）。書き方は build.js の先頭 */
export default {
  moriaogaeru: a.moriaogaeru,
  ishikawagaeru: a.ishikawagaeru,
  kajikagaeru: a.kajikagaeru,
  tonosamagaeru: a.tonosamagaeru,
  ottongaeru: a.ottongaeru,
  hikigaeru: a.hikigaeru,
  ieamegaeru: b.ieamegaeru,
  jujimedoku: b.jujimedoku,
  sauvage: b.sauvage,
  glassfrog: b.glassfrog,
  moudokufukiya: b.moudokufukiya,
  ichigoyadoku: b.ichigoyadoku,
  kiobiyadoku: b.kiobiyadoku,
  kiniroade: b.kiniroade,
  kokegaeru: b.kokegaeru,
  tomatogaeru: c.tomatogaeru,
  amefukura: c.amefukura,
  konohagaeru: c.konohagaeru,
  afurikaushi: c.afurikaushi,
  tapioka: c.tapioka,
  oohiki: c.oohiki,
  suzugaeru: c.suzugaeru,
  iboimori: n.iboimori,
  tokyosanshouuo: n.tokyosanshouuo,
  ezosanshouuo: n.ezosanshouuo,
  tigersalamander: n.tigersalamander,
  madaraimori: n.madaraimori,
  greatersiren: n.greatersiren,
  mudpuppy: n.mudpuppy,
  ashinashi: (x) => ({ parts: n.ashinashi(x), mode: 0 }), // 体をくねらせて泳ぐ
};
