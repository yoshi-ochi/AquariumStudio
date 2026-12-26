import * as THREE from 'three';
import { mix } from '../creatureKit.js';
import { Faces, eye, line, onSurf, oval, strip, surfOf, zoned } from '../creatureZone.js';
import { at, rows } from '../creatureSoftPinniped.js';
import { X, crest, done, flukes, knobs, pectoral } from './sea72.js';

/**
 * 第103弾（クジラ類15種）の部品：横の輪郭・幅・ひれの寸法の表 → クジラ1頭。参照なし型。数値と出典は docs/model/batches/103.md。
 * 全長（吻端〜尾びれの切れ込み）を1、+X が頭、s は吻端からの距離。角度は背の正中 0°〜腹の正中 180°。右は side 1（+Z）、左は -1。
 */
export { X, at, crest, eye, knobs, line, mix, onSurf, oval, strip };

/** 横から見た輪郭の表 → 断面。[s, 背の高さ, 腹の高さ, 幅の半分, いちばん広い所の高さ（省くと中央）, 角ばり] */
export const outline = (list) => rows(list.map(([s, hi, lo, w, cy = (hi + lo) / 2, p = 1]) => [s, cy, hi - cy, cy - lo, w, p]));

/** 輪切りの位置：頭ほど細かく n 本 */
export const cuts = (n, k = 1.45, end = 0.972) => Array.from({ length: n }, (_, i) => X(end * (i / (n - 1)) ** k));

const fn = (hex) => (typeof hex === 'function' ? hex : () => hex);
export const rnd = (i, k = 0) => { const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return v - Math.floor(v); };

/** 面ごとの小さなむら。明るさを割合で変える（白や黒を混ぜると、黒い体だけ市松に見える） */
const TONE = new THREE.Color();
export const grain = (hex, h, k) => { TONE.set(hex).multiplyScalar(1 + (h - 0.5) * k); return TONE.setRGB(Math.min(1, TONE.r), Math.min(1, TONE.g), Math.min(1, TONE.b)).getHex(); };
export const skin = (hex, k = 0.09) => (u, deg, h) => grain(hex, h, k * 4.5);

/** 閉じた口の段：口の線より上（上あご）の幅を pinch だけ細くする。s = end でなくなる */
export const lip = (mouth, pinch, end, more = null) => (q, x, deg) => {
  const s = 0.5 - x;
  if (deg < mouth(x) + 0.5 && s < end) q.z *= 1 - pinch * Math.min(1, (1 - s / end) * 2.2) * Math.min(1, deg / 30);
  return more ? more(q, x, deg) : q;
};

/** 正中の稜：背の角度 14°より内側だけを h だけ高くする */
export const ridge = (s0, s1, h, wide = 14) => (q, x, deg) => {
  const s = 0.5 - x;
  if (deg < wide && s > s0 && s < s1) q.y += h * Math.sin(((s - s0) / (s1 - s0)) * Math.PI) ** 0.6 * (1 - deg / wide);
  return q;
};

/** のどのひだ：口の線の下 from(x) から腹の正中まで、うねと溝を交互に n 本。溝は end(角度) の s まで */
export function pleats(n, from, ridgeHex, groove, { start = 0.03, end = () => 0.55, base }) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const edge = (f) => (x) => from(x) + ((180 - from(x)) * (k + f)) / (n - 0.16);
    out.push({ n: 1, to: edge(0.68), hex: ridgeHex });
    if (k < n - 1) out.push({ n: 1, to: edge(1), hex: (u, deg, h) => (0.5 - u < start || 0.5 - u > end(deg) ? (base ?? ridgeHex)(u, deg, h) : groove) });
  }
  return out;
}

/**
 * 胸びれ。s0・deg 付け根、len 長さ、lead・trail は付け根からの割合ごとの幅（[割合, 幅] の表）、back・rise は先の反り、t 付け根の厚み。
 * bump：[割合, 前へ出す量, 幅] 前の縁のふくらみ
 */
