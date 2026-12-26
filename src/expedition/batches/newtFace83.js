import { Faces, V } from './herp74.js';
import { mix } from '../creatureKit.js';

/**
 * 有尾類の顔の部品：上下のまぶたの間からのぞく眼球と、目のまわりの作り。newtKit83.js の newt() が eye.lids のある種で使う。
 *   r 眼球の半径、sink 中心を埋める深さ（r の倍）、open [上のまぶたのふち, 下のまぶたのふち]（視軸からの角度。大きいほど開く）
 *   lids { up, down, edge } まぶたの色、iris・ring（瞳のまわりの細い輪）・bar（瞳の前後を横切る暗い線。無ければ引かない）
 */
const R = Math.PI / 180;

export function lidEye({ p, n, t }, r, { sink = 0.3, open = [34, 40], look = [0.12, 0.05], lids, iris, ring, bar = null, pupil = 0x070606, pupilDeg = 27, glint = 0xf4f6f2 }) {
  const N = n.clone().addScaledVector(t, look[0]).add(V(0, look[1], 0)).normalize();
  const T = t.clone().addScaledVector(N, -t.dot(N)).normalize(); // 前
  const U = T.clone().cross(N).normalize();
  if (U.y < 0) U.negate(); // 上
  const C = p.clone().addScaledVector(N, -r * sink);
  const f = new Faces();
  const put = (pts, hex) => { // 面の向きは眼球の中心から外
    const m = pts[0].clone().add(pts[1]).add(pts[2]).multiplyScalar(1 / 3);
    f.tri(...pts, hex, m.sub(C));
  };
  // 眼球：瞳 → 細い輪 → 虹彩 → ふち。bar は前後の扇形だけを暗くする
  const K = 10;
  const at = (deg, i, k = 1) => {
    const a = ((i + 0.5) / K) * Math.PI * 2;
    return C.clone().addScaledVector(N, r * k * Math.cos(deg * R)).addScaledVector(T, r * k * Math.sin(deg * R) * Math.cos(a)).addScaledVector(U, r * k * Math.sin(deg * R) * Math.sin(a));
  };
  const cuts = [pupilDeg, pupilDeg + 7, 66];
  const top = C.clone().addScaledVector(N, r);
  for (let i = 0; i < K; i++) {
    const front = i === K - 1 || i === K / 2 - 1; // まん前とまん後ろの扇形
    put([top, at(cuts[0], i), at(cuts[0], i + 1)], pupil);
    for (let j = 0; j < 2; j++) {
      const hex = front && bar !== null ? bar : j === 0 ? ring : mix(iris, i % 2 ? ring : 0x1c140a, i < K / 2 ? 0.28 : 0.12);
      put([at(cuts[j], i), at(cuts[j + 1], i), at(cuts[j + 1], i + 1)], hex);
      put([at(cuts[j], i), at(cuts[j + 1], i + 1), at(cuts[j], i + 1)], hex);
    }
  }
  // まぶた：前後の軸のまわりに回した帯。ふちに厚みを付ける
  const lid = (from, to, dir, k, hex, edge, n2) => {
    const M = 6;
    const q = (i, a, s) => {
      const psi = (-84 + (168 * i) / M) * R;
      const al = (a + 9 * Math.pow(Math.abs(i / M - 0.5) * 2, 2) * (a < 60 ? 1 : 0)) * dir * R; // 目じりと目がしらを丸く開く
      return C.clone().addScaledVector(T, r * s * Math.sin(psi) * 1.04).addScaledVector(N, r * s * Math.cos(psi) * Math.cos(al)).addScaledVector(U, r * s * Math.cos(psi) * Math.sin(al));
    };
    for (let i = 0; i < M; i++) {
      put([q(i, from, 0.99), q(i + 1, from, 0.99), q(i, from + 4, k)], edge);
      put([q(i + 1, from, 0.99), q(i + 1, from + 4, k), q(i, from + 4, k)], edge);
      for (let j = 0; j < n2; j++) {
        const [a, b] = [j, j + 1].map((x) => from + 4 + ((to - from - 4) * x) / n2);
        const h = mix(hex, 0x0c0b08, ((i * 7 + j * 5) % 4) * 0.07);
        put([q(i, a, k), q(i + 1, a, k), q(i, b, k)], h);
        put([q(i + 1, a, k), q(i + 1, b, k), q(i, b, k)], h);
      }
    }
  };
  lid(open[0], 125, 1, 1.17, lids.up, lids.edge, 2);
  lid(open[1], 115, -1, 1.1, lids.down, lids.edge, 1);
  // 光の点：上のまぶたの下、少し前
  const g = [0.085, -0.085];
  const G = C.clone().addScaledVector(N, r * 1.0).addScaledVector(U, r * 0.24).addScaledVector(T, r * 0.2);
  const [a, b, c, d] = [[g[1], 0], [0, g[1]], [g[0], 0], [0, g[0]]].map(([x, y]) => G.clone().addScaledVector(T, r * x * 1.3).addScaledVector(U, r * y * 1.3));
  f.tri(a, b, c, glint, N);
  f.tri(a, c, d, glint, N);
  return f.build(true);
}
