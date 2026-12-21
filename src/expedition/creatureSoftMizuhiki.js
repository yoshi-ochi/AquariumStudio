import { body, mix, wound } from './creatureKit.js';
import { curve, hash3 } from './creatureHerpKit.js';
import { Faces, V } from './creatureZone.js';
import { pipe, onPipe, dot, eyeRings } from './creatureCephKit.js';
import { FIN, tagFin } from './finTag.js';

/**
 * ミズヒキイカ（Magnapinna pacifica）。参照なし型（2026-12-21、第38弾）：写真を使わず、記載の数値と文から組み立てる。
 * 全長（ひれの後ろの端〜いちばん長い糸の先）を1とし、+X が外套の後ろ（ひれの側）。水中では +X を上にして、腕を「ひじ」で曲げて垂らす。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 全長と外套長 | 全長 約 1830 mm・外套長 149 mm（12.3 倍） | 8 倍（下の「推定」） | Osterhage ら 2020（個体3） |
 * | 外套の幅 | 外套長の 0.25〜0.34 倍（37/149・39/116 mm） | 0.27 倍 | 同上（個体3・1） |
 * | ひれ | 長さ 0.67〜0.95 倍・幅 0.94〜1.06 倍（140/149・66/62 mm） | 長さ 0.76 倍・幅 1.0 倍 | 同上（個体1〜3）。模式標本は長さ 39・幅 34（外套長 51 mm） |
 * | 腕 | 腕8本と触腕2本。同じ長さに見える | 10本。触腕の付け根だけ少し太い | Wikipedia・Tree of Life |
 * | ひじ | 付け根の側は体軸にほぼ直角に広がり、糸はそこから体軸に平行に垂れる | 同じ。ひじまで外套長の 0.62 倍 | Osterhage ら 2020（長さは Gemini の調査で約 2/3・未確認） |
 * | 糸の長さ | 536〜1626 mm（1個体の中でも不揃い） | 外套長の 2.6〜6.6 倍で不揃い | Osterhage ら 2020（個体3） |
 * | 頭と目 | 頭は長さ 5・幅 7 mm、目の径 4 mm（外套長 51 mm）。目が頭の大半を占める | 頭の幅 0.17 倍・目の径 0.085 倍 | Tree of Life（模式標本） |
 * | 色 | 褐色〜橙褐色〜桃色。ひれと頭は淡く少し透ける。糸は白、目は黒。ひれの付け根の背側に濃い赤褐色 | 同じ | Osterhage ら 2020 |
 * | 発光器 | 無い | 無い | Tree of Life |
 *
 * 推定：糸の長さ（実物の比だと体が小さくて見えないので、いちばん長い糸を約6割に縮めた）、糸の太さ（実物より太い）、腕の並ぶ向き。
 * 成体の種は映像だけで決まらないので、体の比は同じ属（Magnapinna sp.）の成体、頭と目は本種の模式標本（若い個体）による。
 */
const ML = 0.125;
const X0 = 0.497;
const XM = X0 - ML;
const R = curve([[0, 0.0012], [0.006, 0.0058], [0.022, 0.0118], [0.045, 0.0158], [0.07, 0.0171], [0.095, 0.0168], [0.115, 0.0158], [ML, 0.0152]]);
// 糸の先の x（不揃い）。上から時計回り
const ENDS = [-0.5, -0.24, -0.41, -0.06, -0.33, -0.47, -0.15, -0.38, -0.02, -0.29];

