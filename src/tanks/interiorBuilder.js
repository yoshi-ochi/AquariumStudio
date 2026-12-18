import * as THREE from 'three';
import { mulberry32 } from './random.js';
import { rockGeometry, rockPalette } from './rockShape.js';
import { rockMaterial } from './rockMaterial.js';
import { setupRockLod } from './rockLod.js';
import { takePrebuiltRock } from './rockPrebuild.js';
import { t } from '../i18n/i18n.js';

export { mulberry32 };

function finish(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 岩の形の種類。置くときにくじで選び（以前の保存の岩は 0）、パネルで選び直せる。
 * 同じ形でも seed ごとに凹凸・斑の模様が変わる。
 */
export const ROCK_SHAPES = [
  { label: t('丸い岩') },
  { label: t('平たい岩') }, // 上が平らで低い（テーブル状・積み上げの土台）
  { label: t('縦長の岩') }, // 細く背が高い（柱・塔）
  { label: t('ふたこぶ') }, // 左右に2つの山
  { label: t('張り出し') }, // 上ほど広がる（下に陰ができる）
  { label: t('角ばった岩') }, // 面が大きくごつごつ
];

/** ライブロック：形と頂点カラーは rockShape.js、細かな凹凸と色むらは rockMaterial.js。shape は ROCK_SHAPES の番号 */
export function buildLiveRock(g, def, { seed = 1, shape = 0 } = {}) {
  // 読み込みのときは、先に作っておいた形を使う（rockPrebuild.js）
  const geo = takePrebuiltRock(def, seed, shape) ?? rockGeometry(def, { seed, shape });
  const mesh = finish(new THREE.Mesh(geo, rockMaterial(rockPalette(def.palette).look)));
  mesh.name = 'rock';
  mesh.userData.solid = true; // すき間なく閉じた形（tankClip.js：切り口をふたでふさげる）
  setupRockLod(mesh, def, { seed, shape }); // 遠くでは粗い形に替える（rockLod.js）
  g.add(mesh);
}

/**
 * 流木の初期形（seed から決定）：幹 1 本 + 枝 3 本。各パーツは制御点の列と太さ。
 * parts[0] が幹。編集（枝を増やす・伸ばす・太くする）はこの配列を書き換える。
 */
export function defaultDriftwoodParts(seed, def) {
  const rand = mulberry32(seed);
  const { w, h, d } = def.size;
  const jitter = () => (rand() - 0.5) * d * 0.6;
  const trunkR = d * 0.16;
  const trunk = [
    [-w / 2, trunkR, jitter()],
    [-w * 0.15, h * 0.35, jitter()],
    [w * 0.2, h * 0.65, jitter()],
    [w / 2, h, jitter()],
  ];
  const curve = new THREE.CatmullRomCurve3(trunk.map((p) => new THREE.Vector3(...p)));
  const parts = [{ pts: trunk, r: trunkR }];
  for (let b = 0; b < 3; b++) {
    const start = curve.getPoint(0.25 + rand() * 0.6);
    const dir = new THREE.Vector3(rand() - 0.5, 0.4 + rand() * 0.6, rand() - 0.5).normalize();
    const len = w * (0.2 + rand() * 0.2);
    const mid = start.clone().addScaledVector(dir, len * 0.5).add(new THREE.Vector3(jitter(), 0, jitter()).multiplyScalar(0.3));
    const end = start.clone().addScaledVector(dir, len);
    parts.push({ pts: [start, mid, end].map((v) => v.toArray()), r: trunkR * 0.45 });
  }
  return parts;
}

/** 流木：growth.parts（なければ seed から初期形）を管状のメッシュにする。パーツごとに触れるよう partIndex を付ける */
export function buildDriftwood(g, def, { seed = 1, growth } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x6e4b30, roughness: 0.9 });
  const parts = growth?.parts ?? defaultDriftwoodParts(seed, def);
  if (growth) growth.parts = parts; // 以降の編集の起点として保持
  parts.forEach((part, i) => {
    const pts = part.pts.map((p) => new THREE.Vector3(...p));
    if (pts.length < 2) return;
    const curve = new THREE.CatmullRomCurve3(pts);
    const len = curve.getLength();
    const m = finish(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(6, Math.round(len * 80)), part.r, 7, false), mat));
    m.userData.partIndex = i;
    g.add(m);
    // 先端と付け根を丸く（継ぎ目を目立たなくする）
    for (const p of [pts[0], pts[pts.length - 1]]) {
      const cap = finish(new THREE.Mesh(new THREE.SphereGeometry(part.r, 7, 5), mat));
      cap.position.copy(p);
      cap.userData.partIndex = i;
      g.add(cap);
    }
  });
}
