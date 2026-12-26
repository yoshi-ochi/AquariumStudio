import { cutPaint } from '../creaturePaint.js';
import { V, Faces, hash3, mix, noise, star, TAU, pipe, grid, blob, settle, done, clamp, lerp } from './kit82.js';

/**
 * 第82弾のヒトデ3種とクモヒトデ類2種。参照なし型（写真をなぞらない）。差しわたしが1、底が y=0。ヒトデの体は kit79.js の star（1枚の面）。
 *
 * | 種 | 項目 | 値 | 出典・確かさ（◎ 自分でページを開いた／△ 検索結果の要旨／推 推定） |
 * |---|---|---|---|
 * | コブヒトデ | 形 | 径 30cm まで。かたい五角の星形で、腕は先へ細まる | ◎ en.wikipedia「Protoreaster nodosus」 |
 * | | こぶ | 暗い円すい形。腕ごとに縦の1列。先がすり減って鈍いこともある | ◎ 同 |
 * | | 盤の頂の5つの大きいこぶ・こぶの数（腕に4つ）・厚み | — | 推 |
 * | イトマキヒトデ | 形 | 腕はふつう5本。腕の長さ÷盤の半径 約1.3、腕の長さ 約6cm | ◎ ja.wikipedia「イトマキヒトデ」 |
 * | | 色 | 背は青の地に赤のふぞろいな斑、腹は橙 | ◎ 同 |
 * | ニチリンヒトデ | 形 | 腕 8〜10本（モデルは 9）、先は細まる。径 約37cm。盤はややふくらむ | ◎ en.wikipedia「Solaster paxillatus」 |
 * | | 背 | 小さく鈍いとげの束（パクシラ）が、腕に沿う斜めの列に並ぶ。黄〜淡い橙〜れんが色 | ◎ 同 |
 * | | 腕の長さ÷盤の半径（2.6） | — | 推 |
 * | オキノテヅルモヅル | 腕 | 5対。二またに分かれるのをくり返し、しだいに細かくなる | ◎ en.wikipedia「Gorgonocephalus eucnemis」 |
 * | | 盤・色 | 盤は径 14cm まで。白〜淡褐色で、盤は濃いことが多い | ◎ 同 |
 * | | 姿 | 腕を網のように広げ、枝先はねじれて巻く | ◎ 同 |
 * | | 分かれる回数（モデルは腕の付け根から 5 回） | — | 推（実物はもっと多い） |
 * | ニホンクモヒトデ | 盤・腕 | 盤径 1.5〜2.5cm、腕長 6〜10cm | 種のデータ（出典は未確認） |
 * | | 腕の帯・短いとげ・盤の鱗の大きさ | — | 推 |
 */
const UP = V(0, 1, 0);
const smoothstep = (t) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
const five = (fn, n = 5) => Array.from({ length: n }, (_, i) => fn(i));
/** 面に立つ低い円すいのこぶ */
const cone = (f, { p, n }, r, h, hex, m = 5, lean = null, blunt = 0.18) => {
  const d = lean ? n.clone().add(lean).normalize() : n;
  pipe(f, [p.clone().addScaledVector(n, -r * 0.35), p.clone().addScaledVector(d, h * 0.45), p.clone().addScaledVector(d, h)], [r, r * 0.72, r * blunt], hex, m);
};

