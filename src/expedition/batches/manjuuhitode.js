import { smooth } from '../creatureKit.js';
import { cutPaint } from '../creaturePaint.js';
import { V, Faces, hash3, mix, noise, peg, TAU } from './kit79.js';

/**
 * マンジュウヒトデ（Culcita novaeguineae）。参照なし型（写真をなぞらない）。さしわたしを1、底が y=0。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | さしわたし | 30cm まで | en.wikipedia「Culcita novaeguineae」 |
 * | 形 | 成体は五角形〜球に近く、針山のようにふくらむ。腕はごく短い | en.wikipedia |
 * | R/r | 1.18（R 118mm・r 100mm の標本。モデルは 1.17） | △Gemini（シンガポールのヒトデの報告） |
 * | 高さ÷さしわたし | 0.5 まで（モデルは 0.42） | △Gemini（出典とされたページには見つからなかった） |
 * | 背 | 小さな円すい形のいぼ | en.wikipedia |
 * | 色 | 淡い褐色・褐色・橙・黄・緑のまだら | en.wikipedia |
 * | 腹 | 中央に口、管足の列（歩帯溝）が5本 | en.wikipedia |
 * | はう速さ | 0.8〜2.6cm/分（20cm の個体で体長の 0.0007〜0.002 倍/秒） | △Gemini（査読前の原稿） |
 * | いぼの数（190）・斑の大きさ・側面のふくらみの高さ | — | 推定 |
 */
const TOP = 0.405;
export function manjuuhitode(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  /** 上から見た輪郭：かどの丸い五角形。かど（腕の先）が 0.545、辺の中央が 0.465 */
  const edge = (a) => { const q = Math.cos(5 * a); return 0.503 + 0.037 * q + 0.006 * Math.cos(10 * a) - 0.004 * Math.sin(2 * a + 1); };
  /** v：背の中央 0 → 最も張る高さ 1 → 腹のふち 2 */
  const point = (a, v) => {
    const g = (Math.min(2, v) * Math.PI) / 2;
    const s = Math.sin(g);
    const co = Math.cos(g);
    const R = edge(a) * 0.945;
    const r = v <= 1 ? R * s ** 0.86 : R * (0.8 + 0.2 * s ** 0.8);
    const dent = 0.012 * (1 - Math.cos(5 * a)) * s ** 2 * (v < 1 ? 1 : 0.3); // 腕のあいだは少し低い
    const y = v <= 1 ? 0.155 + (TOP - 0.155) * co ** 0.82 - dent : 0.155 * (1 + co);
    return V(Math.cos(a) * r, Math.max(0, y), Math.sin(a) * r);
  };
  const ground = mix(body, 0xc98a4e, 0.35);
  const tone = (m) => noise(m.x * 8 + 2, m.y * 8, m.z * 8 + 5) * 0.7 + noise(m.x * 19, m.y * 19, m.z * 19) * 0.3;
  const base = (m, r) => mix(mix(ground, belly, 0.45 * noise(m.x * 5, m.y * 5 + 7, m.z * 5)), 0x5a3020, 0.07 * r + 0.18 * smooth(0.12, 0, m.y));
  const put = (a, b, d) => { const m = a.clone().add(b).add(d).divideScalar(3); f.tri(a, b, d, base(m, hash3(m.x, m.y, m.z + 2)), m.clone().sub(V(0, 0.155, 0))); };
  // ---- 背：輪 j に 5j 個の点を置く（中央に細い三角形の扇ができず、面の大きさがそろう） ----
  const J = 11;
  const dome = (j, i) => (j ? point((i / (5 * j)) * TAU, (j / J) * 1.02) : point(0, 0));
  for (let j = 1; j <= J; j++) for (let k = 0; k < 5; k++) for (let m = 0; m < j; m++) {
    const o = (q) => dome(j, k * j + q);
    const n = (q) => dome(j - 1, k * (j - 1) + q);
    put(o(m), o(m + 1), n(m));
    if (m < j - 1) put(n(m), o(m + 1), n(m + 1));
  }
  // ---- 側面から腹のふちまで ----
  const M = 5 * J;
  const vs = [1.02, 1.14, 1.27, 1.42, 1.62, 2];
  const side = (j, i) => point(((i + (j % 2) * 0.5) / M) * TAU, vs[j]);
  for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < M; i++) {
    const [a, b, q, d] = [side(j, i), side(j, i + 1), side(j + 1, i), side(j + 1, i + 1)];
    if (j % 2) put(a, b, d), put(a, d, q);
    else put(a, b, q), put(b, d, q);
  }
  // ---- 腹：平らな面。5本の歩帯溝は、口からかどへ向かう淡い帯 ----
  const off = ((vs.length - 1) % 2) * 0.5;
  for (let i = 0; i < M; i++) {
    const near = Math.min(...[0, 1, 2, 3, 4].map((q) => { const d = (i + 0.5 + off) / M - q / 5; return Math.abs(d - Math.round(d)); }));
    f.tri(V(0, 0, 0), side(vs.length - 1, i), side(vs.length - 1, i + 1), near < 0.03 ? mix(belly, 0xf4e6b8, 0.5) : mix(belly, body, 0.45), V(0, -1, 0));
  }
  // ---- まだら：濃い斑と淡い斑。面を斑のふちの線で切り分ける（ふちがぎざぎざにならない） ----
  const above = (m) => m.y > 0.012;
  let skin = cutPaint(f.build(true), (m) => (above(m) ? tone(m) - 0.575 : -1), mix(fin, body, 0.25), 0);
  skin = cutPaint(skin, (m) => (above(m) ? 0.375 - tone(m) : -1), mix(belly, 0xe8c070, 0.3), 0);
  const w = new Faces();
  // ---- いぼ：円すい形の低い突起。黄金角で散らし、腕の先と辺の下では小さい ----
  for (let k = 0; k < 190; k++) {
    const a = k * TAU * 0.381966 + (hash3(k, 1, 1) - 0.5) * 0.2;
    const v = Math.min(1.45, Math.sqrt((k + 0.7) / 190) * 1.4 + (hash3(k, 2, 1) - 0.5) * 0.05);
    const p = point(a, v);
    const n = point(a + 0.03, v).sub(point(a - 0.03, v)).cross(point(a, v + 0.02).sub(point(a, Math.max(0, v - 0.02)))).normalize();
    if (n.dot(p.clone().sub(V(0, 0.155, 0))) < 0) n.negate();
    const r = (0.0075 + 0.0065 * hash3(k, 3, 1)) * (v > 1.1 ? 0.75 : 1);
    const hex = hash3(k, 4, 1) > 0.4 ? mix(belly, 0xf0c060, 0.3) : mix(fin, ground, 0.2);
    peg(w, [p.clone().addScaledVector(n, -0.004), p.clone().addScaledVector(n, r)], [r, r * 0.45], (j) => mix(hex, belly, 0.2 * j), 5, k);
  }
  const g = [skin, w.build(true)];
  for (const q of g) q.userData.photo = true;
  return g;
}
