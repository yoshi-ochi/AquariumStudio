import * as THREE from 'three';

/**
 * 近づくと細部：苔の厚みが画面で何ピクセルに見えるかで、層の数を決める。
 *   厚みが数ピクセルしかない遠景では、層を重ねても見分けられないので描かない（岩肌に塗った苔の色だけ）。
 *   目安は「画面の 1 ピクセルあたり 1〜2 層」。層の数は 0・4・8・16・32 の段にして、切り替えの回数を抑える。
 */
export const STEPS = [0, 4, 8, 16, 32];
/** 各段に上がる厚み（ピクセル）。これ未満なら 1 つ下の段 */
const UP_AT = [0, 1.5, 4, 9, 20];
/** 下がるときは、この割合ぶん余計に離れてから（境目で行ったり来たりしない） */
const DOWN_MARGIN = 0.82;

/**
 * 苔の厚み（m）が画面で何ピクセルか。距離は、岩の外接球（中心 center・半径 radius。どちらもワールド）のいちばん手前の点まで。
 * viewportPx：描画先の高さ（端末のピクセル。CSS の高さ × ピクセル比）
 */
export function thicknessPx(camera, center, radius, thickness, viewportPx) {
  if (camera.isOrthographicCamera) return (thickness * viewportPx * camera.zoom) / (camera.top - camera.bottom);
  const dist = Math.max(camera.near, camera.position.distanceTo(center) - radius);
  return (thickness * viewportPx) / (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}

const stepFor = (px) => {
  let i = 0;
  while (i + 1 < STEPS.length && px >= UP_AT[i + 1]) i++;
  return STEPS[i];
};

/** 層の数を決める。prev：今の層の数、max：端末の上限（画質の設定） */
export function pickLayers(px, prev = 0, max = 32) {
  let n = stepFor(px);
  if (n < prev) n = Math.min(prev, stepFor(px / DOWN_MARGIN)); // 下がるのは、余裕をもって下回ってから
  return Math.min(n, max);
}
