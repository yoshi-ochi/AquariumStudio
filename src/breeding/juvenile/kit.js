import * as THREE from 'three';

/**
 * 幼体モデルの部品。1つの入れ物（Mesh）に三角形を直接積む。球や円柱は使わず、必要な面だけを張る（1体 150〜900 枚）。
 * 面の向きは積むときに外向きへそろえるので、全部の部品に wound の印を付ける（creatureFacet.js の陰影がそのまま効く）。
 * k・ta〜tc は、ひれ・脚・翼の印（finTag.js の FIN・creaturePose.js の LIMB）と、付け根 0 → 先 1。
 */
export class Mesh {
  pos = [];
  col = [];
  fin = [];
  finT = [];

  tri(a, b, c, hex, k = 0, ta = 0, tb = 0, tc = 0) {
    C.set(hex);
    for (const [p, t] of [[a, ta], [b, tb], [c, tc]]) {
      this.pos.push(p[0], p[1], p[2]);
      this.col.push(C.r, C.g, C.b);
      this.fin.push(k);
      this.finT.push(t);
    }
  }

  /** 中心 o から見て外を向く三角形 */
  out(o, a, b, c, hex, ...tag) {
    const n = cross(sub(b, a), sub(c, a));
    const m = [(a[0] + b[0] + c[0]) / 3 - o[0], (a[1] + b[1] + c[1]) / 3 - o[1], (a[2] + b[2] + c[2]) / 3 - o[2]];
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) this.tri(a, b, c, hex, ...tag);
    else this.tri(a, c, b, hex, tag[0], tag[1], tag[3], tag[2]);
  }

  /** 薄い面（ひれ・羽）。上を向く側を表にする */
  sheet(a, b, c, hex, ...tag) {
    if (cross(sub(b, a), sub(c, a))[1] >= 0) this.tri(a, b, c, hex, ...tag);
    else this.tri(a, c, b, hex, tag[0], tag[1], tag[3], tag[2]);
  }

  /** 点列 from と to のあいだの薄い面。hex は1色か、すき間ごとの色 */
  strip(from, to, hex, k = 0, t0 = 0, t1 = 1) {
    for (let i = 0; i < from.length - 1; i++) {
      const h = Array.isArray(hex) ? hex[i % hex.length] : hex;
      if (dist(from[i], from[i + 1]) > 1e-5) this.sheet(from[i], from[i + 1], to[i], h, k, t0, t0, t1);
      if (dist(to[i], to[i + 1]) > 1e-5) this.sheet(from[i + 1], to[i + 1], to[i], h, k, t0, t1, t1);
    }
  }

  /** 輪（同じ点数の閉じた点列）をつないだ立体。hexFn(j, i)。tag(j) → 付け根からの割合。両端は1点でふさぐ */
  loft(rings, hexFn, { k = 0, tag = () => 0, cap0 = true, cap1 = true } = {}) {
    const hexOf = typeof hexFn === 'function' ? hexFn : () => hexFn;
    const n = rings[0].length;
    const mid = rings.map(center);
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [rings[j][i], rings[j][(i + 1) % n], rings[j + 1][i], rings[j + 1][(i + 1) % n]];
      const o = lerp3(mid[j], mid[j + 1], 0.5);
      const h = hexOf(j, i);
      const [t0, t1] = [tag(j), tag(j + 1)];
      if ((i + j) % 2) {
        if (dist(a, b) > 1e-5) this.out(o, a, b, c, h, k, t0, t0, t1);
        if (dist(c, d) > 1e-5) this.out(o, b, d, c, h, k, t0, t1, t1);
      } else {
        if (dist(a, b) > 1e-5) this.out(o, a, b, d, h, k, t0, t0, t1);
        if (dist(c, d) > 1e-5) this.out(o, a, d, c, h, k, t0, t1, t1);
      }
    }
    const cap = (j, o, from) => {
      if (dist(rings[j][0], rings[j][Math.floor(n / 2)]) < 1e-4) return;
      for (let i = 0; i < n; i++) this.out(from, mid[j], rings[j][i], rings[j][(i + 1) % n], hexOf(Math.min(j, rings.length - 2), i), k, tag(j), tag(j), tag(j));
    };
    if (cap0) cap(0, mid[0], mid[1]);
    if (cap1) cap(rings.length - 1, mid.at(-1), mid.at(-2));
  }

  /** 管（脚・腕・触手・首）。pts: 通る点、r: 各点の半径（数値か [面内, 横]）、n: 断面の角の数 */
  tube(pts, r, hex, { n = 4, ...opt } = {}) {
    const rings = pts.map((p, j) => {
      const d = norm(sub(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j - 1)]));
      const side = Math.abs(d[2]) > 0.92 ? [0, 1, 0] : [0, 0, 1];
      const n1 = norm(cross(side, d));
      const n2 = norm(cross(d, n1));
      const [ra, rb] = Array.isArray(r[j]) ? r[j] : [r[j], r[j]];
      return Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return p.map((v, q) => v + n1[q] * Math.cos(a) * ra + n2[q] * Math.sin(a) * rb);
      });
    });
    this.loft(rings, hex, { tag: (j) => j / (pts.length - 1), ...opt });
  }

  /** 角ばった玉。n: 横の角の数、m: 縦の段。hex は1色か (u 高さ0〜1, a 角度) の関数 */
  ball(o, [rx, ry, rz], hex, { n = 6, m = 4, turn = null, ...opt } = {}) {
    const rings = Array.from({ length: m + 1 }, (_, j) => {
      const p = (j / m) * Math.PI;
      return Array.from({ length: n }, (_, i) => {
        const a = ((i + (j % 2) * 0.5) / n) * Math.PI * 2;
        const q = [Math.cos(a) * Math.sin(p) * rx, Math.cos(p) * ry, Math.sin(a) * Math.sin(p) * rz];
        return add(o, turn ? turn(q) : q);
      });
    });
    this.loft(rings, typeof hex === 'function' ? (j, i) => hex(1 - (j + 0.5) / m, (i / n) * Math.PI * 2) : hex, { cap0: false, cap1: false, ...opt });
  }

  /** 円すい（とげ・くちばし・角）。base の中心 a、先 b */
  cone(a, b, r, hex, n = 4, ...tag) {
    const d = norm(sub(b, a));
    const side = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u = norm(cross(side, d));
    const v = cross(d, u);
    const [ra, rb] = Array.isArray(r) ? r : [r, r];
    const at = (i) => { const w = (i / n) * Math.PI * 2; return a.map((x, q) => x + u[q] * Math.cos(w) * ra + v[q] * Math.sin(w) * rb); };
    for (let i = 0; i < n; i++) this.out(lerp3(a, b, 0.2), at(i), at(i + 1), b, hex, ...(tag.length ? [tag[0], tag[1] ?? 0, tag[1] ?? 0, tag[2] ?? 1] : []));
  }

  /** 目：面 o・外向き n・半径 r。虹彩の低い山＋瞳＋光 */
  eye(o, n, r, { iris = 0x2a2420, pupil = 0x0a0c10, k = 0.72, shine = true, sides = 6 } = {}) {
    const d = norm(n);
    const u = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d));
    const v = cross(d, u);
    const at = (x, y, h) => o.map((w, q) => w + u[q] * x + v[q] * y + d[q] * h);
    const ring = (R, h, hex, top) => {
      for (let i = 0; i < sides; i++) {
        const [a, b] = [i, i + 1].map((j) => (j / sides) * Math.PI * 2);
        this.tri(at(0, 0, top), at(Math.cos(a) * R, Math.sin(a) * R, h), at(Math.cos(b) * R, Math.sin(b) * R, h), hex);
      }
    };
    if (k < 1) ring(r, -r * 0.25, iris, r * 0.32);
    ring(r * k, k < 1 ? r * 0.12 : -r * 0.25, pupil, r * 0.42);
    if (shine) {
      const s = r * 0.24;
      const [x, y] = [d[2] > 0 ? r * 0.2 : -r * 0.2, r * 0.26];
      this.tri(at(x - s, y - s * 0.6, r * 0.46), at(x + s, y - s * 0.6, r * 0.46), at(x, y + s, r * 0.46), 0xffffff);
    }
  }

  build(mark = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aFin', new THREE.Float32BufferAttribute(this.fin, 1));
    g.setAttribute('aFinT', new THREE.Float32BufferAttribute(this.finT, 1));
    Object.assign(g.userData, { wound: true, photo: true }, mark);
    return g;
  }
}

const C = new THREE.Color();
const D = new THREE.Color();
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const center = (r) => r.reduce((m, p) => add(m, p), [0, 0, 0]).map((v) => v / r.length);
/** 2色を混ぜる（t=0 で a） */
export const mix = (a, b, t) => C.set(a).lerp(D.set(b), clamp(t)).getHex();
/** 決まった乱数（同じ種は毎回同じ形） */
export const rand = (i, j = 0) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
/** 折れ線 [[x, y], ...] の x での値 */
export function curve(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / Math.max(1e-9, pts[i][0] - pts[i - 1][0]));
  return pts.at(-1)[1];
}
/** 左右対称に2回呼ぶ（s = 1 左 / -1 右） */
export const both = (fn) => { fn(1); fn(-1); };
