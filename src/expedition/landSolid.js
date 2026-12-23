import * as THREE from 'three';

/**
 * 陸・流氷（tanks/landShape.js）の当たり判定：凸の輪郭を縦に伸ばした柱（坂は上の面が傾く）。座標は水槽ローカル。
 * 岩の輪郭（solidShape.js の shape）と同じ窓口（shapeTop・shapePush）から使う。
 * 流氷（float）は底が浮いているので、下はくぐれる。
 */
const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();

export function landSolid(item, tankInv, floating) {
  let L = null;
  item.traverse((o) => (L ??= o.userData.landShape ?? null));
  if (!L?.outline) return null;
  item.updateWorldMatrix(true, false);
  _m.multiplyMatrices(tankInv, item.matrixWorld);
  const pts = L.outline.map(([x, z]) => {
    _v.set(x, 0, z).applyMatrix4(_m);
    return [_v.x, _v.z];
  });
  _v.setFromMatrixPosition(_m);
  const { x, y, z } = _v;
  // 坂：置き物の +Z の向きへ下る。top = y1 - drop・(進んだ割合)
  _v.set(0, 0, 1).transformDirection(_m);
  const slope = L.drop ? { dx: _v.x, dz: _v.z, k: L.drop / L.d, d: L.d, drop: L.drop } : null;
  return prismOf(pts, { x, z, y0: y, y1: y + L.h, slope, floating });
}

/** 上から見た凸の輪郭 pts [[x, z], …] を、高さ y0〜y1 に伸ばした柱。x, z は中の点（坂の傾きの基準） */
export function prismOf(pts, { x, z, y0, y1, slope = null, floating = false }) {
  // 辺の外向きの向きと位置（水槽ローカル）
  const area = pts.reduce((s, [ax, az], i) => s + ax * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * az, 0);
  const edges = pts.map(([ax, az], i) => {
    const [bx, bz] = pts[(i + 1) % pts.length];
    const l = (Math.hypot(bx - ax, bz - az) || 1) * Math.sign(area);
    const nx = (bz - az) / l;
    const nz = -(bx - ax) / l;
    return { nx, nz, c: nx * ax + nz * az, mx: (ax + bx) / 2, mz: (az + bz) / 2, shut: false };
  });
  const inr = Math.min(...edges.map((e) => e.c - e.nx * x - e.nz * z));
  const R = Math.max(...pts.map(([px, pz]) => Math.hypot(px - x, pz - z)));
  return { t: 'shape', prism: { edges, inr, y0, y1, x, z, slope }, float: floating, x, y: (y0 + y1) / 2, z, br: Math.hypot(R, (y1 - y0) / 2) };
}

/**
 * 外へ出られない辺に印（shut）を付ける：ほかの陸と接する辺・ガラスに付いた辺・坂の高い側。
 * 中に入った生き物をこの辺から押し出すと、隣の陸やガラスとのあいだで押し合って動けなくなる
 */
export function shutEdges(solids, I) {
  const list = solids.filter((s) => s.prism).map((s) => s.prism);
  for (const P of list) {
    if (P.fixed) continue; // 出られる辺を、作った側で決めてある（reserve/fieldCoast.js）
    for (const e of P.edges) {
      const x = e.mx + e.nx * 0.03;
      const z = e.mz + e.nz * 0.03;
      const glass = I.shape !== 'cylinder' && !I.poly && (Math.abs(x) > I.halfW - 0.02 || Math.abs(z) > I.halfD - 0.02);
      const uphill = P.slope && e.nx * P.slope.dx + e.nz * P.slope.dz < -0.7;
      const joined = list.some((o) => o !== P && outside(o, x, z) < 0 && o.y0 < P.y1 && o.y1 > P.y0);
      e.shut = glass || !!uphill || joined;
    }
    if (P.edges.every((e) => e.shut)) for (const e of P.edges) e.shut = false;
  }
}

/** 輪郭までの符号つきの距離（内側は負） */
function outside(P, x, z) {
  let max = -Infinity;
  for (const e of P.edges) max = Math.max(max, e.nx * x + e.nz * z - e.c);
  return max;
}

/** 押し出す辺：外にいれば近い辺、中にいれば出られる辺のうちいちばん近い辺 */
function exit(P, x, z) {
  let max = -Infinity;
  let near = null;
  let open = -Infinity;
  let edge = null;
  for (const e of P.edges) {
    const s = e.nx * x + e.nz * z - e.c;
    if (s > max) (max = s), (near = e);
    if (!e.shut && s > open) (open = s), (edge = e);
  }
  return max >= 0 ? { s: max, edge: near, gap: max } : { s: max, edge, gap: open };
}

function topAt(P, x, z) {
  if (!P.slope) return P.y1;
  const { dx, dz, k, d, drop } = P.slope;
  return P.y1 - Math.min(drop, Math.max(0, ((x - P.x) * dx + (z - P.z) * dz + d / 2) * k));
}

export function prismTop(P, x, z, pad) {
  return outside(P, x, z) <= pad ? topAt(P, x, z) + pad : -Infinity;
}

export function prismPush(P, x, y, z, pad) {
  const up = pad * 0.45; // 上下は体の厚みぶんだけ（横の余裕まで足すと、流氷のずっと下を泳いでいても押される）
  if (y < P.y0 - up || y > topAt(P, x, z) + up) return null;
  const { s, edge, gap } = exit(P, x, z);
  if (s >= pad) return null;
  const out = (pad - gap) * 1.02 + 1e-5;
  return { depth: Math.min(1, (pad - s) / (pad + P.inr)), nx: edge.nx, nz: edge.nz, tx: x + edge.nx * out, tz: z + edge.nz * out };
}
