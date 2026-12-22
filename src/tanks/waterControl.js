import { applyWater, snapLevel, waterLevelOf, isDry, WATER_STEP } from './waterLevel.js';
import { updateCareVisual } from './tankCleaning.js';
import { syncLife, shallowSpecies, waterDepth } from '../expedition/tankLife.js';
import { landSpecies, waterSpecies } from '../expedition/waterNeed.js';
import { groundY } from '../expedition/lifeShore.js';
import { getCreature } from '../expedition/creatureData.js';
import { t } from '../i18n/i18n.js';

/**
 * 水位の設定パネル（水槽の詳細パネル・編集シートの「見た目」タブ）と、水位を変えたときの作り直し。
 * スライダーは data-param="water-level"（TankCustomizer が受け取って setWaterLevel を呼ぶ）
 */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const names = (ids) => ids.map((id) => esc(getCreature(id).name)).join(t('・'));

/** 水位を変えて、水・水面・泳ぐ範囲・濁りを作り直す。水が要る生き物のいる水槽は水を抜けない（5%まで）。実際の水位を返す */
export function setWaterLevel(tank, level) {
  if (!tank?.userData.clip) return null;
  let lv = snapLevel(level);
  if (lv === 0 && waterSpecies(tank).length) lv = WATER_STEP;
  if (lv === tank.userData.waterLevel) return lv;
  tank.userData.waterLevel = lv;
  applyWater(tank);
  updateCareVisual(tank);
  if (tank.userData.creatures) syncLife(tank);
  return lv;
}

/** 水面から出ている足場（陸・岩）があるか */
function hasFooting(tank) {
  const ctx = tank.getObjectByName('life')?.userData.ctx;
  if (!ctx) return false;
  const { hx, hz, cx, surf } = ctx.box.whole ?? ctx.box;
  for (let i = 0; i < 144; i++) {
    const x = cx + hx * (((i % 12) + 0.5) / 6 - 1);
    if (groundY(ctx, x, hz * ((Math.floor(i / 12) + 0.5) / 6 - 1)) >= surf) return true;
  }
  return false;
}

/** 水位の注意書き（水なし・浅すぎる生き物・陸の無い水槽の陸の生き物） */
export function waterNote(tank, blocked = false) {
  if (isDry(tank)) return `<p class="note warn">${t('水を抜いています。入れられるのは陸の生き物だけです（ほかの生き物は、水位を上げると展示できます）')}</p>`;
  const parts = [];
  if (blocked) parts.push(`<p class="note warn">${t('水が必要な生き物（{0}）がいるので、水を抜けません（先に展示をやめてください）', [names(waterSpecies(tank))])}</p>`);
  const low = shallowSpecies(tank);
  if (low.length) {
    parts.push(`<p class="note warn">${t('⚠ 水深 {0}cm：{1} の体高より浅く、幸福度が下がります', [Math.round(waterDepth(tank) * 100), names(low)])}</p>`);
  }
  const land = landSpecies(tank);
  if (land.length && !hasFooting(tank)) parts.push(`<p class="note">${t('{0} は陸の生き物です。水を抜くか、水面から出る陸を置くと、陸で過ごせます', [names(land)])}</p>`);
  return parts.join('');
}

/** 水位のセクション（0〜100%、5%刻み） */
export function waterSection(tank, slider) {
  const lv = waterLevelOf(tank);
  return `<div class="section"><h4>${t('水位')}</h4>
    ${slider('water-level', t('水位'), 0, 1, WATER_STEP, Math.round(lv / WATER_STEP) * WATER_STEP, 'water')}
    <div data-water-note>${waterNote(tank)}</div></div>`;
}

/** 開いているパネルの注意書きを書き換える（スライダー操作中は再描画しない） */
export function refreshWaterNote(tank, blocked) {
  for (const el of document.querySelectorAll('[data-water-note]')) el.innerHTML = waterNote(tank, blocked);
}
