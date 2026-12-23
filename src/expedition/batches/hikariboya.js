import { mix, smooth } from '../creatureKit.js';
import { curve } from '../creatureHerpKit.js';
import { TAU, V, Faces, hash3 } from '../creatureJellyKit.js';

/**
 * ヒカリボヤ（Pyrosoma atlanticum）。参照なし型（写真をなぞらない）。群体の長さを1、閉じた端が +X（進む向き）、開いた端が −X。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | 長さ・太さ | 長さ 60cm まで、太さ 4〜6cm | en.wikipedia「Pyrosoma atlanticum」 |
 * | 太さ÷長さ | 生きた群体16個の計測で 0.25 ± 0.04（モデルはこの値） | △Gemini（Stenvers ら 2021, Sci. Rep.） |
 * | 端の形 | 片方は細くなって閉じ、もう片方は開いて、強い隔膜がある | en.wikipedia |
 * | 表面 | 寒天質。先の鈍い突起が後ろ（開いた端）を向く（モデルは低く丸い粒にして、とげに見えないようにした） | en.wikipedia |
 * | 個虫 | 長さ 8.5mm まで。並びは不規則で密 | 大きさは en.wikipedia、並びは △Gemini |
 * | 色 | 淡い桃色・黄みがかった色・青みがかった色 | en.wikipedia |
 * | 発光 | 青緑色。発光器は個虫の入水孔の両脇に1対 | en.wikipedia |
 * | 個虫の数（330）・粒の高さ（幅の約4分の1）・隔膜の穴の大きさ | 数は実物より少ない | 推定 |
 */
const R = curve([[-0.5, 0.098], [-0.46, 0.105], [-0.3, 0.108], [0, 0.102], [0.25, 0.09], [0.38, 0.074], [0.46, 0.047], [0.492, 0.02], [0.5, 0]]);
const at = (x, a, r) => V(x, Math.cos(a) * r, Math.sin(a) * r);

