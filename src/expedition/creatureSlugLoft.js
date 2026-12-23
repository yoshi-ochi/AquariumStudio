import * as THREE from 'three';
import { V, mix, tris, tube } from './creatureSlug.js';
import { rnd, curve, decals } from './creatureSlugMantleParts.js';

/**
 * ウミウシの共通の部品（第6〜9弾、2026-12-23、参照なし型）：外套の張り出しが無い体を、前から後ろへの断面でなめらかに作る。
 * 全長1に正規化、+X が頭、y=0 が底。t は体の前 0 → 尾の先 1、v は背の中央 0 → 足のふち ±1。
 *
 * loft(out, S)：S = { x0, x1：前後の端 ／ w・h：半幅と高さの表 [[t, 値], …] ／ foot：足の半幅（w に対する倍率の表）／ sec：断面 [[幅の割合, 高さの割合], …]（背の中央 → 足の上）
 *   ／ n：輪切りの数 ／ zc：左右のうねり (t) => z ／ paint(q)：面の色。q = { t, v, s：左右, k：断面の番号, last：足のふち, h：四角の半分, r：乱数 } ／ sole：足の裏の色 }
 * 戻り値 { P(t, v)：体の面の点, N(t, v)：外向き, W・H：幅と高さ, T(x)：x から t, blob・streak：面に貼る斑と線 }
 */
const SEC = [[0, 1], [0.4, 0.975], [0.74, 0.84], [0.95, 0.56], [0.97, 0.26]];

export function loft(out, S) {
  const [x0, x1] = [S.x0 ?? 0.5, S.x1 ?? -0.5];
  const [W, H, F] = [curve(S.w), curve(S.h), curve(S.foot ?? 1.12)];
  const zc = S.zc ?? (() => 0);
  const sec = S.sec ?? SEC;
  const K = sec.length; // 片側の帯の数（最後の帯は足のふち）
  const X = (t) => x0 + (x1 - x0) * t;
  const fy = S.footY ?? 0.012;
  const node = (t, k, s) => {
    const [w, h] = [W(t), H(t)];
    if (k >= K) return V(X(t), Math.min(fy, h * 0.4), zc(t) + s * w * F(t));
    return V(X(t), h * sec[k][1], zc(t) + s * w * sec[k][0]);
  };
  const P = (t, v) => {
    const a = Math.min(1, Math.abs(v)) * K;
    const k = Math.min(K - 1, Math.floor(a));
    const s = v < 0 ? -1 : 1;
    return node(t, k, s).lerp(node(t, k + 1, s), a - k);
  };
  const N = (t, v) => {
    const a = P(Math.min(1, t + 0.02), v).sub(P(Math.max(0, t - 0.02), v));
    const b = P(t, Math.min(1, v + 0.06)).sub(P(t, Math.max(-1, v - 0.06)));
    const n = new THREE.Vector3().crossVectors(b, a).normalize();
    return n.y < 0 ? n.negate() : n;
  };
  const n = S.n ?? 18;
  // 前後の端ほど細かく切る
  const ts = Array.from({ length: n + 1 }, (_, i) => (i / n) * 0.5 + 0.25 * (1 - Math.cos((Math.PI * i) / n)));
  const paint = S.paint;
  const tri = (a, b, c, hex) => a.distanceToSquared(b) > 1e-11 && b.distanceToSquared(c) > 1e-11 && a.distanceToSquared(c) > 1e-11 && out.push([a, b, c, hex]);
  for (const s of [1, -1]) {
    for (let i = 0; i < n; i++) {
      const t = (ts[i] + ts[i + 1]) / 2;
      for (let k = 0; k < K; k++) {
        const [a, b, c, d] = [node(ts[i], k, s), node(ts[i], k + 1, s), node(ts[i + 1], k, s), node(ts[i + 1], k + 1, s)];
        const q = { t, v: (k + 0.5) / K, s, k, i, last: k === K - 1 };
        tri(a, b, c, paint({ ...q, h: 0, r: rnd(i * 31 + k, s + 2) }));
        tri(b, d, c, paint({ ...q, h: 1, r: rnd(i * 31 + k, s + 5) }));
      }
      const [e, f] = [node(ts[i], K, s), node(ts[i + 1], K, s)];
      tri(e, V(e.x, 0, zc(ts[i])), f, S.sole ?? paint({ t, v: 1, s, k: K - 1, i, last: true, h: 0, r: 0.5 }));
      tri(V(e.x, 0, zc(ts[i])), V(f.x, 0, zc(ts[i + 1])), f, S.sole ?? paint({ t, v: 1, s, k: K - 1, i, last: true, h: 1, r: 0.5 }));
    }
  }
  // 頭の先：前の輪を、少し前へ出た1点で閉じる
  if (W(0) > 0.004) {
    const nose = V(x0 + (S.nose ?? 0.5) * W(0), H(0) * 0.42, zc(0));
    for (const s of [1, -1]) {
      for (let k = 0; k < K; k++) tri(node(0, k, s), node(0, k + 1, s), nose, paint({ t: 0, v: (k + 0.5) / K, s, k, i: 0, last: k === K - 1, h: 0, r: rnd(k, s + 8) }));
      tri(node(0, K, s), V(x0, 0, zc(0)), nose, S.sole ?? paint({ t: 0, v: 1, s, k: K - 1, i: 0, last: true, h: 0, r: 0.5 }));
    }
  }
  return { P, N, W, H, X, zc, T: (x) => (x - x0) / (x1 - x0), ...decals(out, P) };
}

