import { V, Faces, hash3, mix, noise, TAU, pipe, grid, blob, settle, done } from './kit82.js';

/**
 * 第82弾のウニ4種（パイプウニ・ラッパウニ・タコノマクラ・スカシカシパン）。参照なし型（写真をなぞらない）。差しわたしが1、底が y=0。
 *
 * | 種 | 項目 | 値 | 出典・確かさ（◎ 自分でページを開いた／推 推定） |
 * |---|---|---|---|
 * | パイプウニ | 殻・とげ | 殻は 8cm 超まで、とげは 約10cm まで。太く、断面は丸〜三角、先へ細まる | ◎ en.wikipedia「Heterocentrotus mamillatus」 |
 * | | 色 | 多くは鮮やかな赤。根元に白い輪、とげに明暗の輪 | ◎ 同 |
 * | | おもなとげの数（50）、殻をおおう平たい小さいとげ、下の短いとげ | — | 推 |
 * | ラッパウニ | 殻 | 最大 15〜20cm | ◎ en.wikipedia「Toxopneustes pileolus」 |
 * | | 叉棘 | 花の形。桃白〜黄白で、中央に紫の点、ふちは明るい白。膜の径 4〜5mm（モデルは見えるように約3.5倍・100個） | ◎ 同 |
 * | | とげ | 短く鈍い。白・桃・黄・淡緑・紫で先が淡い。叉棘にかくれる | ◎ 同 |
 * | | 歩帯 | 紫の大きなジグザグ | ◎ 同 |
 * | タコノマクラ | 形 | 前後に長い五角形、120mm まで。上は頂がやや高く、下は平ら | ◎ en.wikipedia「Clypeaster japonicus」 |
 * | | 花びら | 全長の 2/3 以上。前の1枚は先が開き、後ろの2枚は閉じる | ◎ 同 |
 * | | 色 | 生きているときは一様な褐色で、花びらはより濃い | ◎ 同（地の色は種のデータの黄褐色へ寄せた） |
 * | スカシカシパン | 形 | ほぼ円形できわめて平たい。径 約14cm、高さ 1.5cm | ◎ ja.wikipedia「スカシカシパン」 |
 * | | 穴 | 花びらの延長の上に、細長い穴が1つずつ5つ。上下に抜ける | ◎ 同 |
 * | | 花びら | 直径の半分ほどの範囲に桜の花のように開く | ◎ 同 |
 */
const GOLD = TAU * 0.381966;

/** 殻：回転体。prof [[高さ, 半径], …]（口 → 頂）。at(k, 角度) は断面の番号 k（小数可）の点と外向き */
function test(f, prof, n, hex) {
  const pt = (k, a) => { const i = Math.min(prof.length - 2, Math.floor(k)); const [y, r] = [0, 1].map((q) => prof[i][q] + (prof[i + 1][q] - prof[i][q]) * (k - i)); return V(Math.cos(a) * r, y, Math.sin(a) * r); };
  grid(f, prof.map((_, k) => Array.from({ length: n }, (_, i) => pt(k, ((i + (k % 2) * 0.5) / n) * TAU))), hex, { capA: hex(0, 0, pt(0, 0)), capB: hex(prof.length - 2, 0, pt(prof.length - 1, 0)) });
  return (k, a) => { const i = Math.min(prof.length - 2, Math.floor(k)); const [dy, dr] = [prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]]; const m = Math.hypot(dy, dr); return { p: pt(k, a), n: V((Math.cos(a) * dy) / m, -dr / m, (Math.sin(a) * dy) / m) }; };
}

