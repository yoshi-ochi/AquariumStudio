import { POSE_MODE } from '../creaturePose.js';
import { legTag } from '../creatureArthro.js';
import { V, Faces, hash3, mix, noise, TAU, D, frame, whorls, nest, grid, pipe, bend, slab, feather, settle, done, clamp, lerp } from './kit82.js';

/**
 * 第82弾のソメンヤドカリ・ウミサボテン・ケヤリムシ。参照なし型（写真をなぞらない）。底が y=0。
 *
 * | 種 | 項目 | 値 | 出典・確かさ（◎ 自分でページを開いた／△ 検索結果の要旨／推 推定） |
 * |---|---|---|---|
 * | ソメンヤドカリ | 大きさ・色 | 約10cm まで。甲は褐色とクリーム色のまだら | ◎ en.wikipedia「Dardanus pedunculatus」 |
 * | | 眼柄 | 短く太い。白に赤い帯 | ◎ 同・surg.org.au（Solitary Islands の図鑑） |
 * | | はさみ | 左が大きい。桃色で短いとげ。外の面の下半分はなめらか（△） | ◎ 同・surg.org.au |
 * | | 殻 | イソギンチャク（ベニヒモイソギンチャクの仲間 Calliactis polypus など）を載せる | ◎ surg.org.au |
 * | | 目の緑・脚のしまの数・イソギンチャクの数（4）と大きさ・殻の形 | — | 推 |
 * | ウミサボテン | 形 | こん棒形で、下の柄が細い。通常 約15cm、最大50cm | ◎ ja.wikipedia「ウミサボテン」 |
 * | | ポリプ | 羽状の触手が8本。4cm まで伸び、全面に不規則に散る | ◎ 同 |
 * | | 色 | 灰白〜淡い肉色（種のデータの橙みを混ぜた） | ◎ 同 |
 * | | ポリプの数（54）・大きさ | — | 推（実物はもっと多い） |
 * | ケヤリムシ | 管 | 泥や砂を固めた、やわらかい管 | ◎ ja.wikipedia「ケヤリムシ」 |
 * | | 鰓冠 | 羽枝のある鰓糸が輪に並ぶ。径 5〜8cm、管長 10〜15cm | 種のデータ（出典は未確認） |
 * | | 鰓糸の数（34・2重）・色の帯 | 近い種 S. spectabilis は片側 69〜90本、暗い帯が1本以上（モデルは枚数のため少ない） | △・推 |
 */
const UP = V(0, 1, 0);

/** イソギンチャク：円柱と、開いた触手の輪。根元 p から n の向きへ高さ h */
function anemone(f, p, n, h, r, { col, stripe, tent, disc }, id) {
  const top = p.clone().addScaledVector(n, h);
  pipe(f, [p.clone().addScaledVector(n, -0.02), p.clone().addScaledVector(n, h * 0.25), p.clone().addScaledVector(n, h * 0.7), top], [r * 1.25, r * 0.95, r * 0.9, r * 1.12], (k, i) => (k > 2 ? disc : i % 3 === 0 ? stripe : mix(col, stripe, 0.2 * hash3(i, k, id))), 9);
  const a = V(0.3, 0.2, 1).addScaledVector(n, -V(0.3, 0.2, 1).dot(n)).normalize();
  const b = n.clone().cross(a);
  for (let i = 0; i < 17; i++) {
    const w = i * 2.39996;
    const q = r * (0.6 + 0.45 * (i / 17));
    const o = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w));
    const s = top.clone().addScaledVector(o, q).addScaledVector(n, -0.004);
    const l = r * (1.05 + 0.4 * hash3(i, id, 1));
    const m = s.clone().addScaledVector(n, l * (0.62 - 0.3 * (i / 17))).addScaledVector(o, l * 0.42);
    pipe(f, [s, m, m.clone().addScaledVector(o, l * 0.42).addScaledVector(n, l * (0.12 - 0.3 * (i / 17)))], [r * 0.19, r * 0.14, 0], (k) => (k ? tent : mix(tent, stripe, 0.3)), 3, { turn: i });
  }
}

