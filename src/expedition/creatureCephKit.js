import * as THREE from 'three';
import { Faces, V } from './creatureZone.js';

/** 深海の頭足類（ダイオウイカ・ミズヒキイカ・コウモリダコ）で共有する部品 */

/**
 * 曲がった管の芯。pts を通る曲線に steps 個の断面を置き、断面の向きをねじれなく送る（creatureKit の spine は ±Z を向く所で向きが飛ぶ）。
 * 返り値は body・onSpine にそのまま渡せる。radii は数値か [n1 の向き, n2 の向き]、ref は始まりの n1 の向き
 */
export function pipe(pts, radii, steps, ref = [0, 1, 0]) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal');
  const R = radii.map((r) => (Array.isArray(r) ? r : [r, r]));
  let n1 = V(...ref);
  return Array.from({ length: steps }, (_, k) => {
    const t = k / (steps - 1);
    const d = curve.getTangent(t);
    n1 = n1.clone().addScaledVector(d, -n1.dot(d)).normalize();
    const f = t * (R.length - 1);
    const i = Math.min(R.length - 2, Math.floor(f));
    const w = f - i;
    return { p: curve.getPoint(t), r: [0, 1].map((a) => R[i][a] + (R[i + 1][a] - R[i][a]) * w), n1, n2: d.clone().cross(n1).normalize(), t };
  });
}

/** 芯の t（0〜1）の位置。面の上の点と外向きの法線（phi は n1 からの角度） */
export function onPipe(sp, t, phi, lift = 0) {
  const f = Math.min(0.9999, Math.max(0, t)) * (sp.length - 1);
  const i = Math.floor(f);
  const w = f - i;
  const [a, b] = [sp[i], sp[i + 1]];
  const mixV = (u, v) => u.clone().lerp(v, w);
  const [n1, n2] = [mixV(a.n1, b.n1).normalize(), mixV(a.n2, b.n2).normalize()];
  const r = [0, 1].map((k) => a.r[k] + (b.r[k] - a.r[k]) * w);
  const n = n1.clone().multiplyScalar(Math.cos(phi)).addScaledVector(n2, Math.sin(phi));
  const p = mixV(a.p, b.p).addScaledVector(n1, Math.cos(phi) * r[0]).addScaledVector(n2, Math.sin(phi) * r[1]).addScaledVector(n, lift);
  return { p, n, r };
}

/** 面に置く小さな多角形（吸盤・斑・発光器）。n の向きへ h だけ中央を起こす */
export function dot(f, p, n, r, hex, { k = 4, h = 0, turn = 0 } = {}) {
  const e1 = Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
  e1.addScaledVector(n, -e1.dot(n)).normalize();
  const e2 = n.clone().cross(e1);
  const ring = Array.from({ length: k }, (_, i) => {
    const a = turn + (i / k) * Math.PI * 2;
    return p.clone().addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r);
  });
  if (k === 3 && !h) return void f.tri(...ring, hex, n);
  const top = p.clone().addScaledVector(n, h);
  ring.forEach((q, i) => f.tri(top, q, ring[(i + 1) % k], hex, n));
}

/** 輪を重ねた目（まぶた → 虹彩 → 瞳 → 光）。rings：[半径, 前へ出る量, 色]。最後の輪は中央までふさぐ */
export function eyeRings(p, n, rings, { k = 10, stretch = 1, glint = 0 } = {}) {
  const f = new Faces();
  const e1 = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
  const e2 = n.clone().cross(e1);
  const at = ([r, d]) => Array.from({ length: k }, (_, i) => {
    const a = ((i + 0.5) / k) * Math.PI * 2;
    return p.clone().addScaledVector(n, d).addScaledVector(e1, Math.sin(a) * r).addScaledVector(e2, Math.cos(a) * r * stretch);
  });
  const L = rings.map(at);
  for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < k; i++) {
    const m = (i + 1) % k;
    const out = L[j][i].clone().sub(p).normalize().addScaledVector(n, 1.2);
    const hex = typeof rings[j][2] === 'function' ? rings[j][2](i) : rings[j][2];
    f.tri(L[j][i], L[j][m], L[j + 1][i], hex, out);
    f.tri(L[j][m], L[j + 1][m], L[j + 1][i], hex, out);
  }
  const [r, d, hex] = rings[rings.length - 1];
  const mid = p.clone().addScaledVector(n, d + r * 0.18);
  L[L.length - 1].forEach((q, i, A) => f.tri(mid, q, A[(i + 1) % k], hex, n));
  if (glint) dot(f, p.clone().addScaledVector(n, d + r * 0.2 + 0.0008).addScaledVector(e1, r * 0.42).addScaledVector(e2, r * 0.25), n, glint, 0xf6f8fa);
  return f.build(true);
}
