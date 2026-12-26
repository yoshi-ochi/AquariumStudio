import { V, Faces, hash3, mix, noise, TAU, D, bend, pipe, grid, blob, settle, done } from './kit82.js';

/**
 * 第82弾の二枚貝4種（ホタテガイ・ショウジョウガイ・ヒメジャコ・ウコンハネガイ）。参照なし型（写真をなぞらない）。
 *
 * | 種 | 項目 | 値 | 出典・確かさ（◎ 自分でページを開いた／△ 検索結果の要旨／推 推定） |
 * |---|---|---|---|
 * | ホタテガイ | 肋 | 21〜23本（モデルは 22）。右殻は丸く、左殻は細い | ◎ Smithsonian NEMESIS |
 * | | 殻 | 丸く、わずかに横長。左殻（上）は平たく暗褐色〜紫褐色、右殻（下）はふくらみ黄灰色。大きい耳 | ◎ 同 |
 * | | 外套膜の目の数（36）・触手 | — | 推（種の解説「小さな目がたくさん並ぶ」） |
 * | ショウジョウガイ | 大きさ | 最大 156mm。サンゴのがれきに付く | ◎ en.wikipedia「Spondylus regius」 |
 * | | おもな肋6本と長いとげ、間の細い肋 | — | 推（同じ属のほかの種の検索表「5〜7本の主な肋」） |
 * | ヒメジャコ | 殻 | 最大 15cm。上の殻に 6〜10 本の平たいひだ、下の殻のひだとかみ合う。やや細長い | ◎ en.wikipedia「Tridacna crocea」 |
 * | | 外套膜 | 殻から張り出す。青・緑・紫・金など、点や線の模様 | ◎ 同 |
 * | ウコンハネガイ | 光る所 | 外套膜のいちばん外のふち。白い反射の組織と赤い組織が入れ替わる | ◎ en.wikipedia「Ctenoides ales」 |
 * | | 触手の数・長さ、殻の細い肋、開き方 | — | 推 |
 */

/** 殻1枚。M {o 蝶番, u 蝶番に沿う向き, v 腹のふちの向き, n ふくらむ向き}、th 扇の半分の角度、R(θ) ふちまでの長さ、H ふくらみ、wave(θ, t) 外への足し */
function valve(f, { M, th, R, H, n, ts, wave = () => 0, hex, umbo = 0.42 }) {
  const point = (a, t, lift = 0) => {
    const r = R(a) * t;
    const h = H * (umbo + (1 - umbo) * Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.5)) * Math.max(0, 1 - t ** 3.2) ** 0.75 * Math.min(1, t * 9 + 0.25) + wave(a, t) + lift;
    return M.o.clone().addScaledVector(M.u, Math.sin(a) * r).addScaledVector(M.v, Math.cos(a) * r).addScaledVector(M.n, h);
  };
  const as = Array.from({ length: n + 1 }, (_, i) => -th + (2 * th * i) / n);
  grid(f, ts.map((t) => as.map((a) => point(a, t))), (j, i, g) => hex({ j, i, a: (as[i] + as[i + 1]) / 2, t: (ts[j] + ts[j + 1]) / 2, g }), { ring: false, up: M.n });
  const normal = (a, t) => { const e = 0.03; const q = point(a + e, t).sub(point(a - e, t)).cross(point(a, Math.min(1, t + e)).sub(point(a, t - e))).normalize(); return q.dot(M.n) < 0 ? q.negate() : q; };
  return { point, normal, as };
}
/** v と n を蝶番の軸のまわりに deg 開いた向き */
const open = (o, u, v, n, deg) => ({ o, u, v: v.clone().multiplyScalar(Math.cos(deg * D)).addScaledVector(n, Math.sin(deg * D)), n: n.clone().multiplyScalar(Math.cos(deg * D)).addScaledVector(v, -Math.sin(deg * D)) });