export function kobuhitode(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const tan = mix(body, 0xe8cfa8, 0.3);
  const rust = 0xb4694a;
  const black = mix(fin, 0x1c1210, 0.4);
  const S = star(f, {
    n: 5, arms: five((i) => ({ R: 0.5, bend: [0.05, -0.06, 0.04, -0.03, 0.06][i], lift: [0, 0.02, 0, 0.015, 0][i] })), inner: 3, ts: [0.14, 0.3, 0.47, 0.64, 0.8, 0.92, 1], top: 6, bot: 2,
    W: (s, k) => (s < 0.2 ? 0.2 : lerp(0.165, 0.036, k ** 0.86) * (k > 0.93 ? Math.sqrt(Math.max(0, 1 - ((k - 0.93) / 0.07) ** 2)) : 1)),
    T: (s, k) => (0.05 + 0.125 * Math.exp(-((s / 0.17) ** 2)) + 0.03 * (1 - k)) * (k > 0.93 ? Math.sqrt(Math.max(0, 1 - ((k - 0.93) / 0.07) ** 2)) : 1),
    C: () => 0.045, K: (k) => (k > 0.9 ? Math.sqrt(Math.max(0, 1 - ((k - 0.9) / 0.1) ** 2)) : 1),
    hex: ({ up, u, s, m, h }) => (up ? mix(mix(tan, belly, 0.5 * noise(m.x * 11 + 4, m.y * 8, m.z * 11 + 4)), rust, Math.abs(u) > 0.8 && s > 0.2 ? 0.5 : 0.1 * h + (s > 0.4 ? 0.2 : 0)) : mix(belly, tan, 0.4)),
  });
  // 頂を囲む5つの大きいこぶと、腕の背の1列。根元は赤褐色、先は黒
  for (let i = 0; i < 5; i++) {
    const tone = (k) => (k === 0 ? mix(black, rust, 0.35) : black);
    cone(t, S.at(i, 0.115, 0), 0.046, 0.12, tone, 6, null, 0.24);
    [[0.215, 0.036, 0.082], [0.3, 0.03, 0.064], [0.375, 0.024, 0.048], [0.437, 0.018, 0.034]].forEach(([s, r, h]) => cone(t, S.at(i, s, 0.04 * (hash3(i, s, 1) - 0.5)), r, h * (0.85 + 0.3 * hash3(i, s, 2)), tone, 6, null, 0.24));
    // ふちの小さいこぶと、間の粒
    for (let k = 0; k < 6; k++) for (const u of [-0.86, 0.86]) { const q = S.at(i, 0.21 + k * 0.047, u); pipe(t, [q.p, q.p.clone().addScaledVector(q.n, 0.014)], [0.012, 0.006], () => mix(rust, black, k % 2 ? 0.1 : 0.45), 4); }
    for (let k = 0; k < 9; k++) { const a = S.at(i, 0.07 + 0.3 * hash3(i, k, 7), (hash3(i, k, 8) - 0.5) * 1.3, 0.002); blob(t, a, 0.0085, mix(rust, tan, 0.25), 4, { turn: k }); }
  }
  blob(t, { p: V(0.012, 0.223, 0.02), n: UP }, 0.017, 0xf2e2c8, 6); // 水の出入りする穴の板
  return settle(done([f, t]), 'xz', 1);
}

export function itomakihitode(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const blue = mix(body, 0x1f5f74, 0.45);
  const teal = mix(body, 0x3a8a86, 0.6);
  const scarlet = mix(fin, 0xe04a22, 0.5);
  const orange = mix(belly, 0xe8a060, 0.4);
  const S = star(f, {
    n: 5, arms: five((i) => ({ R: 0.5, bend: [0.02, -0.03, 0.03, -0.02, 0.02][i], lift: [0.012, 0, 0.02, 0, 0.008][i] })), inner: 5, ts: [0.35, 0.65, 0.86, 1], top: 6, bot: 2,
    W: (s) => { const k = clamp((s - 0.305) / 0.195, 0, 1); return s < 0.305 ? 0.2215 + (0.305 - s) * 0.95 : 0.2215 * (1 - k ** 0.92) + (k > 0.6 ? 0.075 * Math.sqrt(Math.max(0, 1 - ((k - 0.6) / 0.4) ** 2)) * smoothstep((k - 0.6) / 0.3) * (1 - k) * 2 : 0); }, // 糸巻きのように、腕のあいだがゆるくへこむ五角形
    T: (s) => (0.035 + 0.085 * (1 - (s / 0.5) ** 1.6)) * (s > 0.44 ? Math.sqrt(Math.max(0, 1 - ((s - 0.44) / 0.06) ** 2)) : 1),
    C: () => 0.026, K: (k) => (k > 0.85 ? Math.sqrt(Math.max(0, 1 - ((k - 0.85) / 0.15) ** 2)) : 1),
    hex: ({ up, u, s, m }) => (up ? (Math.abs(u) > 0.92 && s > 0.31 ? mix(teal, orange, 0.35) : mix(blue, teal, clamp(noise(m.x * 10 + 7, 1, m.z * 10 + 7) * 1.5 - 0.25, 0, 1))) : orange),
  });
  const g = f.build(true);
  // 赤い斑：ふちのふぞろいな島。面を斑の境で切り分ける
  const paint = cutPaint(g, (q) => (q.y > 0.034 ? noise(q.x * 13 + 21, 4, q.z * 13 + 3) * 0.75 + noise(q.x * 29 + 5, 9, q.z * 29 + 8) * 0.25 - 0.565 : -1), scarlet, 0);
  // 背の細かい板：うろこのような粒
  for (let k = 0; k < 150; k++) { const a = S.at(k % 5, 0.05 + 0.4 * Math.sqrt(hash3(k, 1, 4)), (hash3(k, 2, 4) - 0.5) * 1.55, 0.0025); blob(t, a, 0.008, k % 3 ? mix(blue, 0x0e2430, 0.45) : mix(teal, 0xbfe0d8, 0.4), 3, { turn: k }); }
  for (let i = 0; i < 5; i++) for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const a = S.at(i, 0.31 + 0.02 * k, s * 0.97); if (a.p.y > 0) cone(t, a, 0.0085, 0.011, () => mix(orange, teal, k % 2 ? 0.5 : 0.15), 3); }
  blob(t, S.at(1, 0.07, -0.4, 0.004), 0.016, 0xf0dcc0, 6);
  return settle(done([t], [paint ?? g]), 'xz', 1);
}