export function paddles(S, { s0, deg, len, dir = [-0.6, -0.46, 0.66], lead, trail, t = 0.026, back = 0, rise = 0, twist = 0.1, n = 8, bump = null }, hex) {
  const [f0, f1] = [at(lead), at(trail)];
  const secs = [[-0.024, f0(X(0)) * 0.95, f1(X(0)) * 0.95, t * 1.1]];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const out = bump ? bump[1] * Math.exp(-(((f - bump[0]) / bump[2]) ** 2)) : 0;
    secs.push([f * len, f0(X(f)) + out, f1(X(f)), t * (1 - f) ** 0.8 + 0.003, back * f ** 2, rise * f ** 2]);
  }
  return [1, -1].flatMap((s) => pectoral(S, s, [s0, deg], dir, secs, fn(hex), twist));
}

/** 背びれ：付け根 s0〜s1、高さ h、先の s（tip）、先の幅 w。lean は前の縁の丸み（大きいほど鎌形）、hook は後ろの縁のえぐれ */
export function dorsal(P, { s0, s1, h, tip, w = 0.012, t = 0.02, lean = 1.6, hook = 0.6, n = 7 }, hex) {
  const secs = [[-0.022, s0 - 0.012, s1 + 0.006, t * 1.3]];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const a = s0 + (tip - s0) * (0.35 * f + 0.65 * f ** lean);
    const b = s1 + (tip + w - s1) * f ** hook;
    secs.push([h * f, a, Math.max(a + 0.003, b), t * (1 - f) + 0.003]);
  }
  return crest(P, secs, hex);
}

/** 尾びれ：half 片側の幅、f0 付け根の前の縁、tip 先の s、notch 切れ込みの底、lobe 後ろの縁のいちばん後ろ、sweep 前の縁の丸み */
export function tail({ half, f0 = 0.905, tip = 1.012, notch = 0.988, lobe = 1.008, sweep = 1.5, t = 0.024, n = 8, rag = 0 }, hex) {
  const secs = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const b = notch + (lobe - notch) * Math.min(1, f / 0.24) ** 0.7 + (tip - lobe) * Math.max(0, (f - 0.5) / 0.5) ** 1.5 + (i && i < n ? (i % 2 ? rag : -rag) : 0);
    const a = f0 + (tip - f0) * (0.22 * f + 0.78 * f ** sweep);
    secs.push([half * f, Math.min(a, b - 0.004), b + 0.001, t * (1 - f) + 0.003]);
  }
  return flukes(secs, fn(hex));
}

/** 噴気孔。ヒゲクジラは左右2つ（two）、ハクジラは三日月形1つ */
export const blow = (S, s, hex, two = false) => (two
  ? [1, -1].map((side) => oval(S, { u: X(s), deg: 8, ru: 0.0095, rd: 2.2, rot: -0.12, hex, side, n: 6, lift: 0.0026 }))
  : [strip(S, [[X(s - 0.004), -15], [X(s + 0.003), 0], [X(s - 0.004), 15]], [[X(s + 0.004), -14], [X(s + 0.009), 0], [X(s + 0.004), 14]], { hex, lift: 0.0014 })]);

/** 散らす斑。at：[s の始め, 終わり], [角度の始め, 終わり]。r は半径、hex(i) 色。左右で並びを変える */
export function specks(S, P, count, [s0, s1], [d0, d1], r, hex, { long = 1.3, seed = 0, n = 6, pow = 1, lift = 0.0013, skip = () => false } = {}) {
  const out = [];
  for (const side of [1, -1]) for (let i = 0; i < count; i++) {
    const s = s0 + (s1 - s0) * ((i * 0.7549 + (side > 0 ? 0 : 0.31) + seed * 0.13) % 1);
    const deg = d0 + (d1 - d0) * ((i * 0.5698 + 0.08 * rnd(i, side + 2 + seed)) % 1) ** pow;
    if (skip(s, deg)) continue;
    const size = r * (0.45 + 0.85 * rnd(i, 3 + seed));
    out.push(oval(S, { u: X(s), deg, ru: size * long, rd: Math.min(14, (size / P(X(s)).w) * 57.3), rot: rnd(i, 4 + seed) * 3, hex: hex(i, deg, s), side, n, wob: 0.22, seed: i + seed, lift }));
  }
  return out;
}