/** 折れ線の点をなめらかにつなぐ（m 分割） */
export function smooth(pts, m = 2) {
  const c = new THREE.CatmullRomCurve3(pts);
  return c.getPoints((pts.length - 1) * m);
}

/**
 * 曲がる触手・触角・えらの軸。pts を通り、太さは r0 → r1（先は閉じる）。hexOf(u) は根元 0 → 先 1 の色（色の数だけ渡すこともできる：[[u, 色], …] は、その u から先の色）
 */
export function feeler(out, pts, r0, r1, cols, { sides = 4, m = 2, fat } = {}) {
  const p = m > 1 ? smooth(pts, m) : pts;
  const L = p.length - 1;
  const at = typeof cols === 'function' ? cols : (u) => cols.reduce((c, [k, hex]) => (u >= k - 1e-6 ? hex : c), cols[0][1]);
  const f = fat ?? (() => 1);
  tube(out, p.map((o, i) => [o, i === L ? 0 : (r0 + (r1 - r0) * (i / L)) * f(i / L), at(Math.max(0, (i - 0.5) / L))]), sides);
}

/**
 * ミノ（背側突起）1本。bands = [[位置, 太さの割合, その手前の帯の色], …]（位置 0 が根元、1 が先）。bend は途中から曲がる量（V）
 */
export function ceras(out, base, dir, len, r, bands, { sides = 4, bend = null } = {}) {
  const d = dir.clone().normalize();
  tube(out, bands.map(([t, k, hex]) => {
    const o = base.clone().addScaledVector(d, len * t);
    if (bend) o.addScaledVector(bend, len * t * t);
    return [o, r * k, hex];
  }), sides);
}

/**
 * 背側突起の並べ方：rows = [[x, 本数, 長さの倍率], …]（片側の横の列）を左右に置き、put(基部, 向き, 長さ, 情報) を呼ぶ。
 *   v：列の中の位置 [内側, 外側]（loft の v）／ th：真上からの開き [内側, 外側] ／ lean：後ろへの倒れ [前の列, 後ろの列] ／ taper：外側ほど短くする割合 ／ jit：ふぞろいさ
 */
export function rowsOf(B, rows, { v = [0.3, 0.68], th = [0.25, 1.35], lean = [0.1, 0.8], taper = 0.35, jit = 0.12, arch = 0 }, put) {
  rows.forEach(([x, n, k = 1], i) => {
    const u = rows.length > 1 ? i / (rows.length - 1) : 0;
    for (const s of [-1, 1]) {
      for (let j = 0; j < n; j++) {
        const f = n > 1 ? j / (n - 1) : 0.4;
        const e = rnd(i * 13 + j, s + 3) - 0.5;
        const t = B.T(x - arch * Math.sin(Math.PI * f) + e * 0.012);
        const base = B.P(t, s * (v[0] + (v[1] - v[0]) * f)).addScaledVector(B.N(t, s * (v[0] + (v[1] - v[0]) * f)), -0.004);
        const a = th[0] + (th[1] - th[0]) * f + e * jit;
        const l = lean[0] + (lean[1] - lean[0]) * u + (rnd(i * 7 + j, s + 9) - 0.5) * jit * 1.6;
        const dir = V(-Math.sin(l), Math.cos(a) * Math.cos(l), s * Math.sin(a) * Math.cos(l));
        put(base, dir, k * (1 - taper * f ** 1.3) * (1 + (rnd(i * 5 + j, s + 6) - 0.5) * jit), { i, j, s, f, u, r: rnd(i * 3 + j, s) });
      }
    }
  });
}

/** 目（体の面に貼る小さな黒い点） */
export const eyes = (B, t, v, r = 0.007, hex = 0x101014) => [-1, 1].forEach((s) => B.blob(t, s * v, r, hex, { sides: 5, jag: 0 }));

/** 形をまとめる。clear は半透明で描く面（透けるさや）。色は記載から決めた値なので、陰影で色相を動かさない（photo） */
export function finish(out, clear = [], opacity = 0.24) {
  const g = tris(out);
  g.userData.photo = true;
  if (!clear.length) return [g];
  const c = tris(clear);
  c.userData.photo = true;
  c.userData.clear = true;
  c.userData.opacity = opacity;
  return [g, c];
}

export { V, mix, tube, rnd, curve };