export function nichirinhitode(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const N = 9;
  const brick = mix(body, 0xc4522c, 0.4);
  const gold = mix(belly, 0xf4c98a, 0.4);
  const deep = mix(fin, 0x84321c, 0.4);
  const R0 = 0.19;
  const S = star(f, {
    n: N, arms: five((i) => ({ R: 0.5 * (0.93 + 0.08 * hash3(i, 1, 1)), bend: (hash3(i, 2, 1) - 0.5) * 0.55, wave: (hash3(i, 3, 1) - 0.5) * 0.3, lift: i % 4 === 1 ? 0.03 : 0 }), N), inner: 3, ts: [0.15, 0.32, 0.5, 0.68, 0.84, 1], top: 4, bot: 2,
    W: (s, k) => (s < R0 ? 0.075 : lerp(0.0665, 0.021, k ** 0.9) * (k > 0.96 ? 0.35 : 1)),
    T: (s, k) => 0.022 + 0.085 * Math.exp(-((s / 0.19) ** 2)) + 0.024 * (1 - k), C: () => 0.02, K: (k) => (k > 0.95 ? 0 : 1),
    hex: ({ up, s, u, m }) => (up ? mix(mix(brick, deep, 0.35 * noise(m.x * 12, 2, m.z * 12)), gold, Math.abs(u) > 0.7 && s > R0 ? 0.35 : s < 0.1 ? 0.12 : 0) : mix(gold, 0xfff0d8, 0.3)),
  });
  // パクシラ：鈍いとげの束。腕に沿う斜めの列
  for (let i = 0; i < N; i++) for (let j = 0; j < 9; j++) for (const [q, u] of [[0, -0.62], [1, 0], [2, 0.62]]) {
    const s = 0.045 + 0.049 * j + 0.015 * q;
    if (s < 0.17 && (q !== 1 && s < 0.1)) continue;
    const a = S.at(i, s, u);
    const r = 0.0145 * (1 - 0.45 * (j / 9));
    pipe(t, [a.p, a.p.clone().addScaledVector(a.n, r * 1.6)], [r * 0.7, r], (k) => (k ? mix(gold, 0xffe8c0, 0.35) : mix(brick, gold, 0.3)), 3, { turn: j });
  }
  // ふちのとげ
  for (let i = 0; i < N; i++) for (let j = 0; j < 8; j++) for (const s of [-1, 1]) { const a = S.at(i, 0.215 + 0.033 * j, s * 0.99); const e = a.p.clone().addScaledVector(a.n, 0.018); const w = a.p.clone().sub(S.at(i, 0.22 + 0.033 * j, s * 0.99).p).normalize().multiplyScalar(0.007); t.tri(a.p.clone().add(w), a.p.clone().sub(w), e, mix(gold, brick, 0.3), UP); }
  blob(t, S.at(2, 0.075, 0.5, 0.012), 0.016, 0xfff0d8, 6);
  return settle(done([f, t]), 'xz', 1);
}

