import * as THREE from 'three';
import { QUALITY } from '../core/quality.js';

/**
 * 館内に置いた物（水槽・台・設備）そのものの簡略化。tankLod.js が毎コマ呼ぶ。
 *   ・画面で QUALITY.lodPx ピクセルに満たない物は、体（body）・まとめた岩・汚れの印を描かない
 *     （館全体を引いて見ると、小さな水槽は1〜2ピクセルなのに、1基で十数回の描画命令になる）
 *   ・画面の外（カメラに映らない所）にあるかを userData.offscreen に置く（泳ぎの計算などを飛ばすのに使う）
 * 照明は隠さない（数が変わるとシェーダーを作り直すため）。選ぶ操作は隠していても当たる。
 */
const PARTS = ['body', 'rockBatch', 'care'];
const HYST = 1.25; // 出す・隠すを行き来しないための幅
const SIZES = new WeakMap(); // 物 → { key, center（物の座標）, r（半径 m・拡大込み） }
const box = new THREE.Box3();
const inv = new THREE.Matrix4();
const sphere = new THREE.Sphere();

/** 体を囲む球（物の座標での中心と、ワールドでの半径）。体を作り直す・拡大したら測り直す */
function boundsOf(obj, body) {
  const key = `${body.uuid}:${obj.scale.x}:${obj.scale.y}:${obj.scale.z}`;
  const c = SIZES.get(obj);
  if (c && c.key === key) return c;
  obj.updateWorldMatrix(true, true);
  box.setFromObject(body);
  const fresh = { key, center: new THREE.Vector3(), r: 0 };
  if (!box.isEmpty()) {
    fresh.r = box.getSize(fresh.center).length() / 2;
    box.getCenter(fresh.center).applyMatrix4(inv.copy(obj.matrixWorld).invert());
  }
  SIZES.set(obj, fresh);
  return fresh;
}

function setParts(obj, on) {
  for (const c of obj.children) if (PARTS.includes(c.name)) c.visible = on;
}

/** k：1m を距離 1m で見たときのピクセル数、cam：カメラの位置、frustum：カメラに映る範囲（無ければ調べない） */
export function updateObjectLod(obj, k, cam, frustum) {
  const body = obj.children.find((c) => c.name === 'body');
  if (!body) return;
  const b = boundsOf(obj, body);
  sphere.center.copy(b.center).applyMatrix4(obj.matrixWorld);
  sphere.radius = b.r * 1.15 + 0.3; // 水面のしぶき・はみ出した飾りの分
  obj.userData.offscreen = !!frustum && !frustum.intersectsSphere(sphere);
  const d = Math.max(0.5, sphere.center.distanceTo(cam) - b.r);
  const px = (b.r * 2 * k) / d;
  const hidden = obj.userData.lodTiny ? px < QUALITY.lodPx * HYST : px < QUALITY.lodPx;
  if (hidden !== !!obj.userData.lodTiny) {
    obj.userData.lodTiny = hidden;
    setParts(obj, !hidden);
  }
}

/** 全部出す（サムネイルの撮影など） */
export function showObjectParts(obj) {
  if (!obj.userData.lodTiny) return;
  obj.userData.lodTiny = false;
  setParts(obj, true);
}
