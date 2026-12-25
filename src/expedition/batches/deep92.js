import { WHITE, TAU, V, Faces, hash3, rng, mix, smooth, steps, bellOf, skinBell, stripe, thread, polar, sheet, round, pipe, hoop, pack } from './kit92.js';
import { dome } from './hydro92.js';

/** 深海の2種：アカチョウチンクラゲとダイオウクラゲ（参照なし型）。数値と出典は docs/model/batches/92.md */

/** アカチョウチンクラゲ：透ける背の高い傘の中に、ちょうちんのように折りたたまれた深紅の内傘。傘の直径1・高さ1.7 */
export function akachouchin(c) {
  const { body, belly: crimson, fin } = c.colors;
  const [glass, f] = [new Faces(), new Faces()];
  const cool = mix(body, 0xb8ccdc, 0.45);
  const deep = mix(crimson, 0x4a0206, 0.7);
  dome(glass, {
    out: [[0, 0, 0.98], [0.1, 0.13, 0.96], [0.22, 0.27, 0.86], [0.36, 0.385, 0.66], [0.52, 0.46, 0.36], [0.7, 0.498, 0.0], [0.88, 0.485, -0.4], [1, 0.445, -0.7]],
    inn: [[0, 0, 0.5], [1, 0.02, 0.495]], si: [1], ni: 5,
    n: 32, ss: [0.07, 0.15, 0.25, 0.36, 0.48, 0.61, 0.74, 0.88, 1],
  }, (a, s, i, j) => mix(cool, WHITE, 0.15 + 0.5 * hash3(i, j, 1)), () => cool);
  // 内傘：横のひだ（ちょうちんの蛇腹）と、縦のゆるい畝。ひだの谷ほど暗い
  const rings = 21;
  const env = (t) => 0.4 * Math.sin(Math.min(1, t * 2.7 + 0.02) * Math.PI * 0.5) ** 0.62 + 0.03 * smooth(0.6, 1, t);
  const Y = (t) => 0.52 - 1.2 * t;
  const S = (a, t) => {
    const k = Math.round(t * rings);
    const crimp = (k % 2 ? 1 : -1) * 0.021 * smooth(0.08, 0.25, t) * (1 - 0.55 * smooth(0.86, 1, t));
    const rib = 0.014 * Math.cos(16 * a) + 0.01 * Math.sin(5 * a + t * 7);
    const r = Math.max(0, env(t) + crimp + rib * smooth(0.05, 0.3, t)) * (t === 0 ? 0 : 1);
    return V(Math.cos(a) * r, Y(t) + 0.012 * Math.sin(3 * a + k), Math.sin(a) * r);
  };
  round(f, (a, t) => (t === 0 ? V(0, Y(0), 0) : S(a, t)), 32, steps(rings), (a, t, i, j, e) => mix(j % 2 ? crimson : deep, mix(crimson, deep, 0.5), 0.2 + 0.35 * hash3(i, j, e)));
  // 内傘の内側（下からのぞくと見える）
  round(f, (a, t) => V(Math.cos(a) * (0.02 + 0.375 * t ** 0.5), 0.36 - 1.02 * t, Math.sin(a) * (0.02 + 0.375 * t ** 0.5)), 20, steps(4), (a, t, i, j, e) => mix(deep, 0x2a0206, 0.4 + 0.3 * hash3(i, j, e)), true);
  // 縁の輪・触手の付け根の瘤・触手24本
  hoop(f, (a) => [polar(a, 0.418, -0.672), polar(a, 0.446, -0.704)], 48, (i) => mix(crimson, deep, 0.4 * hash3(i, 1, 1)));
  const R = rng(9210);
  const N = 24;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.3 * (R() - 0.5)) / N) * TAU;
    const o = polar(a, 0.438, -0.7);
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const big = i % 2 === 0;
    pipe(f, (t) => V(o.x + dx * 0.02 * t, o.y + 0.02 - 0.115 * t, o.z + dz * 0.02 * t), (t) => (big ? 0.024 : 0.018) * (1 - 0.68 * t), { ts: [0, 0.45, 1], m: 5, hex: (t, j, k) => mix(crimson, deep, 0.5 * hash3(j, k, i)) });
    const L = (big ? 1.75 : 1.25) * (0.75 + 0.35 * R());
    const [ph, out, fr] = [R() * TAU, 0.1 + 0.16 * R(), 4.5 + 2 * R()];
    const P = (t) => { const r = out * Math.sin(t * 2.3) + 0.02; const w = 0.05 * Math.sin(t * fr + ph) * t; return V(o.x + dx * r - dz * w - 0.2 * t ** 1.8, o.y - 0.09 - L * t, o.z + dz * r + dx * w + 0.05 * t * t); };
    thread(f, P, { n: 14, w: (t) => 0.0088 * (1 - 0.55 * t), ph: a, twist: 5, hex: (t, k) => mix(mix(crimson, fin, 0.35 + 0.6 * t), WHITE, 0.25 * hash3(i, k, 2)) });
  }
  // 口柄：内傘の中央から下がる。口唇は縮れる
  sheet(f, (u, v) => { const r = [0.12, 0.09, 0.07, 0.1][Math.round(v * 3)] * (1 + 0.3 * v * Math.cos(4 * u)); return V(Math.cos(u) * r, 0.3 - 0.75 * v, Math.sin(u) * r); }, steps(12, 0, TAU), steps(3), (u, v, i, j, e) => mix(crimson, 0xf07050, 0.3 * hash3(i, j, e)), { loop: true });
  return pack(glass, f, { opacity: 0.2, y: -0.4 });
}

