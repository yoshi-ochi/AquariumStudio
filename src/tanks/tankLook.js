import * as THREE from 'three';
import { MATERIALS } from './materials.js';
import { tunnelDims, tunnelShape } from './tunnelShape.js';
import { applySand } from './sandLook.js';
import { buildTankLight } from './tankLights.js';
import { DEFAULT_LIGHT_TYPE, lightTypeOf } from './tankLightData.js';
import { normalizeLand } from './landData.js';
import { applyPoolLand } from './poolLand.js';
import { orderClearLife } from './clearOrder.js';
import { applyFlow, defaultFlow, normalizeFlow } from './tankFlow.js';

/**
 * 水槽ごとの見た目：背面・左右側面のバックスクリーン（色＋透明度）、フレーム（あり＋色／フレームレス）、水槽用ライト。
 * look = {
 *   back|left|right|bottom: { color: '#rrggbb', alpha: 0..1 },   // alpha 0 = 透明（貼っていないのと同じ）。bottom は水槽の内側の底面
 *   frame: boolean, frameColor: '#rrggbb',
 *   light: { on, type, color, intensity }（type は tankLightData.js の種類。無い古いセーブは蛍光灯）,
 *   sand: { on, type, depth }（depth: 砂の厚さ m。null なら水槽の大きさに合わせた標準）,
 *   caustics: 水面のゆらぎが底に映す光の模様,
 *   flow: { on, dir, strength }（水の流れ。dir は流れていく向き（度）、strength 0.1〜1。tankFlow.js）,
 *   land: { finish, c }（海獣水槽の陸の仕上げ。landData.js の POOL_FINISHES）,
 * }
 */

/** 100色のカラーマップ：無彩色10段 + 色相10 × 明るさ・鮮やかさ9段 */
export const PALETTE = (() => {
  const out = [];
  const c = new THREE.Color();
  for (let i = 0; i < 10; i++) out.push(`#${c.setHSL(0, 0, i / 9).getHexString()}`);
  const tones = [
    [0.9, 0.15], [0.85, 0.25], [0.8, 0.35], [0.75, 0.45], [0.8, 0.55], [0.7, 0.65], [0.55, 0.75], [0.4, 0.82], [0.3, 0.9],
  ];
  for (const [s, l] of tones) {
    for (let h = 0; h < 10; h++) out.push(`#${c.setHSL(h / 10, s, l).getHexString()}`);
  }
  return out;
})();

export const FRAME_COLORS = ['#1d2329', '#f2f2f2', '#9aa3ab', '#6b4a32', '#1f4f8a', '#c9a227'];

export function defaultTankLook() {
  const side = { color: '#1b3a5c', alpha: 0 };
  return {
    back: { ...side },
    left: { ...side },
    right: { ...side },
    bottom: { ...side },
    frame: true,
    frameColor: FRAME_COLORS[0],
    light: { on: false, type: DEFAULT_LIGHT_TYPE, color: '#e8f4ff', intensity: 1.6 }, // 光量は 0.2 刻みの20段階（0.2〜4.0）
    sand: { on: true, type: 'fine', depth: null },
    caustics: true,
    flow: defaultFlow(),
    land: normalizeLand(),
  };
}

/** 旧形式（色の文字列 / null）も受け付けて正規化 */
function normSide(v, d) {
  if (v === null || v === undefined) return { ...d };
  if (typeof v === 'string') return { color: v, alpha: 1 };
  return { color: v.color ?? d.color, alpha: v.alpha ?? d.alpha };
}

export function normalizeLook(look = {}) {
  const d = defaultTankLook();
  return {
    back: normSide(look.back, d.back),
    left: normSide(look.left, d.left),
    right: normSide(look.right, d.right),
    // 以前の「砂なしの底面の色」は、底面の色（不透明）として引き継ぐ
    bottom: look.bottom ? normSide(look.bottom, d.bottom) : look.floorColor ? { color: look.floorColor, alpha: 1 } : { ...d.bottom },
    frame: look.frame ?? d.frame,
    frameColor: look.frameColor ?? d.frameColor,
    light: (() => {
      const l = { ...d.light, ...(look.light ?? {}) };
      l.intensity = Math.min(4, Math.max(0.2, Math.round(l.intensity / 0.2) * 0.2)); // 20段階にそろえる
      l.type = lightTypeOf(l.type);
      return l;
    })(),
    sand: { ...d.sand, ...(look.sand ?? {}) },
    caustics: look.caustics ?? d.caustics,
    flow: normalizeFlow(look.flow),
    land: normalizeLand(look.land),
  };
}

