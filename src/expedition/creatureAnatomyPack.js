/**
 * 詰めた形の体のデータ（第60弾から）を、creatureTraced.js が読む形（ANATOMY）に広げる。
 * 1種あたりの容量を、広げた形の半分以下にするためのもの。配信（content/species/<id>.json）には、広げた形で入る。
 *
 * o 原点 [x, y]・sn 吻端・x 列の位置・t 背の線・b 腹の線・u 段の高さ（0〜1）・d 列ごとの半幅（万分率）・c 三角形ごとの色（base64）
 * f ひれ [{ b 付け根, o 縁, c 色（繰り返す）, d 斑点, g 縁取り, h 糸, k 尾びれなら 1 }]
 * dc 体に貼る帯 [色, 片側, もう片側]、pl 板 [色, 羽ばたき, 左右に置くか, 片側, もう片側]（z は万分率）
 */
const pairs = (l) => Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2], l[i * 2 + 1]]);
const triples = (l, s) => Array.from({ length: l.length / 3 }, (_, i) => [l[i * 3], l[i * 3 + 1], (s * l[i * 3 + 2]) / 1e4]);

function unpackFin({ b, o, c, d, g, h, k }) {
  const f = { base: pairs(b), outer: pairs(o) };
  f.cols = Array.from({ length: f.outer.length - 1 }, (_, i) => c[i % c.length]);
  if (d) f.dots = d;
  if (g) f.edges = g;
  if (h) f.threads = h;
  if (k) f.tail = true;
  return f;
}

function unpackPlate([hex, flap, mirror, a, b]) {
  return (mirror ? [1, -1] : [1]).map((s) => ({ a: triples(a, s), b: triples(b, s), hex, ...(flap && { flap }) }));
}

const unpackOne = ({ o, sn, x, t, b, u, d, c, f, dc, pl, ...rest }) => ({
  photo: { origin: o, slope: 0, length: 1000 },
  snout: sn,
  stations: x.map((px, i) => u.map((k) => [px, Math.round((t[i] + (b[i] - t[i]) * k) * 10) / 10])),
  depth: d.map((v) => v / 1e4),
  cellsB64: c,
  fins: f.map(unpackFin),
  decals: (dc ?? []).map(([hex, p, q]) => ({ a: pairs(p), b: pairs(q), hex })),
  plates: (pl ?? []).flatMap(unpackPlate),
  free: true,
  off: 0.0034,
  ...rest,
});

export const unpackAnatomy = (all) => Object.fromEntries(Object.entries(all).map(([id, a]) => [id, unpackOne(a)]));