export function mizuhiki(c) {
  const { body: brown, belly, fin } = c.colors;
  const pink = c.mark ?? 0xe0a896;
  const dark = mix(brown, 0x6a2416, 0.6); // ひれの付け根の背側・腕の付け根
  const white = 0xf2ece6;
  const parts = [];
  const f = new Faces();
  const N = 14;
  const ring = (x, r, ky = 1) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return V(x, Math.cos(a) * r * ky, Math.sin(a) * r);
  });
  const tube = (secs, hexOf) => {
    for (let j = 0; j < secs.length - 1; j++) for (let i = 0; i < N; i++) {
      const n = (i + 1) % N;
      const [A, B, C, D] = [secs[j][i], secs[j][n], secs[j + 1][i], secs[j + 1][n]];
      const out = V(0, A.y + D.y, A.z + D.z);
      const a = ((i + 0.5) / N) * Math.PI * 2;
      const t = (i + j) % 2 ? [[A, B, C], [B, D, C]] : [[A, B, D], [A, D, C]];
      t.forEach((q, k) => f.tri(...q, hexOf(j, a, hash3(q[0].x * 9 + k, q[1].y * 31, Math.abs(q[2].z) * 47)), out));
    }
  };
  // ---- 外套：細い筒。後ろの端は丸くすぼまる ----
  const ds = [0, 0.006, 0.016, 0.029, 0.043, 0.057, 0.071, 0.085, 0.099, 0.113, ML];
  tube(ds.map((d) => ring(X0 - d, R(d))), (j, a, h) => {
    const back = Math.max(0, Math.cos(a));
    const c0 = mix(mix(brown, pink, 0.18 + 0.3 * h), belly, 0.3 * Math.max(0, -Math.cos(a)));
    return j < 7 && back > 0.55 ? mix(c0, dark, 0.45 + 0.25 * h) : c0;
  });
  // ---- 頭：短くて小さい。口のまわりから腕が出る ----
  tube([[XM + 0.006, 0.0148], [XM + 0.002, 0.0098], [XM - 0.006, 0.0104], [XM - 0.014, 0.0108], [XM - 0.022, 0.0094], [XM - 0.029, 0.0072]].map(([x, r]) => ring(x, r, 0.95)), (j, a, h) => (j === 0 ? mix(dark, 0x2a0e0a, 0.6) : mix(pink, brown, 0.2 + 0.3 * h)));
  tube([ring(XM - 0.029, 0.0072, 0.95), ring(XM - 0.031, 0.0008)], () => mix(dark, 0x2a0e0a, 0.4));
  parts.push(f.build(true));
  parts.push(body(pipe([[XM + 0.003, -0.0095, 0], [XM - 0.006, -0.0122, 0], [XM - 0.013, -0.013, 0]], [[0.0045, 0.006], [0.004, 0.005], [0.0026, 0.0034]], 3), () => mix(pink, brown, 0.35), 6));
  for (const s of [-1, 1]) {
    parts.push(eyeRings(V(XM - 0.012, 0.0012, s * 0.0088), V(-0.1, 0.1, s).normalize(), [[0.0062, -0.0014, mix(pink, brown, 0.3)], [0.0054, 0.0024, 0x2a2026], [0.0044, 0.0036, 0x0b0c10]], { k: 9, glint: 0.0011 }));
  }

  // ---- 腕8本と触腕2本：ほぼ直角に広がり、ひじで折れて、白い糸になって垂れる ----
  const XA = XM - 0.022;
  const cups = new Faces();
  ENDS.forEach((xe, k) => {
    const a = ((k + 0.5) / ENDS.length) * Math.PI * 2;
    const tent = k === 3 || k === 6; // 触腕
    const reach = 0.62 * ML * (tent ? 1.06 : 1) * (0.96 + 0.08 * hash3(k, 1, 2)) + 0.007;
    const u = V(0, Math.cos(a), Math.sin(a));
    const side = V(0, -Math.sin(a), Math.cos(a));
    const P = (x, rho, w = 0) => V(x, 0, 0).addScaledVector(u, rho).addScaledVector(side, w).toArray();
    const wob = (t) => 0.011 * Math.sin(t * 5.5 + k * 1.9) * t;
    const L = XA - xe;
    const pts = [P(XA + 0.003, 0.004), P(XA + 0.001, reach * 0.34), P(XA + 0.003, reach * 0.7), P(XA - 0.002, reach * 0.95), P(XA - 0.013, reach * 1.03), P(XA - 0.03, reach * 1.04)];
    for (const t of [0.22, 0.4, 0.6, 0.8, 1]) pts.push(P(XA - L * t, reach * (1.04 - 0.12 * t) + wob(t), 0.8 * wob(t + 0.7)));
    const w0 = tent ? 0.0062 : 0.0052;
    const sp = pipe(pts, [w0, w0 * 0.9, w0 * 0.74, w0 * 0.56, 0.0023, 0.002, 0.0018, 0.0017, 0.0015, 0.0013, 0.0006], 19, [1, 0, 0]);
    parts.push(body(sp, (j, i, t) => (t < 0.24 ? mix(mix(dark, brown, 0.25 + 0.4 * hash3(j, i, k)), pink, i === 1 || i === 2 ? 0.45 : 0) : t < 0.34 ? mix(pink, white, 0.4) : mix(white, pink, 0.08 + 0.14 * hash3(j, i, k))), 4, { capStart: false }));
    // 付け根の側の吸盤：口の側（糸の垂れる側）に並ぶ
    for (let q = 0; q < 5; q++) {
      const e = onPipe(sp, 0.045 + 0.036 * q, Math.PI + (q % 2 ? 0.5 : -0.5), 0.0003);
      dot(cups, e.p, e.n, e.r[1] * 0.42, white, { k: 4, h: e.r[1] * 0.2 });
    }
  });
  parts.push(cups.build(true));

  // ---- ひれ：後ろの端につく、とても大きなうちわ。外側は少し透ける ----
  const fins = [];
  const FL = 0.76 * ML;
  for (const s of [-1, 1]) {
    const K = 10;
    const P = (i, w) => {
      const t = i / K; // 0 後ろの端 → 1 前の端
      const d = 0.002 + FL * 0.94 * t;
      const y0 = Math.min(0.0065, R(d) * 0.42); // 付け根は外套の面のすぐ内側
      const r = Math.sqrt(R(d) ** 2 - y0 * y0) * 0.9;
      const reach = (0.5 * ML - 0.0125) * Math.sin(Math.PI * Math.min(1, 0.09 + 0.91 * t)) ** 0.55;
      const sweep = 0.012 * (1 - t) - 0.004 * t; // 後ろの葉は端より後ろへ張り出す
      return V(X0 - d + sweep * w * w, y0 + 0.007 * w * w, s * (r + reach * w));
    };
    const base = Array.from({ length: K + 1 }, (_, i) => P(i, 0).toArray());
    for (const [rows, clear] of [[[0, 0.38], false], [[0.38, 0.7, 1], true]]) {
      const g = new Faces();
      for (let i = 0; i < K; i++) for (let w = 0; w < rows.length - 1; w++) {
        const [A, B, C, D] = [P(i, rows[w]), P(i + 1, rows[w]), P(i, rows[w + 1]), P(i + 1, rows[w + 1])];
        const hex = (k) => (clear ? mix(fin, pink, 0.2 + 0.35 * hash3(i, w, k)) : mix(mix(brown, dark, 0.4), fin, 0.25 + 0.35 * hash3(i, 5, k)));
        g.tri(A, B, C, hex(0), V(0, 1, 0));
        g.tri(B, D, C, hex(1), V(0, 1, 0));
      }
      const part = g.build(true);
      if (clear) Object.assign(part.userData, { clear: true, opacity: 0.8 });
      fins.push([part, base]);
    }
  }
  const all = [...parts, ...fins.map(([g]) => g)];
  wound(all.filter((g) => !g.userData.wound));
  // 内側と外側が離れないよう、付け根からの距離は同じ物差し（ひれの幅）で割る
  for (const [g, base] of fins) {
    tagFin(g, FIN.PAIRED, base);
    const [p, t] = [g.attributes.position, g.attributes.aFinT];
    for (let i = 0; i < p.count; i++) {
      let d = Infinity;
      for (const b of base) d = Math.min(d, Math.hypot(p.getX(i) - b[0], p.getY(i) - b[1], p.getZ(i) - b[2]));
      t.setX(i, Math.min(1, d / (0.5 * ML)));
    }
  }
  for (const g of all) g.userData.photo = true;
  return all;
}
