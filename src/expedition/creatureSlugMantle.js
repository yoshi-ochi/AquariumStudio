import { V, mix, tris } from './creatureSlug.js';
import { rnd, curve, decals, horn, gills, ridged } from './creatureSlugMantleParts.js';

/**
 * 輪切り式のドーリス類（2026-11-30。イロウミウシ類を写真に近づけるための作り方）。全長1に正規化、+X が頭、y=0 が底。
 * 外套を前から後ろへ輪切りにし、背の高さ・幅・ふちの高さを表（[[t, 値], …]。t：外套の前 0 → 後ろ 1）で決める。
 * 中心から輪を広げる creatureSlugDoris.js と違い、えらの所が盛り上がる背や、くびれのある輪郭を作れる。
 * 模様は3段：① ふちの帯（rim：ふちから一定の幅で一周する）② 背の縦の帯（lanes：前後の端で寄り合う）③ 面に貼る斑と線（draw）。
 *
 * 形　x0・x1：外套の前後の端 ／ hw：外套の半幅 ／ out：幅の倍率の表 ／ cap：前後の端の丸み [前, 後ろ]（t の幅）
 * 　　H：背の中央の高さの表 ／ capH：前後の端で背が下がる幅 ／ E：ふちの高さの表 ／ dome：背からふちへの下がり方 [p, q]
 * 　　wave：ふちの波 [回数, 横の振れ, 上下の振れ] ／ th：ふちの裏から腹部までのすき間 ／ under：外套の裏の色 ／ n：輪切りの数 ／ cuts：輪切りを足す位置（模様の山と谷）
 * 色　rim：[[幅, 色], …]（外から）／ rimScale：帯の幅の倍率の表 ／ lanes：背の帯の境（中央 0 → 帯の内側の端 1）。関数 (t, s) => [...] なら前後・左右で変えられる
 * 　　paint(q)：面の色。q = { t, i, s：左右, rim：ふちの帯の番号（背は −1）, lane：背の帯の番号（中央が 0。ふちは −1）, h：四角の半分, r：乱数 }
 * 　　draw(D)：D.blob・D.streak（creatureSlugMantleParts.js）で斑と線を貼る
 * 体　bw：腹部の半幅 ／ bwT：幅の倍率の表（体の前 0 → 尾の先 1）／ tail：尾の背の高さの表 [[x, 高さ], …] ／ body(q)：面の色。q.k = 0 足の裏・1 足のふち・2〜3 わき・4 肩・5 背 ／ bodyDots：わきの丸い斑
 * 触角　horn：{ t, v, len, cols, fx：前への傾き, out：外への開き, sheath, ridged：{ r, n, sides, stem, taper }（ひだの色が交互の触角。cols = [柄, ひだ, あいだ, 先]） }　えら　gill：{ t, n, r, len, back, open, cols, base, collar：{ r, h, hex, top }（えらの根元の盛り上がり） }
 */
