import * as THREE from 'three';

/**
 * 面の中に模様を描く：色の境がかかる三角形だけを4つに割り、重心の位置で色を決める（模様を面から浮かせない）。
 * pick(点) → 色（null は元の色のまま）。depth は割る回数の上限（1回で三角形が4倍）。
 * 面の向きは変わらないので、finish（wound）や脚の印の前に使う
 */
export function paint(g, pick, depth = 2) {
  const p = g.attributes.position;
  const c = g.attributes.color;
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const mid = (a, b) => new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const center = (a, b, d) => new THREE.Vector3().addVectors(a, b).add(d).divideScalar(3);
  const tri = (a, b, d, base, level) => {
    const G = center(a, b, d);
    const here = pick(G);
    if (level > 0) {
      const probes = [a, b, d, mid(a, b), mid(b, d), mid(d, a), mid(a, G), mid(b, G), mid(d, G)];
      // 角はわずかに内側を調べる（境がちょうど辺に重なるときに割り続けない）
      if (probes.some((q) => pick(q.clone().lerp(G, 0.04)) !== here)) {
        const [ab, bd, da] = [mid(a, b), mid(b, d), mid(d, a)];
        for (const t of [[a, ab, da], [ab, b, bd], [da, bd, d], [ab, bd, da]]) tri(...t, base, level - 1);
        return;
      }
    }
    if (here === null) C.setRGB(...base);
    else C.set(here);
    for (const v of [a, b, d]) { pos.push(v.x, v.y, v.z); col.push(C.r, C.g, C.b); }
  };
  for (let i = 0; i < p.count; i += 3) {
    const [a, b, d] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k));
    tri(a, b, d, [c.getX(i), c.getY(i), c.getZ(i)], depth);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  Object.assign(out.userData, g.userData);
  g.dispose();
  return out;
}

/**
 * 模様の境で面を切る：field(点) が正の側を hex で塗り、境（field = 0）が通る三角形はその線で切り分ける（境がぎざぎざにならない）。
 * 切る前に、境のかかる面を depth 回だけ細かくする（曲がった境・小さな斑のため）。finish（wound）や脚の印の前に使う
 */
export function cutPaint(g, field, hex, depth = 1) {
  const p = g.attributes.position;
  const c = g.attributes.color;
  const [pos, col] = [[], []];
  const C = new THREE.Color(hex);
  const inside = [C.r, C.g, C.b];
  const put = (pts, base) => { for (const v of pts) { pos.push(v.x, v.y, v.z); col.push(...base); } };
  const tri = (t, base, level) => {
    const f = t.map(field);
    const [ab, bd, da] = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => new THREE.Vector3().addVectors(t[i], t[j]).multiplyScalar(0.5));
    const center = new THREE.Vector3().add(t[0]).add(t[1]).add(t[2]).divideScalar(3);
    if (level > 0 && new Set([...f, field(ab), field(bd), field(da), field(center)].map((v) => v > 0)).size > 1) {
      for (const q of [[t[0], ab, da], [ab, t[1], bd], [da, bd, t[2]], [ab, bd, da]]) tri(q, base, level - 1);
      return;
    }
    const odd = f.findIndex((v, i) => (v > 0) !== (f[(i + 1) % 3] > 0) && (v > 0) !== (f[(i + 2) % 3] > 0));
    if (odd < 0) return put(t, f[0] > 0 ? inside : base);
    const [a, b, d] = [0, 1, 2].map((k) => t[(odd + k) % 3]);
    const [fa, fb, fd] = [0, 1, 2].map((k) => f[(odd + k) % 3]);
    const [m, n] = [a.clone().lerp(b, fa / (fa - fb)), a.clone().lerp(d, fa / (fa - fd))];
    put([a, m, n], fa > 0 ? inside : base);
    put([m, b, d, m, d, n], fa > 0 ? base : inside);
  };
  for (let i = 0; i < p.count; i += 3) tri([0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k)), [c.getX(i), c.getY(i), c.getZ(i)], depth);
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  Object.assign(out.userData, g.userData);
  g.dispose();
  return out;
}

/** 丸い斑の集まり：[[中心 [x, y, z], 半径], …]。中は inner、ふちは rim。外は null（元の色） */
export const spots = (list, inner, rim, edge = 0.72) => (q) => {
  let best = Infinity;
  for (const [[x, y, z], r] of list) best = Math.min(best, Math.hypot(q.x - x, q.y - y, q.z - z) / r);
  return best < edge ? inner : best < 1 ? rim : null;
};

/**
 * 面の向きを、部品ごとの重心から見て外向きにそろえる（先の開いた脚の筒は、原点からの体積で決める wound では裏返ることがある）。
 * finish（wound）の後で使う
 */
export function orient(parts) {
  const [a, b, c, G] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  for (const g of parts) {
    const p = g.attributes.position;
    const col = g.attributes.color;
    G.set(0, 0, 0);
    for (let i = 0; i < p.count; i++) G.add(a.fromBufferAttribute(p, i));
    G.divideScalar(p.count);
    let vol = 0;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i).sub(G);
      b.fromBufferAttribute(p, i + 1).sub(G);
      c.fromBufferAttribute(p, i + 2).sub(G);
      vol += a.dot(b.cross(c));
    }
    if (vol >= 0) continue;
    for (let i = 0; i < p.count; i += 3) for (const at of [p, col, g.attributes.aPoseA, g.attributes.aFin, g.attributes.aFinT]) {
      if (!at) continue;
      for (let k = 0; k < at.itemSize; k++) {
        const v = at.array[(i + 1) * at.itemSize + k];
        at.array[(i + 1) * at.itemSize + k] = at.array[(i + 2) * at.itemSize + k];
        at.array[(i + 2) * at.itemSize + k] = v;
      }
    }
  }
}