export function tezurumozuru(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const pale = mix(belly, 0xf6e8d6, 0.4);
  const tan = mix(body, 0xc89a78, 0.4);
  const dark = mix(fin, 0x8a5a40, 0.4);
  const Y = 0.055;
  // 盤：五角の低い円盤。腕の付け根へ向かう放射の稜が10本
  const R = (a) => 0.092 + 0.012 * Math.cos(a * 5);
  const rows = [[0.12, 0.03], [0.5, 0.034], [0.85, 0.026], [1, 0.004], [0.8, -0.028], [0.3, -0.034]].map(([k, y], j) => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU; const rib = j < 3 && i % 4 !== 2 && i % 2 === 1 ? 0.012 * k : 0; return V(Math.cos(a) * R(a) * k, Y + y + rib, Math.sin(a) * R(a) * k); }));
  grid(f, rows, (j, i) => (j < 3 ? mix(dark, tan, i % 4 === 0 || i % 4 === 1 ? 0.75 : 0.1) : mix(tan, pale, 0.4)), { capA: dark, capB: pale });
  // 腕：二またに分かれながら、かごのように外の上へ広がり、枝先は内へ巻く
  const grow = (p, d, len, r, lv, id, side) => {
    const nrm = UP.clone().addScaledVector(d, -d.y).normalize();
    const turn = d.clone().cross(nrm); // 横の向き
    const tip = lv === 5;
    const curl = tip ? 0.9 : 0.12;
    const q = p.clone().addScaledVector(d, len * 0.55).addScaledVector(turn, side * len * 0.05);
    const e = q.clone().addScaledVector(d.clone().addScaledVector(nrm, curl * (hash3(id, 1, lv) - 0.25)).addScaledVector(turn, tip ? side * 0.7 : 0).normalize(), len * (tip ? 0.6 : 0.45));
    for (const v of [q, e]) v.y = Math.max(0.012, v.y);
    const tone = (k) => mix(mix(tan, pale, 0.18 * lv), dark, (k + lv + id) % 2 ? 0.28 : 0);
    if (tip) { // 巻いた枝先：薄い帯
      const c1 = e.clone().addScaledVector(turn, side * len * 0.3).addScaledVector(d, -len * 0.12).addScaledVector(nrm, len * 0.12);
      const w = nrm.clone().add(turn).normalize().multiplyScalar(r * 1.9);
      const P = [p, q, e, c1];
      for (let k = 0; k < 3; k++) { const [a, b] = [w.clone().multiplyScalar(1 - k * 0.3), w.clone().multiplyScalar(0.7 - k * 0.3)]; t.tri(P[k].clone().add(a), P[k].clone().sub(a), P[k + 1].clone().add(b), tone(k)); if (k < 2) t.tri(P[k].clone().sub(a), P[k + 1].clone().sub(b), P[k + 1].clone().add(b), tone(k)); }
      return;
    }
    pipe(t, lv > 2 ? [p, e] : [p, q, e], lv > 2 ? [r, r * 0.74] : [r, r * 0.88, r * 0.76], tone, lv < 2 ? 5 : 3, { cap: false });
    const open = [0.62, 0.46, 0.4, 0.42, 0.5][lv];
    for (const s of [-1, 1]) {
      const rise = [0.2, 0.34, 0.26, 0.16, 0.05][lv];
      const nd = d.clone().multiplyScalar(Math.cos(open)).addScaledVector(turn, s * Math.sin(open) * (0.85 + 0.35 * hash3(id, s, lv))).addScaledVector(UP, rise + 0.32 * (hash3(id, s + 4, lv) - 0.5)).normalize();
      grow(e.clone().addScaledVector(d, -r * 0.4), nd, len * (0.8 + 0.14 * hash3(id, s + 9, lv)), r * 0.72, lv + 1, id * 2 + (s > 0 ? 1 : 0), s);
    }
  };
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; const d = V(Math.cos(a), -0.05, Math.sin(a)).normalize(); grow(V(Math.cos(a) * 0.085, Y - 0.004, Math.sin(a) * 0.085), d, 0.105, 0.027, 0, i + 1, i % 2 ? 1 : -1); }
  return settle(done([f, t]), 'xz', 1);
}