export function hotategai(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const brown = mix(fin, 0x64382e, 0.6);
  const tan = mix(body, 0xb8907a, 0.4);
  const cream = mix(belly, 0xe8dcc0, 0.4);
  const RIBS = 22;
  const th = 62 * D;
  const R = (a) => 0.98 * Math.cos(a) ** 0.92;
  const rib = (amp) => (a, t0) => amp * Math.min(1, t0 * 1.4) * Math.cos((a / th) * RIBS * Math.PI);
  const o = V(-0.48, 0.13, 0);
  const [X, Y, Z] = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)];
  const ts = [0.02, 0.2, 0.42, 0.64, 0.84, 1];
  const up = valve(f, { M: open(o, Z, X, Y, 11), th, R, H: 0.07, n: RIBS * 2, ts, wave: rib(0.0075), umbo: 0.6, hex: ({ i, j, a, g }) => {
    const ridge = (i + 1) % 4 < 2; // 肋の頂と溝
    return mix(mix(brown, tan, ridge ? 0.42 : 0), cream, (j === 2 || j === 4 ? 0.07 : 0) + 0.14 * noise(g.x * 6, 1, g.z * 6 + a)); // 年輪のような輪
  } });
  const lo = valve(f, { M: open(o, Z, X, V(0, -1, 0), 1), th, R: (a) => R(a) * 1.02, H: 0.13, n: RIBS * 2, ts, wave: rib(0.011), umbo: 0.6, hex: ({ i }) => mix(mix(cream, 0xe4e0d6, 0.6), 0xa8a090, (i + 1) % 4 < 2 ? 0 : 0.5) });
  // 耳：蝶番の両脇の三角の板
  for (const [v, hex, y] of [[up, brown, 1], [lo, cream, -1]]) for (const s of [-1, 1]) {
    const w = (x, z, h) => V(o.x + x, o.y + y * h, s * z);
    const q = [w(0, 0.02, 0.045), w(-0.012, 0.3, 0.016), w(0.06, 0.29, 0.014), v.point(s * th, 0.6), v.point(s * th, 0.2)];
    const n = V(0, y, 0);
    f.tri(q[0], q[1], q[2], hex, n); f.tri(q[0], q[2], q[4], mix(hex, tan, 0.4), n); f.tri(q[4], q[2], q[3], mix(hex, tan, 0.15), n);
  }
  // 外套膜：上下の殻のふちから下がるひだ、短い触手、青黒い目
  const skirt = mix(0xc89a7a, fin, 0.3);
  const N = 36;
  const A = Array.from({ length: N + 1 }, (_, i) => -th * 0.97 + (2 * th * 0.97 * i) / N);
  for (const [v, s, k] of [[up, -1, 0.42], [lo, 1, 0.4]]) {
    const gap = (a) => up.point(a, 0.95).y - lo.point(a, 0.95).y;
    const rows = [[0.985, 0], [0.955, k]].map(([q, h], j) => A.map((a, i) => { const p = v.point(a, q); return p.setY(p.y + s * h * gap(a) * (j && i % 2 ? 0.8 : 1)); }));
    grid(t, rows, (j, i) => (i % 3 ? skirt : mix(skirt, 0x3a2420, 0.55)), { ring: false, up: X });
    for (let i = 0; i < N; i++) {
      const p = rows[0][i].clone().lerp(rows[1][i], 0.32);
      const out = V(p.x + 0.1, 0, p.z).normalize();
      p.addScaledVector(out, 0.008);
      if (i % 2 === (s > 0 ? 1 : 0)) { blob(t, { p: p.clone(), n: out }, 0.0135, 0xd8e4ec, 6); blob(t, { p: p.clone().addScaledVector(out, 0.003), n: out }, 0.0085, 0x14243c, 6); } // 目
      else pipe(t, [p, p.clone().addScaledVector(out, 0.035 + 0.03 * hash3(i, s, 2)).setY(p.y + s * 0.02)], [0.0065, 0], () => 0xe8d0b4, 3);
    }
  }
  return settle(done([f, t]), 'x', 1);
}

