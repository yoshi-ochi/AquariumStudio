import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rockPalette } from './rockShape.js';
import { rockMaterial } from './rockMaterial.js';
import { applyClip } from './tankClip.js';

/**
 * まとめた岩。水槽の中を CELL m 四方の区画に分け、区画の岩が全部「粗い形」（rockLod.js）のときは、
 * 粗い形を配色ごとに1つの形へまとめて描く（岩1個ずつの描画命令 → 区画・配色ごとに1回）。1個ずつの岩は隠す。
 *   ・1個でも細かい形が要る区画（近く）は、今までどおり1個ずつ描く
 *   ・まとめた形は水槽の子（名前 GROUP）。物を置く・動かす・撤去したら、その区画だけ作り直す（並びの合図 sig）
 *   ・水槽内の編集中とサムネイルの撮影では使わない（setEnabled・rockLod.js の full）
 *   ・模様は岩ごとの元の座標（属性 rockP・rockN。rockMaterial.js）で描くので、1個ずつのときと同じ。切り口の色は配色ごとの平均
 */
const CELL = 8;
const GROUP = 'rockBatch';
const _inv = new THREE.Matrix4();
const _rel = new THREE.Matrix4();

/** 岩の一覧 list（[置き物, 岩のメッシュ]）を区画に分ける。区画は水槽の端から数える（小さな水槽は1区画） */
export function chunksOf(list, interior) {
  const hx = interior?.radius ?? interior?.halfW ?? 0;
  const hz = interior?.radius ?? interior?.halfD ?? 0;
  const map = new Map();
  for (const e of list) {
    if (e[0].userData.ghost) continue;
    const p = e[0].position;
    const k = `${Math.floor((p.x + hx) / CELL)},${Math.floor((p.z + hz) / CELL)}`;
    if (!map.has(k)) map.set(k, { rocks: [], sig: '', meshes: null, on: false });
    map.get(k).rocks.push(e);
  }
  return [...map.values()];
}

/** 区画の岩の並び（位置・向き・大きさ・置き物の差し替え）。変わったら作り直す */
function sigOf(chunk) {
  let a = 0;
  let b = 0;
  for (const [item, mesh] of chunk.rocks) {
    const p = item.position;
    const q = item.quaternion;
    const s = item.scale;
    a += p.x * 1.31 + p.y * 1.73 + p.z * 1.97 + q.x * 2.3 + q.y * 2.9 + q.z * 3.1 + q.w * 3.7 + s.x * 4.1 + s.y * 4.3 + s.z * 4.7 + (item.userData.sink ?? 0) * 5.3;
    b += mesh.id;
  }
  return `${chunk.rocks.length}:${a.toFixed(5)}:${b}`;
}

/** 区画の粗い形を、配色ごとにまとめた形（水槽の座標）にする */
function build(chunk, tank, coarseOf, defOf) {
  tank.updateWorldMatrix(true, true);
  _inv.copy(tank.matrixWorld).invert();
  const groups = new Map(); // 配色 → 形の一覧
  for (const [, mesh] of chunk.rocks) {
    const src = coarseOf(mesh);
    const g = src.clone();
    g.setAttribute('rockP', src.attributes.position.clone());
    g.setAttribute('rockN', src.attributes.normal.clone());
    g.applyMatrix4(_rel.multiplyMatrices(_inv, mesh.matrixWorld));
    // 角ばった石（インデックスなし）にも番号を振って、丸い岩と1つにまとめられるようにする
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    const key = defOf(mesh).palette ?? '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(g);
  }
  const meshes = [];
  for (const [key, list] of groups) {
    const geo = mergeGeometries(list);
    for (const g of list) g.dispose();
    if (!geo) continue;
    const mesh = new THREE.Mesh(geo, rockMaterial(rockPalette(key).look, { batched: true }));
    mesh.name = 'rockBatch';
    mesh.receiveShadow = true;
    mesh.raycast = () => {}; // 選ぶのは1個ずつの岩（隠れていても当たる）
    applyClip(mesh, tank.userData.clip);
    meshes.push(mesh);
  }
  return meshes;
}

function groupOf(tank) {
  let g = tank.children.find((c) => c.name === GROUP);
  if (!g) {
    g = new THREE.Group();
    g.name = GROUP;
    tank.add(g);
  }
  return g;
}

function disposeMeshes(chunk) {
  for (const m of chunk.meshes ?? []) {
    m.removeFromParent();
    m.geometry.dispose();
    m.material.dispose();
  }
  chunk.meshes = null;
}

/** 区画の一覧を捨てる（岩の一覧を作り直すとき） */
export function dropChunks(chunks) {
  for (const c of chunks ?? []) {
    show(c, false);
    disposeMeshes(c);
  }
}

function show(chunk, on) {
  chunk.on = on;
  for (const m of chunk.meshes ?? []) m.visible = on;
  for (const [, mesh] of chunk.rocks) mesh.visible = !on;
}

/**
 * 区画ごとに、まとめた形を使うか決める。isCoarse(mesh)：粗い形で描いているか。
 * budget()：残りの時間があるか（作るのは1コマに数区画まで）。作れなかったら true を返す（次のコマでまた）
 */
export function updateChunks(chunks, tank, enabled, { isCoarse, coarseOf, defOf, budget, spend }) {
  let todo = false;
  for (const c of chunks) {
    const want = enabled && c.rocks.every(([, mesh]) => isCoarse(mesh));
    if (!want) {
      if (c.on) show(c, false);
      continue;
    }
    const sig = sigOf(c);
    if (!c.meshes || c.sig !== sig) {
      if (!budget()) {
        todo = true;
        if (c.on) show(c, false); // 古いまとめは使わない
        continue;
      }
      const t = performance.now();
      disposeMeshes(c);
      c.meshes = build(c, tank, coarseOf, defOf);
      c.sig = sig;
      const g = groupOf(tank);
      for (const m of c.meshes) g.add(m);
      spend(performance.now() - t);
    }
    if (!c.on) show(c, true);
  }
  return todo;
}
