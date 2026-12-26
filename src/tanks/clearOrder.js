import { lifeOf } from './tankLod.js';

/** バックスクリーン（1.8）の後、ガラス（2）の前。水面を先に、半透明の生き物をその後に描く */
const SURFACE_AFTER = 1.82;
const AFTER_SCREEN = 1.85;
const SURFACE = 1.5;

/**
 * 半透明の生き物（ミズクラゲなど）と水面は深度を書かないので、後から描くバックスクリーンに塗りつぶされて消える
 * （水面は、斜め上からのぞいたとき・水面すれすれから見たとき）。
 * スクリーンを張った水槽では、スクリーンの後に描く（張っていない水槽は、水の層と水面に覆われるよう元の順のまま）
 */
export function orderClearLife(tank) {
  const { back, left, right } = tank.userData.look ?? {};
  const screen = [back, left, right].some((s) => s?.alpha > 0.001);
  lifeOf(tank)?.traverse((m) => {
    if (m.isMesh && m.material.transparent && (m.renderOrder === 0 || m.renderOrder === AFTER_SCREEN)) m.renderOrder = screen ? AFTER_SCREEN : 0;
  });
  tank.getObjectByName('body')?.traverse((m) => {
    if (m.name === 'waterSurface') m.renderOrder = screen ? SURFACE_AFTER : SURFACE;
  });
}
