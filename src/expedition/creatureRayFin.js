import * as THREE from 'three';
import { Faces, V } from './creatureZone.js';

/** 点の列を、なめらかな曲線の上の u（0〜1）の点にする */
const curveOf = (P) => {
  const c = new THREE.CatmullRomCurve3(P.map((p) => V(...p)), false, 'centripetal');
  return (u) => c.getPoint(Math.min(1, Math.max(0, u)));
};

/**
 * 縁の丸いひれ（モデルエディターと、手直しした形で使う）：付け根 base の点列から縁 tips の点列へ、条を n 本。
 * 縁は tips を通るなめらかな曲線で、条は縁の少し手前で終わる。{ rays 不透明の条, web 膜 }
 * opt：{ w 条の太さ, hex 条の色, webHex 膜の色, bulge 中ほどのふくらみ, rows 根元から縁までの段, thick 膜の厚み（0 は1枚の膜。厚みがあると付け根が厚く縁が薄い） }
 */
export function rayFin(base, tips, n, { w, hex, webHex, bulge = null, rows = 2, thick = 0 }) {
  const [rays, web] = [new Faces(), new Faces()];
  const [from, to] = [curveOf(base), curveOf(tips)];
  const at = (u, t) => {
    const p = from(u).lerp(to(u), t);
    return bulge ? p.addScaledVector(V(...bulge), 4 * t * (1 - t)) : p;
  };
  const nrm = at(0.5, 1).sub(at(0.5, 0)).cross(at(0.8, 0.8).sub(at(0.2, 0.8))).normalize();
  const M = n * 2 - 2;
  for (const s of thick ? [1, -1] : [1]) {
    const G = Array.from({ length: M + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, r) => at(i / M, r / rows).addScaledVector(nrm, s * thick * (1 - r / rows) ** 0.8 * Math.sin((Math.PI * (i + 0.6)) / (M + 1.2)) ** 0.5)));
    for (let i = 0; i < M; i++) for (let r = 0; r < rows; r++) {
      const c = typeof webHex === 'function' ? webHex(i / M, (r + 0.5) / rows, i) : webHex;
      const out = nrm.clone().multiplyScalar(s);
      web.tri(G[i][r], G[i + 1][r], G[i][r + 1], c, out);
      web.tri(G[i + 1][r], G[i + 1][r + 1], G[i][r + 1], c, out);
    }
  }
  for (let i = 0; w && i < n; i++) {
    const u = (i + 0.12) / (n - 0.76);
    const T = bulge ? [0.03, 0.5, 0.96] : [0.07, 0.96]; // 付け根は膜だけにして、条が体の面から出ないようにする
    const P = T.map((t) => at(u, t));
    const d = P.at(-1).clone().sub(P[0]).normalize();
    const e = nrm.clone().cross(d).normalize();
    const sec = P.map((p, r) => { const k = w * (1 - 0.6 * T[r]); return [e.clone().multiplyScalar(k), nrm.clone().multiplyScalar(k), e.clone().multiplyScalar(-k).addScaledVector(nrm, -k)].map((v) => v.add(p)); });
    for (let r = 0; r < P.length - 1; r++) for (let j = 0; j < 3; j++) {
      const [a, b, c, f] = [sec[r][j], sec[r][(j + 1) % 3], sec[r + 1][j], sec[r + 1][(j + 1) % 3]];
      const out = a.clone().add(b).sub(P[r].clone().multiplyScalar(2));
      rays.tri(a, b, c, hex, out);
      rays.tri(b, f, c, hex, out);
    }
  }
  return { rays: w ? rays.build(true) : null, web: web.build(true) };
}