export function shoujougai(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const red = mix(body, 0xc8401e, 0.4);
  const pale = mix(belly, 0xffe4d0, 0.4);
  const th = 66 * D;
  const R = (a) => 0.62 * Math.cos(a * 0.94) ** 0.8;
  // 下の殻で岩に付き、上の殻を斜め前へ向けて立つ
  const v0 = V(0.42, 0.9, 0).normalize();
  const n0 = V(0.72, -0.34, 0.62);
  n0.addScaledVector(v0, -n0.dot(v0)).normalize();
  const u0 = v0.clone().cross(n0).normalize();
  const o = V(-0.02, 0.12, 0);
  const main = [-0.86, -0.52, -0.17, 0.17, 0.52, 0.86].map((k) => k * th); // おもな肋6本
  const near = (a) => Math.min(...main.map((m) => Math.abs(a - m)));
  const wave = (a, t0) => 0.016 * t0 * Math.max(0, 1 - near(a) / 0.09) + 0.004 * t0 * Math.cos(a * 58);
  const hex = ({ a, j, i, t: q, g }) => mix(mix(red, 0x7c2014, (i % 2 ? 0.35 : 0) + (near(a) < 0.07 ? 0 : 0.15)), pale, q < 0.22 ? 0.6 : (j % 3 === 1 ? 0.16 : 0) + 0.12 * noise(g.x * 9, g.y * 9, g.z * 9));
  const ts = [0.02, 0.14, 0.32, 0.52, 0.72, 0.88, 1];
  const neg = n0.clone().negate();
  const up = valve(f, { M: open(o, u0, v0, n0, 9), th, R, H: 0.15, n: 24, ts, wave, hex });
  const lo = valve(f, { M: open(o, u0, v0, neg, 9), th, R, H: 0.17, n: 24, ts, wave, hex: (q) => mix(hex(q), pale, 0.18) });
  // 長いとげ：肋の上に並び、ふちに近いほど長い。先は淡く、少し反る
  const spine = (v, a, q, len, r, w) => {
    const p = v.point(a, q, -0.006);
    const n = v.normal(a, q);
    const out = v.point(a, Math.min(1, q + 0.05)).sub(v.point(a, q - 0.05)).normalize();
    const d = n.clone().multiplyScalar(0.95 - 0.55 * q).addScaledVector(out, 0.35 + 0.85 * q).normalize();
    const e = p.clone().addScaledVector(d, len);
    const m = p.clone().lerp(e, 0.55).addScaledVector(out, len * 0.09 * w);
    pipe(t, [p, m, e], [[r * 1.3, r], [r, r * 0.6], [r * 0.45, r * 0.3]], (k) => mix(red, pale, [0.12, 0.45, 0.8][k]), 4, { wide: u0 });
  };
  main.forEach((a, m) => { for (let k = 0; k < 5; k++) { const h = hash3(m, k, 3); spine(up, a, 0.3 + 0.165 * k, (0.09 + 0.055 * k) * (0.85 + 0.35 * h), 0.015, h > 0.5 ? 1 : -1); } });
  main.forEach((a, m) => { for (let k = 0; k < 3; k++) spine(lo, a, 0.6 + 0.18 * k, 0.12 + 0.06 * k + 0.04 * hash3(m, k, 6), 0.014, 1); });
  for (let i = 0; i < 26; i++) spine(up, main[i % 5] + 0.12 + 0.13 * hash3(i, 1, 1), 0.35 + 0.6 * hash3(i, 2, 1), 0.035 + 0.03 * hash3(i, 3, 1), 0.007, 1); // 細い肋の短いとげ
  // 口：まだら模様の外套膜
  const A = Array.from({ length: 23 }, (_, i) => -th * 0.96 + (2 * th * 0.96 * i) / 22);
  const rows = [0, 0.32, 0.5, 0.68, 1].map((k) => A.map((a) => { const [p, q] = [up.point(a, 0.97), lo.point(a, 0.97)]; const m = up.point(a, 0.86).lerp(lo.point(a, 0.86), 0.5); return p.lerp(q, k).lerp(m, k === 0.5 ? 0.9 : k === 0 || k === 1 ? 0 : 0.1); }));
  grid(t, rows, (j, i) => (j === 1 || j === 2 ? 0x4a1a14 : i % 2 ? 0xf0b070 : 0x9a3c24), { ring: false, up: v0 });
  // 付いている岩（サンゴのがれき）
  const rock = [[0.16, 0.2], [0.27, 0.15], [0.33, 0.07], [0.31, 0]].map(([r, y], j) => Array.from({ length: 11 }, (_, i) => { const a = ((i + (j % 2) * 0.5) / 11) * TAU; const q = r * (0.85 + 0.35 * hash3(i, j, 5)); return V(Math.cos(a) * q - 0.02, y ? y + 0.03 * hash3(i, j, 8) : 0, Math.sin(a) * q); }));
  grid(f, rock, (j, i) => mix(0x8a8272, 0xb8aa92, hash3(i, j, 2)), { capA: 0xa09684, capB: 0x6a6458 });
  return settle(done([f, t]), 'xz', 1);
}