export function somenyadokari(c) {
  const { body, belly } = c.colors;
  const [f, t, an] = [new Faces(), new Faces(), new Faces()];
  const rust = mix(body, 0xa8442c, 0.45);
  const cream = mix(belly, 0xf6e6d0, 0.4);
  const deep = 0x6e2c20;
  const pink = mix(body, 0xe08a80, 0.6);
  // 貝殻：丸い巻貝。頂は後ろ・右・上、口は前の下
  const outer = [[0.2, 0.3], [0.3, 0.32], [0.39, 0.4], [0.44, 0.52], [0.43, 0.66], [0.36, 0.79], [0.22, 0.88], [0.1, 0.9]].map((q) => q.map((v) => v * 0.74));
  const S = nest({
    W: 2, outer, inner: [[0.03, 0.61], [0.074, 0.46], [0.104, 0.33]], pose: frame([-0.62, 0.42, 0.62], [-0.05, -0.85, 0.5]), phis: whorls([[1, 13], [1, 10], [1.3, 8]]),
    mod: (a, i, [r, h]) => [r, h], lip: [[1.02, 0.012, 0], [0.88, 0, 0]], skip: (a, i) => i >= outer.length - 1 && a > 0.7,
    hex: (a, v, zone, j) => (zone === 'lip' ? (j === 99 ? 0x3a2a24 : 0xe8dcc8) : mix(mix(0xa08a70, 0x6a5644, Math.floor(v) % 3 === 1 ? 0.7 : 0.15), 0xb8786a, 0.6 * noise(Math.cos(a) * 3 + a, v, Math.sin(a) * 3))),
  }, { x: -0.15, low: 0.035, z: -0.03 });
  const deco = { col: 0xd8b48c, stripe: 0x9c5a38, tent: 0xf6ecd8, disc: 0xe8d0a8 };
  S.g.computeBoundingBox();
  const { min, max } = S.g.boundingBox;
  const [mx, my, mz] = ['x', 'y', 'z'].map((k) => (min[k] + max[k]) / 2);
  const R = [(max.x - min.x) / 2, (max.y - min.y) / 2, (max.z - min.z) / 2];
  [[-0.35, 0.86, -0.3, 0.19, 0.075], [0.42, 0.88, 0.22, 0.15, 0.062], [-0.82, 0.38, -0.5, 0.14, 0.06], [-0.3, 0.62, 0.74, 0.13, 0.058]].forEach(([x, y, z, h, r], i) => { const n = V(x, y, z).normalize(); anemone(an, V(mx + n.x * R[0] * 0.8, my + n.y * R[1] * 0.8, mz + n.z * R[2] * 0.8), n, h * 0.95, r, deco, i + 1); });
  // 前甲：褐色とクリームのまだら。後ろは殻の口へ続く
  const Y = 0.2;
  const rows = [[-0.17, Y + 0.02, 0.04, 0.04, 0.04], [-0.1, Y + 0.012, 0.075, 0.075, 0.08], [-0.02, Y, 0.09, 0.085, 0.1], [0.06, Y, 0.09, 0.08, 0.1], [0.14, Y, 0.082, 0.07, 0.095], [0.22, Y + 0.004, 0.068, 0.055, 0.082], [0.27, Y + 0.008, 0.045, 0.04, 0.06], [0.29, Y + 0.01, 0.018, 0.02, 0.03]];
  slab(f, rows, [0, 36, 72, 108, 180], ({ g, deg }) => (g.x < -0.01 ? mix(deep, rust, 0.3) : deg > 110 ? mix(cream, 0xe8d8d0, 0.6) : mix(rust, cream, noise(g.x * 26 + 3, g.y * 26, g.z * 26 + 9) > 0.52 ? 0.75 : 0.08)));
  for (const s of [-1, 1]) {
    // 眼：白い柄に赤い帯、先は緑の目
    const [a, b] = [V(0.255, Y + 0.035, s * 0.032), V(0.345, Y + 0.108, s * 0.056)];
    pipe(t, [0, 0.3, 0.52, 0.74, 1].map((k) => a.clone().lerp(b, k)), [0.0225, 0.0215, 0.021, 0.0205, 0.021], (k) => (k === 2 || k === 0 ? 0xc02c24 : 0xf8f2ea), 6);
    const d = b.clone().sub(a).normalize();
    pipe(t, [b.clone().addScaledVector(d, -0.004), b.clone().addScaledVector(d, 0.014), b.clone().addScaledVector(d, 0.031), b.clone().addScaledVector(d, 0.039)], [0.0215, 0.0265, 0.021, 0.007], (k, i) => (k === 1 && i % 3 === 0 ? 0x1c3c30 : k === 0 ? 0x2c5c44 : 0x3f8a62), 7);
    // 触角：長い鞭と、短い1対
    pipe(t, bend([[0.26, Y + 0.005, s * 0.055], [0.36, Y + 0.05, s * 0.095], [0.46, Y + 0.17, s * 0.17], [0.46, Y + 0.29, s * 0.27]], 7), [0.013, 0.011, 0.0065, 0.0055, 0.0045, 0.0035, 0.0025, 0], (k) => (k < 2 ? rust : 0xe08050), 4);
    pipe(t, [V(0.275, Y + 0.015, s * 0.018), V(0.36, Y + 0.05, s * 0.022), V(0.405, Y + 0.02, s * 0.024)], [0.007, 0.0055, 0.002], () => 0x5a8a6a, 3);
    pipe(t, [V(0.18, Y - 0.05, s * 0.03), V(0.27, Y - 0.06, s * 0.03), V(0.31, Y - 0.02, s * 0.02)], [0.018, 0.015, 0.005], (k) => (k ? cream : rust), 4); // 口の脚
  }
  /** 脚・腕の節をつなぐ。pts 節の点、rs 各節の太さ */
  const chain = (F, pts, rs, tone, n = 5) => { for (let k = 0; k < pts.length - 1; k++) { const [p, q] = [pts[k], pts[k + 1]]; const last = k === pts.length - 2; const w = last ? [1, 0.95, 0.6, 0] : [0.8, 1.06, 1, 0.84]; const cut = [0, 0.3, 0.62, 1]; pipe(F, cut.map((u) => p.clone().lerp(q, u)), w.map((v) => v * rs[k]), (e, i) => tone(k, e, i), n, { turn: 0.3 }); } };
  const band = (k, e, i) => (e === 1 ? mix(rust, deep, 0.25 + 0.2 * (i % 2)) : e === 3 ? rust : k > 2 && e === 2 ? rust : mix(cream, rust, e === 0 ? 0.12 : 0.3));
  // 歩く脚2対：クリームに赤褐色のしま
  const legs = [];
  for (const s of [-1, 1]) [[0.17, 40, 1], [0.1, 74, 1.04]].forEach(([x, yaw, k], q) => {
    const F = new Faces();
    const [cx, cz] = [Math.cos(yaw * D), Math.sin(yaw * D) * s];
    const hip = V(x, Y - 0.05, s * 0.07);
    const P = [[0, 0], [0.06, 0.01], [0.17, 0.09], [0.27, 0.055], [0.345, -0.045], [0.375, -(Y - 0.05)]].map(([l, y]) => V(hip.x + cx * l * k, hip.y + y, hip.z + cz * l * k));
    chain(F, P, [0.027, 0.029, 0.026, 0.0225, 0.0165], (m, e, i) => (m === 4 && e > 1 ? 0x2c1c1a : band(m, e, i)));
    // 節の上の毛の束
    for (const m of [2, 3]) { const o = P[m].clone().lerp(P[m + 1], 0.5).add(V(0, 0.02, 0)); for (const g of [-1, 0, 1]) F.tri(o.clone().add(V(cx * (0.006 + g * 0.009), 0, cz * 0.006)), o.clone().add(V(cx * (g * 0.009 - 0.006), 0, -cz * 0.006)), o.clone().add(V(cx * (0.012 + g * 0.01), 0.03, cz * 0.012 + g * 0.012)), 0xe8b890, V(-cz, 0.4, cx)); }
    legs.push([F, q + (s > 0 ? 0 : 1), hip]);
  });
  // はさみ：左（−Z）が大きい。掌は丸くふくらみ、まだらで指先は黒い
  const claw = (P, dir, up, len, h, w) => {
    const X = V(...dir).normalize();
    const U = V(...up).addScaledVector(X, -V(...up).dot(X)).normalize();
    const Z = X.clone().cross(U);
    const sec = (l, lo, hi, th, n = 8) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return P.clone().addScaledVector(X, l * len).addScaledVector(U, ((lo + hi) / 2 + (Math.cos(a) * (hi - lo)) / 2) * h).addScaledVector(Z, Math.sin(a) * th * w); });
    const tone = (l) => (j, i, g) => (l[j] > 0.86 ? 0x2a1a1a : g.clone().sub(P).dot(U) < -0.05 * h ? mix(cream, pink, 0.35) : mix(pink, cream, noise(g.x * 34, g.y * 34 + 5, g.z * 34) > 0.55 ? 0.65 : 0.06));
    const palm = [[0, -0.25, 0.25, 0.45], [0.12, -0.7, 0.62, 0.85], [0.32, -0.95, 0.95, 1], [0.5, -0.92, 0.9, 0.92], [0.6, -0.86, 0.05, 0.75], [0.8, -0.62, -0.1, 0.5], [0.93, -0.36, -0.06, 0.3], [1, -0.12, 0, 0.1]];
    grid(t, palm.map((r) => sec(...r)), tone(palm.map((r) => r[0])), { capA: rust, capB: 0x2a1a1a });
    const dact = [[0.46, 0.2, 0.88, 0.6], [0.6, 0.26, 0.92, 0.62], [0.78, 0.2, 0.7, 0.45], [0.92, 0.1, 0.42, 0.26], [1.01, 0.0, 0.14, 0.09]];
    grid(t, dact.map((r) => sec(...r, 6)), tone(dact.map((r) => r[0])), { capA: rust, capB: 0x2a1a1a });
    for (let k = 0; k < 9; k++) { const l = 0.14 + 0.05 * k; const e = 0.35 + 0.45 * hash3(k, 1, 1); const o = P.clone().addScaledVector(X, l * len).addScaledVector(U, e * h).addScaledVector(Z, 0.72 * w * Math.sqrt(1 - e * e * 0.9) * (dir[2] > 0 || len > 0.2 ? 1 : 1)); pipe(t, [o, o.clone().addScaledVector(Z, 0.02 * (len / 0.25)).addScaledVector(U, 0.008)], [0.011 * (len / 0.25), 0], () => cream, 4); }
  };
  const arm = (k, e, i) => (e === 1 ? rust : mix(cream, rust, 0.3 + 0.3 * (i % 2)));
  chain(t, [V(0.17, Y - 0.055, -0.06), V(0.25, Y - 0.06, -0.115), V(0.325, Y - 0.04, -0.13)], [0.036, 0.042], (k, e, i) => arm(k, Math.min(e, 2), i), 6);
  claw(V(0.3, Y - 0.045, -0.125), [0.92, -0.22, 0.3], [0.2, 1, 0.1], 0.255, 0.078, 0.058);
  chain(t, [V(0.17, Y - 0.055, 0.06), V(0.25, Y - 0.065, 0.115), V(0.305, Y - 0.055, 0.125)], [0.028, 0.03], (k, e, i) => arm(k, Math.min(e, 2), i), 6);
  claw(V(0.29, Y - 0.058, 0.122), [0.94, -0.3, -0.18], [0.2, 1, -0.1], 0.165, 0.044, 0.034);
  // 印は大きさをそろえた後の座標で付ける。hip も同じだけ動かすので、目印の点を部品に混ぜて測る
  const parts = done([f, t, an, ...legs.map((l) => l[0])], [S.g]);
  const mark = (g) => { g.computeBoundingBox(); return g.boundingBox.clone(); };
  const A = mark(parts[parts.length - 1]);
  settle(parts, 'x', 1);
  const B = mark(parts[parts.length - 1]);
  const k = (B.max.x - B.min.x) / (A.max.x - A.min.x);
  legs.forEach(([, id, hip], i) => { const h = [0, 1, 2].map((m) => { const q = 'xyz'[m]; return (hip[q] - A.min[q]) * k + B.min[q]; }); legTag(parts[parts.length - legs.length + i], id, h, 0.36 * k)(); });
  return { parts, mode: POSE_MODE.stilt };
}