export function hikariboya(c) {
  const { body, belly, fin } = c.colors;
  const white = 0xffffff;
  const pink = mix(body, 0xf0a8a8, 0.45);
  const [glass, f, glow] = [new Faces(), new Faces(), new Faces()];

  /** 回転体の筒。rows：[x, r]。閉じる端（+X）へ向かって並べる。out：外向き／内向き */
  const lathe = (g, rows, n, hex, out) => {
    const p = (j, i) => at(rows[j][0], ((i + (j % 2) * 0.5) / n) * TAU, rows[j][1]);
    const tri = (a, b, d, h) => (out ? g.tri(a, b, d, h) : g.tri(a, d, b, h));
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) {
      const [a, b, q, d] = [p(j, i), p(j, i + 1), p(j + 1, i), p(j + 1, i + 1)];
      if (j % 2) { tri(a, b, d, hex(j, i)); if (rows[j + 1][1] > 0) tri(a, d, q, hex(j, i + 50)); } else { tri(a, b, q, hex(j, i)); if (rows[j + 1][1] > 0) tri(b, d, q, hex(j, i + 50)); }
    }
  };
  // ---- 内側の空洞（先に並べる）と、寒天質の壁（透ける） ----
  const xs = [-0.5, -0.42, -0.34, -0.25, -0.16, -0.07, 0.02, 0.11, 0.2, 0.28, 0.35, 0.41, 0.455, 0.485, 0.5];
  lathe(glass, [-0.5, -0.36, -0.2, -0.04, 0.12, 0.26, 0.36, 0.42].map((x, j) => [x, j === 7 ? 0 : R(x) * 0.62]), 14, (j, i) => mix(mix(pink, 0x7a4a5a, 0.5), fin, 0.2 * hash3(i, j, 2)), false);
  lathe(glass, xs.map((x) => [x, R(x)]), 18, (j, i) => mix(mix(belly, pink, 0.62 + 0.2 * hash3(i, j, 1)), white, 0.08), true);

  // ---- 開いた端：厚い縁と、内へ張り出す隔膜 ----
  const lip = [[0.62, -0.488], [0.52, -0.497], [0.72, -0.507], [0.95, -0.508], [1.03, -0.497]].map(([k, x]) => [x, R(-0.5) * k]);
  const NL = 20;
  for (let j = 0; j < lip.length - 1; j++) for (let i = 0; i < NL; i++) {
    const p = (m, k) => at(lip[m][0], (k / NL) * TAU, lip[m][1]);
    const [a, b, q, d] = [p(j, i), p(j, i + 1), p(j + 1, i), p(j + 1, i + 1)];
    const hex = mix(mix(pink, belly, j < 2 ? 0.25 : 0.65), white, 0.3 * hash3(i, j, 3));
    f.tri(a, b, q, hex);
    f.tri(b, d, q, hex);
  }

  // ---- 個虫：低く丸い粒。黄金角で散らして、列や輪がそろわないようにする。ふちは壁に沈め、輪郭は筒のなめらかな線のまま残す ----
  const N = 330;
  const GOLD = TAU * 0.381966;
  // 面積が等しくなるように、位置を太さで割りふる
  const cum = [0];
  const M = 200;
  for (let i = 0; i < M; i++) cum.push(cum[i] + R(-0.485 + (0.975 * (i + 0.5)) / M) + 0.006);
  let m = 0;
  for (let k = 0; k < N; k++) {
    const want = ((k + 0.5) / N) * cum[M];
    while (cum[m + 1] < want) m++;
    const x = -0.485 + (0.975 * (m + (want - cum[m]) / (cum[m + 1] - cum[m]))) / M + (hash3(k, 1, 1) - 0.5) * 0.01;
    const a = k * GOLD + (hash3(k, 2, 1) - 0.5) * 0.2;
    const r = R(x);
    const n = at(0, a, 1);
    const t = V(0, -Math.sin(a), Math.cos(a));
    const fwd = V(1, 0, 0).addScaledVector(n, (R(Math.min(0.5, x + 0.01)) - R(x - 0.01)) / 0.02).normalize(); // 面に沿って前へ
    const nn = t.clone().cross(fwd).negate();
    if (nn.dot(n) < 0) nn.negate();
    const size = 0.0142 * (0.5 + 0.5 * smooth(0, 0.08, r)) * (0.75 + 0.5 * hash3(k, 3, 1));
    const h = size * (0.42 + 0.2 * hash3(k, 4, 1)); // 高さは幅の約4分の1
    const o = at(x, a, r);
    const on = (u, v, d) => o.clone().addScaledVector(fwd, u * size * 1.12).addScaledVector(t, v * size).addScaledVector(nn, d);
    const turn = hash3(k, 8, 1) * TAU;
    const ring = (n0, q, d, ph) => Array.from({ length: n0 }, (_, i) => { const w = turn + ph + (i / n0) * TAU; return on(Math.cos(w) * q, Math.sin(w) * q, d); });
    const [lo, hi] = [ring(6, 1, -0.0028, 0), ring(3, 0.5, h, 0.52)];
    const hex = mix(pink, belly, 0.35 * hash3(k, 5, 1));
    const side = mix(hex, white, 0.18); // 影の側が赤く沈まないように、頂より淡くする
    for (let i = 0; i < 3; i++) {
      const [p0, p1, p2] = [lo[i * 2], lo[i * 2 + 1], lo[(i * 2 + 2) % 6]];
      f.tri(p0, p1, hi[i], side, nn);
      f.tri(p1, p2, hi[i], side, nn);
      f.tri(p2, hi[(i + 1) % 3], hi[i], side, nn);
    }
    f.tri(hi[0], hi[1], hi[2], hex, nn); // 平らな頂（入水孔）
    // 壁ごしに見える消化管の赤褐色の粒（一部の個虫だけ）
    if (hash3(k, 6, 2) > 0.45) {
      const g0 = on(1.25, 0.5, 0.0012);
      const e = size * 0.3;
      f.tri(g0.clone().addScaledVector(fwd, e), g0.clone().addScaledVector(t, e), g0.clone().addScaledVector(t, -e), mix(0xc0686a, pink, 0.5 * hash3(k, 6, 1)), nn);
    }
    // 発光器：入水孔の両脇の1対。粒の上に置く小さな光
    for (const s of [-1, 1]) {
      const b = on(0.1, s * 0.3, h + 0.0008);
      const w = size * 0.26;
      glow.tri(b.clone().addScaledVector(fwd, w), b.clone().addScaledVector(t, w * 0.8).addScaledVector(fwd, -w * 0.5), b.clone().addScaledVector(t, -w * 0.8).addScaledVector(fwd, -w * 0.5), mix(0x0f8a80, 0x1870a8, 0.5 * hash3(k, s, 7)), nn);
    }
  }

  const [g, o, l] = [glass.build(true), f.build(true), glow.build(true)];
  g.userData.clear = true;
  g.userData.opacity = 0.5;
  l.userData.glow = true;
  for (const p of [g, o]) p.userData.photo = true;
  return { parts: [o, g, l], mode: 0 }; // 体は波打たせず（泳法 mola）、曲がるときだけ筒が少ししなる
}
