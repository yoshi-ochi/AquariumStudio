import * as THREE from 'three';
import { createClipUniforms, updateClipUniforms, applyClip } from '../../src/tanks/tankClip.js';
import { MATERIALS, RENDER_ORDER } from '../../src/tanks/materials.js';

/**
 * 水槽の壁でのクリップの確認。本体の仕組み（src/tanks/tankClip.js）をそのまま使い、
 * 殻の材質（userData.extend）が壁で切り取られること、ガラス（半透明）と描く順が崩れないことを見る。
 * 小さな箱型の水槽（ガラスだけ・水なし）を作り、岩を壁にまたがせて置く。
 */
export function buildClipTank({ halfW, halfD, height }) {
  const tank = new THREE.Group();
  const interior = { shape: 'box', halfW, halfD, floorY: 0, waterTop: 0 };
  tank.userData.interior = interior;
  tank.userData.clip = createClipUniforms(interior);
  tank.userData.clip.uCauOn.value = 0; // 陸の水槽：水紋なし
  const glass = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, height, halfD * 2), MATERIALS.glass);
  glass.position.y = height / 2;
  glass.renderOrder = RENDER_ORDER.GLASS;
  glass.userData.noClip = true;
  tank.add(glass);
  return tank;
}

/** obj を水槽に入れて、壁でのクリップを付ける */
export function clipInto(tank, obj) {
  tank.add(obj);
  applyClip(obj, tank.userData.clip);
  updateClipUniforms(tank);
}
