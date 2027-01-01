// 環境保護区の区画ごとに、保護できる生き物の決まり（計算だけ）
import { getCreature } from '../expedition/creatureData.js';
import { behaviorOf } from '../expedition/behaviorData.js';
import { waterNeed } from '../expedition/waterNeed.js';
import { FORMS } from '../expedition/creatureForms.js';
import { getField } from './fieldData.js';
import { isDeep, isFresh, isPolar, isSunken } from './habitatData.js';
import { t } from '../i18n/i18n.js';

/** 沖の海面で休み、陸の無い海域でも暮らせる海鳥。ほかの鳥（岸で羽を乾かすウ・ペリカン、カモ・ハクチョウ、陸の鳥）は、陸のある区画だけ */
const PELAGIC = new Set([
  'albatross', 'umineko', 'yurikamome', 'puffin', 'nishitsunomedori', 'etopirika', 'umigarasu', 'keimafuri', 'aoashi', 'shirokatsuodori', 'ajisashi', 'nettaicho', 'gunkandori',
]);
/** 水辺の生き物のうち、陸に上がらず一生を水の中で過ごすもの */
const NEVER_ASHORE = new Set(['rakko']);

/** 体の形ごとの、水深に対する長さの上限。細長い体は曲げて泳げるので長くてよい */
const LONG = { base: 1, slim: 2, shore: 7, upright: 0.6 };
const SLIM = new Set(['eel', 'ribbon', 'needle', 'lancet', 'reptile']);
/** 体の高さは、水深のこの割合まで */
const TALL = 0.6;

const landless = (f) => !f.coast && !f.land;

/** 陸の無い海域で暮らせるか：水の中の生き物と、沖の海鳥・ラッコ */
const atSea = (c) => waterNeed(c.id) === 'water' ? c.form !== 'bird' : PELAGIC.has(c.id) || NEVER_ASHORE.has(c.id);

/** 水深 depth の区画に収まる大きさか。陸で暮らす種と鳥は水深で決めない。陸を歩き水に浸かる種（ワニ・カバなど）は緩くする */
function roomy(c, depth) {
  const { mode } = behaviorOf(c);
  if (waterNeed(c.id) === 'land' || mode === 'wade') return true;
  if (mode === 'herp' && waterNeed(c.id) === 'shore') return c.len <= depth * LONG.shore;
  const k = mode === 'vertical' ? LONG.upright : SLIM.has(c.form) ? LONG.slim : LONG.base;
  return c.len <= depth * k && c.len * (FORMS[c.form]?.h ?? 0.2) <= depth * TALL;
}

/** その区画で新しく保護できる生き物か（前から居る種は、合わなくなっても戻すことはできる） */
export function canProtect(parcel, id) {
  const c = getCreature(id);
  const f = parcel && getField(parcel.id);
  if (!c || !f || !roomy(c, f.room ?? f.depth)) return false;
  if (f.room) return isSunken(c, waterNeed(id));
  if (f.sunless) return isDeep(c, waterNeed(id));
  if (f.fresh) return isFresh(c, waterNeed(id));
  if (f.polar) return isPolar(c);
  return !landless(f) || atSea(c);
}

/** 保護できる生き物の説明（一覧の上に出す） */
export function fitText(parcel) {
  const f = getField(parcel.id);
  if (f.room) return t('水から出ずに暮らす生き物を保護できます。天井が低いので、{0}mに収まらない大きな生き物は入れません。', [f.room]);
  if (f.sunless) return t('深海で暮らす生き物だけを保護できます。');
  if (f.fresh) return t('淡水で暮らす生き物と、陸・空の生き物を保護できます。水深{0}mに収まらない大きな生き物は入れません。', [f.depth]);
  if (f.polar) return t('海の生き物と、ペンギン・海獣・海鳥を保護できます。水深{0}mに収まらない大きな生き物は入れません。', [f.depth]);
  return landless(f) ? t('海の中で暮らす生き物と、沖で暮らす海鳥を保護できます。') : t('海・陸・空の生き物を保護できます。水深{0}mに収まらない大きな生き物は入れません。', [f.depth]);
}
