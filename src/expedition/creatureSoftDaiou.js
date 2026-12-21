import { body, lump, at, mix, wound } from './creatureKit.js';
import { curve, hash3 } from './creatureHerpKit.js';
import { Faces, V } from './creatureZone.js';
import { pipe, onPipe, dot, eyeRings } from './creatureCephKit.js';
import { FIN, tagFin } from './finTag.js';

/**
 * ダイオウイカ（Architeuthis dux）。参照なし型（2026-12-21、第38弾）：写真を使わず、記載の数値と文から組み立てる。
 * 全長（外套の後ろの端〜触腕の先）を1とし、+X が外套の後ろ（ひれの側。イカは後ろ向きにも泳ぐ）、原点は体軸の中ほど。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 全長と外套長 | 全長 = 0.006 + 5.117 × 外套長（m） | 全長は外套長の 4.5 倍（触腕を伸ばしきる手前） | Cambridge 掲載の回帰式 |
 * | 大きさ | 全長は多くが 6〜12 m、外套は約 2 m まで | 10 m（種のデータ） | Tree of Life・Wikipedia |
 * | 外套の幅 | 外套長の 0.39 倍（雌1個体） | 0.30 倍（生きて泳ぐ細い姿） | Brunetti ら 1998（要約のみ・本文は未確認） |
 * | 頭の幅・ひれの幅 | 外套長の 0.33・0.34 倍 | 0.24・0.36 倍 | 同上 |
 * | ひれ | 小さな卵形。前の葉は体から離れない | 長さは外套長の 0.36 倍 | Tree of Life（長さの比は Gemini の調査で 30〜40%・未確認） |
 * | 腕 | 8本。とても長く、吸盤は2列 | 外套長の 1.25〜1.5 倍。背側の第1腕が最も短い | Tree of Life（長さは同上） |
 * | 触腕 | 2本。極端に長く、柄のほぼ全長に、左右をつなぎ合わせる吸盤とこぶの対が並ぶ | 柄を束ね、先だけ開く | Tree of Life |
 * | 掌部 | 細長く、吸盤4列。中央の2列が大きい | 触腕の 0.2 倍、中央2列＋外側2列 | Tree of Life |
 * | 目 | 径 27 cm まで | 全長の 0.024 倍（10 m で 24 cm） | Wikipedia |
 * | 発光器 | 無い | 無い | Tree of Life |
 * | 色 | 赤〜赤褐 | 腹側と吸盤の面は淡い | Wikipedia・Gemini の調査 |
 *
 * 推定：外套の輪郭、頭の長さ（外套長の 0.17 倍）、腕の開き方、吸盤の数（実物はずっと多い）。
 */
const ML = 0.222;
const X0 = 0.5; // 外套の後ろの端
const XM = X0 - ML; // 外套の口
// 後ろの端からの距離ごとの半径
const R = curve([[0, 0.0015], [0.008, 0.0068], [0.03, 0.0158], [0.062, 0.0252], [0.1, 0.0312], [0.14, 0.0332], [0.18, 0.0328], [0.21, 0.0322], [ML, 0.0326]]);
const DEG = Math.PI / 180;
/** 腕の付け根の角度（背の正中 0°、右回り）と長さ（外套長の倍数）・開き */
const ARMS = [[23, 1.25, 0.062], [66, 1.36, 0.076], [112, 1.44, 0.07], [158, 1.5, 0.05]];

