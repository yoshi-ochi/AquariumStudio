import { curve } from '../creatureHerpKit.js';
import { V, Faces, hash3, mix, noise, peg, star } from './kit79.js';

/**
 * アオヒトデ（Linckia laevigata）。参照なし型（写真をなぞらない）。さしわたしを1、底が y=0。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | さしわたし | 30cm まで | en.wikipedia「Linckia laevigata」 |
 * | 腕 | 5本。細長い管の形で、先は丸い | en.wikipedia |
 * | R/r（腕の先まで÷盤） | 6.4〜9.6（モデルは約 8） | △Gemini（Naturalis のモザンビークのヒトデの報告） |
 * | 腕の幅 | R 10〜15cm で 1〜2.5cm（モデルは R の 17%） | △Gemini（同上） |
 * | 色 | 青（濃い青〜明るい青）。腕に淡い点や濃い点が出る個体がある | en.wikipedia |
 * | 管足 | 短く、黄色みがかる | en.wikipedia |
 * | はう速さ | 平均 8.1cm/分（25cm の個体で体長の 0.0054 倍/秒） | Mueller ら 2011, Aquat. Biol. 12:157（検索結果の要旨） |
 * | 腕の曲がり方・先の持ち上げ・背の高さ（幅の約 0.8 倍）・点の数 | — | 推定 |
 */
export function aohitode(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const bright = mix(body, 0x2f7cf0, 0.55);
  const w = curve([[0, 0.052], [0.12, 0.048], [0.5, 0.045], [0.85, 0.041], [0.94, 0.034], [0.985, 0.019], [1, 0.0015]]);
  const h = curve([[0, 0.046], [0.5, 0.042], [0.85, 0.037], [0.94, 0.03], [0.985, 0.016], [1, 0.001]]);
  const arms = [
    { R: 0.522, bend: 0.5, wave: -0.35 }, { R: 0.513, bend: -0.75, wave: 0.2, lift: 0.012 }, { R: 0.537, bend: 0.65, wave: 0.15 },
    { R: 0.508, bend: -0.35, wave: 0.55 }, { R: 0.522, bend: 0.95, wave: -0.2, lift: 0.05 },
  ];
  const { at, s0 } = star(f, {
    n: 5, arms, inner: 3, top: 8, bot: 6,
    ts: [0.05, 0.11, 0.18, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.81, 0.87, 0.92, 0.96, 0.985, 1],
    W: (s, t) => w(t), T: (s, t) => h(t), C: () => 0.03, K: (t) => Math.sqrt(1 - Math.min(0.999, Math.max(0, (t - 0.88) / 0.12)) ** 2),
    hex: ({ u, up, m, h: r, t }) => {
      if (!up) return Math.abs(u) < 0.3 ? mix(0xd8c878, belly, 0.35 + 0.2 * r) : mix(belly, body, 0.35 + 0.2 * r); // 歩帯溝の黄色みと、淡い腹
      const v = noise(m.x * 26, m.y * 20, m.z * 26);
      return mix(mix(bright, fin, 0.45 * v + 0.1 * r), 0x6aa8ff, (1 - Math.abs(u)) * 0.2 * (1 - 0.5 * t));
    },
  });
  // 背に散る濃い点（皮鰓の集まり）。面に貼る低い粒
  for (let i = 0; i < 5; i++) for (let k = 0; k < 20; k++) {
    const s = s0 * 0.5 + (arms[i].R * 0.93 - s0 * 0.5) * ((k + 0.5 * hash3(k, i, 1)) / 20);
    const { p, n } = at(i, s, (hash3(k, i, 2) - 0.5) * 1.6, -0.0012);
    peg(f, [p, p.clone().addScaledVector(n, 0.0026)], [0.0052 + 0.003 * hash3(k, i, 3), 0.003], () => mix(fin, 0x17409c, 0.4), 5, k);
  }
  // 穿孔板：盤の上、腕のあいだに1つ
  { const { p, n } = at(1, s0 * 0.75, 0.9, -0.001); peg(f, [p, p.clone().addScaledVector(n, 0.004)], [0.011, 0.007], () => mix(belly, bright, 0.35), 7); }
  // 管足：歩帯溝の両脇から底へ。持ち上げた腕の先で見える
  for (let i = 0; i < 5; i++) for (let k = 0; k < 12; k++) for (const side of [-1, 1]) {
    const { p } = at(i, s0 + (arms[i].R * 0.96 - s0) * ((k + 0.5) / 12), side * 0.34, 0, false);
    const q = V(p.x, Math.max(0, p.y - 0.012), p.z);
    if (p.y > 0.004) peg(f, [p.clone().setY(p.y + 0.006), q], [0.003, 0.0036], () => 0xd8c67c, 4);
  }
  const g = f.build(true);
  g.userData.photo = true;
  return [g];
}
