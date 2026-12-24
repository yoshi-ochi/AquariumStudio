import { V, Faces, grid, hash3, mix, noise, TAU, frame, whorls, nest, slab, pipe, bend, bead, settle, done } from './kit82.js';
import { decal } from './kit80.js';

/**
 * 第82弾の巻貝3種（サザエ・オキナエビス・スイジガイ）。参照なし型（写真をなぞらない）。殻の長さが1、頭が +X、足の裏が y=0。
 *
 * | 種 | 項目 | 値 | 出典・確かさ（◎ 自分でページを開いた／推 推定） |
 * |---|---|---|---|
 * | サザエ | 螺層・大きさ | 5〜6 層、65〜120mm | ◎ en.wikipedia「Turbo cornutus」（日本の種と長く混同されていた近い種） |
 * | | とげ | 体層のまん中に、立ち上がる管状のとげが2列 | ◎ 同 |
 * | | ふた | 石灰質。外の面は白〜褐色がかったオリーブで、粒ととがった点、うず巻きの稜がある | ◎ 同・ja.wikipedia「サザエ」 |
 * | | 色 | 緑がかった灰色 | ◎ 同 |
 * | | 体 | 黒っぽく細い暗褐色のすじ。足の裏は黄土色〜橙 | ◎ ja.wikipedia「サザエ」 |
 * | | 1列のとげの数（8）・長さ | — | 推 |
 * | オキナエビス | 形 | こま形で底が平ら。高さと幅がほぼ同じ。50〜100mm | ◎ en.wikipedia「Mikadotrochus beyrichii」 |
 * | | 色 | 淡い黄色に赤い火炎の模様 | ◎ 同 |
 * | | 切れ込みの帯の位置（巻きの中ほど）・長さ（1/6 巻き）・炎の数 | — | 推 |
 * | スイジガイ | 突起 | 6本。長くとがる角の形で曲がる | ◎ ja・en.wikipedia「スイジガイ」「Harpago chiragra」 |
 * | | 大きさ | 突起を含めて 殻長24cm、幅16cm（長さ÷幅 1.5） | ◎ ja.wikipedia |
 * | | 色 | 黄白色に黒褐色のしま。殻口の中は光沢のある桃色 | ◎ ja.wikipedia |
 * | | 6本の角の向き | 後ろ2・外唇の側（右）2・前2 | 推 |
 */

/** はう足と頭。o: { len 前・後ろの端, w 半幅, h 高さ, skin, sole, spot, horn 触角の長さ, snout } */
function crawler(f, { tail, head, w, h, skin, sole, streak, horn, r = 0.014, eye = 0.012, z = 0 }) {
  const L = head - tail;
  const rows = [[0, 0.01, 0.15], [0.06, 0.06, 0.5], [0.2, 0.2, 0.85], [0.4, 0.75, 1], [0.6, 1, 1], [0.76, 0.8, 0.95], [0.9, 0.35, 0.8], [0.97, 0.18, 0.55], [1, 0.05, 0.22]].map(([t, k, q]) => [tail + L * t, 0.022, Math.max(0.01, h * k), 0.022, w * q, z]);
  slab(f, rows, [0, 45, 80, 104, 180], ({ deg, i, j, g }) => (deg > 120 ? sole : deg > 85 ? mix(skin, sole, 0.35) : (i * 3 + j) % 4 === 0 ? streak : mix(skin, streak, 0.5 * noise(g.x * 14, g.y * 14, g.z * 14))), { flat: true });
  const H = V(head - L * 0.12, h * 0.42, z);
  pipe(f, bend([[H.x - 0.1, H.y + 0.03, z], [H.x, H.y + 0.03, z], [H.x + 0.075, H.y - 0.005, z], [H.x + 0.1, H.y - 0.045, z]], 4), [0.05, 0.05, 0.043, 0.036, 0.022], (k) => mix(skin, streak, k % 2 ? 0.5 : 0.1), 7);
  for (const s of [-1, 1]) {
    pipe(f, bend([[H.x + 0.02, H.y + 0.045, z + s * 0.035], [H.x + 0.02 + horn * 0.55, H.y + 0.075, z + s * (0.05 + horn * 0.4)], [H.x + horn, H.y + 0.065, z + s * (0.05 + horn * 0.75)]], 5), [r, r * 0.85, r * 0.7, r * 0.55, r * 0.4, 0], (k) => (k % 2 ? streak : skin), 4);
    const e = V(H.x + 0.02, H.y + 0.055, z + s * 0.058);
    pipe(f, [V(H.x - 0.01, H.y + 0.03, z + s * 0.035), e], [0.017, 0.013], () => skin, 5);
    bead(f, e, eye);
  }
}

