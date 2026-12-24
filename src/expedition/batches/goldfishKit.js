import * as THREE from 'three';

/**
 * 金魚の品種（第95弾）の共有部品 1：面の入れ物・なめらかな曲線・胴・ひれの幕。
 * 寸法は「吻端 x=0.5、後ろが -x、上が +y、左右が ±z」。最後に goldfish.js が全長1へそろえる。色は [r, g, b]（sRGB 0〜255）。
 */
export const PI = Math.PI;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rgb = (h) => (Array.isArray(h) ? h : [(h >> 16) & 255, (h >> 8) & 255, h & 255]);
export const mixc = (a, b, k) => { const [p, q, t] = [rgb(a), rgb(b), clamp(k)]; return p.map((v, i) => v + (q[i] - v) * t); };
export const gain = (c, k) => rgb(c).map((v) => clamp(v * k, 0, 255));

export const hash = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
/** なめらかな3次元のむら（0〜1）。まだらの形に使う */
export function noise([x, y, z], scale, seed = 0) {
  const [X, Y, Z] = [x * scale + seed * 17.3, y * scale + seed * 5.1, z * scale + seed * 9.7];
  const [i, j, k] = [Math.floor(X), Math.floor(Y), Math.floor(Z)];
  const f = (v) => v * v * (3 - 2 * v);
  const [u, v, w] = [f(X - i), f(Y - j), f(Z - k)];
  let out = 0;
  for (let n = 0; n < 8; n++) {
    const [a, b, c] = [n & 1, (n >> 1) & 1, n >> 2];
    out += hash(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  }
  return out;
}

/** 点の列 [[x, 値], …] を、行き過ぎないなめらかな曲線でつなぐ（値は数か配列） */
export function curve(pts) {
  if (Array.isArray(pts[0][1])) {
    const each = pts[0][1].map((_, k) => curve(pts.map(([x, v]) => [x, v[k]])));
    return (x) => each.map((f) => f(x));
  }
  const n = pts.length;
  const d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
  const m = pts.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0];
    const t = (x - pts[i][0]) / h;
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

export const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

const K = new THREE.Color();
/** 三角形の面の入れ物（色は1面1色か、頂点ごと）。fin を渡すと、泳ぎのシェーダーがひれとして動かす（kind は finTag.js の FIN、w は頂点ごとの振れ幅 0〜1） */
export class Mesh {
  pos = [];
  col = [];
  w = [];
  constructor(kind = 0) { this.kind = kind; }
  /** hex は1色か、頂点ごとの3色（うろこの中で色をなめらかに変える） */
  tri(a, b, c, hex, w = [0, 0, 0]) {
    const each = Array.isArray(hex) && Array.isArray(hex[0]) ? hex : [hex, hex, hex];
    [a, b, c].forEach((p, i) => {
      // 白に近い色は彩度を抜く（陰影を付けたとき、影の面が黄色に転ばないように）
      const q = rgb(each[i]);
      const mid = (Math.max(...q) + Math.min(...q)) / 2;
      const k = 0.8 * sm(200, 238, mid);
      const [r, g, bl] = q.map((v) => v + (mid - v) * k);
      K.setRGB(r / 255, g / 255, bl / 255, THREE.SRGBColorSpace);
      this.pos.push(p[0], p[1], p[2]); K.toArray(this.col, this.col.length); this.w.push(w[i]);
    });
  }
  build(k = 1, dx = 0) {
    const g = new THREE.BufferGeometry();
    const n = this.w.length;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos.map((v, i) => (i % 3 ? v : v + dx) * k), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aFin', new THREE.Float32BufferAttribute(new Float32Array(n).fill(this.kind), 1));
    g.setAttribute('aFinT', new THREE.Float32BufferAttribute(this.w, 1));
    g.userData.photo = true; // 品種の色なので、陰影で色相を動かさない
    g.userData.blend = true; // 頂点ごとの色を残す（うろこ1枚の中の濃淡）
    return g;
  }
}

/**
 * 胴。s = { T 列の位置, SL 標準体長, D 体高, W 体幅, top・bot 体高に対する高さの列, wid 体幅の列, low 腹の張り, box 断面の角ばり }
 * at(t, a, side) → 面の点（t 0 吻端〜1 尾の付け根、a 0 背〜π 腹）、nrm → 外向きの法線
 */
export function makeBody(s) {
  const [top, bot, wid] = ['top', 'bot', 'wid'].map((k) => curve(s.T.map((t, i) => [t, s[k][i]])));
  const [low, box] = [s.low ?? 1.1, s.box ?? 0.92];
  const x = (t) => 0.5 - t * s.SL;
  const yt = (t) => top(t) * s.D;
  const yb = (t) => -bot(t) * s.D;
  const at = (t, a, side = 1) => {
    const c = Math.cos(a);
    const [hi, lo] = [yt(t), yb(t)];
    return [x(t), lo + (hi - lo) * ((1 + c) / 2) ** low, side * (wid(t) * s.W / 2) * Math.abs(Math.sin(a)) ** box];
  };
  const nrm = (t, a, side = 1) => {
    const e = 0.012;
    const aa = clamp(a, 0.03, PI - 0.03);
    const tt = clamp(t, 0.02, 0.98);
    const [p, q, r, u] = [at(tt - e, aa, side), at(tt + e, aa, side), at(tt, aa - 0.02, side), at(tt, aa + 0.02, side)];
    const n = unit(cross(add(q, p, -1), add(u, r, -1)));
    return n[2] * side + (n[1] * Math.cos(a)) >= 0 ? n : n.map((v) => -v);
  };
  return { ...s, x, yt, yb, at, nrm, out: (t, a, side, h) => add(at(t, a, side), nrm(t, a, side), h) };
}

/**
 * ひれの幕：条（根元から先への曲線）の間に面を張る。
 * keys = [[v, { b 根元, d 向き, l 長さ, g 先へ向かう反り }], …] を v（0〜1）でなめらかにつなぎ、n 本の条にする。
 * col({ v, s, i, side, p }) → 色。pleat はひだの深さ（長さに対する比）。side は -1 で左右を反転
 */
export function veil(m, keys, col, { n = 14, rows = 4, pleat = 0.02, side = 1, sway = 1, tip = 0 } = {}) {
  const f = Object.fromEntries(['b', 'd', 'l', 'g'].map((k) => [k, curve(keys.map(([v, q]) => [v, q[k] ?? (k === 'g' ? [0, 0, 0] : 0)]))]));
  const max = Math.max(...keys.map(([, q]) => q.l));
  const P = Array.from({ length: n + 1 }, (_, i) => {
    const v = i / n;
    const [b, d, l, g] = [f.b(v), unit(f.d(v)), f.l(v) * (1 + (i % 2 ? tip : -tip)), f.g(v)];
    const nx = unit(cross(d, add(f.d(Math.min(1, v + 0.05)), f.d(Math.max(0, v - 0.05)), -1)));
    return Array.from({ length: rows + 1 }, (_, r) => {
      const s = r / rows;
      let p = add(add(b, d, l * s), g, l * s * s);
      if (i > 0 && i < n) p = add(p, nx, (i % 2 ? 1 : -1) * pleat * l * s);
      return [p[0], p[1], p[2] * side];
    });
  });
  for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) {
    const [a, b, c, d] = [P[i][r], P[i + 1][r], P[i][r + 1], P[i + 1][r + 1]];
    const w = (s, v) => clamp((s * f.l(v)) / max) * sway;
    const [s0, s1, v0, v1] = [r / rows, (r + 1) / rows, i / n, (i + 1) / n];
    const at = (s) => gain(col({ v: (i + 0.5) / n, s, i, side, p: a }), i % 2 ? 1.02 : 0.95);
    const [lo, hi] = [at(s0 + 0.33 / rows), at(s0 + 0.67 / rows)];
    if ((i + r) % 2) { m.tri(a, b, c, lo, [w(s0, v0), w(s0, v1), w(s1, v0)]); m.tri(b, d, c, hi, [w(s0, v1), w(s1, v1), w(s1, v0)]); }
    else { m.tri(a, b, d, lo, [w(s0, v0), w(s0, v1), w(s1, v1)]); m.tri(a, d, c, hi, [w(s0, v0), w(s1, v1), w(s1, v0)]); }
  }
}
