import { loft, mix, smooth } from '../creatureKit.js';
import { hash, table, limb, leaf, spike, finish, legTag } from '../creatureArthro.js';
import { backbone, segBody, onSeg, walker, whip } from '../creatureLobsterKit.js';

/**
 * ダイオウグソクムシ Bathynomus giganteus（第75弾。参照なし型）。体長を 1 とし、+X が頭、海底が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定） |
 * | 体長 / 体幅 | 約2.5（底節板を除く） | Magalhães & Young 2003（Arq. Mus. Nac. 61(4)） |
 * | 胸・腹・腹尾節 / 体長 | 約1/2・約1/5・約1/4 | 同上 |
 * | 腹尾節 | 長さより幅が広い。正中の稜。後縁のとげは 11 か 13 本（モデルは 11） | 同上 |
 * | 眼 | 頭の前の下寄り、三角。真上からは稜に隠れる | 同上 |
 * | 底節板 | 2〜7番が見え、後ろほど角がとがって後ろを向く。斜めの稜 | 同上 |
 * | 触角 | 第2触角は胸節2の前縁まで。第1触角はその 1/3 | 同上 |
 * | 体高 / 体長 | 0.18（あしを除く） | 推（「背板は強く弓なり」から） |
 * | 色 | 淡い藤色がかった灰色 | en.wikipedia（Giant isopod。△Gemini の調査）。濃淡は推 |
 *
 * オオグソクムシ（creatureSoftIsopod.js。体幅の3倍・とげ7本）とは、幅の広さ・とげの数・大きな眼・広い尾で見分ける
 */
const LILAC = 0xaba1b2; const GRAY = 0x978f9f; const DARK = 0x574d60; const PALE = 0xd6cbda; const LOW = 0xe6dfdc;

// s の位置の半幅と背の高さ
const shape = table([[-0.462, 0.058, 0.018], [-0.45, 0.094, 0.032], [-0.42, 0.13, 0.05], [-0.37, 0.153, 0.071], [-0.3, 0.163, 0.088], [-0.235, 0.166, 0.097], [-0.15, 0.174, 0.108], [-0.06, 0.187, 0.122], [0.04, 0.198, 0.136], [0.16, 0.201, 0.143], [0.28, 0.194, 0.138], [0.37, 0.177, 0.124], [0.43, 0.152, 0.102], [0.47, 0.124, 0.074], [0.492, 0.094, 0.042]]);
const W = (s) => shape(s)[0];
const H = (s) => shape(s)[1];

/** 縁の点 pts を持ち、n の向きへふくらむ板（複眼）。hexFn(輪, i) */
const dome = (pts, n, h, hexFn) => {
  const m = pts.reduce((a, p) => a.map((v, i) => v + p[i] / pts.length), [0, 0, 0]);
  const ring = (k, e) => pts.map((p) => p.map((v, i) => m[i] + (v - m[i]) * k + n[i] * e));
  return loft([ring(1, -h), ring(1, h * 0.35), ring(0.72, h * 0.9), ring(0.3, h * 1.15)], hexFn);
};