export function himejako(c) {
  const { belly, fin, body } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const lime = mix(body, 0xe6dfcc, 0.5);
  const blue = mix(belly, 0x1858d0, 0.4);
  const cyan = mix(fin, 0x30c8d8, 0.5);
  const navy = 0x122a78;
  const th = 80 * D;
  const FOLD = 5;
  const R = (a) => 0.5 * (Math.abs(Math.sin(a)) ** 2.2 * 1.02 + Math.abs(Math.cos(a)) ** 2.2 * 0.98) + 0.012 * Math.cos(a * FOLD * 2.25);
  const o = V(0, 0.06, 0);
  const [X, Y, Z] = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)];
  const phase = (a) => Math.cos((a / th) * FOLD * Math.PI);
  const ts = [0.02, 0.16, 0.34, 0.52, 0.7, 0.86, 1];
  const V2 = [1, -1].map((s) => valve(f, { M: open(o, X, Y, V(0, 0, s), 17), th, R, H: 0.15, n: 30, ts, umbo: 0.5, wave: (a, q) => (s * 0.034 * phase(a) + 0.01) * q ** 1.5,
    hex: ({ j, i, a, g }) => mix(mix(lime, 0xb8a888, 0.15 + 0.35 * (s * phase(a) < 0 ? 1 : 0)), j % 2 ? 0x9a8a6c : 0xf4eee0, 0.22 + 0.15 * hash3(i, j, s) + 0.1 * noise(g.x * 8, g.y * 8, 1)) }));
  // 外套膜：両方の殻のふちから外へ張り出し、中央の溝へ向かって沈む
  const n = 36;
  const A = Array.from({ length: n + 1 }, (_, i) => -th * 0.99 + (2 * th * 0.99 * i) / n);
  const cols = [[-1, 1, 0.045, -0.022], [-1, 1, 0.052, 0.022], [-1, 1, -0.005, 0.048], [-1, 0.6, 0, 0.035], [-1, 0.14, 0, 0.008], [1, 0.14, 0, 0.008], [1, 0.6, 0, 0.035], [1, 1, -0.005, 0.048], [1, 1, 0.052, 0.022], [1, 1, 0.045, -0.022]];
  const rows = cols.map(([s, k, out, up], q) => A.map((a, i) => {
    const p = V2[s > 0 ? 0 : 1].point(a, 0.99);
    const mid = V2[0].point(a, 0.99).lerp(V2[1].point(a, 0.99), 0.5);
    const end = Math.max(0, Math.abs(a) / th - 0.72) / 0.28; // 前後の端では薄くなる
    const r = V(Math.sin(a) * 0.55, Math.cos(a), 0).normalize();
    const w = q < 2 || q > 7 ? 0.012 * Math.sin(i * 2.1 + q) : 0;
    return mid.lerp(p, k).addScaledVector(Z, s * (out + w) * (1 - 0.6 * end)).addScaledVector(r, (up + w * 0.5) * (1 - 0.7 * end));
  }));
  grid(t, rows, (j, i, g) => {
    const m = Math.min(j, 8 - j); // 0 外のふち → 4 中央
    const h = hash3(i, j, 4);
    if (m === 4) return navy;
    if (m === 0) return i % 2 ? cyan : mix(blue, cyan, 0.4);
    return mix(m === 3 ? mix(blue, navy, 0.55) : m === 1 ? mix(blue, cyan, 0.35) : blue, h > 0.72 ? cyan : navy, h > 0.72 ? 0.5 : 0.3 * noise(g.x * 12, g.y * 9, g.z * 12));
  }, { ring: false, up: Y });
  const on = (a, w) => { const i = ((a + th * 0.99) / (2 * th * 0.99)) * n; const k = Math.min(n - 1, Math.floor(i)); const p = rows.map((r) => r[k].clone().lerp(r[k + 1], i - k)); const q = Math.min(8, Math.floor(w)); const e = p[q + 1].clone().sub(p[q]); const nn = r3(rows, k, q); return { p: p[q].clone().addScaledVector(e, w - q).addScaledVector(nn, 0.004), n: nn }; };
  // 目のような点の列（ふちに沿う）と、緑にかがやくすじ・斑
  for (let i = 0; i < 26; i++) for (const s of [0, 1]) { const a = -th * 0.84 + (th * 1.68 * (i + 0.25 + s * 0.5)) / 26; blob(t, on(a, s ? 7.35 : 1.65), 0.0095, 0x0c1440, 5); blob(t, on(a + 0.03, s ? 6.55 : 2.45), 0.012 + 0.006 * hash3(i, s, 3), i % 3 ? cyan : 0xa8f0d8, 5, { k: 1.7, long: X, rough: 0.4, seed: i }); }
  // 水を出す管（煙突）と、水を吸う細長い口
  const top = on(-0.12 * th, 4.5).p;
  pipe(t, [top.clone().add(V(0, -0.02, 0)), top.clone().add(V(0, 0.05, 0)), top.clone().add(V(0, 0.075, 0)), top.clone().add(V(0, 0.03, 0))], [0.05, 0.034, 0.024, 0.014], (k) => (k > 1 ? 0x0a1238 : mix(blue, cyan, 0.3)), 8);
  const sl = on(0.42 * th, 4.5);
  blob(t, { p: sl.p.add(V(0, 0.012, 0)), n: Y }, 0.022, 0x060a20, 8, { k: 3.6, long: X });
  return settle(done([f, t]), 'x', 1);
}
const r3 = (rows, k, q) => { const n = rows[q + 1][k].clone().sub(rows[q][k]).cross(rows[q][k + 1].clone().sub(rows[q][k])).normalize(); return n.y < 0 && Math.abs(n.y) > 0.05 ? n.negate() : n; };

