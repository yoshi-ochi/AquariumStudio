import { V, Faces, hash3, mix, noise, peg, TAU, stalk, finish } from './kit80.js';

/**
 * イバラカンザシ Spirobranchus corniculatus（第80弾。参照なし型。写真をなぞらない）。サンゴの小さいかたまりを含む高さを1（0.04m）、底が y=0。動かない。
 *
 * | 項目 | 値 | 出典・確かさ（△＝Gemini の調査だけ） |
 * |---|---|---|
 * | 鰓冠 | らせんに巻く | Zenodo の記載（https://zenodo.org/record/6108372 ） |
 * | 姿 | もみの木の形のらせんが2つ | en.wikipedia「Spirobranchus giganteus」（近い種） |
 * | 巻き数 | 3〜8、成体では 4〜6 が多い | △ |
 * | 高さ・径 | 高さ 20〜35mm、1つの径 15〜20mm | △（近い種を含む） |
 * | ふた | 円い板の上に、短い共通の柄から左右1本ずつ、鹿の角のような突起。それぞれに小さい枝が 2〜3本 | Zenodo の記載 |
 * | 管 | 石灰質で、生きたサンゴに埋まる | en.wikipedia（近い種） |
 * | 管の口 | 背の側の稜が、口の上へ1本のとげになって出る | △ |
 * | 色 | 赤・橙・黄・青・紫・白など、個体で違う | △ |
 * 推定：色（青を選んだ。先は淡い黄色）、鰓糸の数（1巻きに25本）、サンゴの大きさと形（ハマサンゴの仲間を想定した丸い塊）、鰓冠の傾き。
 */
