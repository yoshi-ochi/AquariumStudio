import { mix, smooth } from '../creatureKit.js';
import { hash, table, limb, leaf, finish, legTag } from '../creatureArthro.js';
import { backbone, segBody, onSeg, walker, whip } from '../creatureLobsterKit.js';
import { dot } from '../creatureCephKit.js';
import { loft } from '../creatureKit.js';
import { V, Faces } from './kit79.js';

/**
 * バシノムス・ヴァデリ（参照なし型）。体長を 1、+X が頭、海底が y=0。値と出典は docs/model/batches/94.md。
 * ダイオウグソクムシ（daiougusoku.js）の組み立てを写し、幅の広い卵形、横長の頭楯、上へ反る11本のとげ、点刻、淡い紫桃色に変えた
 */
const table3 = table([[-0.462, 0.07, 0.022], [-0.45, 0.112, 0.042], [-0.42, 0.153, 0.068], [-0.37, 0.18, 0.094], [-0.3, 0.193, 0.111], [-0.235, 0.198, 0.114], [-0.15, 0.21, 0.121], [-0.06, 0.229, 0.135], [0.03, 0.242, 0.149], [0.1, 0.243, 0.153], [0.2, 0.234, 0.152], [0.29, 0.214, 0.144], [0.37, 0.187, 0.128], [0.43, 0.16, 0.106], [0.47, 0.134, 0.08], [0.492, 0.104, 0.048]]);
const W = (s) => table3(s)[0];
const H = (s) => table3(s)[1];
const POW = 0.72;