export function ukonhanegai(c) {
  const { body, belly, fin } = c.colors;
  const [f, t, l] = [new Faces(), new Faces(), new Faces()];
  const red = mix(body, 0xd03010, 0.4);
  const shell = mix(belly, 0xf2d8c4, 0.6);
  const th = 70 * D;
  const R = (a) => 0.74 * Math.cos(a * 0.98) ** 0.66;
  const v0 = V(0.82, 0.57, 0).normalize();
  const o = V(-0.4, 0.05, 0);
  const u0 = V(-0.57, 0.82, 0).normalize();
  const Z = V(0, 0, 1);
  const ts = [0.02, 0.16, 0.36, 0.56, 0.76, 0.9, 1];
  const v = [1, -1].map((s) => valve(f, { M: open(o, u0, v0, Z.clone().multiplyScalar(s), 20), th, R, H: 0.1, n: 32, ts, wave: (a, q) => 0.005 * q * Math.cos((a / th) * 16 * Math.PI), hex: ({ i, j }) => mix(shell, red, (i % 2 ? 0.34 : 0.08) + (j % 3 === 2 ? 0.14 : 0)) }));
  // 赤い外套膜：左右の殻のふちから内へ立つ幕。中央は暗いすき間
  const n = 30;
  const A = Array.from({ length: n + 1 }, (_, i) => -th * 0.96 + (2 * th * 0.96 * i) / n);
  const mid = (a, k, q) => v[0].point(a, q).lerp(v[1].point(a, q), k);
  const rows = [[0, 0.99], [0.2, 1.0], [0.4, 0.93], [0.5, 0.74], [0.6, 0.93], [0.8, 1.0], [1, 0.99]].map(([k, q]) => A.map((a, i) => mid(a, k + (q === 0.93 ? 0.025 * Math.sin(i * 1.9) : 0), q)));
  grid(t, rows, (j, i) => (j === 2 || j === 3 ? mix(red, 0x4a0c08, 0.65) : mix(red, 0xff6a30, i % 2 ? 0.3 : 0.05)), { ring: false, up: v0 });
  // 光をはね返すふち：青白く細いすじ。稲妻のように折れる
  for (const s of [0, 1]) for (let i = 1; i < n - 1; i++) {
    const w = (q, k) => mid(A[q], (s ? 1 - k : k) + (q % 2 ? 0.02 : -0.02) * (s ? -1 : 1), 1.012);
    const [a, b, d, e] = [w(i, 0.22), w(i, 0.262), w(i + 1, 0.22), w(i + 1, 0.262)];
    const h = i % 4 === 3 ? 0x7a9cc8 : mix(fin, 0xa0ccf8, 0.7);
    const up = a.clone().sub(o);
    l.tri(a, b, d, h, up); l.tri(b, e, d, h, up);
  }
  // 触手：長く赤い。先は淡い橙
  for (let i = 0; i < 46; i++) {
    const s = i % 2 ? 1 : 0;
    const a = -th * 0.94 + (th * 1.88 * (i + 0.5)) / 46;
    const p = mid(a, s ? 0.93 : 0.07, 0.985);
    const out = v[s].point(a, 1).sub(v[s].point(a, 0.9)).normalize();
    const side = Z.clone().multiplyScalar(s ? -1 : 1);
    const L = 0.17 + 0.13 * hash3(i, 1, 4);
    const q = [p, p.clone().addScaledVector(out, L * 0.45).addScaledVector(side, L * 0.16), p.clone().addScaledVector(out, L * 0.8).addScaledVector(side, L * 0.42).add(V(0, -0.02, 0)), p.clone().addScaledVector(out, L).addScaledVector(side, L * (0.55 + 0.4 * hash3(i, 2, 4))).add(V(0, 0.05 * hash3(i, 3, 4) - 0.035, 0))];
    for (const e of q) e.y = Math.max(0.006, e.y);
    pipe(t, q, [0.0125, 0.0105, 0.0075, 0], (k) => mix(red, 0xffb078, [0, 0.25, 0.6, 0.8][k]), 3);
  }
  const parts = done([f, t, l]);
  parts[2].userData.glow = true;
  return settle(parts, 'x', 1);
}