export function daiou(c, { solid }) {
  const { body: red, belly, fin } = c.colors;
  const deep = mix(fin, 0x4a1210, 0.35);
  const silver = c.mark ?? 0xe6b9a4; // はがれた皮の下の、淡い金属光沢
  const cup = mix(belly, 0xfff4ea, 0.72);
  const parts = [];
  const skin = (x, a, h) => {
    const under = Math.max(0, -Math.cos(a));
    const base = mix(mix(red, deep, 0.16 + 0.3 * h), belly, under * 0.38);
    return h > 0.9 ? mix(base, silver, 0.3) : h > 0.76 ? mix(base, silver, 0.13) : base;
  };

  // ---- 外套：後ろへすぼまる砲弾形。口は少し開いて、頭とのあいだに段がつく ----
  const N = 14;
  const f = new Faces();
  const ring = (x, r, k = 1) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return V(x, Math.cos(a) * r * k, Math.sin(a) * r);
  });
  const skinTube = (secs, hexOf) => {
    for (let j = 0; j < secs.length - 1; j++) for (let i = 0; i < N; i++) {
      const n = (i + 1) % N;
      const [A, B, C, D] = [secs[j][i], secs[j][n], secs[j + 1][i], secs[j + 1][n]];
      const out = V(0, A.y + D.y, A.z + D.z);
      const half = ((i + 0.5) / N) * Math.PI * 2;
      const t = (i + j) % 2 ? [[A, B, C], [B, D, C]] : [[A, B, D], [A, D, C]];
      t.forEach((q, k) => f.tri(...q, hexOf(j, half, hash3(q[0].x + k, q[1].y * 3, Math.abs(q[2].z) * 5)), out));
    }
  };
  const mant = [0, 0.008, 0.026, 0.05, 0.078, 0.106, 0.134, 0.162, 0.19, ML].map((d) => ring(X0 - d, R(d)));
  mant[mant.length - 1].forEach((p) => { if (p.y > R(ML) * 0.95) p.x -= 0.006; }); // 背の正中は前へ少し張り出す
  skinTube(mant, (j, a, h) => skin(X0, a, h));
  // ---- 頭：外套の口から出る。両脇の目で広がり、腕の付け根へつづく ----
  const HEAD = [[XM + 0.012, 0.0318], [XM + 0.004, 0.0232], [XM - 0.008, 0.0232], [XM - 0.02, 0.0258], [XM - 0.031, 0.0238], [XM - 0.042, 0.0205]];
  skinTube(HEAD.map(([x, r]) => ring(x, r, 0.92)), (j, a, h) => (j === 0 ? 0x3a100e : skin(0, a, h)));
  parts.push(f.build(true));
  // 漏斗：頭の腹側から前へ開く
  parts.push(body(pipe([[XM + 0.004, -0.021, 0], [XM - 0.012, -0.0265, 0], [XM - 0.026, -0.0285, 0]], [[0.01, 0.014], [0.0085, 0.011], [0.0058, 0.0075]], 4), (j) => mix(belly, red, 0.25 + j * 0.08), 7));
  // ---- 目：とても大きい。頭の両脇 ----
  for (const s of [-1, 1]) {
    const n = V(-0.12, 0.1, s).normalize();
    parts.push(eyeRings(V(XM - 0.019, 0.003, s * 0.0215), n, [[0.0142, -0.003, mix(red, belly, 0.35)], [0.0124, 0.0042, 0xd8c8b0], [0.0108, 0.0058, 0xb9a98c], [0.0068, 0.0066, 0x0b0d12]], { k: 10, glint: 0.0018 }));
  }

  // ---- 腕8本：吸盤は内側に2列 ----
  const XA = XM - 0.038;
  const cups = new Faces();
  for (const s of [-1, 1]) ARMS.forEach(([deg, len, open], q) => {
    const a = deg * DEG;
    const L = len * ML;
    const wave = q * 1.7 + (s > 0 ? 0 : 0.5);
    const P = (t) => {
      const rho = 0.0135 + open * t ** 1.25 - 0.022 * Math.max(0, t - 0.7) + 0.006 * Math.sin(t * 6 + wave) * t;
      const th = a + 0.16 * Math.sin(t * 4 + wave) * t;
      return [XA - L * t * (1 - 0.05 * t), Math.cos(th) * rho, s * Math.sin(th) * rho];
    };
    const out = [0, Math.cos(a), s * Math.sin(a)];
    const w = q === 0 ? 0.0085 : 0.0098;
    const sp = pipe([0, 0.12, 0.3, 0.5, 0.7, 0.86, 1].map(P), [[w, w * 0.86], [w * 0.95, w * 0.8], [w * 0.8, w * 0.68], [w * 0.62, w * 0.54], [w * 0.42, w * 0.36], [w * 0.24, w * 0.2], [0.0007, 0.0007]], 8, out);
    parts.push(body(sp, (j, i) => (i === 2 || i === 3 ? mix(belly, red, 0.3) : mix(mix(red, deep, 0.2 + 0.35 * hash3(j, i, q)), belly, i === 1 || i === 4 ? 0.15 : 0)), 5));
    for (let k = 0; k < 9; k++) {
      const t = 0.07 + 0.092 * k;
      const e = onPipe(sp, t, Math.PI + (k % 2 ? 0.55 : -0.55), 0.0004); // 2列が互い違い
      dot(cups, e.p, e.n, e.r[1] * 0.46, cup, { k: 4, h: e.r[1] * 0.22 });
    }
  });

  // ---- 触腕2本：柄はこぶと吸盤で留め合って束になり、先の掌部だけ開く ----
  for (const s of [-1, 1]) {
    const y = (x) => -0.014 - 0.02 * Math.sin((XA - x) * 3.6) + 0.006 * Math.sin((XA - x) * 11);
    const xs = [XA + 0.004, XA - 0.05, XA - 0.13, XA - 0.23, XA - 0.34, XA - 0.45, XA - 0.545];
    const zs = [0.0155, 0.0085, 0.0052, 0.0046, 0.0046, 0.005, 0.0085];
    const shaft = pipe([...xs.map((x, i) => [x, i ? y(x) : -0.0115, s * zs[i]])], [0.0062, 0.0054, 0.0048, 0.0045, 0.0043, 0.0043, 0.005], 13);
    parts.push(body(shaft, (j, i) => mix(mix(red, belly, 0.28), deep, 0.35 * hash3(j, i, 4)), 5));
    const xe = xs[6];
    const club = pipe([[xe + 0.004, y(xe), s * 0.0084], [xe - 0.045, y(xe) + 0.004, s * 0.017], [xe - 0.1, y(xe) + 0.014, s * 0.03], [xe - 0.15, y(xe) + 0.017, s * 0.034], [-0.5, y(xe) + 0.008, s * 0.029]],
      [[0.0046, 0.005], [0.0058, 0.0092], [0.006, 0.0112], [0.005, 0.0092], [0.0034, 0.0056], [0.0008, 0.001]], 9, [0, 1, 0]);
    parts.push(body(club, (j, i) => (i >= 2 && i <= 3 ? mix(belly, red, 0.22) : mix(mix(red, belly, 0.12), deep, 0.3 * hash3(j, i, 7))), 6));
    // 掌部の吸盤：中央の2列が大きく、外側の2列は小さい。手首には細かい吸盤
    for (let k = 0; k < 8; k++) for (const m of [-1, 1]) {
      const t = 0.2 + 0.092 * k;
      const e = onPipe(club, t, Math.PI + m * 0.42, 0.0004);
      dot(cups, e.p, e.n, e.r[1] * 0.33, mix(cup, 0xffffff, 0.3), { k: 5, h: e.r[1] * 0.16 });
      const g = onPipe(club, t + 0.045, Math.PI + m * 1.02, 0.0004);
      dot(cups, g.p, g.n, e.r[1] * 0.17, cup, { k: 3 });
    }
    for (let k = 0; k < 6; k++) {
      const e = onPipe(club, 0.03 + 0.024 * k, Math.PI + (k % 2 ? 0.5 : -0.5), 0.0004);
      dot(cups, e.p, e.n, 0.0011, cup, { k: 3 });
    }
    // 柄を留め合うこぶ
    for (let k = 0; k < 9; k++) {
      const e = onPipe(shaft, 0.3 + 0.075 * k, s * Math.PI * 0.5, 0);
      if (s > 0) parts.push(lump(solid, 1, cup, at(e.p.x, e.p.y - 0.0015, 0, 0, 0, 0, 0.0022, 0.0022, 0.0022)));
    }
  }
  parts.push(cups.build(true));

  // ---- ひれ：後ろの端の両脇に、小さな卵形。前の葉は離れない ----
  const fins = [];
  for (const s of [-1, 1]) {
    const g = new Faces();
    const K = 8;
    const P = (i, w) => {
      const t = i / K;
      const d = 0.003 + 0.078 * t; // 後ろの端からの距離
      const r = R(d) * 0.86;
      const reach = 0.0255 * Math.sin(Math.PI * Math.min(1, 0.07 + t * 0.93)) ** 0.62 + 0.003 * (1 - t);
      return V(X0 - d - 0.004 * w * (1 - t), 0.004 + 0.003 * w, s * (r + reach * w));
    };
    for (let i = 0; i < K; i++) for (const [w0, w1] of [[0, 0.55], [0.55, 1]]) {
      const [A, B, C, D] = [P(i, w0), P(i + 1, w0), P(i, w1), P(i + 1, w1)];
      const hex = (k) => mix(w0 ? mix(fin, belly, 0.24) : fin, deep, 0.35 * hash3(i, w0 * 4, k));
      g.tri(A, B, C, hex(0), V(0, 1, 0));
      g.tri(B, D, C, hex(1), V(0, 1, 0));
    }
    fins.push([g.build(true), Array.from({ length: K + 1 }, (_, i) => P(i, 0).toArray())]);
  }
  const all = [...parts, ...fins.map(([g]) => g)];
  wound(all.filter((g) => !g.userData.wound));
  for (const [g, base] of fins) tagFin(g, FIN.PAIRED, base);
  for (const g of all) g.userData.photo = true;
  return all;
}
