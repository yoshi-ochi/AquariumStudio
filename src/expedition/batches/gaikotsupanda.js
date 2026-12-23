import { mix } from '../creatureKit.js';
import { curve } from '../creatureHerpKit.js';
import { V, Faces, hash3, noise, peg, TAU } from './kit79.js';
import { ribbon, tube } from './tube94.js';

/**
 * ガイコツパンダホヤ（参照なし型）。根元の茎（匍匐茎）でつながる4つの個虫の群れ。いちばん高い個虫の高さが約1、底が y=0、顔は +X を向く。
 * 透ける被嚢（userData.clear）の中に、肋骨のような白い横走血管、黒い内柱、白い顔と黒い目・鼻、消化管を置く。
 * 値と出典は docs/model/batches/94.md
 */
/** 個虫の外形（0 根元 → 1 頂）：半径と、前への傾き */
const OUT = curve([[0, 0.052], [0.06, 0.044], [0.16, 0.058], [0.3, 0.09], [0.42, 0.102], [0.52, 0.106], [0.64, 0.128], [0.78, 0.142], [0.88, 0.136], [0.95, 0.108], [0.985, 0.066], [1, 0.02]]);
const LEAN = curve([[0, 0], [0.3, 0.004], [0.6, 0.0], [0.85, 0.022], [1, 0.045]]);

