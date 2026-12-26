import { mix, smooth, TAU, V, Faces, hash3, bellOf, skinBell, stripe, thread, hang, polar, bell, flaps, bump, curtain, limb, net, gonads, column, done, WHITE } from './kit91.js';

/**
 * キタミズクラゲと、深海のカムリクラゲ2種（参照なし型）。傘の直径を1、+Y が上。
 *
 * | 種 | 形 | 色 |
 * |---|---|---|
 * | キタミズクラゲ | △水管が多く、よくつながって網になる（*Aurelia* の分類の論文の要約）、口腕4は枝分かれしない、縁は16の広い葉。◎傘径〜30cm（加茂水族館）。推 傘の高さ・触手160本 | ◎育つと傘の縁が茶色（加茂水族館） |
 * | ムラサキカムリクラゲ | △平たい円盤、中央はレンズ形で縁に21の刻み、環状の溝は中心よりわずかに縁寄り、縁弁44、触手22（20〜36）（Naturalis）。◎1本だけ大きい触手（Wikipedia）。推 その長さ（直径の1.7倍） | ◎深い赤 |
 * | クロカムリクラゲ | △高さが幅より大きく頂はとがるか丸い、環状の溝は頂と縁の中ほど、縁弁16、太く先細りの触手12（感覚器4のあいだに3本ずつ）、感覚器は深い切れ込みの奥（Naturalis）。◎触手はまっすぐのばして体の軸と45〜90°（Wikipedia）。推 上への反り | ◎赤。推 透ける傘と暗赤の胃 |
 */
export function kitamizukurage(c) {
  const { body, belly, fin: brown } = c.colors;
  // 縁は16の浅い葉
  const base = bellOf([[0, 0, 0.2], [0.18, 0.13, 0.194], [0.36, 0.255, 0.172], [0.54, 0.365, 0.128], [0.72, 0.446, 0.07], [0.87, 0.49, 0.012], [1, 0.5, -0.036]]);
  const B = (a, s, l = 0) => base(a, s * (1 - 0.034 * smooth(0.8, 1, s) * (0.5 + 0.5 * Math.cos(a * 16)) ** 3), l);
  const In = bellOf([[0, 0, 0.115], [0.35, 0.25, 0.1], [0.7, 0.42, 0.045], [1, 0.482, -0.03]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, { n: 64, ss: [0.16, 0.4, 0.62, 0.8, 0.915, 1], inSs: [0.3, 0.6, 0.85, 1], hex: (a, s, i, j) => (s > 0.91 ? mix(mix(brown, 0x5a3420, 0.5), body, 0.1 * hash3(i, j, 1)) : mix(mix(body, WHITE, 0.4 * hash3(i, j, 1)), brown, 0.12 * smooth(0.7, 0.9, s))), inHex: (a, s, i, j) => mix(belly, body, hash3(i, j, 5)) });
  // 縁の褐色の帯（はっきり見えるよう不透明に）。幅は少しずつ変わる
  for (let i = 0; i < 64; i++) {
    const at = (k, s) => B((k / 64) * TAU, s - (s < 1 ? 0.02 * hash3(k % 64, 2, 2) : 0), 0.002);
    const [a, b, p, d] = [at(i, 0.92), at(i + 1, 0.92), at(i, 1), at(i + 1, 1)];
    const o = V(a.x, 0.2, a.z);
    const h = mix(mix(brown, 0x5a3420, 0.4), body, 0.05 + 0.16 * hash3(i, 1, 1));
    f.tri(a, b, p, h, o);
    f.tri(b, d, p, h, o);
  }
  // 網の水管：胃から出た管が、枝分かれとつながりをくり返して縁へ
  net(f, In, { levels: [[0.27, 16], [0.38, 24], [0.49, 34], [0.6, 44], [0.71, 54], [0.82, 64], [0.94, 72]], w: 0.0027, lift: 0.003, jit: 0.75, seed: 6, hex: (s, i, j) => mix(mix(WHITE, brown, 0.12 + 0.34 * s), WHITE, 0.2 * hash3(i, j, 2)) });
  // 胃と、中心側が開いた馬蹄形の生殖腺4つ
  gonads(f, { R: 0.13, r: 0.066, y: 0.118, w: 0.034, open: 1.9, n: 16, amp: 0.008, tilt: 0.1, hex: (i, k) => mix(mix(brown, 0xd8a890, 0.62), belly, 0.35 * hash3(i, k, 4)) });
  for (let k = 0; k < 4; k++) { const a0 = (k / 4) * TAU + TAU / 8; const o = polar(a0, 0.13, 0.128); for (let i = 0; i < 8; i++) { const p = (m) => o.clone().add(polar((m / 8) * TAU, 0.046, -0.004)); glass.tri(o, p(i), p(i + 1), mix(belly, 0xd8a890, 0.25), V(0, 1, 0)); } }
  column(f, [[0.075, 0.09], [0.055, 0.02], [0.05, -0.02]], { n: 8, rib: 0.3, hex: (i, j) => mix(belly, brown, 0.1 + 0.16 * hash3(i, j, 1)) });
  // 口腕4本：枝分かれしない細めの幕。外へ開いて垂れる
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU;
    const P = (t) => polar(a + 0.3 * t * t, 0.04 + 0.19 * Math.sin(t * 1.75) + 0.018 * Math.sin(t * 7 + k * 2), 0.03 - 0.44 * t ** 1.15).add(V(-0.1 * t * t, 0, 0.03 * Math.sin(t * 5 + k)));
    const w = (t) => 0.074 * (0.6 + 0.4 * smooth(0, 0.2, t)) * (1 - 0.72 * smooth(0.45, 1, t));
    for (const e of [-0.75, 0.75]) curtain(f, P, { n: 16, dir: () => a + Math.PI + e, w, wave: 0.5, folds: 4.6, ph: k * 2 + e, hex: (t, m, i) => mix(m ? mix(belly, WHITE, 0.4) : mix(body, brown, 0.22), belly, 0.4 * hash3(i, k, m)) });
  }
  // 縁の短い触手
  for (let i = 0; i < 160; i++) {
    const a = ((i + 0.5) / 160) * TAU;
    const o = B(a, 0.985, -0.004);
    const P = hang(o, 0.075 + 0.07 * hash3(i, 1, 1), { lean: polar(a, 0.12, 0).add(V(-0.16, 0, 0)), sway: 0.007, freq: 5, ph: i, pull: 0.05 });
    thread(f, P, { n: 2, w: (t) => 0.0032 * (1 - 0.6 * t), ph: a + 1.57, twist: 1.2, hex: () => mix(brown, belly, 0.35 + 0.4 * hash3(i, 2, 2)) });
  }
  return done(glass, f, 0.46);
}