export function sazae(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const green = mix(body, 0x6c7358, 0.45);
  const dark = mix(fin, 0x3a3626, 0.4);
  const pale = mix(belly, 0xb7ab8a, 0.5);
  const outer = [[0.225, 0.325], [0.31, 0.33], [0.395, 0.385], [0.44, 0.47], [0.452, 0.56], [0.435, 0.66], [0.385, 0.755], [0.3, 0.84], [0.19, 0.9], [0.1, 0.92]];
  const inner = [[0.03, 0.85], [0.08, 0.68], [0.15, 0.5]];
  const S = nest({
    W: 1.92, outer, inner, pose: frame([-0.82, 0.5, 0.27], [0.12, -0.96, 0.3]), phis: whorls([[1, 16], [1, 12], [1, 9], [1.2, 7]]),
    mod: (a, i, [r, h]) => (i > 0 && i < outer.length - 1 ? [r * (i % 2 ? 1.028 : 0.982) * (1 + 0.012 * Math.sin(a * 9)), h] : [r, h]),
    lip: [[1.03, 0.015, 0], [0.88, 0.012, 0], [0.76, -0.03, 0.12]],
    skip: (a, i) => (i >= outer.length - 1 && a > 0.7) || (a > TAU + 0.5 && i > 5),
    hex: (a, v, zone, j) => {
      if (zone === 'lip') return j === 99 ? 0x4c4034 : j === 0 ? pale : mix(0xe9e4d2, 0xb9c0a4, 0.25 * j);
      const n = noise(Math.cos(a) * 4 + a, v * 0.8, Math.sin(a) * 4);
      const band = Math.floor(v) % 2 ? 0.12 : 0.6; // らせんの肋の明暗
      return mix(mix(green, dark, band * (0.6 + 0.6 * n)), pale, 0.22 * n + (a > TAU * 2 ? 0.25 : 0));
    },
  }, { x: -0.06, low: 0.05 });
  // 管状のとげ：肩の列（長い）と、その下の列。先は切り口が開く
  const thorn = (a, v, len, r, up) => {
    const { p, n } = S.at(a, v, -0.012);
    const d = n.clone().addScaledVector(V(-0.82, 0.5, 0.27), up).normalize();
    const e = p.clone().addScaledVector(d, len);
    if (e.y < 0.05) return; // 足の裏より下へ出るものは作らない
    const k = S.at(a - 0.25, v).p.sub(S.at(a + 0.25, v).p).normalize(); // 育つ向きへ少し反る
    const pts = [p, p.clone().lerp(e, 0.5), e.clone().addScaledVector(k, len * 0.22)];
    pipe(t, pts, [r * 1.25, r * 0.85, r * 0.42], (q) => (q === 2 ? 0x3a3228 : mix(green, pale, 0.2 + 0.35 * q)), 5);
  };
  for (let k = 0; k < 8; k++) thorn(0.28 + k * 0.72, 2.6, 0.2 - 0.01 * k, 0.044, 0.5);
  for (let k = 0; k < 7; k++) thorn(0.5 + k * 0.72, 5.1, 0.135 - 0.008 * k, 0.036, -0.3);
  for (let k = 0; k < 6; k++) thorn(TAU + 0.4 + k * 0.9, 2.6, 0.055, 0.022, 0.4);
  // 口いっぱいに出た体（足へ続く）
  const m = S.mouth;
  pipe(f, bend([[m.x * 0.4, 0.13, m.z * 0.2], [m.x * 0.8, (m.y + 0.16) * 0.5, m.z * 0.7], [m.x, m.y + 0.03, m.z]], 3), [0.11, 0.15, 0.17, 0.14], (k, i) => mix(0x3a3630, 0x1e1c1a, (i + k) % 3 === 0 ? 0.7 : 0.1), 8);
  crawler(f, { tail: -0.44, head: 0.44, w: 0.2, h: 0.2, skin: 0x3a3630, sole: 0xc99a56, streak: 0x1e1c1a, horn: 0.2 });
  // ふた：足の後ろの上に載る、白い石のような厚い円盤。うずの稜と粒
  const O = V(-0.43, 0.085, 0.02);
  const N = V(-0.5, 0.86, 0.1).normalize();
  const A = V(1, 0.58, 0).addScaledVector(N, -V(1, 0.58, 0).dot(N)).normalize();
  const B = N.clone().cross(A);
  const ring = (r, h) => Array.from({ length: 12 }, (_, i) => { const w = (i / 12) * TAU; return O.clone().addScaledVector(A, Math.cos(w) * r).addScaledVector(B, Math.sin(w) * r * 0.92).addScaledVector(N, h); });
  pipe(f, [V(-0.24, 0.1, 0), O], [0.06, 0.075], () => 0x3a3630, 6);
  const w = [ring(0.125, -0.012), ring(0.135, 0.012), ring(0.11, 0.036), ring(0.085, 0.03), ring(0.045, 0.05)];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) { const k = (i + 1) % 12; const h = mix(0xece6d4, 0x9a9a74, [0.75, 0.25, 0.6, 0.1][j] * (0.7 + 0.5 * hash3(i, j, 2))); f.tri(w[j][i], w[j][k], w[j + 1][i], h, N.clone().multiplyScalar(j ? 1 : 0.2).add(w[j][i]).sub(O)); f.tri(w[j][k], w[j + 1][k], w[j + 1][i], h, N.clone().multiplyScalar(j ? 1 : 0.2).add(w[j][i]).sub(O)); }
  for (let i = 1; i < 11; i++) f.tri(w[4][0], w[4][i], w[4][i + 1], 0xe2dcc4, N);
  return settle(done([f, t], [S.g]), 'x', 1.12);
}