export function nihonkumohitode(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const olive = mix(body, 0x8a7c62, 0.3);
  const dark = mix(fin, 0x38302a, 0.5);
  const pale = mix(belly, 0xd8ccb4, 0.4);
  const R = (a) => 0.082 + 0.006 * Math.cos((a - TAU / 10) * 5);
  const rows = [[0.25, 0.062], [0.62, 0.06], [0.9, 0.05], [1, 0.034], [0.86, 0.014], [0.3, 0.01]].map(([k, y], j) => Array.from({ length: 20 }, (_, i) => { const a = ((i + (j % 2) * 0.5) / 20) * TAU; return V(Math.cos(a) * R(a) * k, y, Math.sin(a) * R(a) * k); }));
  grid(f, rows, (j, i, g) => (j > 3 ? pale : mix(mix(olive, dark, 0.75 * noise(g.x * 34 + 5, 2, g.z * 34 + 5)), pale, hash3(i, j, 2) > 0.78 ? 0.4 : 0.05)), { capA: mix(olive, pale, 0.25), capB: pale });
  // 腕の付け根の、対になった板
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = (i / 5) * TAU + s * 0.17; blob(t, { p: V(Math.cos(a) * 0.06, 0.063, Math.sin(a) * 0.06), n: UP }, 0.013, mix(dark, olive, 0.25), 5, { k: 1.5, long: V(Math.cos(a), 0, Math.sin(a)) }); }
  // 腕：細長く、くねる。節ごとの輪と、短く寝たとげ
  const shape = [[0.9, -0.5], [-0.75, 0.8], [0.55, 0.75], [-0.95, 0.45], [0.7, -0.95]];
  for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * TAU;
    const M = 19;
    const P = [V(Math.cos(a0) * 0.062, 0.03, Math.sin(a0) * 0.062)];
    const L = 0.46 * (0.94 + 0.12 * hash3(i, 1, 1));
    for (let k = 1; k <= M; k++) { const u = (k - 0.5) / M; const a = a0 + shape[i][0] * Math.sin(u * 3.6) * u * 1.25 + shape[i][1] * u * u * 0.9; const q = P[k - 1]; P.push(V(q.x + (Math.cos(a) * L) / M, 0.026 * (1 - u) + 0.006 + (i === 1 || i === 4 ? 0.02 * Math.sin(u * 3.14) ** 2 : 0), q.z + (Math.sin(a) * L) / M)); }
    const r = (k) => 0.0195 * (1 - (k / M) ** 1.35) + 0.0012;
    pipe(t, P, P.map((_, k) => [r(k) * 1.12, r(k) * 0.8]), (k, e) => { const band = k % 4 < 2; const top = P[k]; return top && e < 6 ? mix(band ? olive : dark, pale, band ? 0.22 : 0.05) : olive; }, 5, { wide: V(-Math.sin(a0), 0, Math.cos(a0)), cap: false });
    for (let k = 1; k < M - 1; k++) for (const s of [-1, 1]) {
      const d = P[k + 1].clone().sub(P[k]).normalize();
      const side = V(-d.z, 0, d.x).multiplyScalar(s);
      const p = P[k].clone().addScaledVector(side, r(k) * 0.9);
      const e = p.clone().addScaledVector(side, 0.016 - 0.008 * (k / M)).addScaledVector(d, 0.013).add(V(0, 0.003, 0));
      const w = d.clone().multiplyScalar(0.0062);
      t.tri(p.clone().add(w), p.clone().sub(w), e, k % 2 ? pale : mix(olive, pale, 0.4), UP);
      if (k % 2) { const p2 = p.clone().add(V(0, 0.006, 0)); t.tri(p2.clone().add(w), p2.clone().sub(w), e.clone().add(V(0, 0.011, 0)).addScaledVector(side, -0.003), mix(olive, pale, 0.25), UP); }
    }
  }
  return settle(done([f, t]), 'xz', 1);
}