export function paipuuni(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const red = mix(body, 0xb02c1c, 0.5);
  const deep = mix(body, 0x4a1210, 0.55);
  const ring = mix(fin, 0xf6e2d2, 0.6);
  const Y = 0.155;
  const prof = [[-0.075, 0.05], [-0.07, 0.1], [-0.035, 0.142], [0.01, 0.152], [0.05, 0.132], [0.08, 0.09], [0.092, 0.04]].map(([y, r]) => [y + Y, r]);
  const at = test(f, prof, 14, (j, i, g) => mix(deep, 0x2a0e10, 0.6 * hash3(g.x, g.y, g.z)));
  // 殻をおおう、低く平たい小さいとげ（敷石のように並ぶ）
  for (let i = 0; i < 46; i++) { const q = at(1.6 + 4.4 * ((i + 0.5) / 46), i * GOLD); pipe(t, [q.p, q.p.clone().addScaledVector(q.n, 0.022)], [0.017, 0.0135], (k) => mix(k ? ring : red, 0x7a3a3a, 0.5 * hash3(i, 1, 1)), 3, { turn: i }); }
  // 太い棒状のとげ：間歩帯の10列。断面は丸みのある三角で、先は鈍い
  const list = [];
  for (let m = 0; m < 5; m++) for (const s of [-1, 1]) for (const [k, L, q] of [[1.7, 0.22, 0.75], [2.55, 0.36, 1.05], [3.35, 0.41, 1.18], [4.1, 0.38, 1.18], [4.95, 0.27, 1]]) list.push([k + s * 0.2, ((m + 0.5 + s * (0.12 + 0.24 * (Math.round(k * 1.2) % 2))) / 5) * TAU + 0.2 * (hash3(m, k, s) - 0.5), L, q]);
  list.forEach(([k, a, L, q], i) => {
    const { p, n } = at(k, a);
    const d = n.clone().add(V((hash3(i, 1, 2) - 0.5) * 0.3, 0.12 + (hash3(i, 2, 2) - 0.5) * 0.2, (hash3(i, 3, 2) - 0.5) * 0.3)).normalize();
    let len = L * (0.88 + 0.22 * hash3(i, 4, 2));
    if (d.y < 0) len = Math.min(len, (p.y - 0.018) / -d.y);
    const r = 0.0205 * q;
    const pts = [0, 0.13, 0.5, 0.94, 1].map((w) => p.clone().addScaledVector(d, len * w));
    pipe(t, pts, [r * 0.72, r * 0.95, r * 1.18, r * 0.86, r * 0.45], (w) => [ring, i % 3 ? red : mix(red, belly, 0.3), mix(red, belly, 0.35), mix(red, ring, 0.45), mix(red, ring, 0.55)][w], 5, { turn: i });
  });
  // 口の側の短い、へら形のとげ：これで底に立つ
  for (let i = 0; i < 18; i++) { const a = i * GOLD; const r = 0.05 + 0.075 * ((i + 0.5) / 18); pipe(t, [V(Math.cos(a) * r, Y - 0.06, Math.sin(a) * r), V(Math.cos(a) * r * 1.4, 0, Math.sin(a) * r * 1.4)], [0.009, 0.013], (k) => (k ? ring : red), 3); }
  return settle(done([f, t]), 'xz', 1);
}