/** ダイオウクラゲ：つばの広い帽子のような暗赤褐色の傘と、布のような4本の長い口腕。触手は無い。傘の直径1 */
export function daioukurage(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const plum = mix(body, 0x3a0c14, 0.35);
  const lit = mix(belly, 0xa04a40, 0.4);
  // 傘：中央が盛り上がり、つばへなだらかに開く。縁は浅い丸い縁弁
  const B = bellOf([[0, 0, 0.3], [0.12, 0.1, 0.292], [0.28, 0.2, 0.245], [0.44, 0.29, 0.165], [0.62, 0.385, 0.085], [0.8, 0.46, 0.022], [0.92, 0.494, -0.03], [1, 0.497, -0.068]]);
  const wave = (a, s) => 0.014 * smooth(0.55, 1, s) * Math.sin(5 * a + 0.6) + 0.007 * smooth(0.7, 1, s) * Math.sin(11 * a);
  const S = (a, s, l = 0) => B(a, s, l).add(V(0, wave(a, s), 0));
  const ss = [0.08, 0.17, 0.27, 0.38, 0.49, 0.6, 0.71, 0.82, 0.92, 1];
  skinBell(f, S, { n: 40, ss, hex: (a, s, i, j) => mix(mix(lit, plum, 0.25 + 0.55 * smooth(0.1, 0.75, s)), 0x8a3430, 0.16 * hash3(i, j, 1)) });
  // 傘の下面（厚みのある寒天質）
  const U = (a, s) => { const p = S(a, 0.1 + 0.9 * s); const k = 1 - s; return V(p.x * (1 - 0.03 * k), p.y - 0.1 * k - 0.004, p.z * (1 - 0.03 * k)); };
  round(f, (a, s) => (s === 0 ? V(0, 0.15, 0) : U(a, s)), 40, [0, 0.25, 0.5, 0.78, 1], (a, s, i, j, e) => mix(plum, 0x240608, 0.25 + 0.35 * hash3(i, j, e)), true);
  // 縁弁：60枚の浅い丸い垂れ
  for (let i = 0; i < 60; i++) {
    const at = (u, d) => { const a = ((i + u) / 60) * TAU; const p = S(a, 1); return V(p.x * (1 - 0.1 * d), p.y - d, p.z * (1 - 0.1 * d)); };
    const [p, q, r, s] = [at(0, 0.002), at(1, 0.002), at(0.24, 0.026), at(0.76, 0.026)];
    const h = mix(plum, lit, 0.3 + 0.4 * hash3(i, 1, 1));
    f.tri(p, q, r, h); f.tri(q, s, r, h);
  }
  // 放射管：白っぽい細い筋が、縁の近くで網目につながる
  const vein = mix(lit, 0xd8a898, 0.55);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    stripe(f, S, { ss: [0.42, 0.56, 0.7, 0.84, 0.95], ang: (s) => a + 0.02 * Math.sin(s * 14 + i), half: () => 0.0032, lift: 0.0025, hex: (s, k) => mix(vein, plum, 0.25 + 0.4 * hash3(i, k, 1)) });
    for (const e of [-1, 1]) stripe(f, S, { ss: [0.7, 0.8, 0.9], ang: (s) => a + e * (0.006 + (s - 0.7) * 0.8), half: () => 0.0024, lift: 0.0025, hex: () => mix(vein, plum, 0.5) });
  }
  // 口腕の付け根：太い筒に合わさる
  const N = 16;
  sheet(f, (u, v) => { const r = [0.21, 0.15, 0.115, 0.1][Math.round(v * 3)] * (1 + 0.2 * v * Math.cos(4 * u - 1.4)); return V(Math.cos(u) * r, 0.13 - 0.3 * v, Math.sin(u) * r); }, steps(N, 0, TAU), steps(3), (u, v, i, j, e) => mix(plum, lit, 0.2 + 0.5 * hash3(i, j, e)), { loop: true });
  // 口腕4本：芯の溝を挟んで左右2枚の薄い幕。付け根から広がり、先へ細くなる。布のように折れながら流れる
  const LEN = [3.0, 2.55, 2.8, 2.3];
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.35;
    const L = LEN[k];
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const P = (t) => V(
      dx * (0.075 + 0.27 * Math.sin(t * 2.5)) - 0.3 * t ** 1.6 + 0.1 * Math.sin(t * 5.4 + k * 1.7) * smooth(0, 0.3, t),
      -0.08 - L * (t - 0.06 * Math.sin(t * 6.3)),
      dz * (0.075 + 0.27 * Math.sin(t * 2.5)) + 0.12 * Math.sin(t * 4.3 + k * 2.3) * smooth(0, 0.3, t),
    );
    const W = (t) => 0.25 * (0.3 + 0.7 * smooth(0, 0.16, t)) * (1 - 0.86 * smooth(0.2, 1, t) ** 0.85);
    const turn = (t) => a + TAU / 4 + 0.9 * Math.sin(t * 3.4 + k) + 1.6 * t;
    const M = 40;
    const cols = [-1, -0.58, -0.12, 0.12, 0.58, 1];
    const cloth = (u, t) => {
      const p = P(t);
      const q = turn(t);
      const [w, m] = [V(Math.cos(q), 0, Math.sin(q)), V(-Math.sin(q), 0, Math.cos(q))];
      const x = u * W(t);
      const cup = 0.3 * W(t) * u * u; // 左右の幕は、溝の側へゆるく折れる
      const fold = Math.sin(t * 46 + u * 2.4 + k) * 0.2 * W(t) * Math.abs(u) ** 1.5 + Math.sin(t * 19 + k * 2 + u) * 0.13 * W(t) * u;
      return p.addScaledVector(w, x).addScaledVector(m, cup + fold + (Math.abs(u) < 0.2 ? -0.014 : 0)).add(V(0, 0.02 * Math.sin(t * 60 + u * 3) * Math.abs(u) ** 3 * W(t) * 5, 0));
    };
    sheet(f, cloth, cols, steps(M).map((t) => t ** 1.12), (u, t, i, j, e) => mix(mix(i === 2 ? plum : mix(fin, lit, 0.35), Math.abs(u) > 0.7 ? 0xa04c42 : plum, 0.3 + 0.3 * hash3(i, j, e)), plum, 0.25 * t));
  }
  return pack(null, f);
}
