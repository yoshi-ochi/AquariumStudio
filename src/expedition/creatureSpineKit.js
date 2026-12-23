import * as THREE from 'three';
import { curve, hash3 } from './creatureHerpKit.js';
import { Faces, V } from './creatureZone.js';

/**
 * 曲がった背骨に沿って断面を並べ、尾の先から鼻先まで1枚の面にする部品（第49弾：ラッコ・ケヅメリクガメの首と頭・イリエワニ）。
 * 位置は背骨に沿った長さ s、断面の点は t（0 背の中央 → 11 腹の中央）、左右は side（±1）で指す。
 * 断面の点は [横, 縦]（縦は背が +）で、単位は全長の 1/1000。
 */
const D = Math.PI / 180;
export const ANG = [0, 16, 33, 50, 66, 82, 96, 108, 122, 140, 160, 180];
const N = ANG.length;
const spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

/** 胴・首・尾の断面：背 top、腹 bot、半幅 w。pb・pt を小さくすると腹・背が平たい */
export const trunk = (top, bot, w, pb = 1, pt = 1) => ANG.map((a) => {
  const [c, k] = [Math.cos(a * D), Math.sin(a * D)];
  return c > 0 ? [w * spow(k, pt), top * spow(c, pt)] : [w * spow(k, pb), bot * spow(c, pb)];
});
/** 頭の断面：頭頂 top、眉の稜・頬・口の合わせ目・下あごの縁の [横, 高さ]、のど bot。口の合わせ目は t = 6.5 */
export const skull = (top, [rw, ry], [cw, cy], [lw, ly], [jw, jy], bot) => [
  [0, top], [rw * 0.4, top - (top - ry) * 0.1], [rw * 0.76, top - (top - ry) * 0.42], [rw, ry],
  [rw + (cw - rw) * 0.45, ry + (cy - ry) * 0.42], [cw, cy], [lw, ly + 1.4], [lw - 0.4, ly - 1.4],
  [jw, jy], [jw * 0.8, jy + (bot - jy) * 0.62], [jw * 0.44, jy + (bot - jy) * 0.93], [0, bot],
];

/**
 * 背骨。s = 0 の点 o から、上向きの角度 pitch(s) と右向きの角度 yaw(s)（度）を積み上げる。
 * height(s) を渡すと、高さは角度でなくその値にする（地面に寝る尾や胴）。belly なら背が下（仰向け）
 */
export function backbone({ from, to, o = [0, 0, 0], pitch = () => 0, yaw = () => 0, height = null, belly = false, step = 0.0025 }) {
  const walk = (end) => {
    const k = Math.sign(end) || 1;
    const out = [V(...o)];
    if (height) out[0].y = height(0);
    for (let i = 0; i * step < Math.abs(end) + 0.03; i++) {
      const s = k * (i + 0.5) * step;
      const [a, w] = [pitch(s) * D, yaw(s) * D];
      const q = out[i].clone().addScaledVector(V(Math.cos(a) * Math.cos(w), Math.sin(a), Math.cos(a) * Math.sin(w)), k * step);
      if (height) q.y = height(k * (i + 1) * step);
      out.push(q);
    }
    return out;
  };
  const aft = from < 0 ? walk(from).slice(1).reverse() : [];
  const pts = [...aft, ...walk(to)];
  const at = (s) => {
    const f = Math.min(pts.length - 1.001, Math.max(0, s / step + aft.length));
    const i = Math.floor(f);
    return pts[i].clone().lerp(pts[i + 1], f - i);
  };
  /** 中心 o、前向き t、背の向き n、右（+Z）の向き b */
  return (s) => {
    const t = at(s + 0.006).sub(at(s - 0.006)).normalize();
    const b = V(0, 0, 1).addScaledVector(t, -t.z).normalize();
    const n = b.clone().cross(t).normalize();
    return { o: at(s), t, n: belly ? n.negate() : n, b };
  };
}

