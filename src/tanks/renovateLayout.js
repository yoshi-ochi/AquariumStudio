import * as THREE from 'three';
import { boreTop } from './tunnelShape.js';

/**
 * 改修工事（寸法の変更）での水槽内レイアウトの収め方。座標は水槽のローカル（水槽内の物は水槽の子のまま）。
 *   1. 岩などの上に載っている物は、下の物と「ひとまとまり」にして一緒に動かす（宙に浮かせない）
 *   2. まとまりごとに、壁際（壁から3cm以内・壁に埋めた物）は壁からの距離を保ち、それ以外は寸法の比で位置を広げる・縮める
 *   3. 新しい内側に収まるよう寄せる（もともと壁に埋めていた分のはみ出しはそのまま許す）。寄せても入らないまとまりは外す
 *   4. 新しい高さから上へはみ出す物（もともとはみ出していた分は許す）は、その物と上に載っている物を外す
 *   5. 通路のある水槽：アーチの上の物は新しいアーチの上へ、通路の外の物は通路の外に残るようずらす（boreShift）
 * 外した物は呼び出し側で代金を全額返す（物を失わせない）。高さは床（砂の上面・アーチの上）の高さの変化だけ上下させる。
 */

const NEAR = 0.03; // 壁際とみなす距離（m）
const REST = 0.015; // 底からこれ以上浮いていたら、何かの上に載っているとみなす（m）

const _inv = new THREE.Matrix4();
const _m = new THREE.Matrix4();
const _b = new THREE.Box3();
const _v = new THREE.Vector3();

/** 水槽内の物の外接箱（水槽ローカル） */
export function localBoxes(items, contents) {
  contents.updateWorldMatrix(true, true);
  _inv.copy(contents.matrixWorld).invert();
  return items.map((item) => {
    const box = new THREE.Box3();
    item.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      _m.multiplyMatrices(_inv, o.matrixWorld);
      const p = o.geometry.attributes.position;
      if (o.isInstancedMesh || !p) {
        if (!o.boundingBox) o.computeBoundingBox?.();
        _b.copy(o.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox));
        box.union(_b.applyMatrix4(_m));
        return;
      }
      // 回した物の箱が膨らまないよう、頂点を水槽ローカルへ移して測る（多い形は間引く）
      const step = Math.max(1, Math.floor(p.count / 6000));
      for (let k = 0; k < p.count; k += step) box.expandByPoint(_v.fromBufferAttribute(p, k).applyMatrix4(_m));
    });
    // 水面に合わせる陸・流氷は、新しい水槽の水位で高さが決まる：高さではみ出して外されないようにする
    if (item.userData.land && !item.userData.land.h && item.userData.landH) box.max.y = Math.min(box.max.y, box.min.y + 0.05);
    if (box.isEmpty()) box.setFromCenterAndSize(item.position, new THREE.Vector3(0.05, 0.05, 0.05));
    return box;
  });
}

/** 載っている先（下の物の番号。底に置いてあれば -1） */
function supports(pos, boxes, floorAt) {
  const parent = pos.map(() => -1);
  pos.forEach((p, i) => {
    if (p.y <= floorAt(p.x, p.z) + REST) return;
    let best = -1;
    let gap = Infinity;
    boxes.forEach((b, j) => {
      if (j === i || b.min.y >= p.y - 1e-3 || p.y > b.max.y + NEAR) return;
      if (p.x < b.min.x || p.x > b.max.x || p.z < b.min.z || p.z > b.max.z) return;
      const g = Math.abs(b.max.y - p.y);
      if (g < gap) [best, gap] = [j, g];
    });
    parent[i] = best;
  });
  // 輪にならないよう、たどって自分に戻ったら切る
  const rootOf = (i) => {
    const seen = new Set([i]);
    let k = i;
    while (parent[k] >= 0) {
      if (seen.has(parent[k])) {
        parent[k] = -1;
        break;
      }
      seen.add((k = parent[k]));
    }
    return k;
  };
  return { parent, root: pos.map((_, i) => rootOf(i)) };
}

/** 1つの軸で、まとまり [lo, hi] を半幅 h0 → h1 の内側へ移すずれ。入らなければ null */
function axisShift(lo, hi, h0, h1) {
  if (Math.abs(h1 - h0) < 1e-6 && lo >= -h0 - 1e-6 && hi <= h0 + 1e-6) return 0;
  const c = (lo + hi) / 2;
  const half = (hi - lo) / 2;
  const overP = Math.max(0, hi - h0);
  const overN = Math.max(0, -h0 - lo);
  let nc = hi >= h0 - NEAR ? c + (h1 - h0) : lo <= -h0 + NEAR ? c - (h1 - h0) : (c * h1) / h0;
  const maxC = h1 + overP - half;
  const minC = -h1 - overN + half;
  if (minC > maxC + 1e-6) return null;
  nc = Math.min(maxC, Math.max(minC, nc));
  return nc - c;
}

