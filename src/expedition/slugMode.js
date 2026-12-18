import { getCreature } from './creatureData.js';
import { categoryOf } from './speciesCategories.js';
import { zoneAt } from '../building/blueprint.js';
import { t } from '../i18n/i18n.js';

/**
 * ウミウシモード：ウミウシ（図鑑のジャンル「ウミウシ」）は、ウミウシ館を解放した人がウミウシモードの調査隊でだけ捕れる。
 * 通常の調査隊はウミウシ以外だけを捕る。採取地は共通で、捕れる種をモードで分ける。
 */
// クリオネ（体形 clione）は図鑑ではウミウシだが、よく知られた種なので通常の調査隊でも捕れるようにする（2026-12-02 ユーザー判断）
export const isSlugId = (id) => {
  const c = getCreature(id);
  return !!c && c.form !== 'clione' && categoryOf(c) === 'slug';
};

/** その採取地で、モード（'normal'｜'slug'）で捕れる種の id */
export const catchPool = (dest, mode = 'normal') => (dest?.pool ?? []).filter((id) => (mode === 'slug') === isSlugId(id));

/** 採取地の達成報酬で数える種（ウミウシは課金で解放するので数えない） */
export const rewardPool = (ids) => ids.filter((id) => !isSlugId(id));

/** ウミウシ館に置いた水槽か（ウミウシだけ入れられる） */
export const inSlugHall = (tank) => !!zoneAt(tank.userData.floor, tank.position.x, tank.position.z)?.slug;
/** その水槽にその種を入れられないときの理由（入れられれば空文字） */
export const slugHallBlock = (tank, id) => (inSlugHall(tank) && !isSlugId(id) ? t('ウミウシ館の水槽にはウミウシだけ入れられます') : '');