export function daiougusoku(c, { solid }) {
  const B = backbone(0.5, -0.5, 0.088, (s) => 7 * smooth(-0.15, -0.45, s) - 10 * smooth(0.25, 0.5, s));
  // 節の境：頭 | 胸節7 | 腹節5 | 腹尾節
  const edge = [0.43, 0.352, 0.28, 0.209, 0.14, 0.074, 0.008, -0.055, -0.093, -0.129, -0.165, -0.2, -0.235];
  const st = [[0.492, W(0.492), H(0.492), 0.02, 'head'], [0.47, W(0.47), H(0.47), 0.03, 'head'], [0.432, W(0.432), H(0.432), 0.036, 'head']];
  edge.slice(1).forEach((b, q) => {
    const a = edge[q];
    const m = (a + b) / 2;
    st.push([a - 0.002, W(a) * 0.965, H(a) * 0.95, 0.036, 'seam']);
    if (q < 7) st.push([m, W(m), H(m), 0.038, `t${q}`]);
    st.push([b + 0.004, W(b) * 1.012, H(b) * 1.03, 0.036, q < 7 ? 'edge' : 'pedge']);
  });
  st.push([-0.238, W(-0.24) * 0.96, H(-0.24) * 0.95, 0.032, 'seam'], ...[-0.3, -0.37, -0.42, -0.45, -0.462].map((s, q) => [s, W(s), H(s), [0.028, 0.024, 0.018, 0.012, 0.008][q], 'tel']));
  const parts = [segBody(B, st, (k, i, s, tag, j) => {
    if (k >= 6) return LOW;
    if (tag === 'edge' || tag === 'pedge') return mix(DARK, GRAY, 0.45); // 節の重なりの影
    if (k === 5) return mix(LILAC, PALE, 0.5);
    const base = mix(mix(GRAY, LILAC, 0.35 + 0.4 * hash(j, 3)), DARK, 0.12 * hash(i, j) + (k <= 1 ? 0.12 : 0));
    return mix(base, PALE, tag === 'seam' ? 0.05 : k >= 3 ? 0.3 : 0.08);
  }, { N: 16, pow: 0.74 })];

  // 腹尾節：正中の稜と、後縁に扇のように並ぶ 11 本のとげ
  parts.push(limb([-0.245, -0.34, -0.43, -0.46].map((s) => B.place(s, H(s) * 0.97, 0)), [0.009, 0.0095, 0.008, 0.004], () => mix(LILAC, PALE, 0.45), { n: 4 }));
  const rim = [[-0.463, 0], [-0.462, 0.027], [-0.457, 0.053], [-0.447, 0.079], [-0.432, 0.103], [-0.411, 0.124]];
  for (let q = -5; q <= 5; q++) {
    const [s, z] = rim[Math.abs(q)];
    const a = (Math.sign(q) * [0, 7, 15, 25, 36, 48][Math.abs(q)] * Math.PI) / 180;
    parts.push(spike(solid, B.place(s + 0.006, 0.006, Math.sign(q) * z), B.vec(s, -Math.cos(a), 0.14, Math.sin(a)), 0.0115, 0.05 - 0.0022 * Math.abs(q), mix(PALE, DARK, 0.12), 4));
  }

  const tags = [];
  for (const z of [-1, 1]) {
    // 底節板（胸節2〜7）：脇から後ろ下へ。後ろほど長くとがる
    for (let q = 1; q <= 6; q++) {
      const s = (edge[q] + edge[q + 1]) / 2;
      const w = W(s) * 0.965;
      parts.push(leaf(B.place(s + 0.026, 0.012, z * w), B.place(s - 0.036 - q * 0.007, -0.05 + q * 0.002, z * (w + 0.022)), [[0.02, 0.022], [0.033, 0.033], [0.03, 0.03], [0.004, 0.006 - q * 0.0005]], B.vec(s, 0.75, -0.6, 0), 0.007, (j, i) => mix(LILAC, i === 1 || i === 2 ? PALE : GRAY, 0.25 + 0.15 * j)));
    }
    // 腹節の側板：先のとがった、後ろ向きの板
    for (let q = 8; q <= 11; q++) { const s = (edge[q - 1] + edge[q]) / 2; const w = W(s) * 0.95; parts.push(leaf(B.place(s + 0.012, 0.006, z * w), B.place(s - 0.052, -0.026, z * (w + 0.012)), [[0.014, 0.014], [0.018, 0.018], [0.002, 0.002]], B.vec(s, 0.6, -0.8, 0), 0.006, (j) => mix(LILAC, PALE, 0.3 + 0.15 * j))); }

    // 複眼：頭の前の脇いっぱいの三角。外側の辺が長い
    const E = [[0.487, 58], [0.49, 80], [0.488, 104], [0.462, 108], [0.42, 98], [0.417, 86], [0.45, 66]].map(([s, deg]) => onSeg(B, st, s, deg, z, { pow: 0.74 }).p);
    parts.push(dome(E, [0.74, 0.12, z * 0.66], 0.011, (j, i) => (j < 2 ? 0x2b2529 : i === 5 || i === 6 ? 0x8c7f78 : 0x453c40)));

    // 第1触角（短い）と第2触角（胸節2の前縁まで届く）
    const S = B.place(0.486, -0.004, z * 0.026);
    parts.push(limb([S, [S[0] + 0.022, S[1] - 0.002, z * 0.05], [S[0] + 0.016, S[1] - 0.012, z * 0.1]], [0.0095, 0.0068, 0.0018], (j) => mix(LILAC, PALE, 0.3 + 0.1 * j), { n: 4, steps: 4 }));
    const T = B.place(0.474, -0.022, z * 0.044);
    const K = [T[0] + 0.03, T[1] - 0.004, z * 0.13];
    parts.push(limb([T, [T[0] + 0.03, T[1], z * 0.085], K], [0.0155, 0.0135, 0.0105], (j) => (j % 2 ? PALE : LILAC), { n: 5, steps: 5 }));
    parts.push(whip([K, [K[0] - 0.02, K[1] + 0.006, z * 0.19], [K[0] - 0.09, K[1] + 0.004, z * 0.232], [K[0] - 0.17, K[1] - 0.004, z * 0.25]], 0.0082, 0.0018, (t, j) => mix(LILAC, DARK, j % 2 ? 0.4 : 0.1), { steps: 10 }));

    // あし7対：前の3対は短く前へ曲げ、後ろの4対は歩くために長い
    [[0.385, 46, 0.86], [0.315, 58, 0.9], [0.244, 72, 0.95], [0.174, 92, 1.08], [0.107, 108, 1.16], [0.041, 124, 1.22], [-0.024, 138, 1.26]].forEach(([s, yaw, k], q) => {
      const hip = B.place(s, -0.03, z * W(s) * 0.64);
      const { parts: g } = walker(hip, [[yaw, 4, 0.082 * k], [yaw, -8, 0.06 * k], [yaw + 4, 0, 0.056 * k], [yaw + 4, 0, 0.032 * k]], [0.0165, 0.014, 0.0115, 0.0085, 0.0012], z, (m, t) => (m === 3 ? DARK : mix(LOW, LILAC, 0.3 + 0.4 * t)), { n: 5, dactyl: -8, steps: 2 });
      parts.push(...g);
      for (const p of g) tags.push(legTag(p, q + (z > 0 ? 0 : 1), hip, 0.21 * k));
    });

    // 尾肢：腹尾節の両脇の広い2枚。先は腹尾節の後縁とほぼそろう
    for (const [deg, l, w, x, q] of [[9, 0.185, 0.044, 0.112, 0], [23, 0.178, 0.036, 0.134, 1]]) {
      const a = B.place(-0.292, -0.014 - q * 0.005, z * x);
      const r = (deg * Math.PI) / 180;
      const b = [a[0] - Math.cos(r) * l, a[1] - 0.004, a[2] + z * Math.sin(r) * l];
      parts.push(leaf(a, b, [[w * 0.4, w * 0.4], [w * 0.85, w * 0.8], [w * 1.08, w], [w * 1.08, w * 0.95], [w * 0.7, w * 0.5]], [-Math.sin(r), 0, -z * Math.cos(r)], 0.007, (j) => mix(LILAC, PALE, 0.12 + 0.13 * j)));
    }
    // 腹の下の腹肢（えら）
    parts.push(leaf(B.place(-0.075, -0.034, z * 0.055), B.place(-0.29, -0.028, z * 0.05), [[0.045, 0.045], [0.054, 0.054], [0.05, 0.05], [0.024, 0.024]], [0, 0, 1], 0.009, (j) => mix(LOW, LILAC, 0.2 * j)));
  }
  return finish(parts, tags);
}
