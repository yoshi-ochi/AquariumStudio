import { SHARK_MORPHS } from './morphShark.js';
import { REEF_MORPHS } from './morphReef.js';
import { FRESH_MORPHS } from './morphFresh.js';
import { COAST_MORPHS } from './morphCoast.js';
import { JAPAN_MORPHS } from './morphJapan.js';
import { RIVER_MORPHS } from './morphRiver.js';
import { SHELL_MORPHS } from './morphShell.js';

/**
 * 実在が記録されている変色個体・品種。繁殖で生まれる種類（src/breeding/variantKinds.js）と、図鑑の「色違い」の枠になる。
 * key はセーブに残るので、公開した後は変えない。
 * MORPHS = { 種id: [{ key, type, name, src, guess?, paint, eye?, iris?, fins?, view? }, …] }
 *   src … 出典、guess … 記録に書かれておらず推定で決めた所、paint・eye・iris・fins … applyMorph.js、view … 一覧で見せる向き
 * 描くときは buildCreature(c, 'real:<key>')。
 */
/** 塗り方（morph*.js・morphPaint.js・longFin.js）を変えたら上げる。端末に保存した色違いの画像を撮り直す合図 */
export const MORPH_REV = 1;
export const TYPE_NAME = {
  albino: 'アルビノ', leucistic: '白変', xanthic: '黄変', melanistic: '黒化', erythristic: '赤化', cyanistic: '青変',
  piebald: 'まだら白化', color: '色彩型', breed: '改良品種', longfin: 'ロングフィン',
};
export const MORPHS = {};
for (const group of [SHARK_MORPHS, REEF_MORPHS, JAPAN_MORPHS, COAST_MORPHS, RIVER_MORPHS, FRESH_MORPHS, SHELL_MORPHS]) {
  for (const [id, list] of Object.entries(group)) (MORPHS[id] ??= []).push(...list);
}

/** 出典を検索結果で確かめたもの。ここに無いものは Gemini の調べだけで、原典は未確認 */
const CHECKED = {
  galashark: ['albino'], komorizame: ['orange'], nanyoumanta: ['pink'], galapenguin: ['leucistic'], emperorpenguin: ['black'], adelie: ['isabelline'],
  aoumigame: ['albino'], akaumigame: ['leucistic'], hanagondou: ['albino'], otaria: ['leucistic'], minamiottosei: ['piebald'],
  hirame: ['gold', 'albino'], oniokoze: ['gold', 'red'], madako: ['white'], amago: ['albino'], kamuruchi: ['albino'], largemouth: ['gold'],
  alligatorgar: ['black', 'platinum'], oscar: ['albino', 'red', 'lemon', 'longfin', 'longfin_albino'], polypterus: ['platinum'], arowana: ['albino', 'platinum'],
  angelfish: ['albino', 'gold', 'black', 'marble', 'longfin', 'longfin_black'], kijihata: ['white'], kasago: ['albino'], zuwai: ['white', 'piebald', 'blue'],
  taraba: ['blue', 'white'], maaji: ['gold'], ankou: ['yellow'], redtail: ['platinum'], longnosegar: ['black'], bluegill: ['gold'], arapaima: ['platinum'],
};
export const isChecked = (id, key) => Boolean(CHECKED[id]?.includes(key));

export const morphOf = (id, variant) => (variant?.startsWith('real:') ? MORPHS[id]?.find((m) => m.key === variant.slice(5)) ?? null : null);