export function umisaboten(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const flesh = mix(belly, body, 0.35);
  const pale = mix(belly, 0xfbf4ea, 0.5);
  const tan = mix(fin, body, 0.3);
  // こん棒形：細い柄 → 上ほど太い、丸い頭。少し曲がる
  const prof = [[0, 0.03], [0.03, 0.058], [0.1, 0.066], [0.17, 0.064], [0.215, 0.078], [0.26, 0.106], [0.36, 0.126], [0.48, 0.136], [0.6, 0.137], [0.71, 0.128], [0.8, 0.106], [0.86, 0.072], [0.89, 0.03]];
  const axis = (y) => V(0.05 * Math.sin(y * 3.2), y, 0.028 * Math.sin(y * 4.4 + 0.6));
  const n = 14;
  const ring = ([y, r], j) => { const o = axis(y); return Array.from({ length: n }, (_, i) => { const a = ((i + (j % 2) * 0.5) / n) * TAU; const q = r * (1 + (y > 0.24 ? 0.035 * Math.cos(a * 7) : 0)); return V(o.x + Math.cos(a) * q, y, o.z + Math.sin(a) * q); }); };
  grid(f, prof.map(ring), (j, i, g) => (g.y < 0.2 ? mix(pale, tan, 0.12 + 0.12 * (j % 2)) : mix(flesh, tan, 0.55 * noise(g.x * 16, g.y * 16, g.z * 16))), { capA: tan, capB: flesh });
  // ポリプ：短い筒の先に、羽のような触手が8本
  const N = 54;
  for (let k = 0; k < N; k++) {
    const y = 0.25 + 0.625 * ((k + 0.5) / N) ** 0.96;
    const a = k * 2.39996 + 0.5 * hash3(k, 1, 1);
    let j = 0; while (j < prof.length - 2 && y > prof[j + 1][0]) j++;
    const u = (y - prof[j][0]) / (prof[j + 1][0] - prof[j][0]);
    const r = lerp(prof[j][1], prof[j + 1][1], u);
    const slope = (prof[j + 1][1] - prof[j][1]) / (prof[j + 1][0] - prof[j][0]);
    const o = axis(y);
    const nn = V(Math.cos(a), -slope, Math.sin(a)).normalize();
    const p = V(o.x + Math.cos(a) * r * 0.95, y, o.z + Math.sin(a) * r * 0.95);
    const L = 0.062 + 0.034 * hash3(k, 2, 1);
    const dir = nn.clone().add(V(0, 0.28, 0)).normalize();
    const e = p.clone().addScaledVector(dir, L);
    pipe(t, [p, e], [0.0135, 0.0115], () => mix(pale, flesh, 0.25), 4, { turn: k, cap: false });
    const b1 = V(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
    const b2 = dir.clone().cross(b1);
    for (let q = 0; q < 8; q++) { // 羽状の触手：ひし形に、外へ反る
      const w = (q / 8) * TAU + k;
      const v = b1.clone().multiplyScalar(Math.cos(w)).addScaledVector(b2, Math.sin(w));
      const s = dir.clone().cross(v).multiplyScalar(0.0095);
      const l = 0.043 + 0.012 * hash3(k, q, 4);
      const m = e.clone().addScaledVector(v, l * 0.58).addScaledVector(dir, 0.017);
      const tip = e.clone().addScaledVector(v, l).addScaledVector(dir, 0.01);
      const h = q % 2 ? pale : mix(pale, 0xffffff, 0.5);
      t.tri(e, m.clone().add(s), m.clone().sub(s), mix(h, tan, 0.35), dir); t.tri(m.clone().add(s), m.clone().sub(s), tip, h, dir);
    }
  }
  return settle(done([f, t]), 'y', 1);
}

export function keyarimushi(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const brown = mix(body, 0x7a4630, 0.4);
  const cream = mix(belly, 0xfaf0e0, 0.4);
  const rose = mix(fin, 0xb06a52, 0.4);
  // 泥の管：ざらついて、少し曲がる
  const P = bend([[-0.1, 0, 0.02], [-0.085, 0.18, 0.03], [-0.03, 0.42, 0], [0, 0.6, 0]], 13);
  const n = 9;
  pipe(f, P, P.map((_, k) => 0.043 + 0.007 * hash3(k, 1, 1) + 0.004 * (k % 2)), (k, i) => mix(0x8c7a62, hash3(k, i, 3) > 0.6 ? 0x5c4c3c : 0xb0a084, 0.55 * hash3(i, k, 5)), n);
  // 管の口からのぞく体と襟
  pipe(f, [V(0, 0.58, 0), V(0.004, 0.63, 0), V(0.008, 0.655, 0)], [0.036, 0.038, 0.05], (k) => (k ? cream : rose), 9);
  // 鰓冠：2重の輪。鰓糸は外へ反り、内の輪は立つ。色の帯が輪にそろう
  const O = V(0.008, 0.65, 0);
  for (const [N, L, el, r0, id] of [[20, 0.4, [68, -26], 0.036, 1], [14, 0.33, [82, 22], 0.022, 2]]) for (let i = 0; i < N; i++) {
    const a = ((i + 0.5 * (id - 1) + 0.25 * (hash3(i, id, 1) - 0.5)) / N) * TAU;
    const Q = [V(O.x + Math.cos(a) * r0, O.y, O.z + Math.sin(a) * r0)];
    const S = 7;
    const l = (L * (0.94 + 0.12 * hash3(i, id, 2))) / S;
    const up = [];
    for (let k = 0; k <= S; k++) {
      const e = lerp(el[0], el[1], (k / S) ** 1.5) * D;
      up.push(V(-Math.sin(e) * Math.cos(a), Math.cos(e), -Math.sin(e) * Math.sin(a)));
      if (k < S) Q.push(Q[k].clone().add(V(Math.cos(a) * Math.cos(e) * l, Math.sin(e) * l, Math.sin(a) * Math.cos(e) * l)));
    }
    const tone = (u) => { const z = u * 4.6 + 0.1; return z % 1 < 0.45 ? brown : cream; };
    feather(t, Q, { nrm: (u) => up[Math.min(S, Math.round(u * S))], n: 1, m: 19, r: (u) => 0.0068 * (1 - 0.6 * u), w: (u) => 0.036 * Math.min(1, 0.4 + u * 3) * (1 - u ** 5) + 0.007, fwd: 0.5, lift: 0.3, fat: 0.92, core: (u) => mix(tone(u), rose, 0.4), pin: (u, q) => mix(tone(u), rose, q % 2 ? 0.28 : 0.08) });
  }
  for (const s of [-1, 1]) pipe(t, [V(0.01, 0.65, s * 0.012), V(0.02, 0.74, s * 0.022), V(0.045, 0.8, s * 0.04)], [0.008, 0.005, 0], () => rose, 3); // 口の触手
  return settle(done([f, t]), 'y', 1);
}