const OFFSET = 0.002; // ガラスの外側に貼る

function disposeTree(o) {
  o.traverse((c) => {
    c.geometry?.dispose();
    c.material?.dispose();
    c.dispose?.();
  });
}

/** 水槽にバックスクリーン・フレーム・ライトを反映（何度呼んでもよい） */
export function applyTankLook(tank, def, lookIn) {
  const look = normalizeLook(lookIn);
  tank.userData.look = look;
  const body = tank.getObjectByName('body');
  applySand(tank, look);
  applyPoolLand(tank, look.land);

  for (const o of [...body.children]) {
    if (!o.name.startsWith('look-')) continue;
    body.remove(o);
    disposeTree(o);
  }

  // フレーム：水槽ごとのマテリアルで色を変える / フレームレスなら非表示
  if (!tank.userData.frameMat) {
    tank.userData.frameMat = MATERIALS.frame.clone();
    tank.userData.frameMat.userData.shared = false;
  }
  const frameMat = tank.userData.frameMat;
  frameMat.color.set(look.frameColor);
  body.traverse((m) => {
    if (!m.userData.rim) return;
    m.visible = look.frame;
    m.material = frameMat;
  });

  // バックスクリーン
  const { w, h, d } = def.size;
  const screen = (side, geo, pos, rotY) => {
    if (side.alpha <= 0.001) return geo.dispose();
    // 水（renderOrder 1）の後・ガラス（2）の前に描いて、水の層で色が薄まらないようにする
    const mat = new THREE.MeshStandardMaterial({
      color: side.color,
      roughness: 0.8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: side.alpha,
      depthWrite: side.alpha > 0.99,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 1.8;
    m.position.copy(pos);
    m.rotation.y = rotY;
    m.name = 'look-screen';
    m.receiveShadow = true;
    body.add(m);
  };
  if (def.shape === 'cylinder') {
    const r = w / 2 + OFFSET;
    screen(look.back, new THREE.CylinderGeometry(r, r, h * 0.94, 48, 1, true, Math.PI / 2, Math.PI), new THREE.Vector3(0, h * 0.53, 0), 0);
  } else if (def.shape === 'disc') {
    screen(look.back, new THREE.CircleGeometry(w / 2, 72), new THREE.Vector3(0, h / 2, -d / 2 - OFFSET), 0);
  } else if (def.shape === 'cross') {
    // 背面にも通路の口があるので、口を避けて貼る
    const { r, straightH } = tunnelDims(def);
    screen(look.back, new THREE.ShapeGeometry(tunnelShape(w, h, r, straightH), 24), new THREE.Vector3(0, 0, -d / 2 - OFFSET), 0);
  } else {
    screen(look.back, new THREE.PlaneGeometry(w, h), new THREE.Vector3(0, h / 2, -d / 2 - OFFSET), 0);
    if (def.shape !== 'tunnel') {
      screen(look.left, new THREE.PlaneGeometry(d, h), new THREE.Vector3(-w / 2 - OFFSET, h / 2, 0), Math.PI / 2);
      screen(look.right, new THREE.PlaneGeometry(d, h), new THREE.Vector3(w / 2 + OFFSET, h / 2, 0), -Math.PI / 2);
    }
  }

  // 水槽用ライト（種類ごとの照明器具 + 下向きスポット1灯。tankLights.js）
  if (look.light.on) body.add(buildTankLight(def, look.light));

  // 水の流れ（水面のさざ波・泡や粒・水草のなびき）
  applyFlow(tank, look.flow);
  orderClearLife(tank);
}
