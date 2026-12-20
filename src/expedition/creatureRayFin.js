import { Faces, V } from './creatureZone.js';

/**
 * モデルエディター（tools/model-editor）で新しく作るひれ。透ける膜と、赤茶色の条のひれ：base の点列から tips の点列へ n 本。{ rays 不透明の条, web 透ける膜 }
 */
export function rayFin(base, tips, n, w, hex, webHex, bulge = null) {
  const [rays, web] = [new Faces(), new Faces()];
  const along = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
  const A = Array.from({ length: n * 2 - 1 }, (_, i) => {
    const u = i / (n * 2 - 2);
    const a = along(base, u);
    const b = along(tips, u).sub(a).multiplyScalar(i % 2 ? 0.88 : 1).add(a); // 条の間の膜はへこむ
    const m = a.clone().lerp(b, 0.5);
    if (bulge) m.add(V(...bulge));
    return [a, m, b];
  });
  const nrm = A[n - 1][2].clone().sub(A[n - 1][0]).cross(A[n][2].clone().sub(A[n - 2][2])).normalize();
  for (let i = 0; i < A.length - 1; i++) for (let r = 0; r < 2; r++) {
    web.tri(A[i][r], A[i + 1][r], A[i][r + 1], webHex, nrm);
    web.tri(A[i + 1][r], A[i + 1][r + 1], A[i][r + 1], webHex, nrm);
  }
  for (let i = 0; i < A.length; i += 2) {
    const P = A[i];
    const d = P[2].clone().sub(P[0]).normalize();
    const e = nrm.clone().cross(d).normalize();
    const sec = P.map((p, r) => { const k = w * [1, 0.8, 0.35][r]; return [e.clone().multiplyScalar(k), nrm.clone().multiplyScalar(k), e.clone().multiplyScalar(-k)].map((v) => v.add(p)); });
    for (let r = 0; r < 2; r++) for (let j = 0; j < 3; j++) {
      const [a, b, c, f] = [sec[r][j], sec[r][(j + 1) % 3], sec[r + 1][j], sec[r + 1][(j + 1) % 3]];
      const out = a.clone().add(b).sub(P[r].clone().multiplyScalar(2));
      rays.tri(a, b, c, hex, out);
      rays.tri(b, f, c, hex, out);
    }
  }
  const g = { rays: rays.build(true), web: web.build(true) };
  g.web.userData.clear = true;
  g.web.userData.opacity = 0.42;
  return g;
}
