import * as THREE from 'three';
import { buildCreature } from '/src/expedition/creatureBuilder.js';
import { getCreature } from '/src/expedition/creatureData.js';
import { disposeObject } from '/src/tanks/tankBuilder.js';

/**
 * 図鑑のジャンルのタブに使うシルエットを、生き物のモデルから作る（開発用）。
 * サムネイル（斜め前から）は輪郭が潰れるので、輪郭のいちばん分かる向きから平行投影で撮り、余白を切り詰めて白1色にする。
 */
const SIZE = 640; // 撮る大きさ（切り詰めてから縮める）
const OUT = [144, 104]; // 出す画像の大きさの上限
/** 見る向き：[カメラの向き, 画面の上] 。モデルは頭が +X */
const VIEWS = {
  side: [[0, 0, 1], [0, 1, 0]],
  top: [[0, 1, 0], [0, 0, -1]], // 頭が右
  up: [[0, 1, 0], [1, 0, 0]], // 真上から、頭が上
  front: [[1, 0, 0], [0, 1, 0]],
  tilt: [[0.15, 0.7, 1], [0, 1, 0]],
  half: [[0.9, 0.35, 1], [0, 1, 0]],
};

let gl = null;
function renderer() {
  gl ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1);
  gl.setSize(SIZE, SIZE, false);
  gl.setClearColor(0x000000, 0);
  return gl;
}

/** 種 id と向き → 余白を切り詰めた白いシルエットの canvas */
export function silhouette(id, view = 'side') {
  const r = renderer();
  const scene = new THREE.Scene();
  const obj = buildCreature(getCreature(id));
  scene.add(obj);
  obj.updateMatrixWorld(true);
  const ball = new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere());
  const R = ball.radius * 1.15;
  const cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.001, R * 8);
  const [dir, up] = VIEWS[view];
  cam.up.set(...up);
  cam.position.copy(ball.center).addScaledVector(new THREE.Vector3(...dir).normalize(), R * 4);
  cam.lookAt(ball.center);
  r.render(scene, cam);
  const shot = document.createElement('canvas');
  shot.width = shot.height = SIZE;
  const g = shot.getContext('2d', { willReadFrequently: true });
  g.drawImage(r.domElement, 0, 0);
  disposeObject(obj);

  // 半透明の体（クラゲなど）も1色の形にし、写っている範囲を調べる
  const img = g.getImageData(0, 0, SIZE, SIZE);
  let [x0, y0, x1, y1] = [SIZE, SIZE, 0, 0];
  for (let i = 0; i < SIZE * SIZE; i++) {
    const a = Math.min(255, img.data[i * 4 + 3] * 4);
    img.data.set([255, 255, 255, a], i * 4);
    if (a < 60) continue;
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  g.putImageData(img, 0, 0);
  const [w, h] = [x1 - x0 + 1, y1 - y0 + 1];
  const k = Math.min(OUT[0] / w, OUT[1] / h);
  const out = document.createElement('canvas');
  [out.width, out.height] = [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
  const o = out.getContext('2d');
  o.imageSmoothingQuality = 'high';
  o.drawImage(shot, x0, y0, w, h, 0, 0, out.width, out.height);
  return out;
}
