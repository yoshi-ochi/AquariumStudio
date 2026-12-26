import { getCreature } from './creatureData.js';
import { isSlugCatch } from './speciesCategories.js';
import { allot } from './catchLimit.js';
import { getMethod, waterOf } from './fishingData.js';
import { zoneAt } from '../building/blueprint.js';
import { t } from '../i18n/i18n.js';

/**
 * ウミウシモード：ウミウシ（図鑑のジャンル「ウミウシ」）は、ウミウシ館を解放した人がウミウシモードの調査隊でだけ捕れる。
 * 通常の調査隊はウミウシ以外だけを捕る。採取地は共通で、捕れる種をモードで分ける。
 */
export const isSlugId = (id) => isSlugCatch(getCreature(id));

/** その採取地で、モード（'normal'｜'slug'）で捕れる種の id */
export const catchPool = (dest, mode = 'normal') => (dest?.pool ?? []).filter((id) => (mode === 'slug') === isSlugId(id));

/** その採取地で使える漁法と、それぞれで捕れる種（漁法5つ・1漁法10種まで。catchLimit.js） */
export const methodsAt = (dest, mode = 'normal') => allot(dest.id, catchPool(dest, mode)).map((x) => ({ method: getMethod(x.id, waterOf(dest)), catches: x.catches }));

/** 採取地の達成報酬で数える種（ウミウシは課金で解放するので数えない） */
export const rewardPool = (ids) => ids.filter((id) => !isSlugId(id));

/** ウミウシ館に置いた水槽か（ウミウシだけ入れられる） */
export const inSlugHall = (tank) => !!zoneAt(tank.userData.floor, tank.position.x, tank.position.z)?.slug;
/** その水槽にその種を入れられないときの理由（入れられれば空文字） */
export const slugHallBlock = (tank, id) => (inSlugHall(tank) && !isSlugId(id) ? t('ウミウシ館の水槽にはウミウシだけ入れられます') : '');