export function okinaebisu(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const cream = mix(belly, 0xf6e6c2, 0.5);
  const red = mix(fin, 0xb8341c, 0.62);
  const rose = mix(body, 0xe49a70, 0.4);
  // 断面：まっすぐな円すいの壁 → 角ばった周縁 → 平らな底
  const outer = [[0.36, 0.63], [0.395, 0.675], [0.425, 0.725], [0.442, 0.765], [0.47, 0.81], [0.495, 0.865], [0.48, 0.915], [0.38, 0.945], [0.22, 0.95], [0.1, 0.93]];
  const inner = [[0.06, 0.88], [0.16, 0.76], [0.27, 0.68]];
  const A = [-0.22, 0.97, 0.07];
  const S = nest({
    W: 1.36, outer, inner, pose: frame(A, [0.72, 0.2, 0.62]), phis: whorls([[1, 20], [1, 15], [1, 12], [1, 9], [1, 7], [1.6, 9]]),
    mod: (a, i, [r, h]) => (i > 0 && i < 7 ? [r * (i % 2 ? 1.012 : 0.992), h] : [r, h]),
    lip: [[0.94, 0.004, 0], [0.86, -0.02, 0.05]],
    skip: (a, i) => (i >= outer.length - 1 && a > 0.6) || (a > TAU + 0.3 && i > 5) || (a < 1.05 && i === 3),
    hex: (a, v, zone, j) => {
      if (zone === 'lip') return j === 99 ? 0x7a5a48 : mix(0xf6eada, 0xe6c8b0, 0.3 * j);
      const n = hash3(Math.floor(a * 3), Math.floor(v), 2);
      if (v > 7) return mix(cream, rose, 0.15 + 0.2 * n);
      return mix(cream, rose, (Math.floor(v) === 3 ? 0.62 : 0.1) + 0.18 * n);
    },
  }, { x: -0.05, low: 0.04 });
  // 殻の頂：巻きの終わりを小さい円すいで閉じる
  const top = [0, 0.8, 1.6, 2.4].map((a) => S.at((6.55 - a / 4) * TAU, 2).p).reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(4);
  pipe(f, [top.clone().addScaledVector(V(...A).normalize(), -0.012), top.clone().addScaledVector(V(...A).normalize(), 0.062)], [0.062, 0], () => mix(cream, rose, 0.35), 8);
  // 足から殻の中へ続く、幅の広い体（首のように細くしない）
  const m = S.mouth;
  grid(f, [[0, 0.08, 0.36, 0.31], [0.12, 0.16, 0.33, 0.3], [0.4, 0.26, 0.24, 0.24], [0.75, 0.33, 0.13, 0.13]].map(([k, y, rx, rz]) => Array.from({ length: 10 }, (_, i) => { const w = (i / 10) * TAU; return V(m.x * k + Math.cos(w) * rx, y, m.z * k + Math.sin(w) * rz); })), (j, i) => mix(0xd8b8a0, 0xb8866c, (i + j) % 3 ? 0.05 : 0.2), { capB: 0xd8b8a0 });
  // 切れ込み：巻きの中ほどを、口から 1/6 巻きさかのぼる。奥は暗い
  for (let k = 0; k < 4; k++) {
    const q = [k, k + 1].flatMap((m) => [S.at(Math.min(1.05, m * 0.27), 2.95, -0.018), S.at(Math.min(1.05, m * 0.27), 4.05, -0.018)]);
    f.tri(q[0].p, q[1].p, q[2].p, 0x2c1712, q[0].n); f.tri(q[1].p, q[3].p, q[2].p, 0x2c1712, q[0].n);
  }
  // 赤い火炎：縫合線から斜めに流れ、帯の下でも続く
  const flames = [15, 14, 12, 10, 8];
  flames.forEach((n, w) => { for (let k = 0; k < n; k++) {
    const h = hash3(k, w, 5);
    const a = (w + (k + 0.3 + 0.3 * h) / n) * TAU;
    if (a < 0.25) continue;
    const s = (TAU / n) * 0.24;
    const mid = [[a - 0.02, 0.15, s * 0.8], [a + s * 0.8, 1.5, s * (0.9 + 0.5 * h)], [a + s * 1.9, 2.95, s * 0.35]];
    decal(f, S.at, mid, mix(red, rose, 0.25 * h), 0.009);
    if (w < 2 && a > 0.4) decal(f, S.at, [[a + s * 2.1, 4.05, s * 0.4], [a + s * 2.7, 4.9, s * (0.7 + 0.4 * h)], [a + s * 3.4, w ? 5 : 6.2, w ? 0 : s * 0.2]], mix(red, rose, 0.35 * h), 0.009);
  } });
  crawler(f, { tail: -0.47, head: 0.54, w: 0.34, h: 0.12, skin: 0xd8b8a0, sole: 0xe6dad0, streak: 0xb8866c, horn: 0.17 });
  return settle(done([f], [S.g]), 'x', 1.06);
}