export function mantleSlug(S) {
  const out = [];
  const x0 = S.x0 ?? 0.5;
  const x1 = S.x1 ?? -0.4;
  const L = x0 - x1;
  const [fOut, fH, E] = [curve(S.out ?? 1), curve(S.H), curve(S.E ?? 0.06)];
  const [cf, cb] = S.cap ?? [0.2, 0.28];
  const [hf, hb] = S.capH ?? [0.14, 0.16];
  const round = (u, c) => Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, u / c)) ** 2));
  const W = (t) => S.hw * fOut(t) * round(t, cf) * round(1 - t, cb);
  const H = (t) => E(t) + (fH(t) - E(t)) * round(t, hf) * round(1 - t, hb);
  const [dp, dq] = S.dome ?? [2.2, 0.8];
  const X = (t) => x0 - L * t;
  const Y = (t, k) => E(t) + (H(t) - E(t)) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, k), dp)), dq);
  const P = (t, v) => V(X(t), Y(t, Math.abs(v)), v * W(t));
  const th = S.th ?? 0.012;

  // ふちから内へ d だけ入った線の半幅（輪郭までの距離が d になる z）。外套の端では 0
  const edge = Array.from({ length: 161 }, (_, j) => [X(j / 160), W(j / 160)]);
  const dist = (x, z) => edge.reduce((m, [ex, ez]) => Math.min(m, Math.hypot(ex - x, ez - z)), 1);
  const inner = (t, d) => {
    const x = X(t);
    if (dist(x, 0) < d) return 0;
    let [lo, hi] = [0, W(t)];
    for (let k = 0; k < 14; k++) (dist(x, (lo + hi) / 2) >= d ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2));
    return lo;
  };
  const rim = S.rim ?? [];
  const depth = rim.reduce((a, [d]) => [...a, (a[a.length - 1] ?? 0) + d], []);
  const rimK = typeof S.rimScale === 'function' ? S.rimScale : curve(S.rimScale ?? 1); // ふちの帯の幅の倍率（頭のひさしで帯が広い種。関数 (t, s) なら波形の帯にできる）

  // 輪切りの位置：前後の端は細かく。ふちの帯の内側の線が始まる所・終わる所には、ちょうど1つずつ置く（帯の幅が頭の先でも変わらないように）
  const n = S.n ?? 15;
  let ts = Array.from({ length: n }, (_, i) => 0.55 * (0.5 - 0.5 * Math.cos((Math.PI * i) / (n - 1))) + (0.45 * i) / (n - 1));
  if (S.cuts) ts = [...S.cuts, ...ts.filter((t) => S.cuts.every((u) => Math.abs(u - t) > 0.02))]; // 模様の山と谷に合わせた輪切り（模様の輪郭がくずれない）
  const tips = [];
  depth.forEach((d, j) => {
    let [lo, hi] = [0, 0.5];
    for (let k = 0; k < 14; k++) (dist(X((lo + hi) / 2), 0) < d * rimK((lo + hi) / 2, 1) ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2));
    const front = hi;
    [lo, hi] = [0, 0.5];
    for (let k = 0; k < 14; k++) (dist(X(1 - (lo + hi) / 2), 0) < d * rimK(1 - (lo + hi) / 2, 1) ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2));
    tips.push(front, 1 - hi);
    if (j === depth.length - 1) tips.push(front + (0.5 * d) / L, 1 - hi - (0.5 * d) / L); // いちばん内の帯の先を丸くする
  });
  if (tips.length) {
    const [a, b] = [Math.max(...tips.filter((t) => t < 0.5)) + 0.02, Math.min(...tips.filter((t) => t > 0.5)) - 0.02];
    ts = [0, 1, ...tips, ...ts.filter((t) => t > a && t < b)];
  }
  ts.sort((a, b) => a - b);

  // 腹部の幅と背の高さ（外套の下では、ふちの裏のすぐ下。外套より後ろは尾の表）
  const xb = x0 - (S.head ?? 0.035);
  const fBw = curve(S.bwT ?? [[0, 0.5], [0.07, 0.88], [0.2, 1], [0.6, 1], [0.78, 0.74], [0.9, 0.42], [1, 0.06]]);
  const fTail = curve([...(S.tail ?? [[x1, E(1) - th - 0.004], [(x1 - 0.5) / 2, (E(1) - th) * 0.6], [-0.5, 0.014]])].sort((a, b) => a[0] - b[0]));
  const bodyW = (x) => S.bw * fBw((xb - x) / (xb + 0.5));
  const bodyTop = (x) => (x >= x1 ? E((x0 - x) / L) - th - 0.004 : Math.min(fTail(x), E(1) - th - 0.004));

  // 輪の点：ふち → ふちの帯の内側の線 → 背の帯の境 → 中央
  const lanes = typeof S.lanes === 'function' ? S.lanes : () => S.lanes ?? [0.5];
  const [wn, wr, wy] = S.wave ?? [0, 0, 0];
  const row = (t, s) => {
    const w = W(t);
    const zr = depth.map((d) => inner(t, d * rimK(t, s)));
    const zin = zr.length ? zr[zr.length - 1] : w;
    const zs = [w, ...zr, ...[...lanes(t, s)].reverse().map((f) => f * zin), 0];
    const ph = Math.sin(wn * Math.PI * 2 * t + (s > 0 ? 0 : 1.9)) * Math.sqrt(Math.sin(Math.PI * t));
    return zs.map((z, k) => {
      const g = wn && k <= depth.length ? [1, 0.45, 0.15, 0][Math.min(3, k)] : 0; // 波はふちで大きく、内へ弱まる
      return V(X(t), (w > 1e-6 ? Y(t, z / w) : E(t)) + (S.curl ?? 0) * (k === 0 ? 1 : 0) - wy * g * ph, s * z * (1 + wr * g * ph));
    });
  };
  const K = depth.length + lanes(0.5, 1).length + 1; // 片側の面の数
  const base = S.base ?? 0xffffff;
  const paint = S.paint ?? ((q) => (q.rim >= 0 ? rim[q.rim][1] : base));
  const tri = (a, b, c, hex) => a.distanceToSquared(b) > 1e-12 && b.distanceToSquared(c) > 1e-12 && a.distanceToSquared(c) > 1e-12 && out.push([a, b, c, hex]);
  for (const s of [1, -1]) {
    const rows = ts.map((t) => row(t, s));
    for (let i = 0; i < ts.length - 1; i++) {
      const [A, B] = [rows[i], rows[i + 1]];
      for (let k = 0; k < K; k++) {
        const q = { t: (ts[i] + ts[i + 1]) / 2, i, s, rim: k < depth.length ? k : -1, lane: k < depth.length ? -1 : K - 1 - k };
        tri(A[k], A[k + 1], B[k], paint({ ...q, h: 0, r: rnd(i * 31 + k, s + 2) }));
        tri(A[k + 1], B[k + 1], B[k], paint({ ...q, h: 1, r: rnd(i * 31 + k, s + 5) }));
      }
      // 外套の裏（ふちから腹部へ入りこむ面）
      const tuck = (j) => V(X(ts[j]), bodyTop(X(ts[j])) * 0.9, s * Math.min(bodyW(X(ts[j])), W(ts[j])) * 0.55);
      const under = S.under ?? rim[0]?.[1] ?? base;
      tri(A[0], B[0], tuck(i), under);
      tri(B[0], tuck(i + 1), tuck(i), under);
    }
  }

  // 腹部：足のある細長い体。前は外套に隠れ、後ろは尾になって外套から出る
  const foot = S.foot ?? 1.1;
  const half = (x, s) => {
    const [w, h] = [bodyW(x), bodyTop(x)];
    return [V(x, 0, 0), V(x, 0, s * w * foot), V(x, 0.012, s * w * foot), V(x, h * 0.32, s * w * 0.98), V(x, h * 0.78, s * w * 0.92), V(x, h, s * w * 0.5), V(x, h, 0)];
  };
  const bodyHex = S.body ?? (() => base);
  const xs = (S.bodyAt ?? [0, 0.05, 0.12, 0.22, 0.34, 0.46, 0.58, 0.69, 0.79, 0.88, 0.95]).map((u) => xb - (xb + 0.5) * u);
  for (const s of [1, -1]) {
    const rings = [Array(7).fill(V(xb + 0.015, bodyTop(xb) * 0.4, 0)), ...xs.map((x) => half(x, s)), Array(7).fill(V(-0.5, 0.008, 0))];
    for (let i = 0; i < rings.length - 1; i++) {
      for (let k = 0; k < 6; k++) {
        const q = { k, s, i, x: (rings[i][3].x + rings[i + 1][3].x) / 2, u: (xb - (rings[i][3].x + rings[i + 1][3].x) / 2) / (xb + 0.5), r: rnd(i * 17 + k, s + 9) };
        tri(rings[i][k], rings[i][k + 1], rings[i + 1][k], bodyHex({ ...q, h: 0 }));
        tri(rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k], bodyHex({ ...q, h: 1 }));
      }
    }
  }

  // 腹部のわきの丸い斑（bodyDots：{ hex, n, r }。わきの面に沿って貼る）
  for (let j = 0; j < (S.bodyDots?.n ?? 0); j++) {
    const [s, x, f] = [j % 2 ? 1 : -1, xb - (xb + 0.5) * (0.1 + 0.82 * rnd(j, 21)), 0.35 + 0.4 * rnd(j, 22)];
    const [w, h, r] = [bodyW(x), bodyTop(x), S.bodyDots.r * (0.7 + 0.6 * rnd(j, 23))];
    const at = (dx, dy) => V(x + dx, h * f + dy, s * (w * (0.98 - 0.13 * (f + dy / h - 0.32)) + 0.004));
    const ring = Array.from({ length: 6 }, (_, k) => at(Math.cos(k * 1.0472) * r * 1.3, Math.sin(k * 1.0472) * Math.min(r, h * 0.22)));
    for (let k = 1; k < 5; k++) out.push([ring[0], ring[k], ring[k + 1], S.bodyDots.hex]);
  }

  // side(u, f, s)：腹部のわきの面の点（u：体の前 0 → 尾の先 1、f：高さの割合）。わきの線を引く種が使う
  const side = (u, f, s) => {
    const x = xb - (xb + 0.5) * u;
    return V(x, bodyTop(x) * f, s * (bodyW(x) * (0.98 - 0.13 * (f - 0.32)) + 0.003));
  };
  S.draw?.({ ...decals(out, P), P, W, rnd, out, mix, side });

  // 触角
  const hn = { t: 0.15, v: 0.3, len: 0.15, fx: 0.25, out: 0.2, ...S.horn };
  for (const s of [-1, 1]) {
    const [at, dir] = [P(hn.t, s * hn.v).add(V(0, -0.006, 0)), V(hn.fx, 1, s * hn.out).normalize()];
    if (hn.ridged) ridged(out, at, dir, hn.len, hn.ridged.r, hn.cols, hn.ridged); // ひだの色が交互に変わる触角
    else horn(out, at, dir, hn.len, hn.cols, hn);
  }
  // えら（根元が盛り上がる種は collar：低い円すい台を背に載せ、その上からえらが立つ）
  const g = { t: 0.8, ...S.gill };
  const c = P(g.t, 0);
  if (g.collar) {
    const { r, h, hex, top = hex } = g.collar;
    const at = (k, rr, up) => {
      const [x, z] = [c.x + Math.cos(k * 0.7854) * rr * 1.15, Math.sin(k * 0.7854) * rr];
      const t = (x0 - x) / L;
      return V(x, Y(t, Math.abs(z) / Math.max(1e-6, W(t))) - 0.004 + up, z);
    };
    for (let k = 0; k < 8; k++) {
      const [a0, a1, b0, b1] = [at(k, r, 0), at(k + 1, r, 0), V(c.x + Math.cos(k * 0.7854) * r * 0.7, c.y + h, Math.sin(k * 0.7854) * r * 0.62), V(c.x + Math.cos((k + 1) * 0.7854) * r * 0.7, c.y + h, Math.sin((k + 1) * 0.7854) * r * 0.62)];
      out.push([a0, a1, b0, hex], [a1, b1, b0, hex], [b0, b1, V(c.x, c.y + h * 0.75, 0), top]);
    }
    c.y += h * 0.7;
  }
  if (S.gill !== false) gills(out, c.add(V(0, -0.006, 0)), g); // false：えらを draw で作る種

  const geo = tris(out);
  geo.userData.photo = true; // 写真から決めた色なので、陰影で色相を動かさない（creatureBuilder.js）
  return [geo];
}
