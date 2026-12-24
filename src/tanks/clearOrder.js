import { lifeOf } from './tankLod.js';

/** 半透明の生き物の描く順。バックスクリーン（1.8）の後、ガラス（2）の前 */
const AFTER_SCREEN = 1.85;

/**
 * 半透明の生き物（ミズクラゲなど）は深度を書かないので、後から描くバックスクリーンに塗りつぶされて消える。
 * スクリーンを張った水槽では、スクリーンの後に描く（張っていない水槽は、水の層と水面に覆われるよう元の順のまま）
 */
export function orderClearLife(tank) {
  const { back, left, right } = tank.userData.look ?? {};
  const order = [back, left, right].some((s) => s?.alpha > 0.001) ? AFTER_SCREEN : 0;
  lifeOf(tank)?.traverse((m) => {
    if (m.isMesh && m.material.transparent && (m.renderOrder === 0 || m.renderOrder === AFTER_SCREEN)) m.renderOrder = order;
  });
}
