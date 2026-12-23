import { hash3 } from '../creatureHerpKit.js';
import { EDGE, ring, scutes } from '../creatureSoftTortoise.js';
import { Faces, V } from '../creatureSpineKit.js';

/**
 * 第73弾のカメ2種（カミツキガメ・アルダブラゾウガメ）の背甲。甲板の並びはケヅメリクガメ（creatureSoftTortoise.js の scutes）を使い、
 * 段の付け方・こぶ・縁のぎざぎざを種ごとに変える。甲板は「上から見た単位円の中の多角形」で、dome(X, Z) が実際の面の点にする。
 * 面の向きは、甲板の多角形の回り方から決める（成長線の段のように外を向かない壁があっても、裏返らない）。
 */
export { EDGE, ring };

/** 大きい甲板（椎5・肋4対）だけ */
export const bigScutes = () => scutes().filter((sc) => sc.kind !== 'm');

/**
 * steps：外から内へ [縮小率 f, 持ち上げ, 色]（色は、その段から次の段までの面。最後の段は中央の面）。kind ごとに変えるときは関数 (sc) => steps。
 * peak(sc) → [前後のずれ, 高さ]（中央のこぶ）。tone(sc, i, h) => 色の補正 (hex) => hex
 */
export function carapace(plates, dome, steps, { peak = () => [0, 0], paint = (hex) => hex, under = null, underHex = 0x2a2620 } = {}) {
  const f = new Faces();
  const tri = (a, b, c, hex, flip) => (flip ? f.tri(a, c, b, hex) : f.tri(a, b, c, hex));
  for (const sc of plates) for (const s of sc.mid ? [1] : [1, -1]) {
    const P = sc.pts.map(([x, z]) => [x, z * s]);
    const n = P.length;
    const area = P.reduce((m, p, i) => m + p[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * p[1], 0);
    const flip = area > 0;
    const c0 = P.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n], [0, 0]);
    const list = typeof steps === 'function' ? steps(sc) : steps;
    const [dx, dy] = peak(sc);
    const cx = c0[0] + dx;
    const L = list.map(([k, up]) => P.map(([x, z]) => { const w = 1 - k; return dome(cx * w + x * k, c0[1] * w + z * k).add(V(0, up, 0)); }));
    for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      const h = hash3(c0[0] + i * 0.37, j, c0[1]);
      const hex = paint(list[j][2], sc, h);
      tri(L[j][i], L[j][k], L[j + 1][i], hex, flip);
      tri(L[j][k], L[j + 1][k], L[j + 1][i], hex, flip);
    }
    const last = L[L.length - 1];
    const top = dome(cx, c0[1]).add(V(0, list[list.length - 1][1] + dy, 0));
    for (let i = 0; i < n; i++) tri(last[i], last[(i + 1) % n], top, paint(list[list.length - 1][2], sc, hash3(i, c0[0], c0[1])), flip);
  }
  if (under) {
    for (let a = 0; a < 360; a += 7.5) f.tri(dome(...ring(a + 7.5, 1)), dome(...ring(a, 1)), under, underHex, V(0, -1, 0)); // 縁の内側をふさぐ
    for (const sc of plates) if (sc.kind === 'm') for (const s of sc.mid ? [1] : [1, -1]) { // 縁から突き出た角の裏
      const T = sc.pts.filter(([x, z]) => Math.hypot(x, z) > 0.995).map(([x, z]) => dome(x, z * s));
      for (let i = 1; i < T.length - 1; i++) f.tri(T[0], T[i], T[i + 1], underHex, V(0, -1, 0));
    }
  }
  return f.build(true);
}