export function atolla(c) {
  const { body, belly, fin: dark } = c.colors;
  const N = 22;
  const glass = new Faces();
  const f = new Faces();
  const glow = new Faces();
  // 中央のレンズ：縁に放射の刻み。深い環状の溝の外に、触手と感覚器の土台の列
  const disc = bellOf([[0, 0, 0.17], [0.16, 0.09, 0.165], [0.36, 0.18, 0.142], [0.5, 0.232, 0.104], [0.58, 0.258, 0.058], [0.64, 0.274, 0.028], [0.7, 0.292, 0.044], [0.82, 0.342, 0.05], [0.93, 0.386, 0.022], [1, 0.402, -0.012]]);
  const B = (a, s, l = 0) => { const g = Math.cos(a * N); return disc(a, s, l + 0.009 * g * smooth(0.36, 0.5, s) * (1 - smooth(0.54, 0.62, s)) + 0.012 * g * smooth(0.68, 0.78, s) * (1 - smooth(0.9, 1, s))); };
  const under = bellOf([[0, 0, 0.05], [0.5, 0.21, 0.03], [1, 0.39, -0.016]]);
  skinBell(f, under, { n: 22, ss: [0.45, 0.75, 1], down: true, hex: (a, s, i, j) => mix(dark, 0x30060c, 0.2 + 0.5 * hash3(i, j, 5)) });
  // 面の列をずらすと刻みがつぶれるので、44列をまっすぐ並べる
  const ss = [0.16, 0.34, 0.48, 0.575, 0.64, 0.7, 0.8, 0.91, 1];
  const M = N * 2;
  const tone = (s, i, j) => (s > 0.55 && s < 0.68 ? mix(dark, 0x2a0408, 0.45) : s < 0.55 ? mix(mix(dark, body, 0.35 + 0.4 * s), belly, 0.16 * hash3(i, j, 1) + (i % 2 ? 0.1 : 0)) : mix(body, belly, 0.06 + 0.3 * hash3(i, j, 1)));
  for (let i = 0; i < M; i++) {
    const [u, v] = [(i / M) * TAU, ((i + 1) / M) * TAU];
    f.tri(B(0, 0), B(v, ss[0]), B(u, ss[0]), tone(0.1, i, 0));
    for (let j = 0; j < ss.length - 1; j++) {
      const s = (ss[j] + ss[j + 1]) / 2;
      const [a, b, p, d] = [B(u, ss[j]), B(v, ss[j]), B(u, ss[j + 1]), B(v, ss[j + 1])];
      if (i % 2) { f.tri(a, b, p, tone(s, i, j)); f.tri(b, d, p, tone(s, i, j + 9)); } else { f.tri(a, b, d, tone(s, i, j)); f.tri(a, d, p, tone(s, i, j + 9)); }
    }
  }
  // 縁弁44：透ける赤い葉。外へ開いて少し下がる
  for (const [T, sink, k0] of [[glass, 0, 0]]) for (let i = 0; i < M; i++) {
    const am = ((i + 0.5) / M) * TAU;
    const rows = [[0.396, -0.01, 0.46], [0.45, -0.034, 0.47], [0.485, -0.066, 0.36], [0.5, -0.096, 0.12]];
    const pt = (k, e) => polar(am + (e * rows[k][2] / M) * TAU, rows[k][0], rows[k][1] - sink);
    for (let k = k0; k < 3; k++) { const [a, b, p, d] = [pt(k, -1), pt(k, 1), pt(k + 1, -1), pt(k + 1, 1)]; const h = mix(body, belly, 0.3 + 0.22 * k + 0.2 * hash3(i, k, 7)); const o = polar(am, 0.6, 0.8); T.tri(a, b, p, h, o); T.tri(b, d, p, h, o); }
  }
  // 触手22：縁弁のあいだの土台から外へ張り出し、弧をえがいて垂れる。1本だけとても長い
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.0) / N) * TAU;
    const big = i === 9;
    const L = big ? 1.75 : 0.62 + 0.24 * hash3(i, 2, 2);
    const reach = big ? 0.2 : 0.2 + 0.09 * hash3(i, 1, 1);
    const g = 0.12 * (hash3(i, 3, 3) - 0.5);
    const P = (t) => polar(a + g * t, 0.355 + reach * Math.sin(Math.min(1, t * (big ? 3.4 : 1.5)) * Math.PI * 0.5) + 0.03 * Math.sin(t * 7 + i) * t, 0.052 + 0.05 * Math.sin(Math.min(1, t * 3) * Math.PI) - L * smooth(0, 1, t) * t ** 0.25).add(V(-0.16 * L * t * t, 0, big ? 0.05 * Math.sin(t * 9) : 0.03 * Math.sin(t * 5 + i)));
    limb(f, P, { n: big ? 22 : 9, sides: 3, ref: polar(a + TAU / 4, 1, 0), w: (t) => (t > 0.99 ? 0 : (big ? 0.0165 : 0.0115) * (1 - 0.74 * t)), hex: (t, m, j) => mix(mix(body, dark, 0.35), belly, 0.12 + 0.35 * t + 0.2 * hash3(i, j, m)) });
    // 発光：触手の付け根の土台に、青い小さな点
    const q = [0, 1, 2].map((m) => B(a + Math.cos((m / 3) * TAU) * 0.03, 0.8 + Math.sin((m / 3) * TAU) * 0.03, 0.006));
    glow.tri(q[0], q[1], q[2], 0x10304c, V(0, 1, 0));
  }
  // 口柄：短い暗赤の筒と、4つに分かれた唇
  column(f, [[0.14, 0.02], [0.11, -0.06], [0.085, -0.12]], { n: 12, rib: 0.22, hex: (i, j) => mix(dark, body, 0.2 + 0.4 * hash3(i, j, 1)) });
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU; const P = (t) => polar(a, 0.05 + 0.07 * t, -0.08 - 0.11 * t); for (const e of [-0.9, 0.9]) curtain(f, P, { n: 5, dir: () => a + e, w: (t) => 0.055 * (1 - 0.5 * t), wave: 0.4, folds: 1.7, ph: k + e, hex: (t, m, i) => mix(body, belly, 0.5 * hash3(i, k, m)) }); }
  return done(glass, f, 0.72, glow);
}

