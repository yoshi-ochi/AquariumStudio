import * as THREE from 'three';
import { solidGeometry } from '../tanks/rockLod.js';
import { prismTop, prismPush } from './landSolid.js';

/**
 * 当たり判定の形（生き物が入り込めない硬い物）を、置き物の実際の形から作る。座標は水槽ローカル。
 *   輪郭（shape）… 岩・サンゴなど。頂点を「高さの層 × 向きの区画」に分け、区画ごとに中心軸から表面までの半径を覚える。
 *     平たい物（ヤギの扇など）でも区画が偏らないよう、上から見た主軸に合わせ、幅と厚みで割った座標で測る。
 *     細かい区画に頂点の平均の半径を入れれば表面ちょうど、粗い区画にいちばん外の半径を入れれば細かい枝を包んだ簡略な形になる
 *     （細かさと入れ方は lifeAnchors.js で種類ごとに決める）
 *   球の列（ball）… 流木。管の中心線に沿って、管の太さの球を並べる
 * 輪郭は置き物ごとに1度だけ作る（位置・向き・埋め込みを変えても作り直さない。形が変わったら作り直す）
 */
const CACHE = new WeakMap(); // 置き物 → { key, S }
const MAX_PTS = 8000; // 輪郭を作るのに使う頂点の上限（多い物は間引く）
const TAU = Math.PI * 2;
const _rel = new THREE.Matrix4();
const _inv = new THREE.Matrix4();
const _im = new THREE.Matrix4();
const _v = new THREE.Vector3();

function meshesOf(item) {
  const list = [];
  item.traverse((o) => o.isMesh && o.geometry?.attributes.position && list.push(o));
  return list;
}

/** 置き物の頂点を、置き物のローカル座標で集める */
function collect(item, meshes) {
  item.updateWorldMatrix(true, true);
  _inv.copy(item.matrixWorld).invert();
  let total = 0;
  for (const o of meshes) total += solidGeometry(o).attributes.position.count * (o.isInstancedMesh ? o.count : 1);
  const step = Math.max(1, Math.ceil(total / MAX_PTS));
  const out = [];
  for (const o of meshes) {
    const pos = solidGeometry(o).attributes.position; // 遠くで粗い形に替えた岩も、細かい形で（tanks/rockLod.js）
    _rel.multiplyMatrices(_inv, o.matrixWorld);
    const n = o.isInstancedMesh ? o.count : 1;
    for (let k = 0; k < n; k++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(k, _im);
        _im.premultiply(_rel);
      } else _im.copy(_rel);
      for (let j = k % step; j < pos.count; j += step) {
        _v.fromBufferAttribute(pos, j).applyMatrix4(_im);
        out.push(_v.x, _v.y, _v.z);
      }
    }
  }
  return out;
}

/** 頂点の並び p から輪郭を作る（K：高さの層の数、M：向きの区画の数、mean：区画の半径を平均にする（偽ならいちばん外）） */
function build(p, K, M, mean) {
  const n = p.length / 3;
  if (n < 4) return null;
  let cx = 0;
  let cz = 0;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    cx += p[i * 3];
    cz += p[i * 3 + 2];
    y0 = Math.min(y0, p[i * 3 + 1]);
    y1 = Math.max(y1, p[i * 3 + 1]);
  }
  cx /= n;
  cz /= n;
  // 上から見た主軸（広がりの大きい向き）
  let sxx = 0;
  let szz = 0;
  let sxz = 0;
  for (let i = 0; i < n; i++) {
    const dx = p[i * 3] - cx;
    const dz = p[i * 3 + 2] - cz;
    sxx += dx * dx;
    szz += dz * dz;
    sxz += dx * dz;
  }
  const phi = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  let ex = 1e-4;
  let ez = 1e-4;
  for (let i = 0; i < n; i++) {
    const dx = p[i * 3] - cx;
    const dz = p[i * 3 + 2] - cz;
    ex = Math.max(ex, Math.abs(c * dx + s * dz));
    ez = Math.max(ez, Math.abs(-s * dx + c * dz));
  }
  const h = Math.max(1e-4, y1 - y0);
  const R = new Float32Array(K * M);
  const count = new Uint16Array(K * M);
  for (let i = 0; i < n; i++) {
    const dx = p[i * 3] - cx;
    const dz = p[i * 3 + 2] - cz;
    const u = (c * dx + s * dz) / ex;
    const v = (-s * dx + c * dz) / ez;
    const k = Math.min(K - 1, Math.floor(((p[i * 3 + 1] - y0) / h) * K));
    const m = Math.min(M - 1, Math.floor(((Math.atan2(v, u) + Math.PI) / TAU) * M));
    if (mean) (R[k * M + m] += Math.hypot(u, v)), count[k * M + m]++;
    else R[k * M + m] = Math.max(R[k * M + m], Math.hypot(u, v));
  }
  if (mean) for (let i = 0; i < R.length; i++) if (count[i]) R[i] /= count[i];
  // 頂点の無い区画は、同じ層の両隣からつなぐ（層がまるごと空なら何も無い）
  const row = new Float32Array(M);
  for (let k = 0; k < K; k++) {
    row.set(R.subarray(k * M, k * M + M));
    if (!row.some((r) => r > 0)) continue;
    for (let m = 0; m < M; m++) {
      if (row[m] > 0) continue;
      let a = 1;
      let b = 1;
      while (!(row[(m - a + M) % M] > 0)) a++;
      while (!(row[(m + b) % M] > 0)) b++;
      R[k * M + m] = row[(m - a + M) % M] + ((row[(m + b) % M] - row[(m - a + M) % M]) * a) / (a + b);
    }
  }
  return { cx, cz, c, s, ex, ez, y0, h, K, M, R, rad: Math.hypot(ex, ez) };
}