/** 傷あと：細く長い線。平行な2〜3本が混ざる */
export function scratches(S, count, [s0, s1], [d0, d1], hex, { len = 0.07, w = 0.0022, seed = 0 } = {}) {
  const out = [];
  for (const side of [1, -1]) for (let i = 0; i < count; i++) {
    const r = (k) => rnd(i + seed, k + (side > 0 ? 0 : 13));
    const s = s0 + (s1 - s0) * ((i * 0.618 + r(1) * 0.2) % 1);
    const deg = d0 + (d1 - d0) * r(2);
    const L = len * (0.4 + 0.9 * r(3));
    const tilt = (r(4) - 0.5) * 60;
    for (let k = 0; k < (i % 4 === 0 ? 2 : 1); k++) {
      out.push(line(S, [0, 0.5, 1].map((f) => [X(s + L * f + k * 0.004), deg + k * 6 + tilt * (f - 0.5) + (r(5) - 0.5) * 12 * Math.sin(f * Math.PI)]), [0.0006, w, 0.0005], { hex, side, lift: 0.0017 }));
    }
  }
  return out;
}

/** 左右の色が違う体：右の色で作った体に、左の色で作った体の左半分の色を写す（面の並びは同じ） */
export function twoSided(S, us, right, left) {
  const [a, b] = [zoned(S, us, right), zoned(S, us, left)];
  const [c, d] = [a.attributes.color, b.attributes.color];
  for (let i = c.array.length / 2; i < c.array.length; i++) c.array[i] = d.array[i];
  return a;
}

/**
 * クジラ1頭。t：{ P 輪郭（outline）, us 輪切り, shape 面の変形, zones 色帯, body(S) 色帯の代わり, eyes {s,deg,r,hex,rim}, blow [s, 2つか], hole 噴気孔の色, dorsal, fin 背びれの色, flip, paddle 胸びれの色, tail, fluke 尾びれの色, extra(S,P) }
 */
export function whale({ solid }, t) {
  const S = surfOf(t.P, t.shape ?? null);
  const parts = [t.body ? t.body(S) : zoned(S, t.us, t.zones)];
  const e = t.eyes;
  for (const side of [1, -1]) parts.push(...eye(solid, S, X(e.s), e.deg, e.r, { hex: e.hex ?? 0x0b0b0d, rim: e.rim ? { w: t.P(X(e.s)).w, hex: e.rim } : null, side, sink: 0.2 }));
  parts.push(...blow(S, t.blow[0], t.hole ?? 0x08090a, t.blow[1]));
  if (t.dorsal) parts.push(dorsal(t.P, t.dorsal, t.fin));
  parts.push(...paddles(S, t.flip, t.paddle), ...tail(t.tail, t.fluke));
  if (t.extra) parts.push(...t.extra(S, t.P).flat());
  return done(parts, 5);
}

/** 面の上に立つ細い稜（断面が三角）。pts：[s, 角度]、w 底の幅、h 高さ */
export function keel(S, pts, w, h, hex, side = 1) {
  const f = new Faces();
  const P = pts.map(([s, d]) => onSurf(S, X(s), d, side, 0));
  const edge = P.map(({ p, n }, i) => {
    const t = P[Math.min(P.length - 1, i + 1)].p.clone().sub(P[Math.max(0, i - 1)].p).normalize();
    const b = t.cross(n).normalize().multiplyScalar(w / 2);
    const k = i === 0 || i === P.length - 1 ? 0 : h;
    return { a: p.clone().add(b).addScaledVector(n, 0.0006), b: p.clone().sub(b).addScaledVector(n, 0.0006), c: p.clone().addScaledVector(n, k + 0.001), out: [n.clone().add(b.clone().normalize()), n.clone().sub(b.clone().normalize())] };
  });
  for (let i = 0; i < edge.length - 1; i++) {
    const [p, q] = [edge[i], edge[i + 1]];
    f.tri(p.a, q.a, p.c, hex, p.out[0]);
    f.tri(p.c, q.a, q.c, hex, p.out[0]);
    f.tri(p.b, p.c, q.b, hex, p.out[1]);
    f.tri(p.c, q.c, q.b, hex, p.out[1]);
  }
  return f.build(true);
}