export function rappauni(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const purple = mix(fin, 0x7a2c68, 0.6);
  const pink = mix(body, 0xf0c4c4, 0.4);
  const white = mix(belly, 0xffffff, 0.45);
  const prof = [[0.02, 0.2], [0.045, 0.33], [0.13, 0.405], [0.23, 0.41], [0.33, 0.36], [0.41, 0.265], [0.455, 0.15], [0.47, 0.05]];
  const n = 20;
  // 殻：歩帯5本に紫のジグザグ
  const at = test(f, prof, n, (j, i, g) => { const u = ((Math.atan2(g.z, g.x) / TAU + 1) * 5) % 1; const z = Math.abs(u - 0.5 - (j % 2 ? 0.13 : -0.13)); return z < 0.13 ? purple : mix(0xb89a90, 0x8a6a68, hash3(g.x, g.y, g.z)); });
  // 花の形の叉棘：短い柄の先に、浅い杯。ふちは白、内は桃、中央に紫の点
  const N = 100;
  const cum = [0]; // 面の広さに合わせて散らす
  for (let q = 1; q < prof.length; q++) cum.push(cum[q - 1] + (prof[q][1] + prof[q - 1][1]) * Math.hypot(prof[q][0] - prof[q - 1][0], prof[q][1] - prof[q - 1][1]));
  const spread = (u) => { const v = u * cum[cum.length - 1]; let q = 0; while (q < prof.length - 2 && v > cum[q + 1]) q++; return q + (v - cum[q]) / (cum[q + 1] - cum[q]); };
  for (let i = 0; i < N; i++) {
    const k = spread(0.16 + 0.83 * ((i + 0.5) / N));
    const q = at(k, i * GOLD);
    const s = (0.058 + 0.016 * hash3(i, 1, 6)) * (k < 1.3 ? 0.8 : 1);
    const d = q.n.clone().add(V((hash3(i, 2, 6) - 0.5) * 0.5, (hash3(i, 3, 6) - 0.5) * 0.4, (hash3(i, 4, 6) - 0.5) * 0.5)).normalize();
    const h = 0.02 + 0.022 * hash3(i, 5, 6);
    const o = q.p.clone().addScaledVector(d, h);
    if (o.y < 0.03) continue;
    pipe(t, [q.p, o], [0.013, 0], () => pink, 3);
    const a = V(0.3, 0.2, 0.9).addScaledVector(d, -V(0.3, 0.2, 0.9).dot(d)).normalize();
    const b = d.clone().cross(a);
    const ringAt = (r, up, m, w = 0) => Array.from({ length: m }, (_, j) => { const e = ((j + w) / m) * TAU + i; const lobed = r * (j % 2 ? 1 : 0.86); return o.clone().addScaledVector(a, Math.cos(e) * lobed).addScaledVector(b, Math.sin(e) * lobed).addScaledVector(d, up); });
    const [R1, R2] = [ringAt(s, 0.012, 6), ringAt(s * 0.62, 0.004, 6)];
    const tone = mix(pink, purple, 0.1 + 0.28 * hash3(i, 6, 6));
    grid(t, [R2, R1], () => white, { up: d });
    for (let j = 0; j < 6; j++) t.tri(o, R2[j], R2[(j + 1) % 6], tone, d);
    const dot = ringAt(s * 0.24, 0.0055, 3);
    t.tri(...dot, purple, d);
  }
  // 叉棘のあいだからのぞく、短く鈍いとげ
  for (let i = 0; i < 34; i++) { const q = at(spread(0.1 + 0.88 * ((i + 0.5) / 34)), i * GOLD + 1.1); const e = q.p.clone().addScaledVector(q.n, 0.065); if (e.y < 0.004) e.y = 0.004; pipe(t, [q.p, e], [0.008, 0.005], (k) => (k ? white : mix(0xc8d0a0, purple, 0.6 * hash3(i, 3, 3))), 3); }
  // 背に載せた貝がらと小石
  const top = at(6.2, 2.3);
  const o = top.p.clone().add(V(0, 0.045, 0));
  const fan = Array.from({ length: 8 }, (_, i) => { const a = -1.25 + (2.5 * i) / 7; return o.clone().add(V(-0.05 + Math.cos(a) * 0.13, 0.005 + 0.012 * (i % 2), Math.sin(a) * 0.1)); });
  const apex = o.clone().add(V(-0.07, 0.012, 0));
  const mid = o.clone().add(V(0.005, 0.035, 0));
  for (let i = 0; i < 7; i++) { t.tri(mid, fan[i], fan[i + 1], i % 2 ? 0xe8d8c0 : 0xb89478, V(0, 1, 0)); }
  t.tri(apex, fan[0], mid, 0xd8c0a4, V(0, 1, 0)); t.tri(apex, mid, fan[7], 0xd8c0a4, V(0, 1, 0));
  const st = at(5.2, 5.4);
  const sc = st.p.clone().addScaledVector(st.n, 0.06);
  grid(t, [[-0.03, 0.03], [0, 0.05], [0.028, 0.034]].map(([y, r], j) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU + j * 0.4; const q = r * (0.8 + 0.4 * hash3(i, j, 9)); return sc.clone().add(V(Math.cos(a) * q * 1.25, y, Math.sin(a) * q)); })), (j, i) => mix(0x7a7468, 0x9a9484, hash3(i, j, 4)), { capA: 0x6a6458, capB: 0x9a9484 });
  return settle(done([f, t]), 'xz', 1);
}

/** 花びら（歩帯）：ふくらんだ葉形の濃い面と、両わきの孔の列。o { a 向き, r0, r1, w 半幅, open 先を閉じずに残す幅（w に対する割合） }。H(x, z) は面の高さ */
function petal(t, H, { a, r0, r1, w, round = false, open = 0 }, fill, pore, line) {
  const N = round ? 8 : 7;
  // round：いちばん広い所から先を楕円で丸く閉じる
  const half = (k) => (round ? w * (k < 0.58 ? 0.16 + 0.84 * Math.sin((Math.PI / 2) * (k / 0.58)) : Math.max(open, Math.sqrt(Math.max(0, 1 - ((k - 0.58) / 0.42) ** 2)))) : w * Math.sin(Math.PI * (0.06 + 0.94 * k)) ** 0.8);
  const cut = (k) => (round ? [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.87, 0.96, 1][k] : k / N);
  const P = (r, z, lift) => { const [x, y] = [Math.cos(a) * r - Math.sin(a) * z, Math.sin(a) * r + Math.cos(a) * z]; return V(x, H(x, y) + lift, y); };
  const up = V(0, 1, 0);
  for (let k = 0; k < N; k++) {
    const [r, q] = [r0 + (r1 - r0) * cut(k), r0 + (r1 - r0) * cut(k + 1)];
    const [u, v] = [half(cut(k)), Math.max(0.002, half(cut(k + 1)))];
    for (const s of [-1, 1]) {
      const [a0, a1, b0, b1, c0, c1] = [P(r, 0, 0.005), P(q, 0, 0.005), P(r, s * u * 0.55, 0.005), P(q, s * v * 0.55, 0.005), P(r, s * u, 0.004), P(q, s * v, 0.004)];
      t.tri(a0, b0, b1, fill, up); t.tri(a0, b1, a1, fill, up);
      const h = k % 2 ? pore : line;
      t.tri(b0, c0, c1, h, up); t.tri(b0, c1, b1, h, up);
    }
  }
}