/** 高さ ly・向き a での半径（幅と厚みで割った座標）。となりの層・区画となめらかにつなぐ */
function radius(S, ly, a) {
  const { K, M, R } = S;
  const fk = Math.min(K - 1, Math.max(0, ((ly - S.y0) / S.h) * K - 0.5));
  const k0 = Math.floor(fk);
  const k1 = Math.min(K - 1, k0 + 1);
  const fm = ((a + Math.PI) / TAU) * M - 0.5 + M;
  const m0 = Math.floor(fm) % M;
  const m1 = (m0 + 1) % M;
  const tm = fm - Math.floor(fm);
  const r0 = R[k0 * M + m0] + (R[k0 * M + m1] - R[k0 * M + m0]) * tm;
  const r1 = R[k1 * M + m0] + (R[k1 * M + m1] - R[k1 * M + m0]) * tm;
  // いちばん上の層の中心より上は、てっぺんへ向けて丸くすぼめる
  const top = Math.min(1, Math.max(0, (S.y0 + S.h - ly) / ((0.5 * S.h) / K)));
  return (r0 + (r1 - r0) * (fk - k0)) * Math.sqrt(top);
}

/** 置き物の輪郭の当たり判定（tankInv：水槽のワールド行列の逆）。形が取れなければ null */
export function shapeSolid(item, tankInv, K, M, mean = false) {
  const meshes = meshesOf(item);
  let key = `${K}:${M}:${mean}`;
  for (const o of meshes) key += `|${solidGeometry(o).uuid}:${o.isInstancedMesh ? `${o.count}:${o.instanceMatrix.version}` : 1}:${solidGeometry(o).attributes.position.version}`;
  let hit = CACHE.get(item);
  if (hit?.key !== key) CACHE.set(item, (hit = { key, S: build(collect(item, meshes), K, M, mean) }));
  const S = hit.S;
  if (!S) return null;
  item.updateWorldMatrix(true, false);
  const mat = new THREE.Matrix4().multiplyMatrices(tankInv, item.matrixWorld);
  const sc = Math.cbrt(Math.abs(mat.determinant()));
  _v.set(S.cx, S.y0 + S.h / 2, S.cz).applyMatrix4(mat);
  return { t: 'shape', S, m: mat.elements, i: mat.clone().invert().elements, sc, x: _v.x, y: _v.y, z: _v.z, br: Math.hypot(S.rad, S.h / 2) * sc };
}

/** 流木（管のメッシュ）を、中心線に沿った球の列にして out に足す。大型流木は作るときに球の列を持たせてある（userData.balls） */
export function tubeBalls(item, tankInv, out) {
  item.updateWorldMatrix(true, true);
  item.traverse((o) => {
    const balls = o.isMesh && o.userData.balls;
    if (balls) {
      _rel.multiplyMatrices(tankInv, o.matrixWorld);
      const k = Math.cbrt(Math.abs(_rel.determinant()));
      for (let i = 0; i < balls.length; i += 4) {
        _v.set(balls[i], balls[i + 1], balls[i + 2]).applyMatrix4(_rel);
        out.push({ t: 'ball', x: _v.x, y: _v.y, z: _v.z, r: balls[i + 3] * k });
      }
      return;
    }
    const g = o.geometry?.parameters;
    if (!o.isMesh || !g?.path || !(g.radius > 0)) return;
    _rel.multiplyMatrices(tankInv, o.matrixWorld);
    const r = g.radius * Math.cbrt(Math.abs(_rel.determinant()));
    const n = Math.max(1, Math.ceil(g.path.getLength() / (r * 0.8)));
    for (let k = 0; k <= n; k++) {
      g.path.getPointAt(k / n, _v).applyMatrix4(_rel);
      out.push({ t: 'ball', x: _v.x, y: _v.y, z: _v.z, r });
    }
  });
}

