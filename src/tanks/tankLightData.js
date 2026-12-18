import { t as tr } from '../i18n/i18n.js';
/**
 * 水槽ライトの種類（見た目の設定 look.light.type）。どの種類も水槽ごとの光源は SpotLight 1灯だけで、
 * 種類を替えても灯数が変わらない（マテリアルの作り直しが起きない）。
 * 古いセーブ（type なし）は、いまの1本の蛍光灯 'tube' として読む。
 */
export const LIGHT_TYPES = [
  { id: 'tube', label: tr('蛍光灯'), note: tr('端から端まで1本の蛍光灯。水槽の中央を照らす') },
  { id: 'rim', label: tr('縁どり'), note: tr('水槽の縁の上を囲む枠の照明。全体をむらなく照らし下ろす') },
  { id: 'pendant', label: tr('吊り下げ'), note: tr('天井から吊るした平たい育成ライト。高い位置から広く照らす') },
  { id: 'spots', label: tr('スポット'), note: tr('レールに並べた小さなスポットライト。光の筋が水中に差し込む') },
];

export const DEFAULT_LIGHT_TYPE = 'tube';

/** 保存値を種類の id にそろえる（知らない値・古いセーブは蛍光灯） */
export const lightTypeOf = (type) => (LIGHT_TYPES.some((t) => t.id === type) ? type : DEFAULT_LIGHT_TYPE);
