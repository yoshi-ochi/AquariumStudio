import { mix } from './creatureKit.js';
import { Faces, V, curve, hash3 } from './creatureSpineKit.js';
import { beside } from './creatureBirdKit.js';

/** インドクジャクの、たたんで後ろへ引く飾り羽（上尾筒）。長さ 130 cm。浅い山形の1枚の面に、目玉模様を段ごとに置く */
const W = curve([[0, 4], [0.05, 6.5], [0.14, 9.5], [0.4, 14], [0.7, 17], [0.88, 15], [1, 7]]); // 片側の幅（cm）
const TOP = curve([[0, 2.6], [0.05, 5.4], [0.12, 5.6], [0.35, 1.6], [0.7, -6.5], [1, -14]]); // 中央の高さ（背骨から cm。先へ行くほど地面へ近づく）
const LEN = 129;

export function peacockTrain({ frame, K }) {
  const at = (r, x, lift = 0) => beside(frame, -LEN * r * K, (TOP(r) - 7.5 * x * x * (1 - 0.65 * r) + lift) * K, W(r) * x * K, 1);
  const f = new Faces();
  const [N, M] = [12, 6];
  const hue = (r, h) => (r < 0.1 ? mix(0x2a8a5a, 0x7a7a30, h) : h > 0.62 ? 0x9a7a30 : mix(0x2c8a4c, 0x1c6a48, h));
  for (const [y, out] of [[0, V(0, 1, 0)], [-1.1, V(0, -1, 0)]]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const [r0, r1] = [i / N, (i + 1) / N];
    const [x0, x1] = [-1 + (2 * j) / M, -1 + (2 * (j + 1)) / M];
    const p = (r, x) => at(r, x, y * (1 - x * x));
    const hex = (k) => (y ? mix(0x5a4a34, 0x43372a, hash3(i, j, k)) : hue((r0 + r1) / 2, hash3(i, Math.abs(j - 2.5), k)));
    f.tri(p(r0, x0), p(r1, x0), p(r0, x1), hex(1), out);
    f.tri(p(r0, x1), p(r1, x0), p(r1, x1), hex(2), out);
  }
  // 目玉模様：外から 銅色・緑がかった青・濃い藍
  const RINGS = [[2.5, 0xb8863a, 0.35], [1.75, 0x2aa8b0, 0.6], [1, 0x1c2a78, 0.85]];
  for (let row = 0; row < 6; row++) {
    const r = 0.26 + 0.13 * row;
    const n = row % 2 ? 4 : 3;
    for (let k = 0; k < n; k++) {
      const x = n === 1 ? 0 : (-1 + (2 * k) / (n - 1)) * (n === 4 ? 0.82 : 0.56);
      for (const [size, hex, lift] of RINGS) {
        const p = (a) => at(Math.min(0.995, r + (Math.cos(a) * size * 1.2 + (2.5 - size) * 0.25) / LEN), Math.max(-1, Math.min(1, x + (Math.sin(a) * size) / W(r))), lift);
        const c = p(Math.PI / 2).lerp(p(-Math.PI / 2), 0.5);
        const sides = size > 1.5 ? 6 : 5;
        for (let i = 0; i < sides; i++) f.tri(c, p((i / sides) * Math.PI * 2), p(((i + 1) / sides) * Math.PI * 2), hex, V(0, 1, 0));
      }
    }
  }
  return [f.build(true)];
}