/** ふちと面に生える、短く細かいとげの毛羽 */
function fuzz(t, edge, n, hex, len) {
  for (let i = 0; i < n; i++) { const { p, d } = edge((i + 0.5 * hash3(i, 1, 1)) / n, i); const e = p.clone().addScaledVector(d, len * (0.7 + 0.6 * hash3(i, 2, 1))); e.y = Math.max(0.001, e.y); const s = V(-d.z, 0, d.x).multiplyScalar(0.0055); t.tri(p.clone().add(s), p.clone().sub(s), e, hex(i), V(0, 1, 0)); }
}

export function takonomakura(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const tan = mix(body, 0xa8803c, 0.35);
  const dark = mix(fin, 0x5c401c, 0.45);
  // 前後に長い、かどの丸い五角形。かどは前に1つ（+X）
  const R = (a) => { let m = 9; for (let k = 0; k < 5; k++) m = Math.min(m, 0.415 / Math.max(0.05, Math.cos(a - ((k + 0.5) / 5) * TAU))); const p = 0.62 * m + 0.38 * 0.455; return p; };
  const X = (x) => x * 1.06;
  const H = (x, z) => { const a = Math.atan2(z, x / 1.06); const r = Math.min(1, Math.hypot(x / 1.06, z) / R(a)); return 0.05 + 0.055 * (1 - r ** 4) ** 0.7 + 0.055 * Math.exp(-((r / 0.6) ** 2)); };
  const n = 40;
  const row = (k, y) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * TAU; const [x, z] = [X(Math.cos(a) * R(a) * k), Math.sin(a) * R(a) * k]; return V(x, y ?? H(x, z), z); });
  grid(f, [row(0.08), row(0.3), row(0.52), row(0.72), row(0.88), row(0.97), row(1), row(0.97, 0.012), row(0.85, 0.004), row(0.2, 0.012)], (j, i, g) => (j > 6 ? mix(belly, body, 0.3) : mix(mix(tan, belly, 0.1 + 0.3 * noise(g.x * 9 + 3, 1, g.z * 9 + 3)), dark, j === 5 || j === 6 ? 0.3 : 0.1 * hash3(g.x, 2, g.z))), { capA: tan, capB: 0x5a4420 });
  const line = mix(dark, 0x2c1c0a, 0.35);
  const pore = mix(tan, belly, 0.45);
  for (let k = 0; k < 5; k++) petal(t, H, { a: (k / 5) * TAU, r0: 0.045, r1: 0.325, w: 0.074, round: true, open: k ? 0 : 0.6 }, mix(dark, tan, 0.25), pore, line);
  // 頂の星形の板
  blob(t, { p: V(0, H(0, 0) + 0.008, 0), n: V(0, 1, 0) }, 0.034, mix(belly, 0xffffff, 0.2), 5, { long: V(1, 0, 0) });
  fuzz(t, (u) => { const a = u * TAU; const r = R(a) * 0.99; return { p: V(X(Math.cos(a) * r), 0.03, Math.sin(a) * r), d: V(Math.cos(a), 0.1, Math.sin(a)) }; }, 150, (i) => (i % 3 ? tan : dark), 0.035);
  fuzz(t, (u, i) => { const a = i * GOLD; const k = Math.sqrt(u) * 0.95; const [x, z] = [X(Math.cos(a) * R(a) * k), Math.sin(a) * R(a) * k]; return { p: V(x, H(x, z), z), d: V(Math.cos(a) * 0.8, 0.75, Math.sin(a) * 0.8) }; }, 230, (i) => (i % 2 ? mix(tan, belly, 0.35) : dark), 0.024);
  return settle(done([f, t]), 'x', 1);
}

