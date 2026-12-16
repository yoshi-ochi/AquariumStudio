import * as THREE from 'three';
import { QUALITY } from '../core/quality.js';
import { updateRockLod } from './rockLod.js';
import { updateObjectLod, showObjectParts } from './objectLod.js';

/**
 * 遠くの水槽の簡略化。画面で数ピクセルにしかならない生き物・置き物は描かず、動きの計算もしない。
 * 水槽ごとに「1m が画面で何ピクセルになるか」（ppm）を求めて tank.userData.lodPpm に置く。
 *   生き物：体長 × ppm が QUALITY.lodPx に満たない個体は隠す（泳ぎの計算は expedition/tankLife.js の updateLife が飛ばす）
 *   置き物：大きさ（囲む箱の対角）× ppm が QUALITY.lodPx に満たない物は隠す
 * しきい値はスマホで大きく、「省エネ」でさらに大きい（core/quality.js）。近づけば元どおりに出る。
 */
const LIFE = 'life';
const CONTENTS = 'contents';
const box = new THREE.Box3();
const size = new THREE.Vector3();
const SIZES = new WeakMap(); // 置き物 → { key, d }

const child = (tank, name) => tank.children.find((c) => c.name === name);
/** 水槽の展示生物のグループ（水槽の直下。無ければ undefined） */
export const lifeOf = (tank) => child(tank, LIFE);

/** 置き物の大きさ（m）。拡大・縮小されたら測り直す */
function itemSize(item) {
  const key = item.scale.x + item.scale.y * 7 + item.scale.z * 13;
  const c = SIZES.get(item);
  if (c && c.key === key) return c.d;
  const d = box.setFromObject(item).getSize(size).length();
  SIZES.set(item, { key, d });
  return d;
}

/** これより小さい物（m）は描かない */
export const lodMinSize = (tank) => QUALITY.lodPx / (tank.userData.lodPpm ?? Infinity);

/**
 * 水槽1基の簡略化を ppm に合わせる。ppm = Infinity で全部出す（サムネイルの撮影など）。
 * 置き物は ppm が2割ほど変わったときと、数が変わったときだけ見直す
 */
export function applyTankLod(tank, ppm) {
  tank.userData.lodPpm = ppm;
  const min = lodMinSize(tank);
  const contents = child(tank, CONTENTS);
  if (contents) {
    const step = Number.isFinite(ppm) ? Math.round(Math.log2(ppm) * 4) : Infinity;
    const sig = `${step}:${contents.children.length}:${QUALITY.lodPx}`;
    if (sig !== contents.userData.lodSig) {
      contents.userData.lodSig = sig;
      for (const item of contents.children) if (!item.userData.ghost) item.visible = min <= 0 || itemSize(item) >= min;
    }
  }
  // 全部出すときは、生き物も今すぐ戻す（ふだんは updateLife が毎コマ決める）。岩も細かい形に戻す（rockLod.js）
  const life = lifeOf(tank);
  if (min <= 0) showObjectParts(tank);
  if (contents && min <= 0) updateRockLod(contents, 0, null, -1, true);
  if (life && min <= 0) {
    life.visible = true;
    for (const fish of life.children) fish.visible = fish.userData.motion?.visible ?? true;
  }
}

/**
 * 毎コマ：見えている水槽それぞれの ppm を求めて簡略化する。
 * viewH：画面の高さ（CSS ピクセル）。距離は水槽の外側まで（大きな水槽の中や近くでは簡略化しない）。
 * frustum：カメラに映る範囲（UI に隠れた所を除く）。外にある水槽は userData.offscreen にして、岩の選び直しを飛ばす
 */
let frame = 0;
export function updateTankLod(tanks, camera, viewH, frustum = null) {
  frame++;
  const k = (viewH * (camera.zoom || 1)) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  const c = camera.position;
  for (const tank of tanks) {
    if (!tank.visible) continue;
    updateObjectLod(tank, k, c, frustum); // 水槽でない物（台・設備）も
    const I = tank.userData.interior;
    if (!tank.userData.clip || !I) continue;
    const e = tank.matrixWorld.elements;
    const r = Math.hypot(I.radius ?? I.halfW ?? 0, I.radius ?? I.halfD ?? 0);
    const d = Math.hypot(e[12] - c.x, e[13] - c.y, e[14] - c.z) - r;
    applyTankLod(tank, k / Math.max(0.5, d));
    // 岩は1個ずつの距離で、遠い物を粗い形にする（rockLod.js）
    const contents = child(tank, CONTENTS);
    if (contents && !tank.userData.offscreen) updateRockLod(contents, k, c, frame);
  }
}