/** 円形：中心からの距離で同じことをする。[sx, sz] か null */
function radialShift(box, r0, r1) {
  const cx = (box.min.x + box.max.x) / 2;
  const cz = (box.min.z + box.max.z) / 2;
  const rho = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
  const r = Math.hypot(cx, cz);
  const outer = r + rho;
  if (Math.abs(r1 - r0) < 1e-6 && outer <= r0 + 1e-6) return [0, 0];
  const over = Math.max(0, outer - r0);
  const maxR = r1 + over - rho;
  if (maxR < -1e-6) return null;
  let nr = outer >= r0 - NEAR ? r + (r1 - r0) : (r * r1) / r0;
  nr = Math.min(Math.max(0, maxR), Math.max(0, nr));
  if (r < 1e-6) return [0, 0];
  return [(cx / r) * nr - cx, (cz / r) * nr - cz];
}

/**
 * 通路のある水槽：壁で決めたずれ s を、通路の大きさの変化に合わせて直す。入らなければ null
 * a・b は今と新しい通路（interior.tunnel）
 */
function boreShift(box, s, a, b, to) {
  const c = [(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2];
  const half = [(box.max.x - box.min.x) / 2, (box.max.z - box.min.z) / 2];
  const lim = [to.halfW, to.halfD];
  const n = [c[0] + s[0], c[1] + s[1]];
  const axes = a.cross ? [0, 1] : [0];
  const rho = Math.hypot(c[0], c[1]);
  const inDome = a.dome && b.dome && rho < a.dome;
  if (boreTop(a, c[0], c[1]) > 0) {
    // アーチ・ドームの上：通路に対する位置を保つ
    if (inDome) for (const k of [0, 1]) n[k] = (c[k] * b.dome) / a.dome;
    else for (const k of axes) if (Math.abs(c[k]) < a.r) n[k] = (c[k] * b.r) / a.r;
    if (boreTop(b, n[0], n[1]) > 0) return [n[0] - c[0], n[1] - c[1]];
  }
  // 通路の横：壁からの離れ方（体の半分まで）を保って、通路の外へ
  for (const k of axes) {
    const gap = Math.min(half[k], Math.max(0.02, Math.abs(c[k]) - a.r));
    const max = Math.max(lim[k] - half[k], Math.abs(n[k]));
    n[k] = (Math.sign(n[k]) || 1) * Math.min(Math.max(b.r + gap, Math.abs(n[k])), max);
  }
  const p = Math.hypot(n[0], n[1]);
  if (b.dome && p < b.dome + 0.02) for (const k of [0, 1]) n[k] = Math.min((Math.abs(n[k]) * (b.dome + 0.02)) / p, lim[k]) * Math.sign(n[k]);
  return boreTop(b, n[0], n[1]) > 0 ? null : [n[0] - c[0], n[1] - c[1]];
}

/**
 * 収め方を決める。
 *   pos：物の位置（dumpInterior の x,y,z）／ boxes：localBoxes の結果
 *   from・to：{ shape, halfW, halfD, radius, height, tunnel }（to には floorAt＝新しい床の高さ も）
 * 返り値：{ shift: [[sx, sz], …]（物ごと）, dy: 上下のずれ（物ごと）, dropped: Set（外す物の番号） }
 */
export function planLayout({ pos, boxes, from, to, floorAt }) {
  const { parent, root } = supports(pos, boxes, floorAt);
  const dropped = new Set();
  const shift = pos.map(() => [0, 0]);
  const groups = new Map();
  root.forEach((r, i) => groups.set(r, [...(groups.get(r) ?? []), i]));
  for (const members of groups.values()) {
    const u = new THREE.Box3();
    for (const i of members) u.union(boxes[i]);
    let s;
    if (to.shape === 'cylinder') s = radialShift(u, from.radius, to.radius);
    else if (to.shape === 'poly') s = [0, 0]; // 自由形は輪郭を変えない（高さだけ）
    else {
      const sx = axisShift(u.min.x, u.max.x, from.halfW, to.halfW);
      const sz = axisShift(u.min.z, u.max.z, from.halfD, to.halfD);
      s = sx === null || sz === null ? null : [sx, sz];
      if (s && from.tunnel && to.tunnel) s = boreShift(u, s, from.tunnel, to.tunnel, to);
    }
    for (const i of members) {
      if (s) shift[i] = s;
      else dropped.add(i);
    }
  }
  // 上下のずれは、まとまりのいちばん下の物の足もとの床の変化にそろえる（載っている物が離れない）
  const dy = pos.map((_, i) => {
    const p = pos[root[i]];
    const [sx, sz] = shift[root[i]];
    return to.floorAt(p.x + sx, p.z + sz) - floorAt(p.x, p.z);
  });
  // 上へはみ出す物（もともとはみ出していた分は許す）
  boxes.forEach((b, i) => {
    if (b.max.y + dy[i] > to.height + Math.max(0, b.max.y - from.height) + 1e-3) dropped.add(i);
  });
  // 外した物の上に載っている物も外す
  for (let changed = true; changed; ) {
    changed = false;
    parent.forEach((p, i) => {
      if (p >= 0 && dropped.has(p) && !dropped.has(i)) {
        dropped.add(i);
        changed = true;
      }
    });
  }
  return { shift, dy, dropped };
}