export function kurokamuri(c) {
  const { body, belly, fin: dark } = c.colors;
  const glass = new Faces();
  const f = new Faces();
  // 高い円すい形の傘。頂と縁の中ほどに環状の溝、その下は16の土台がふくらむ
  const base = bellOf([[0, 0, 1.16], [0.06, 0.055, 1.12], [0.16, 0.15, 0.98], [0.28, 0.255, 0.8], [0.4, 0.35, 0.62], [0.49, 0.408, 0.5], [0.54, 0.41, 0.455], [0.6, 0.45, 0.41], [0.72, 0.492, 0.28], [0.86, 0.5, 0.12], [1, 0.47, 0]]);
  const B = (a, s, l = 0) => base(a, s, l + 0.014 * Math.cos(a * 16) * smooth(0.56, 0.68, s));
  // 中の胃：暗い赤。頂へ細くとがり、下は口へ開く
  const gut = bellOf([[0, 0, 1.02], [0.12, 0.05, 0.94], [0.32, 0.15, 0.72], [0.52, 0.262, 0.48], [0.66, 0.31, 0.32], [0.84, 0.33, 0.14], [1, 0.3, 0.02]]);
  skinBell(f, gut, { n: 18, ss: [0.12, 0.3, 0.46, 0.6, 0.74, 0.88, 1], hex: (a, s, i, j) => mix(mix(dark, body, 0.35 + 0.4 * hash3(i, j, 1)), 0x20040a, 0.56 + 0.16 * smooth(0.65, 1, s)) });
  skinBell(f, bellOf([[0, 0, 0.4], [0.5, 0.17, 0.26], [1, 0.3, 0.02]]), { n: 12, ss: [0.5, 1], down: true, hex: (a, s, i, j) => mix(0x2a080e, body, 0.4 * hash3(i, j, 2)) });
  // 胃の壁の生殖腺：8本の淡い縦のうね
  for (let k = 0; k < 8; k++) stripe(f, gut, { ss: [0.5, 0.62, 0.74, 0.88], ang: () => ((k + 0.5) / 8) * TAU, half: (s) => 0.026 * Math.sin(Math.PI * (s - 0.46) / 0.46), lift: 0.008, hex: (s, i) => mix(mix(dark, belly, 0.3), body, 0.4 * hash3(k, i, 3)) });
  const ice = mix(belly, 0xc8b8d0, 0.6);
  bell(glass, B, bellOf([[0, 0, 1.06], [0.4, 0.31, 0.6], [0.7, 0.45, 0.28], [1, 0.45, 0.01]]), { n: 32, ss: [0.06, 0.16, 0.28, 0.4, 0.49, 0.545, 0.62, 0.74, 0.88, 1], inSs: [0.3, 0.6, 1], hex: (a, s, i, j) => mix(mix(ice, WHITE, 0.4 * hash3(i, j, 1)), belly, s > 0.48 && s < 0.56 ? 0.75 : 0.1 + 0.4 * smooth(0.6, 1, s)), inHex: (a, s, i, j) => mix(ice, belly, 0.4 * hash3(i, j, 5)) });
  // 縁弁16：細長く丸い。内側は暗赤
  flaps(glass, B, { n: 16, drop: 0.17, rows: [[0, 0.49], [0.45, 0.47], [0.8, 0.34], [1, 0.12]], flare: 0.05, hex: (i, k) => mix(ice, belly, 0.3 + 0.15 * k) });
  flaps(f, (a, s) => { const p = B(a, s); return V(p.x * 0.965, p.y - 0.01, p.z * 0.965); }, { n: 16, drop: 0.12, rows: [[0, 0.42], [0.5, 0.36], [1, 0.16]], flare: 0.05, hex: (i, k) => mix(mix(body, 0x20040a, 0.25), dark, 0.4 * hash3(i, k, 1)) });
  // 触手12：感覚器のある4か所を空け、3本ずつ。外へ張り出してから上へ反る太い棒
  for (let q = 0; q < 4; q++) for (let j = 0; j < 3; j++) {
    const i = q * 3 + j;
    const a = ((q * 4 + 1 + j) / 16) * TAU;
    const h = hash3(i, 1, 1);
    const L = 0.86 + 0.24 * hash3(i, 2, 2);
    // 外向きの角度を、少し下 → 真横 → 上へ変えながら進める
    const N = 24;
    const pts = [[0, 0]];
    for (let k = 1; k <= N; k++) { const t = k / N; const e = -0.3 + (1.8 + 0.25 * h) * smooth(0, 0.42, t) - 0.45 * smooth(0.6, 1, t) * hash3(i, 3, 3); const p = pts[k - 1]; pts.push([p[0] + (Math.cos(e) * L) / N, p[1] + (Math.sin(e) * L) / N]); }
    const at = (t, m) => { const x = Math.min(N - 1e-6, Math.max(0, t) * N); const k = Math.floor(x); return pts[k][m] + (pts[k + 1][m] - pts[k][m]) * (x - k); };
    const P = (t) => polar(a + 0.14 * (hash3(i, 4, 4) - 0.5) * t, 0.455 + at(t, 0), 0.03 + at(t, 1)).add(V(-0.1 * t * t, 0, 0.02 * Math.sin(t * 6 + i)));
    limb(f, P, { n: 13, sides: 5, ref: polar(a + TAU / 4, 1, 0), w: (t) => (t > 0.99 ? 0 : 0.03 * (1 - 0.8 * t ** 0.9)), hex: (t, m, k) => mix(mix(body, 0x8a2a34, 0.45), belly, 0.08 + 0.3 * t + 0.25 * hash3(i, k, m)) });
  }
  // 感覚器4
  for (let q = 0; q < 4; q++) bump(f, B, ((q * 4) / 16) * TAU, 0.985, { r: 0.016, h: 0.022, k: 5, hex: mix(belly, 0xf0c080, 0.4) });
  return done(glass, f, 0.2);
}