export function suijigai(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const cream = mix(body, 0xefe0bc, 0.6);
  const brown = mix(fin, 0x4a2c1c, 0.5);
  const pink = mix(belly, 0xd8b4b0, 0.85);
  // 殻の本体：両端の細い、こぶのある紡錘形
  const outer = [[0.092, 0.2], [0.15, 0.225], [0.178, 0.29], [0.165, 0.38], [0.138, 0.47], [0.1, 0.56], [0.06, 0.65], [0.04, 0.7]];
  const inner = [[0.012, 0.66], [0.025, 0.48], [0.05, 0.32]];
  const S = nest({
    W: 1.5, outer, inner, pose: frame([-0.995, 0.08, 0], [0.02, -0.9, 0.42]), phis: whorls([[1, 14], [1, 10], [1, 8], [1.4, 8]]),
    mod: (a, i, [r, h]) => (i === 2 || i === 1 ? [r * (1 + 0.16 * Math.max(0, Math.cos(a * 5))), h] : [r, h]),
    lip: [[0.8, 0, 0.1]],
    skip: (a, i) => (i >= outer.length - 1 && a > 0.6) || (a > TAU + 0.3 && i > 3),
    hex: (a, v, zone) => (zone === 'lip' ? pink : mix(cream, brown, 0.1 + 0.1 * hash3(Math.floor(a * 3), Math.floor(v), 1) + (Math.floor(v) === 1 ? 0.12 : 0))),
  }, { x: -0.04, low: 0.075, z: -0.03 });
  // 6本の角：[根元 x, z, 先 x, z, 曲がり x, z, 太さ]。後ろ2・右2・前2。上から見て「水」の字のように開く
  const horns = [
    [-0.2, -0.05, -0.47, -0.27, -0.4, -0.06, 0.037], [-0.17, 0.12, -0.5, 0.26, -0.36, 0.26, 0.04],
    [-0.05, 0.17, -0.2, 0.47, -0.05, 0.36, 0.04], [0.11, 0.17, 0.28, 0.46, 0.12, 0.36, 0.04],
    [0.22, 0.1, 0.52, 0.2, 0.37, 0.22, 0.038], [0.22, -0.02, 0.48, -0.3, 0.42, -0.07, 0.036],
  ];
  horns.forEach(([x0, z0, x1, z1, xm, zm, r], k) => {
    const P = bend([[x0 * 0.7, 0.2, z0 * 0.45], [x0, 0.19, z0], [xm, 0.17, zm], [x1, 0.235, z1]], 7);
    pipe(t, P, [r * 1.4, r * 1.35, r * 1.1, r * 0.95, r * 0.8, r * 0.62, r * 0.4, 0], (q, i) => mix(cream, brown, (q + k) % 3 === 0 ? 0.6 : i === 3 ? 0.25 : 0.08), 6, { wide: V(0, 1, 0) });
  });
  // 広がった外唇：角の根元を結ぶ厚い板。上は褐色のしま、下は桃色
  const rim = [[-0.25, 0.15], [-0.2, 0.2], [-0.1, 0.205], [-0.02, 0.215], [0.06, 0.205], [0.15, 0.2], [0.21, 0.165], [0.28, 0.12]];
  const root = [[-0.24, 0.05], [-0.17, 0.06], [-0.1, 0.065], [-0.02, 0.065], [0.06, 0.06], [0.13, 0.05], [0.2, 0.035], [0.27, 0.02]];
  for (let k = 0; k < rim.length - 1; k++) {
    const p = ([x, z], y) => V(x, y, z);
    const h = k % 2 ? mix(cream, brown, 0.5) : cream;
    const m = (q) => [(rim[q][0] + root[q][0]) / 2, (rim[q][1] + root[q][1]) / 2];
    for (const [a, b, ya, yb] of [[root[k], m(k), 0.255, 0.225], [m(k), rim[k], 0.225, 0.19]]) {
      const [c1, d1] = a === root[k] ? [root[k + 1], m(k + 1)] : [m(k + 1), rim[k + 1]];
      f.tri(p(a, ya), p(b, yb), p(c1, ya), h, V(0, 1, 0.4)); f.tri(p(b, yb), p(d1, yb), p(c1, ya), h, V(0, 1, 0.4));
    }
    f.tri(p(rim[k], 0.19), p(rim[k], 0.15), p(rim[k + 1], 0.19), pink, V(0, 0, 1)); f.tri(p(rim[k], 0.15), p(rim[k + 1], 0.15), p(rim[k + 1], 0.19), pink, V(0, 0, 1));
    f.tri(p(rim[k], 0.15), p(root[k], 0.12), p(rim[k + 1], 0.15), pink, V(0, -1, 0)); f.tri(p(root[k], 0.12), p(root[k + 1], 0.12), p(rim[k + 1], 0.15), pink, V(0, -1, 0));
  }
  // 黒褐色のしま：巻きに沿って途切れながら波打つ
  for (let b = 0; b < 4; b++) for (let k = 0; k < 9; k++) {
    const h = hash3(k, b, 4);
    const a = 0.5 + k * 0.66 + (b % 2) * 0.3 + h * 0.15;
    const v = 1.4 + b * 1.35;
    decal(f, S.at, [[a - 0.12, v - 0.42, 0], [a, v - 0.1, 0.17 + 0.1 * h], [a + 0.05, v + 0.2, 0.15 + 0.08 * h], [a + 0.2, v + 0.55, 0]], mix(brown, cream, 0.12 + 0.25 * h), 0.011);
  }
  // 細い足と、柄の先の大きな目（ソデボラの仲間）
  pipe(f, bend([[0.02, 0.16, 0.05], [0.1, 0.09, 0.08], [0.17, 0.05, 0.08], [0.24, 0.018, 0.075]], 4), [[0.07, 0.05], [0.06, 0.045], [0.05, 0.036], [0.045, 0.024], [0.03, 0.012]], (q) => mix(0xb8a888, 0x6a5a44, q % 2 ? 0.5 : 0.2), 6, { wide: V(0, 0, 1) });
  pipe(f, bend([[-0.02, 0.12, 0.03], [-0.08, 0.05, 0.03], [-0.13, 0.012, 0.03]], 3), [[0.05, 0.04], [0.045, 0.03], [0.035, 0.018], [0.02, 0.01]], () => 0x8a785c, 6, { wide: V(0, 0, 1) });
  for (const s of [-1, 1]) { const e = V(0.39, 0.15, 0.06 + s * 0.045); pipe(f, bend([[0.2, 0.13, 0.06 + s * 0.015], [0.3, 0.125, 0.06 + s * 0.035], e], 3), [0.014, 0.012, 0.011, 0.013], (q) => (q % 2 ? 0x7a6a50 : 0xc8b894), 5); bead(f, e, 0.018, 0x2a2018); }
  return settle(done([t, f], [S.g]), 'x', 1);
}