export function sukashikashipan(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const base = mix(body, 0x7c5a44, 0.4);
  const dark = mix(fin, 0x3e2a20, 0.5);
  const R = (a) => 0.5 * (1 + 0.012 * Math.cos(a * 5));
  const H = (x, z) => { const r = Math.min(1, Math.hypot(x, z) / 0.5); return 0.024 + 0.05 * (1 - r ** 2) ** 1.2 + 0.014 * (1 - r ** 8); };
  const [r1, r2, W] = [0.275, 0.445, 0.019]; // 穴：花びらの延長。細長い
  const rs = [0.02, 0.1, 0.19, r1, 0.3, 0.36, 0.42, r2, 0.485, 0.5];
  const cols = [-W, W, 0.3, 0.5, 0.7]; // 1区画：穴の両わき（横のずれ）と、間の角度の割合
  const at = (k, j, m) => { // k 区画、j 輪、m 列
    const a0 = (k / 5) * TAU;
    const r = rs[j] === 0.5 ? R(a0 + m * 0.2) : rs[j];
    const inHole = j >= 3 && j <= 7;
    const w = Math.min(inHole ? (j === 3 || j === 7 ? W * 0.4 : W) : W * 0.8, r * 0.16);
    const e = Math.asin(w / r);
    const a = m < 2 ? a0 + (m ? e : -e) : a0 + e + (TAU / 5 - 2 * e) * ((m - 1) / 4);
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const M = cols.length;
  const list = Array.from({ length: 5 * M }, (_, i) => [Math.floor(i / M), i % M]);
  const pt = (j, i, up) => { const [k, m] = list[i % list.length]; const [x, z] = at(k, j, m); return V(x, up ? H(x, z) : 0.004 + (j === rs.length - 1 ? 0.012 : 0), z); };
  const hole = (j, i) => i % M === 0 && j >= 3 && j < 7;
  for (const up of [true, false]) grid(f, rs.map((_, j) => list.map((_, i) => pt(j, i, up))), (j, i, g) => (hole(j, i) ? null : up ? mix(mix(base, belly, 0.08 + 0.3 * noise(g.x * 11 + 3, 1, g.z * 11 + 3)), dark, j === rs.length - 2 ? 0.35 : 0) : mix(belly, base, 0.3)), up ? { up: V(0, 1, 0), capA: base } : { up: V(0, -1, 0), capA: dark });
  const e = rs.length - 1;
  for (let i = 0; i < list.length; i++) { const q = [pt(e, i, true), pt(e, i + 1, true), pt(e, i, false), pt(e, i + 1, false)]; const o = V(q[0].x, 0, q[0].z); f.tri(q[0], q[1], q[2], dark, o); f.tri(q[1], q[3], q[2], dark, o); }
  // 穴の内側の壁
  for (let k = 0; k < 5; k++) {
    const i = k * M;
    const loop = [3, 4, 5, 6, 7].map((j) => [j, i]).concat([7, 6, 5, 4, 3].map((j) => [j, i + 1]));
    const cen = pt(5, i, true).add(pt(5, i + 1, true)).multiplyScalar(0.5);
    loop.forEach(([j, m], q) => { const [j2, m2] = loop[(q + 1) % loop.length]; const [a, b, d, g] = [pt(j, m, true), pt(j2, m2, true), pt(j, m, false), pt(j2, m2, false)]; const o = cen.clone().sub(a.clone().add(b).multiplyScalar(0.5)).setY(0); const h = mix(dark, 0x1c1210, 0.5); f.tri(a, b, d, h, o); f.tri(b, g, d, h, o); });
  }
  const pore = mix(base, belly, 0.5);
  for (let k = 0; k < 5; k++) petal(t, H, { a: (k / 5) * TAU, r0: 0.03, r1: 0.245, w: 0.062 }, mix(base, belly, 0.28), pore, mix(dark, 0x2a1a14, 0.3));
  blob(t, { p: V(0, H(0, 0) + 0.007, 0), n: V(0, 1, 0) }, 0.026, mix(belly, 0xffffff, 0.15), 5, { long: V(1, 0, 0) });
  // 歩帯のあいだの浅いすじ
  for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * TAU; for (const s of [-1, 1]) { const p = (r, w) => { const g = a + (s * 0.05 * r) / 0.4 + w / r; const [x, z] = [Math.cos(g) * r, Math.sin(g) * r]; return V(x, H(x, z) + 0.0035, z); }; for (const [q, w] of [[0.14, 0.3], [0.3, 0.46]]) { t.tri(p(q, -0.002), p(q, 0.002), p(w, 0.002), mix(dark, base, 0.4), V(0, 1, 0)); t.tri(p(q, -0.002), p(w, 0.002), p(w, -0.002), mix(dark, base, 0.4), V(0, 1, 0)); } } }
  fuzz(t, (u) => { const a = u * TAU; return { p: V(Math.cos(a) * 0.497, 0.02, Math.sin(a) * 0.497), d: V(Math.cos(a), 0.05, Math.sin(a)) }; }, 170, (i) => (i % 3 ? base : dark), 0.016);
  return settle(done([f, t]), 'xz', 1);
}