/** 水槽ローカルの点を置き物のローカルへ移し、輪郭の内側か調べる。内側なら { rho, R, ca, sa }（外なら null） */
function probe(s, lx, ly, lz, padL) {
  const S = s.S;
  const dx = lx - S.cx;
  const dz = lz - S.cz;
  const u = (S.c * dx + S.s * dz) / S.ex;
  const v = (-S.s * dx + S.c * dz) / S.ez;
  const rho = Math.hypot(u, v);
  const a = rho > 1e-6 ? Math.atan2(v, u) : 0;
  const R0 = radius(S, ly, a);
  if (R0 <= 0) return null;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const R = R0 + padL / Math.hypot(ca * S.ex, sa * S.ez); // 生き物の体の幅のぶん太らせる
  return rho < R ? { rho, R, ca, sa } : null;
}

/** 柱（陸・流氷）から明らかに遠いか（角では pad より外まで太るので、余裕を取る） */
const far = (s, x, z, pad) => (x - s.x) ** 2 + (z - s.z) ** 2 > (s.br + pad * 3) ** 2;

/** 位置 (x, z) の真上での、輪郭の上面の高さ（無ければ -Infinity） */
export function shapeTop(s, x, z, pad) {
  if (s.prism) return far(s, x, z, pad) ? -Infinity : prismTop(s.prism, x, z, pad); // 陸・流氷（landSolid.js）
  const B = s.br + pad;
  const e = s.i;
  if ((x - s.x) ** 2 + (z - s.z) ** 2 >= B * B || Math.abs(e[5]) < 1e-3) return -Infinity;
  const S = s.S;
  const N = S.K * 2;
  for (let i = 0; i < N; i++) {
    const ly = S.y0 + S.h * (1 - (i + 0.5) / N);
    const y = (ly - e[1] * x - e[9] * z - e[13]) / e[5]; // 置き物のローカルで高さ ly になる、水槽ローカルの高さ
    if (probe(s, e[0] * x + e[4] * y + e[8] * z + e[12], ly, e[2] * x + e[6] * y + e[10] * z + e[14], pad / s.sc)) return y + ((S.h / N) * 0.5 + pad / s.sc) * Math.abs(1 / e[5]);
  }
  return -Infinity;
}

/** 位置 (x, y, z) が輪郭の中なら、同じ高さで外へ押し出す先と外向きの向き { depth, nx, nz, tx, tz }（外なら null） */
export function shapePush(s, x, y, z, pad) {
  if (s.prism) return far(s, x, z, pad) ? null : prismPush(s.prism, x, y, z, pad);
  const B = s.br + pad;
  if ((x - s.x) ** 2 + (y - s.y) ** 2 + (z - s.z) ** 2 >= B * B) return null;
  const S = s.S;
  const e = s.i;
  const padL = pad / s.sc;
  const ly = e[1] * x + e[5] * y + e[9] * z + e[13];
  if (ly < S.y0 - padL || ly > S.y0 + S.h + padL) return null;
  // 体の幅のぶんは、上下にも太らせる（てっぺんのすぐ上・底のすぐ下も中とみなす）
  const q = probe(s, e[0] * x + e[4] * y + e[8] * z + e[12], Math.min(S.y0 + S.h - padL, Math.max(S.y0, ly)), e[2] * x + e[6] * y + e[10] * z + e[14], padL);
  if (!q) return null;
  const ou = q.ca * q.R * 1.02 * S.ex;
  const ov = q.sa * q.R * 1.02 * S.ez;
  const ox = S.cx + S.c * ou - S.s * ov;
  const oz = S.cz + S.s * ou + S.c * ov;
  const m = s.m;
  const tx = m[0] * ox + m[4] * ly + m[8] * oz + m[12];
  const tz = m[2] * ox + m[6] * ly + m[10] * oz + m[14];
  const l = Math.hypot(tx - x, tz - z);
  return { depth: 1 - q.rho / q.R, nx: l > 1e-6 ? (tx - x) / l : 1, nz: l > 1e-6 ? (tz - z) / l : 0, tx, tz };
}