/** 背骨 frame と断面の表 keys（[s, 断面] の列）から体を作る */
export function spineBody(frame, keys) {
  const PT = Array.from({ length: N }, (_, i) => [0, 1].map((k) => curve(keys.map(([s, pts]) => [s, pts[i][k] / 1000]))));
  const [S0, S1] = [keys[0][0], keys[keys.length - 1][0]];
  const S = (s, t, side = 1) => {
    const f = frame(s);
    const i = Math.min(N - 2, Math.max(0, Math.floor(t)));
    const w = t - i;
    const [z, y] = [0, 1].map((k) => PT[i][k](s) * (1 - w) + PT[i + 1][k](s) * w);
    return f.o.addScaledVector(f.n, y).addScaledVector(f.b, side * z);
  };
  const mid = (s) => S(s, 0).add(S(s, 11)).multiplyScalar(0.5);
  /** 面の上の点 p（lift だけ浮かせる）・外向き n・前向き f */
  const on = (s, t, side = 1, lift = 0) => {
    const e = 0.004;
    const du = S(Math.min(S1, s + e), t, side).sub(S(Math.max(S0, s - e), t, side));
    const dt = S(s, Math.min(11, t + 0.35), side).sub(S(s, Math.max(0, t - 0.35), side));
    const n = du.clone().cross(dt).normalize();
    const p = S(s, t, side);
    if (n.dot(p.clone().sub(mid(s))) < 0) n.negate();
    return { p: p.addScaledVector(n, lift), n, f: du.normalize() };
  };
  /** 輪切りの位置 rings で面を張る。color(s, t, h) は三角形ごとの色（h は 0〜1 の乱数、左右で同じ） */
  const skin = (rings, color, caps = [true, true]) => {
    const f = new Faces();
    for (const side of [1, -1]) {
      const P = rings.map((s) => ANG.map((_, t) => S(s, t, side)));
      const face = (a, b, c, s, t, m) => {
        const g = a.clone().add(b).add(c).divideScalar(3);
        f.tri(a, b, c, color(s, t, hash3(g.x, g.y, g.z)), g.sub(m));
      };
      for (let j = 0; j < rings.length - 1; j++) {
        const s = (rings[j] + rings[j + 1]) / 2;
        const m = mid(s);
        for (let i = 0; i < N - 1; i++) {
          const [a, b, c, d] = [P[j][i], P[j + 1][i], P[j][i + 1], P[j + 1][i + 1]];
          if ((i + j) % 2) face(a, b, c, s, i + 0.33, m), face(c, b, d, s, i + 0.67, m);
          else face(a, b, d, s, i + 0.33, m), face(a, d, c, s, i + 0.67, m);
        }
      }
      [0, rings.length - 1].forEach((j, k) => {
        if (!caps[k]) return;
        const out = frame(rings[j]).t.multiplyScalar(k ? 1 : -1);
        for (let i = 0; i < N - 1; i++) f.tri(mid(rings[j]), P[j][i], P[j][i + 1], color(rings[j], i + 0.5, 0.5), out);
      });
    }
    return f.build(true);
  };
  /** 鼻先を回って左右をつなぐ細い線（口の合わせ目）。line は [s, t] の列（先頭が鼻先） */
  const seam = (line, w, hex, lift = 0.0007) => {
    const [L, R] = [-1, 1].map((q) => line.map(([s, t]) => on(s, t, q, lift)));
    const T = frame(S1).t;
    const tip = [0.25, 0.5, 0.75].map((k) => ({ p: L[0].p.clone().lerp(R[0].p, k).addScaledVector(T, lift * 1.8), n: T }));
    const P = [...L.reverse(), ...tip, ...R];
    const edge = P.map(({ p, n }, i) => {
      const d = P[Math.min(P.length - 1, i + 1)].p.clone().sub(P[Math.max(0, i - 1)].p).normalize();
      const b = d.cross(n).normalize().multiplyScalar(i === 0 || i === P.length - 1 ? w * 0.2 : w / 2);
      return [p.clone().add(b), p.clone().sub(b), n];
    });
    const f = new Faces();
    for (let i = 0; i < edge.length - 1; i++) {
      const [[a, b, n], [c, d]] = [edge[i], edge[i + 1]];
      f.tri(a, c, b, hex, n);
      f.tri(b, c, d, hex, n);
    }
    return f.build(true);
  };
  return { S, on, skin, seam, frame };
}

/** 根元が三角の細い錐（とげ・歯・毛の房・うろこ）をまとめた部品。{ p 根元, n 面の向き, dir 伸びる向き, len, w 根元の半幅, hex, flat 厚みの割合 } */
export function thorns(list) {
  const f = new Faces();
  for (const { p, n, dir, len, w, hex, flat = 0.9 } of list) {
    const d = dir.clone().normalize();
    const side = d.clone().cross(n).normalize();
    const tip = p.clone().addScaledVector(d, len);
    const base = [p.clone().addScaledVector(side, w), p.clone().addScaledVector(side, -w), p.clone().addScaledVector(n, w * flat).addScaledVector(d, -w * 0.3)];
    const c = p.clone().addScaledVector(d, len * 0.25).addScaledVector(n, w * flat * 0.28);
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) f.tri(base[a], base[b], tip, hex, base[a].clone().add(base[b]).add(tip).divideScalar(3).sub(c));
  }
  return f.build(true);
}

/** 部品全体の前後の長さを length にそろえ、前後の中央を x = 0 へ動かす。返り値は掛けた倍率とずらした量 */
export function fitLength(parts, length = 1) {
  const box = new THREE.Box3();
  parts.forEach((g) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const k = length / (box.max.x - box.min.x);
  const x = -(box.max.x + box.min.x) * 0.5 * k;
  const m = new THREE.Matrix4().makeTranslation(x, 0, 0).scale(V(k, k, k));
  parts.forEach((g) => g.applyMatrix4(m));
  return { k, x };
}
export { Faces, V, curve, hash3 };