export function vaderi(c) {
  const { body, belly, fin } = c.colors;
  const LILAC = mix(body, 0xcaa6b8, 0.5); const GRAY = mix(body, fin, 0.45); const DARK = mix(fin, 0x5c4454, 0.6); const PALE = mix(belly, 0xecd8dc, 0.5); const LOW = mix(belly, 0xf0e6de, 0.6);
  const B = backbone(0.5, -0.5, 0.092, (s) => 5 * smooth(-0.15, -0.45, s) - 9 * smooth(0.25, 0.5, s));
  // 節の境：頭 | 胸節7 | 腹節5 | 腹尾節
  const edge = [0.42, 0.345, 0.277, 0.208, 0.138, 0.068, 0.0, -0.062, -0.098, -0.134, -0.169, -0.204, -0.238];
  const st = [[0.492, W(0.492), H(0.492), 0.026, 'head'], [0.47, W(0.47), H(0.47), 0.038, 'head'], [0.445, W(0.445), H(0.445), 0.042, 'head'], [0.421, W(0.421), H(0.421) * 0.98, 0.042, 'head']];
  edge.slice(0, -1).forEach((a, q) => {
    const b = edge[q + 1];
    const m = (a + b) / 2;
    st.push([a - 0.002, W(a) * 0.965, H(a) * 0.95, 0.036, 'seam']);
    if (q < 7) st.push([m, W(m), H(m), 0.038, `t${q}`]);
    st.push([b + 0.004, W(b) * 1.012, H(b) * 1.03, 0.036, q < 7 ? 'edge' : 'pedge']);
  });
  st.push([-0.238, W(-0.24) * 0.96, H(-0.24) * 0.95, 0.032, 'seam'], ...[-0.3, -0.37, -0.42, -0.45, -0.462].map((s, q) => [s, W(s), H(s), [0.028, 0.024, 0.018, 0.012, 0.008][q], 'tel']));
  const parts = [segBody(B, st, (k, i, s, tag, j) => {
    if (k >= 6) return LOW;
    if (tag === 'edge' || tag === 'pedge') return mix(DARK, GRAY, 0.5); // 節の重なりの影
    if (k === 5) return mix(LILAC, PALE, 0.55);
    const base = mix(mix(GRAY, LILAC, 0.55 + 0.4 * hash(j, 3)), DARK, 0.08 * hash(i, j) + (k <= 1 ? 0.06 : 0));
    return mix(base, PALE, tag === 'seam' ? 0.05 : k >= 3 ? 0.35 : 0.12);
  }, { N: 16, pow: POW })];

  // 粗い点刻：背の全体に散る、小さなくぼみの影
  const pits = new Faces();
  for (let q = 0; q < 150; q++) {
    const s = 0.46 - 0.88 * ((q * 0.618034) % 1);
    if (edge.some((e) => s - e < 0.012 && s - e > -0.007)) continue;
    const { p, n } = onSeg(B, st, s, 6 + 66 * hash(q, 2), q % 2 ? 1 : -1, { pow: POW });
    const d = V(...n).normalize();
    dot(pits, V(...p).addScaledVector(d, 0.0022), d, 0.0042 + 0.0024 * hash(q, 5), mix(GRAY, DARK, 0.55), { k: 3, turn: q });
  }
  parts.push(pits.build(true));

  // 腹尾節：正中の稜と、後縁から後ろ上へ反る 11 本の長いとげ
  parts.push(limb([-0.245, -0.34, -0.43, -0.46].map((s) => B.place(s, H(s) * 0.97, 0)), [0.009, 0.0095, 0.008, 0.004], () => mix(LILAC, PALE, 0.45), { n: 4 }));
  const rim = [[-0.462, 0], [-0.461, 0.033], [-0.457, 0.064], [-0.448, 0.095], [-0.433, 0.124], [-0.411, 0.149]];
  for (let q = -5; q <= 5; q++) {
    const [s, z] = rim[Math.abs(q)];
    const a = (Math.sign(q) * [0, 6, 13, 21, 31, 43][Math.abs(q)] * Math.PI) / 180;
    const l = 0.066 - 0.0024 * Math.abs(q);
    const at = (k, up) => { const p = B.place(s + 0.01, 0.004, Math.sign(q) * z); const d = B.vec(s, -Math.cos(a), 0, Math.sin(a)); return p.map((v, i) => v + d[i] * l * k + (i === 1 ? up : 0)); };
    parts.push(limb([at(0, 0), at(0.5, 0.006), at(0.82, 0.02), at(1, 0.042)], [0.0125, 0.0095, 0.006, 0.0008], (j) => mix(PALE, DARK, 0.06 + 0.1 * j), { n: 4, steps: 5 }));
  }

  // 頭楯：正面の中央に下がる、横長の四角い板（兜の口もと）。下のふちは浅くくぼむ
  const face = (x, y, z) => B.place(0.492 + x, y, z);
  const plate = (k, dx) => [[0.032, -0.07], [0.04, 0], [0.032, 0.07], [-0.036, 0.074], [-0.031, 0.034], [-0.027, 0], [-0.031, -0.034], [-0.036, -0.074]].map(([y, z]) => face(dx, -0.02 + (y - 0) * k, z * k));
  parts.push(loft([plate(1, -0.05), plate(1, 0.002), plate(0.88, 0.012)], (j) => (j === 0 ? mix(LILAC, DARK, 0.3) : j === 1 ? mix(LILAC, PALE, 0.35) : mix(LILAC, PALE, 0.15))));
  parts.push(loft([[-0.04, 0.05], [-0.075, 0.038]].map(([y, w]) => [[-0.004, -w], [0.006, 0], [-0.004, w], [-0.05, w], [-0.05, -w]].map(([x, z]) => face(x, y, z))), () => mix(LILAC, DARK, 0.3))); // 上唇と大あご

  const tags = [];
  for (const z of [-1, 1]) {
    // 底節板（胸節2〜7）：脇から後ろ下へ。後ろほど長くとがり、後ろへ曲がる
    for (let q = 1; q <= 6; q++) {
      const s = (edge[q] + edge[q + 1]) / 2;
      const w = W(s) * 0.965;
      parts.push(leaf(B.place(s + 0.026, 0.014, z * w), B.place(s - 0.036 - q * 0.0085, -0.052 + q * 0.002, z * (w + 0.024)), [[0.02, 0.022], [0.034, 0.034], [0.031, 0.03], [0.004, 0.006 - q * 0.0005]], B.vec(s, 0.75, -0.6, 0), 0.008, (j, i) => mix(LILAC, i === 1 || i === 2 ? PALE : GRAY, 0.25 + 0.15 * j)));
    }
    for (let q = 8; q <= 11; q++) { const s = (edge[q - 1] + edge[q]) / 2; const w = W(s) * 0.95; parts.push(leaf(B.place(s + 0.012, 0.006, z * w), B.place(s - 0.052, -0.026, z * (w + 0.012)), [[0.014, 0.014], [0.018, 0.018], [0.002, 0.002]], B.vec(s, 0.6, -0.8, 0), 0.006, (j) => mix(LILAC, PALE, 0.3 + 0.15 * j))); }

    // 複眼：頭の前の脇いっぱいの大きな三角。内側の角が正面の中央へ寄る
    const E = [[0.4905, 38], [0.4915, 64], [0.4895, 101], [0.46, 108], [0.42, 99], [0.414, 83], [0.45, 57]].map(([s, deg]) => onSeg(B, st, s, deg, z, { pow: POW }).p);
    const m = E.reduce((a, p) => a.map((v, i) => v + p[i] / E.length), [0, 0, 0]);
    const nrm = [0.74, 0.14, z * 0.66];
    const ring = (k, e) => E.map((p) => p.map((v, i) => m[i] + (v - m[i]) * k + nrm[i] * e));
    parts.push(loft([ring(1.02, -0.012), ring(1, 0.005), ring(0.72, 0.0115), ring(0.3, 0.0145)], (j, i) => (j < 1 ? 0x2b2529 : i === 5 || i === 6 ? 0x94867e : j > 1 ? 0x5a4e4c : 0x40363a)));

    // 第1触角（短い）と第2触角（鞭は胸節2まで届く）
    const S = B.place(0.486, 0.004, z * 0.028);
    parts.push(limb([S, [S[0] + 0.022, S[1] - 0.002, z * 0.055], [S[0] + 0.014, S[1] - 0.012, z * 0.115]], [0.0095, 0.0068, 0.0018], (j) => mix(LILAC, PALE, 0.3 + 0.1 * j), { n: 4, steps: 4 }));
    const T = B.place(0.476, -0.022, z * 0.088);
    const K = [T[0] + 0.028, T[1] - 0.004, z * 0.17];
    parts.push(limb([T, [T[0] + 0.03, T[1], z * 0.13], K], [0.0155, 0.0135, 0.0105], (j) => (j % 2 ? PALE : LILAC), { n: 5, steps: 5 }));
    parts.push(whip([K, [K[0] - 0.02, K[1] + 0.006, z * 0.225], [K[0] - 0.09, K[1] + 0.004, z * 0.262], [K[0] - 0.19, K[1] - 0.004, z * 0.284]], 0.0082, 0.0018, (t, j) => mix(LILAC, DARK, j % 2 ? 0.4 : 0.1), { steps: 9 }));

    // あし7対：前の3対は短く前へ曲げ、後ろの4対は歩くために長い
    [[0.385, 46, 0.92], [0.315, 58, 0.98], [0.244, 72, 1.04], [0.174, 92, 1.18], [0.107, 108, 1.27], [0.041, 124, 1.34], [-0.024, 138, 1.38]].forEach(([s, yaw, k], q) => {
      const hip = B.place(s, -0.03, z * W(s) * 0.64);
      const { parts: g } = walker(hip, [[yaw, 4, 0.086 * k], [yaw, -8, 0.062 * k], [yaw + 4, 0, 0.058 * k], [yaw + 4, 0, 0.034 * k]], [0.0165, 0.014, 0.0115, 0.0085, 0.0012], z, (m2, t) => (m2 === 3 ? DARK : mix(LOW, LILAC, 0.3 + 0.4 * t)), { n: 5, dactyl: -8, steps: 2 });
      parts.push(...g);
      for (const p of g) tags.push(legTag(p, q + (z > 0 ? 0 : 1), hip, 0.22 * k));
    });

    // 尾肢：腹尾節の両脇の広い2枚。先は腹尾節の後縁を越えない
    for (const [deg, l, w, x, q] of [[9, 0.168, 0.05, 0.135, 0], [24, 0.158, 0.04, 0.16, 1]]) {
      const a = B.place(-0.292, -0.014 - q * 0.005, z * x);
      const r = (deg * Math.PI) / 180;
      const b = [a[0] - Math.cos(r) * l, a[1] - 0.004, a[2] + z * Math.sin(r) * l];
      parts.push(leaf(a, b, [[w * 0.4, w * 0.4], [w * 0.85, w * 0.8], [w * 1.08, w], [w * 1.08, w * 0.95], [w * 0.7, w * 0.5]], [-Math.sin(r), 0, -z * Math.cos(r)], 0.007, (j) => mix(LILAC, PALE, 0.12 + 0.13 * j)));
    }
    parts.push(leaf(B.place(-0.075, -0.034, z * 0.065), B.place(-0.29, -0.028, z * 0.06), [[0.05, 0.05], [0.06, 0.06], [0.055, 0.055], [0.026, 0.026]], [0, 0, 1], 0.009, (j) => mix(LOW, LILAC, 0.2 * j))); // 腹肢（えら）
  }
  return finish(parts, tags);
}