/** 個虫1つ。o 根元、h 高さ、turn 向き（顔が +X から回る角度）、tilt 横への傾き */
function zooid(f, skin, { o, h, turn, tilt = 0, seed }, col) {
  const w = 1.12;
  const place = (p) => { // 個虫の座標（x 顔の側、y 高さ 0〜1、z 横）→ 群れの座標
    const [x, y, z] = [p.x * w, p.y, p.z * w + tilt * p.y ** 1.6];
    return V(o[0] + h * (x * Math.cos(turn) - z * Math.sin(turn)), o[1] + h * y, o[2] + h * (x * Math.sin(turn) + z * Math.cos(turn)));
  };
  const flat = (d) => place(d).sub(place(V(0, 0, 0)));
  const wall = (y, a, k = 1) => V(LEAN(y) + Math.cos(a) * OUT(y) * k, y, Math.sin(a) * OUT(y) * k * 1.04);
  // ---- 被嚢：透ける瓶の形 ----
  const YS = [0, 0.06, 0.16, 0.28, 0.4, 0.52, 0.64, 0.76, 0.86, 0.935, 0.98, 1];
  const N = 12;
  const q = (j, i, k = 1) => place(wall(YS[j], (i / N) * TAU, k));
  for (let j = 0; j < YS.length - 1; j++) for (let i = 0; i < N; i++) {
    const [a, b, d, e] = [q(j, i), q(j, i + 1), q(j + 1, i), q(j + 1, i + 1)];
    const out = a.clone().add(e).multiplyScalar(0.5).sub(place(V(LEAN(YS[j]), (YS[j] + YS[j + 1]) / 2 - 0.02 - (j > 7 ? 0.05 : 0), 0)));
    const t = mix(col.glass, col.milk, 0.65 * hash3(i, j, seed));
    skin.tri(a, b, d, t, out); skin.tri(b, e, d, t, out);
  }
  // ---- 胸：えらの袋。白い横走血管が肋骨のように並び、背（顔の側）と腹（内柱の側）で細くなる ----
  const M = 12;
  for (let k = 0; k < 9; k++) {
    const y = 0.5 + 0.042 * k;
    const [P, W] = [[], []];
    for (let i = 0; i <= M; i++) {
      const a = 0.32 + ((TAU - 0.64) * i) / M; // 顔の正面はあける
      const p = wall(y - 0.022 * Math.sin(a / 2) ** 2, a, 0.83); // 後ろへ下がる弧
      P.push(place(p));
      W.push(flat(V(0, 1, 0)).normalize());
    }
    ribbon(f, P, W, (t) => h * (0.0078 + 0.0032 * Math.sin(Math.PI * t)), () => col.bone);
  }
  // 内柱：腹の正中（後ろ側）を縦に走る黒い線。背の正中の短い黒い線は、出水孔の下
  tube(f, [0.44, 0.54, 0.66, 0.78, 0.87].map((y) => place(wall(y, Math.PI, 0.87)).toArray()), (t) => h * (0.0062 + 0.003 * Math.sin(Math.PI * t)), () => col.black, { n: 4, steps: 7, start: true });
  // ---- 腹：消化管の輪と、クリーム色の胃 ----
  const gut = [[0.0, 0.5, 0.0], [0.004, 0.42, 0.012], [0.012, 0.31, 0.02], [0.004, 0.2, 0.012], [-0.012, 0.16, -0.012], [-0.022, 0.24, -0.026], [-0.01, 0.36, -0.024], [0.03, 0.47, -0.012], [0.07, 0.62, 0]];
  tube(f, gut.map((p) => place(V(...p)).toArray()), (t) => h * (0.0125 + 0.022 * Math.exp(-(((t - 0.27) / 0.09) ** 2))), (t, i) => mix(t < 0.42 ? col.gut : col.gut2, 0xfff6e4, i % 2 ? 0.3 : 0), { n: 5, steps: 13, start: true });

  // ---- 顔：入水孔と出水孔のあいだの白い面。左右の黒い目、中央の黒い鼻 ----
  // 面の向き：前と上のあいだ。a 左右、b 上下（+ が上）で、外形の少し内側に張る
  const face = (a, b, lift = 0) => {
    const y = 0.85 + 0.105 * b;
    const g = (a * 0.098) / Math.max(0.05, OUT(y));
    return place(wall(y, Math.asin(Math.max(-0.97, Math.min(0.97, g))), 0.94 + lift));
  };
  const o0 = place(V(0, 0.8, 0));
  const fill = (cx, cy, rx, ry, rot, lift, hex, n = 14, rr = [0, 0.55, 1]) => {
    const at = (r, i) => { const t = (i / n) * TAU; const [u, v] = [Math.cos(t) * rx * r, Math.sin(t) * ry * r]; return face(cx + u * Math.cos(rot) - v * Math.sin(rot), cy + u * Math.sin(rot) + v * Math.cos(rot), lift); };
    for (let j = 0; j < rr.length - 1; j++) for (let i = 0; i < n; i++) {
      const [a, b, d, e] = [at(rr[j], i), at(rr[j], i + 1), at(rr[j + 1], i), at(rr[j + 1], i + 1)];
      const out = d.clone().sub(o0);
      if (j) f.tri(a, b, d, hex, out);
      f.tri(b, e, d, hex, out);
    }
  };
  fill(0, 0.06, 1.16, 0.74, 0, 0, col.white, 16, [0, 0.5, 1]);
  for (const s of [-1, 1]) fill(s * 0.54, 0.2, 0.25, 0.36, s * -0.45, 0.045, col.black, 10, [0, 1]); // 目
  fill(0, -0.12, 0.19, 0.15, 0, 0.05, col.black, 8, [0, 1]); // 鼻
  // ---- 入水孔（頂）と出水孔（顔の下）：短い管と白いふち ----
  const siphon = (p0, p1, r) => {
    const [a, b] = [place(p0), place(p1)];
    const d = b.clone().sub(a).normalize();
    const e1 = V(0, 0, 1).addScaledVector(d, -d.z).normalize();
    const e2 = d.clone().cross(e1);
    const ring = (c, k) => Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * TAU; return c.clone().addScaledVector(e1, Math.cos(t) * k * h).addScaledVector(e2, Math.sin(t) * k * h); });
    const [r0, r1, r2] = [ring(a, r * 1.15), ring(b, r), ring(b.clone().addScaledVector(d, 0.004 * h), r * 0.72)];
    for (let i = 0; i < 10; i++) {
      const m = (i + 1) % 10;
      const o = r0[i].clone().sub(a);
      skin.tri(r0[i], r0[m], r1[i], col.milk, o); skin.tri(r0[m], r1[m], r1[i], col.milk, o);
      f.tri(r1[i], r1[m], r2[i], col.white, d); f.tri(r1[m], r2[m], r2[i], col.white, d);
    }
  };
  siphon(V(0.03, 0.965, 0), V(0.052, 1.035, 0), 0.046);
  siphon(V(0.14, 0.745, 0), V(0.198, 0.752, 0), 0.038);
  tube(f, [0.71, 0.66, 0.6].map((y) => place(wall(y, 0, 0.9)).toArray()), () => h * 0.0075, () => col.black, { n: 5, steps: 4, start: true });
  return place;
}

