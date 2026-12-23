import { zoneAt } from '../building/blueprint.js';
import { REFUND_RATE } from '../management/stageData.js';
import { CATEGORY } from './tankData.js';
import { t } from '../i18n/i18n.js';

/**
 * まとめて撤去の計算（館内レイアウト編集の「まとめて撤去」と、部屋ごとの「クリア」）。
 * 実際に撤去するのは interaction/hallInteraction.js の removeMany。
 */

/** 撤去できない物なら理由を返す */
export const cannotRemove = (manager, o) => (manager.defOf(o).stairs ? t('階段は撤去できません') : '');

/** 物が置いてある部屋の id。壁に埋めた物・壁掛けは中心が壁の裏にあるので、正面の少し手前の部屋にする */
export function roomIdOf(manager, o) {
  const front = o.userData.embed ? manager.defOf(o).size.d / 2 + 0.3 : 0;
  const x = o.position.x + Math.sin(o.rotation.y) * front;
  const z = o.position.z + Math.cos(o.rotation.y) * front;
  return zoneAt(o.userData.floor, x, z)?.id ?? null;
}

/** 部屋にある、撤去できる物 */
export const roomObjects = (manager, zoneId) => [...manager.objects.values()].filter((o) => !cannotRemove(manager, o) && roomIdOf(manager, o) === zoneId);

/** 撤去したときの払い戻し（水槽本体は在庫へ戻るので、水槽内レイアウトの分だけ） */
export function refundOf(manager, o) {
  const def = manager.defOf(o);
  const value = (def.category === CATEGORY.TANK ? 0 : def.price) + (o.userData.clip ? manager.contentsValue(o) : 0);
  return Math.floor(value * REFUND_RATE);
}

/** 確認の画面に出す内訳 */
export function removalSummary(manager, objs, isBreeding = () => false) {
  const tanks = objs.filter((o) => manager.defOf(o).category === CATEGORY.TANK);
  return {
    count: objs.length,
    tanks: tanks.length,
    creatures: tanks.reduce((s, o) => s + Object.values(o.userData.creatures ?? {}).reduce((a, n) => a + n, 0), 0),
    breeding: objs.filter(isBreeding).length, // 繁殖水槽は設備なので、水槽の数には入らない
    refund: objs.reduce((s, o) => s + refundOf(manager, o), 0),
  };
}