export function ibarakanzashi(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const blue = mix(body, 0x1c58d8, 0.5);
  const deep = mix(blue, 0x16256e, 0.6);
  const sky = mix(blue, 0x8cc4ff, 0.55);
  const gold = mix(fin, 0xffe678, 0.5);
  // ---- サンゴ：低い丸い塊。面はゆるくでこぼこ ----
  const R = (a, t) => { // t 0 頂 → 1 底
    const e = t * Math.PI * 0.5;
    const bump = 1 + 0.16 * (noise(Math.cos(a) * 1.7 + 4, t * 2.2, Math.sin(a) * 1.7 + 4) - 0.5) + 0.07 * (noise(Math.cos(a) * 5 + 2, t * 6, Math.sin(a) * 5 + 7) - 0.5);
    const r = 0.42 * Math.sin(e) ** 0.86 * bump * (t > 0.9 ? 1 - (t - 0.9) * 0.9 : 1);
    return V(Math.cos(a) * r, Math.max(0, 0.3 * Math.cos(e) ** 0.8 * (0.94 + 0.06 * bump)), Math.sin(a) * r * 0.82);
  };
  const [N, M] = [24, 9];
  const tan = 0xb59a62;
  const olive = 0x8c7a48;
  const o = V(0, 0.1, 0);
  const tone = (g) => mix(mix(olive, tan, 0.25 + 0.75 * noise(g.x * 7 + 3, g.y * 7, g.z * 7 + 5)), belly, 0.25 * Math.max(0, (g.y - 0.2) / 0.16));
  const faces = [];
  let area = 0;
  const face = (a, b, d) => {
    const g = a.clone().add(b).add(d).divideScalar(3);
    const n = b.clone().sub(a).cross(d.clone().sub(a));
    area += n.length();
    faces.push({ a, b, d, area, n: n.dot(g.clone().sub(o)) < 0 ? n.negate().normalize() : n.normalize() });
    f.tri(a, b, d, g.y < 0.012 ? olive : tone(g), g.clone().sub(o));
  };
  const pt = (i, j) => R(((i + (j % 2) * 0.5) / N) * TAU, (j / M) ** 0.85);
  for (let i = 0; i < N; i++) {
    face(pt(i, 0), pt(i, 1), pt(i + 1, 1));
    for (let j = 1; j < M; j++) { const [a, b, d, e] = [pt(i, j), pt(i + 1, j), pt(i, j + 1), pt(i + 1, j + 1)]; if (j % 2) { face(a, b, d); face(b, e, d); } else { face(a, b, e); face(a, e, d); } }
    f.tri(V(0, 0, 0), pt(i, M).setY(0), pt(i + 1, M).setY(0), olive, V(0, -1, 0));
  }
  // サンゴのポリプ：張った面の上に、暗い輪と淡い中心の点を散らす
  for (let k = 0; k < 120; k++) {
    const { a, b, d, n } = faces.find((q) => q.area >= ((k * 0.6180339 + 0.31) % 1) * area);
    const [u0, v0] = [0.2 + 0.4 * hash3(k, 2, 5), 0.2 + 0.4 * hash3(k, 7, 3)];
    const p = a.clone().multiplyScalar(1 - (u0 + v0) * 0.8).addScaledVector(b, u0 * 0.8).addScaledVector(d, v0 * 0.8);
    if ((Math.abs(p.x) < 0.13 && Math.abs(p.z) < 0.12 && p.y > 0.2) || p.y < 0.03) continue; // 管の口の周りと底
    const e = V(0.3, 0.2, 0.9).addScaledVector(n, -V(0.3, 0.2, 0.9).dot(n)).normalize();
    const u = n.clone().cross(e);
    const ring = (r, lift, m) => Array.from({ length: m }, (_, i) => p.clone().addScaledVector(n, lift).addScaledVector(e, Math.cos((i / m) * TAU + k) * r).addScaledVector(u, Math.sin((i / m) * TAU + k) * r));
    const s = 0.8 + 0.4 * hash3(k, 1, 1);
    const q = ring(0.0125 * s, 0.0025, 5);
    for (let i = 1; i < 4; i++) f.tri(q[0], q[i], q[i + 1], 0x6a5a34, n);
    f.tri(...ring(0.0065 * s, 0.0045, 3), 0xd8c890, n);
  }
  // ---- 管の口：石灰質の輪と、上へ突き出すとげ ----
  const Y = 0.285;
  const parts = [];
  const lime = 0xe6dccb;
  parts.push(stalk([[0, 0.21, 0.01], [0, 0.29, 0.015], [0, 0.332, 0.02], [0, 0.3, 0.02]], [[0.075, 0.082], [0.068, 0.076], [0.064, 0.07], [0.034, 0.036]], (j) => (j > 5 ? 0x3a2a30 : j % 2 ? lime : mix(lime, 0xb89aa0, 0.35)), 10, 9));
  peg(f, [V(0, 0.29, -0.05), V(0, 0.375, -0.078), V(0, 0.44, -0.068)], [0.032, 0.018, 0], () => lime, 5);
  // ---- 鰓冠：2本のらせん。下ほど広い円錐に、鰓糸を1本ずつ並べる ----
  const PER = 25;
  const TURNS = 6;
  for (const s of [-1, 1]) {
    const base = V(s * 0.04, Y, 0.02);
    const top = V(s * 0.262, 0.99, 0);
    const mid = V(s * 0.262, 0.5, 0.01);
    const axis = (t) => base.clone().multiplyScalar((1 - t) ** 2).addScaledVector(mid, 2 * t * (1 - t)).addScaledVector(top, t * t);
    parts.push(stalk([0, 0.25, 0.5, 0.75, 1].map((t) => axis(t).toArray()), [0.034, 0.03, 0.023, 0.014, 0.003], (j) => mix(deep, blue, 0.2 + 0.3 * (j % 2)), 6, 9));
    const n = Math.round(PER * TURNS);
    for (let k = 0; k < n; k++) {
      const q = k / n;
      const t = 0.16 + 0.83 * (1 - (1 - q) ** 1.12);
      const a = s * q * TURNS * TAU + (s > 0 ? 0 : Math.PI); // 左右で巻きの向きが逆
      const d = axis(Math.min(1, t + 0.02)).sub(axis(t - 0.02)).normalize();
      const e1 = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
      const e2 = d.clone().cross(e1);
      const out = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
      const side = d.clone().cross(out);
      const len = (0.222 * (1 - q) ** 0.82 + 0.02) * (0.94 + 0.12 * hash3(k, 2, s + 3)) * Math.min(1, 0.6 + q * 4);
      const w = len * Math.sin(TAU / PER / 2) * 1.02;
      const c0 = axis(t);
      const at = (l, u, up) => c0.clone().addScaledVector(out, len * l).addScaledVector(side, u).addScaledVector(d, up);
      const rise = 0.24 * len; // 先は少し上へ反る
      const [r, l1, r1, m1, tip] = [at(0.06, 0, -0.01), at(0.66, w * 0.92, 0.3 * rise), at(0.66, -w * 0.92, 0.3 * rise), at(0.62, 0, 0.3 * rise + 0.013), at(1, 0, rise)];
      const band = k % 2 ? 0 : 0.18;
      f.tri(r, l1, m1, mix(blue, deep, 0.35 + band), d); f.tri(r, m1, r1, mix(blue, deep, 0.1 + band), d);
      f.tri(l1, tip, m1, k % 2 ? sky : mix(sky, 0xffffff, 0.25), d); f.tri(m1, tip, r1, gold, d);
      for (const e of [-1, 1]) f.tri(at(0.6, e * w * 0.7, 0.3 * rise), at(0.8, e * w * 0.5, 0.6 * rise), at(0.92, e * w * 1.5, 0.95 * rise + 0.008), e > 0 ? sky : gold, d); // 羽枝：先を羽のようにけば立たせる
    }
  }
  // ---- ふた：柄の先の円い板と、鹿の角のような2本の突起 ----
  parts.push(stalk([[0, 0.3, 0.045], [0.004, 0.36, 0.13], [0.006, 0.425, 0.18]], [0.016, 0.016, 0.022], (j) => mix(sky, lime, j / 5), 6, 5));
  const lid = V(0.006, 0.432, 0.186);
  const up = V(0, 0.86, 0.5).normalize();
  parts.push(stalk([lid.clone().addScaledVector(up, -0.012).toArray(), lid.clone().addScaledVector(up, 0.006).toArray()], [0.042, 0.052], () => mix(lime, gold, 0.25), 10, 2));
  for (const s of [-1, 1]) {
    const p = (x, h, z = 0) => lid.clone().addScaledVector(up, h).add(V(s * x, 0, z));
    const horn = () => 0xf0e6d2;
    peg(f, [p(0.004, 0), p(0.024, 0.045), p(0.055, 0.08), p(0.075, 0.12)], [0.011, 0.0095, 0.007, 0], horn, 5);
    peg(f, [p(0.024, 0.042), p(0.052, 0.05), p(0.074, 0.062)], [0.0075, 0.0055, 0], horn, 4);
    peg(f, [p(0.048, 0.072), p(0.046, 0.1), p(0.04, 0.122)], [0.0065, 0.0045, 0], horn, 4);
    peg(f, [p(0.014, 0.026), p(0.006, 0.05), p(0.004, 0.068)], [0.006, 0.0045, 0], horn, 4);
  }
  return finish(parts, [f]);
}
