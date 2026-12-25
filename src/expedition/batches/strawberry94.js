import { smooth } from '../creatureKit.js';
import { V, Faces, hash3, mix, peg, TAU } from './kit79.js';
import { tube } from './tube94.js';

/**
 * ストロベリーフェザースター：20本の羽のような腕、イチゴ形の中背板、下へ伸びて体を支える巻枝。底が y=0、体は少し浮く。
 * 参照なし型。値と出典は docs/model/batches/94.md
 */
const Y = 0.235; // 腕の付け根の高さ

export function strawberryfeather(c) {
  const { body, belly, fin } = c.colors;
  const wine = mix(body, 0x9a2434, 0.5);
  const deep = mix(body, 0x3c1020, 0.4);
  const rose = mix(belly, 0xe88a7c, 0.35);
  const f = new Faces();
  // ---- 中背板：下へとがる円すい。巻枝の落ちたあとが、イチゴの種のように並ぶ ----
  const PR = [[0, 0.014], [0.022, 0.034], [0.055, 0.054], [0.092, 0.066], [0.122, 0.064], [0.142, 0.052]]; // [下の先からの高さ, 半径]
  const y0 = Y - 0.135;
  const n = 12;
  const at = (j, i) => { const a = ((i + (j % 2) * 0.5) / n) * TAU; return V(Math.cos(a) * PR[j][1], y0 + PR[j][0], Math.sin(a) * PR[j][1]); };
  const red = mix(rose, 0xd84a48, 0.55);
  for (let j = 0; j < PR.length - 1; j++) for (let i = 0; i < n; i++) {
    const [a, b, d, e] = [at(j, i), at(j, i + 1), at(j + 1, i), at(j + 1, i + 1)];
    const o = a.clone().add(b).setY(0).add(V(0, -0.05, 0));
    const h = mix(red, wine, 0.25 * hash3(i, j, 1) + (j > 3 ? 0.4 : 0));
    if (j % 2) f.tri(a, b, e, h, o), f.tri(a, e, d, h, o);
    else f.tri(a, b, d, h, o), f.tri(b, e, d, h, o);
  }
  for (let i = 0; i < n; i++) { f.tri(at(0, i), at(0, i + 1), V(0, y0 - 0.006, 0), red, V(0, -1, 0)); f.tri(at(5, i), at(5, i + 1), V(0, Y + 0.022, 0), rose, V(0, 1, 0)); } // 上は口のある盤
  const surf = (q, a) => { const k = PR.findIndex((r) => r[0] > q); const [p, s] = [PR[k - 1], PR[k]]; const r = p[1] + ((s[1] - p[1]) * (q - p[0])) / (s[0] - p[0]); return { p: V(Math.cos(a) * r, y0 + q, Math.sin(a) * r), n: V(Math.cos(a) * 0.85, -0.5 + 5 * q, Math.sin(a) * 0.85).normalize() }; };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { // 巻枝のあと
    const { p, n: o } = surf(0.02 + 0.021 * j, ((i + (j % 2) * 0.5) / 9) * TAU);
    peg(f, [p.clone().addScaledVector(o, -0.002), p.clone().addScaledVector(o, 0.0035)], [0.0072, 0.005], (k) => (k ? 0xf6dcae : 0xe8b890), 4, j);
  }
  // ---- 巻枝：中背板の上寄りから外へ出て、底をつかむ。白く、先が暗い ----
  for (let i = 0; i < 18; i++) {
    const a = ((i + 0.2 * hash3(i, 1, 1)) / 18) * TAU;
    const up = i % 2;
    const { p, n: o } = surf(0.1 + 0.018 * up, a);
    const r = 0.145 + 0.045 * up + 0.025 * hash3(i, 2, 1);
    const d = V(Math.cos(a), 0, Math.sin(a));
    const q = (k, y) => d.clone().multiplyScalar(k).setY(y).toArray();
    tube(f, [p.clone().addScaledVector(o, -0.008).toArray(), q(0.1, y0 + 0.095 + 0.025 * up), q(r * 0.88, 0.1), q(r, 0.04), q(r + 0.022, 0.008), q(r + 0.055, 0.006)], (t) => 0.0088 - 0.0052 * t, (t, k, j) => mix(mix(0xf0dccc, 0xd4a89c, j % 2 ? 0.6 : 0), deep, smooth(0.45, 0.95, t)), { n: 4, steps: 8 });
  }
  // ---- 腕：10本の放射軸がそれぞれ2本に分かれて20本。左右に羽枝が並ぶ ----
  for (let i = 0; i < 20; i++) {
    const ray = Math.floor(i / 2);
    const a0 = ((ray + 0.5) / 10) * TAU;
    const a1 = ((i + 0.5) / 20) * TAU + 0.05 * (hash3(i, 1, 5) - 0.5);
    const high = i % 2;
    const rise = [0.12, 0.4][high] + 0.09 * (hash3(i, 2, 5) - 0.5);
    const L = 0.47 - 0.05 * high;
    const dir = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    const swirl = 0.16 * (hash3(i, 3, 5) - 0.5);
    const pts = [dir(a0, 0.045, Y - 0.004), dir(a0 * 0.6 + a1 * 0.4, 0.09, Y + 0.012), dir(a1, 0.17, Y + 0.05 + rise * 0.14), dir(a1 + swirl * 0.4, 0.17 + (L - 0.17) * 0.42, Y + rise * 0.56), dir(a1 + swirl * 0.8, 0.17 + (L - 0.17) * 0.8, Y + rise * 0.9), dir(a1 + swirl, L, Y + rise), dir(a1 + swirl * 1.3, L + 0.008, Y + rise * 0.93)];
    const hue = (t) => mix(mix(rose, wine, smooth(0.02, 0.2, t)), deep, 0.3 * hash3(i, Math.floor(t * 9), 2));
    const { sp } = tube(f, pts, (t) => 0.0125 * (1 - 0.78 * t), hue, { n: 3, steps: 9 });
    // 羽枝：根元が太く先のとがる板を2枚の面で折り、口の側（上）へ少し起こす
    const K = 22;
    for (let k = 0; k < K; k++) {
      const t = 0.17 + (0.82 * (k + 0.5)) / K;
      const v = t * (sp.length - 1);
      const j = Math.min(sp.length - 2, Math.floor(v));
      const p = sp[j].p.clone().lerp(sp[j + 1].p, v - j);
      const d = sp[j + 1].p.clone().sub(sp[j].p).normalize();
      const s0 = V(-Math.sin(a1), 0, Math.cos(a1)).addScaledVector(d, -V(-Math.sin(a1), 0, Math.cos(a1)).dot(d)).normalize();
      const u = s0.clone().cross(d); // 口の側
      if (u.y < 0 && Math.abs(d.y) < 0.9) u.negate();
      const len = 0.092 * Math.sin(Math.PI * (0.2 + 0.74 * t)) ** 0.7 * (0.9 + 0.2 * hash3(i, k, 6));
      const wd = 0.0135 * (1 - 0.35 * t);
      for (const s of [-1, 1]) {
        const e = s0.clone().multiplyScalar(s).addScaledVector(d, 0.5).addScaledVector(u, 0.32).normalize();
        const [a, b] = [p.clone().addScaledVector(d, wd * 0.7), p.clone().addScaledVector(d, -wd * 0.7)];
        const m = p.clone().addScaledVector(e, len * 0.45).addScaledVector(d, wd);
        const tip = p.clone().addScaledVector(e, len).addScaledVector(d, 0.01);
        const h = mix(mix(wine, fin, 0.5 * hash3(i, k, 7)), rose, 0.22 + 0.3 * (k % 3 === 0));
        // 2枚とも口の側を表にそろえる（折れ目の両側で向きが食い違わない）
        const flip = b.clone().sub(a).cross(m.clone().sub(a)).dot(u) < 0;
        const put = (x, y, z, hex) => (flip ? f.tri(x, z, y, hex) : f.tri(x, y, z, hex));
        put(a, b, m, h);
        put(b, tip, m, mix(h, deep, 0.22));
      }
    }
  }
  const g = f.build(true);
  g.userData.photo = true;
  return [g];
}