export function gaikotsupanda(c) {
  const { body, belly, fin } = c.colors;
  const col = { glass: mix(body, 0xc4dce6, 0.4), milk: mix(belly, 0xffffff, 0.4), white: mix(belly, 0xffffff, 0.6), bone: mix(belly, 0xf0f6fa, 0.4), black: mix(fin, 0x0c0c10, 0.5), gut: 0xe8c890, gut2: 0xd8a878 };
  const f = new Faces();
  const skin = new Faces();
  const Z = [
    { o: [0.02, 0.05, -0.02], h: 0.92, turn: 0.0, tilt: 0.02, seed: 1 },
    { o: [0.04, 0.045, 0.27], h: 0.74, turn: 0.28, tilt: 0.09, seed: 2 },
    { o: [0.0, 0.045, -0.3], h: 0.66, turn: -0.3, tilt: -0.1, seed: 3 },
    { o: [0.24, 0.04, 0.12], h: 0.46, turn: 0.1, tilt: 0.02, seed: 4 },
  ];
  Z.forEach((z) => zooid(f, skin, z, col));
  // ---- 匍匐茎：岩の上で個虫の根元をつなぐ、細い茎 ----
  const stolon = (a, b, s) => tube(f, [a, [(a[0] + b[0]) / 2 + 0.05 * s, 0.062, (a[2] + b[2]) / 2], b], (t) => 0.017 - 0.004 * Math.sin(Math.PI * t), (t, i) => mix(col.milk, 0xd8c8b0, i % 2 ? 0.6 : 0.35), { n: 5, steps: 6 });
  for (const [a, b, s] of [[0, 1, 1], [0, 2, -1], [1, 3, 1], [0, 3, 0.4]]) stolon(Z[a].o, Z[b].o, s);
  for (const z of Z) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + z.seed; const r = 0.058 * z.h; peg(f, [V(z.o[0] + Math.cos(a) * r * 0.5, 0.075, z.o[2] + Math.sin(a) * r * 0.5), V(z.o[0] + Math.cos(a) * (r + 0.05), 0.05, z.o[2] + Math.sin(a) * (r + 0.05))], [0.016, 0.004], () => mix(col.milk, 0xd8c8b0, 0.5), 4); }
  // ---- 付いている岩（死んだサンゴの平たい塊） ----
  const N = 18;
  const rock = (r, y, i) => { const a = (i / N) * TAU; const k = 1 + 0.12 * Math.sin(a * 3 + 0.5) + 0.06 * Math.sin(a * 5 + 2); return V(0.06 + Math.cos(a) * 0.3 * r * k, y + (y > 0.02 ? 0.012 * noise(Math.cos(a) * r * 3 + 4, 1, Math.sin(a) * r * 3 + 4) : 0), -0.01 + Math.sin(a) * 0.43 * r * k); };
  const R = [[0.35, 0.056], [0.7, 0.05], [0.94, 0.034], [1, 0]];
  for (let j = 0; j < R.length; j++) for (let i = 0; i < N; i++) {
    const h = (s) => mix(0x8a8078, noise(i * 0.7, j, s) > 0.5 ? 0xb06a78 : 0x5e5a52, 0.5 * hash3(i, j, s));
    if (!j) { f.tri(V(0.06, 0.062, -0.01), rock(...R[0], i), rock(...R[0], i + 1), h(1), V(0, 1, 0)); continue; }
    const [a, b, d, e] = [rock(...R[j - 1], i), rock(...R[j - 1], i + 1), rock(...R[j], i), rock(...R[j], i + 1)];
    const o = a.clone().sub(V(0.06, 0, -0.01)).multiplyScalar(j).add(V(0, 0.3, 0));
    f.tri(a, b, d, h(1), o); f.tri(b, e, d, h(2), o);
  }
  for (let i = 0; i < N; i++) f.tri(V(0.06, 0, -0.01), rock(1, 0, i), rock(1, 0, i + 1), 0x4a4640, V(0, -1, 0));
  const [g, s] = [f.build(true), skin.build(true)];
  Object.assign(s.userData, { clear: true, opacity: 0.26 });
  for (const q of [g, s]) q.userData.photo = true;
  return [g, s];
}
