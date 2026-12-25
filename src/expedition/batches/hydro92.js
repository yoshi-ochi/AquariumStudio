import { WHITE, TAU, V, Faces, hash3, rng, mix, smooth, steps, bellOf, skinBell, stripe, thread, polar, sheet, rail, pipe, blob, bead, hoop, pack } from './kit92.js';

/** ヒドロクラゲ1：ドフラインクラゲとカミクラゲ（参照なし型）。数値と出典は docs/model/batches/92.md */

/** 傘と内傘と縁膜。どの種も同じ順（内傘 → 縁膜 → 外傘）で並べる。shape：{ out, inn, n, ss, si, velum: [内の半径, 高さ], tint } */
export function dome(glass, Q, tone, inner) {
  const [B, In] = [bellOf(Q.out), bellOf(Q.inn)];
  skinBell(glass, In, { n: Q.ni ?? 18, ss: Q.si, down: true, hex: inner });
  if (Q.velum) {
    const [r1, y1] = Q.velum;
    const e = In(0, 1);
    hoop(glass, (a) => [polar(a, e.x, e.y), polar(a, r1, y1)], 28, (i) => inner(0, 1, i, 1));
  }
  skinBell(glass, B, { n: Q.n ?? 30, ss: Q.ss, hex: tone });
  return { B, In };
}

/** ドフラインクラゲ：厚い釣鐘。4つの大きな触手瘤から触手の束、十字にのびる生殖腺。傘の直径1 */
export function dofleinkurage(c) {
  const { body, belly, fin } = c.colors;
  const [glass, f] = [new Faces(), new Faces()];
  const cool = mix(body, 0xa4cce4, 0.45);
  const amber = mix(fin, 0xb06a28, 0.35);
  const { In } = dome(glass, {
    out: [[0, 0, 0.56], [0.12, 0.15, 0.548], [0.26, 0.3, 0.488], [0.42, 0.42, 0.36], [0.6, 0.488, 0.15], [0.8, 0.496, -0.1], [0.93, 0.462, -0.3], [1, 0.42, -0.375]],
    inn: [[0, 0, 0.27], [0.2, 0.17, 0.255], [0.42, 0.31, 0.16], [0.65, 0.382, -0.04], [0.85, 0.4, -0.24], [1, 0.405, -0.37]],
    n: 28, ss: [0.1, 0.2, 0.32, 0.45, 0.6, 0.76, 0.9, 1], si: [0.2, 0.42, 0.65, 0.85, 1], velum: [0.24, -0.345],
  }, (a, s, i, j) => mix(cool, WHITE, 0.2 + 0.45 * hash3(i, j, 1)), (a, s, i, j) => mix(cool, 0x9cc4e0, 0.3 * hash3(i, j, 5)));
  const AX = (k) => (k / 4) * TAU + TAU / 8;
  // 放射管と環状管
  for (let k = 0; k < 4; k++) stripe(f, In, { ss: [0.3, 0.5, 0.7, 0.88, 1], ang: () => AX(k), half: () => 0.007, lift: 0.004, hex: (s, i) => mix(belly, WHITE, 0.4 + 0.3 * hash3(k, i, 1)) });
  hoop(f, (a) => [polar(a, 0.41, -0.355), polar(a, 0.412, -0.375)], 48, (i) => mix(belly, WHITE, 0.3 + 0.3 * hash3(i, 1, 2)));
  // 胃：短い口柄。4つの角から、ひだのある生殖腺が放射管に沿って下がる（真上から見ると ×）
  pipe(f, (t) => V(0, 0.262 - 0.28 * t, 0), (t) => 0.062 + 0.03 * Math.sin(t * 3) - 0.018 * smooth(0.75, 1, t), { n: 6, m: 12, wob: (t, a) => 0.78 + 0.34 * Math.cos(4 * a - Math.PI) ** 2 - 0.08, hex: (t, i, k, e) => mix(mix(fin, 0xe8c890, 0.5), WHITE, 0.3 * hash3(i, k, e)) });
  for (let k = 0; k < 4; k++) {
    const a = AX(k);
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    // 生殖腺：管を挟んで左右に折れる幕
    sheet(f, (u, v) => {
      const s = 0.1 + 0.6 * v;
      const p = In(a, s);
      const w = 0.058 * Math.sin(Math.PI * (0.18 + 0.78 * v)) ** 0.6;
      const z = u * w + 0.017 * Math.sin(v * 34 + k) * (1 - Math.abs(u) * 0.4);
      const drop = 0.012 + 0.075 * (1 - u * u) * Math.sin(Math.PI * Math.min(1, 0.15 + v * 0.85)) ** 0.7;
      return V(p.x - dz * z - dx * drop * 0.6, p.y - drop, p.z + dx * z - dz * drop * 0.6);
    }, [-1, -0.45, 0.1, 0.55, 1], steps(18), (u, v, i, j, e) => mix(mix(fin, 0xe2b878, 0.35 + 0.3 * hash3(i, j, e)), amber, 0.45 * (j % 2)));
    // 口唇の枝：糸のように枝分かれした短い触手
    for (let i = 0; i < 5; i++) {
      const b = a + (i - 2) * 0.24;
      const L = 0.1 + 0.05 * hash3(i, k, 2);
      const P = (t) => V(Math.cos(b) * (0.055 + L * 0.75 * t), -0.0 - 0.08 * t + 0.03 * Math.sin(t * 5 + i), Math.sin(b) * (0.055 + L * 0.75 * t));
      thread(f, P, { n: 3, w: (t) => 0.0055 * (1 - 0.4 * t), twist: 2, hex: () => mix(fin, WHITE, 0.55) });
      bead(f, P(1), 0.011, mix(fin, WHITE, 0.3));
    }
    // 触手瘤：縁の太い三日月形のふくらみ。下の縁に黒褐色の眼点が並ぶ
    const R = 0.425;
    const at = (q) => polar(a + q, R, -0.375);
    pipe(f, (t) => at((t - 0.5) * 0.5).add(V(0, 0.012 * Math.sin(Math.PI * t), 0)), (t) => 0.042 * Math.sin(Math.PI * (0.12 + 0.76 * t)) ** 0.7, { n: 8, m: 6, ref: V(0, 1, 0), hex: (t, i, j, e) => mix(mix(fin, 0xe0a050, 0.3), amber, 0.6 * hash3(i, j, e)) });
    const N = 17;
    const r = rng(920 + k);
    for (let i = 0; i < N; i++) {
      const q = (i / (N - 1) - 0.5) * 0.4;
      const o = at(q).add(V(dx * 0.012, -0.03, dz * 0.012));
      bead(f, at(q).add(V(dx * 0.036, -0.016, dz * 0.036)), 0.0085, 0x3a2418, a);
      const L = 0.55 + 0.5 * r();
      const fan = q * 2.2 + (r() - 0.5) * 0.3;
      const flare = 0.16 + 0.24 * r();
      const ph = r() * TAU;
      const P = (t) => {
        const w = flare * L * Math.sin(t * 1.75);
        const sw = 0.035 * Math.sin(t * 5.5 + ph) * t;
        return V(o.x + Math.cos(a + fan) * w - dz * sw - 0.05 * L * t * t, o.y - L * (t - 0.18 * t ** 3), o.z + Math.sin(a + fan) * w + dx * sw);
      };
      thread(f, P, { n: 9, w: (t) => 0.0068 * (1 - 0.5 * t), ph: a + i, twist: 3, hex: (t, j) => mix(mix(belly, fin, 0.3 * (1 - t)), WHITE, 0.35 * hash3(i, j, k)) });
    }
    // 瘤の中央の1対の短い触手：先が丸くふくらむ
    for (const e of [-1, 1]) {
      const o = at(e * 0.035);
      const P = (t) => V(o.x + dx * (0.03 + 0.11 * t) - dz * e * 0.03 * t, o.y - 0.01 + 0.075 * t - 0.03 * t * t, o.z + dz * (0.03 + 0.11 * t) + dx * e * 0.03 * t);
      thread(f, P, { n: 4, w: () => 0.0075, twist: 1, hex: () => mix(fin, WHITE, 0.4) });
      blob(f, P(1), 0.018, (i) => mix(fin, WHITE, 0.2 + 0.3 * hash3(i, 1, 1)));
    }
  }
  return pack(glass, f, { opacity: 0.24, y: -0.05 });
}

/** カミクラゲ：高い円筒の釣鐘。縁の8群から髪の毛のような触手、らせんに巻いて垂れる生殖腺。傘の直径1・高さ1.6 */
export function kamikurage(c) {
  const { body, belly, fin: red } = c.colors;
  const [glass, f] = [new Faces(), new Faces()];
  const cool = mix(body, 0xa4c8dc, 0.4);
  const { In } = dome(glass, {
    out: [[0, 0, 0.92], [0.1, 0.17, 0.905], [0.22, 0.33, 0.83], [0.35, 0.425, 0.66], [0.5, 0.468, 0.4], [0.7, 0.492, 0.02], [0.88, 0.5, -0.38], [1, 0.482, -0.66]],
    inn: [[0, 0, 0.7], [0.18, 0.2, 0.67], [0.36, 0.34, 0.5], [0.58, 0.405, 0.12], [0.8, 0.44, -0.3], [1, 0.472, -0.655]],
    n: 32, ss: [0.07, 0.15, 0.25, 0.36, 0.48, 0.61, 0.74, 0.88, 1], si: [0.16, 0.34, 0.52, 0.7, 0.86, 1], velum: [0.36, -0.62],
  }, (a, s, i, j) => mix(cool, WHITE, 0.2 + 0.45 * hash3(i, j, 1)), (a, s, i, j) => mix(cool, 0x9cc0dc, 0.3 * hash3(i, j, 5)));
  const AX = (k) => (k / 4) * TAU + TAU / 8;
  const canal = mix(belly, WHITE, 0.5);
  // 4本の放射管。左右へ、先の閉じた枝をたくさん出す
  for (let k = 0; k < 4; k++) {
    rail(f, In, (t) => [AX(k), 0.24 + 0.75 * t], { n: 9, w: 0.0062, lift: 0.003, hex: () => canal });
    for (let i = 0; i < 13; i++) for (const e of [-1, 1]) {
      const s = 0.36 + 0.047 * i + 0.012 * hash3(i, k, e);
      const L = 0.3 + 0.34 * hash3(i, e, k);
      const P = (t) => In(AX(k) + e * L * t, s + 0.055 * t + 0.01 * Math.sin(t * 6 + i));
      thread(f, P, { n: 3, w: (t) => 0.0032 * (1 - 0.4 * t), twist: 0, ph: 1.2, hex: () => mix(canal, belly, 0.4) });
    }
  }
  // 胃（十字）と、口唇のひだ
  pipe(f, (t) => V(0, 0.68 - 0.36 * t, 0), (t) => 0.13 - 0.075 * smooth(0, 0.6, t) + 0.035 * smooth(0.82, 1, t), { n: 7, m: 12, wob: (t, a) => 0.72 + 0.42 * Math.cos(2 * a - Math.PI / 2) ** 2, hex: (t, i, k, e) => mix(mix(belly, 0xe6c8a0, 0.4), WHITE, 0.4 * hash3(i, k, e)) });
  // 生殖腺：放射管の始まりから、コイルのように巻きながら垂れ下がる（8本）
  for (let k = 0; k < 8; k++) {
    const a = AX(k >> 1) + (k % 2 ? 0.27 : -0.27);
    const o = polar(a, 0.215, 0.6);
    const L = 0.62 + 0.24 * hash3(k, 3, 3);
    const turn = 6.5 + 1.5 * hash3(k, 2, 2);
    const P = (t) => { const w = 0.043 * Math.sin(Math.PI * (0.1 + 0.8 * t)) ** 0.5; return V(o.x * (1 - 0.12 * t) + Math.cos(t * turn * TAU + k) * w, o.y - L * t, o.z * (1 - 0.12 * t) + Math.sin(t * turn * TAU + k) * w); };
    thread(f, P, { n: 44, w: (t) => 0.013 * Math.sin(Math.PI * (0.12 + 0.76 * t)) ** 0.5, ph: 0, twist: 0, hex: (t, i) => mix(mix(0xe8b48c, belly, 0.3), red, 0.14 + 0.2 * hash3(i, k, 1)) });
  }
  // 縁の輪
  hoop(f, (a) => [polar(a, 0.48, -0.64), polar(a, 0.483, -0.664)], 64, (i) => mix(belly, WHITE, 0.2 + 0.4 * hash3(i, 3, 3)));
  // 触手：8群。付け根に赤い眼点。髪の毛のように細く、束ごとに流れる
  const R = rng(9206);
  for (let g = 0; g < 8; g++) {
    const a0 = (g / 8) * TAU + TAU / 16;
    const drift = [R() - 0.5, R() - 0.5];
    for (let i = 0; i < 15; i++) {
      const a = a0 + (i / 14 - 0.5) * 0.5;
      const o = polar(a, 0.482 - 0.012 * (i % 2), -0.662);
      bead(f, V(o.x * 1.016, o.y + 0.006, o.z * 1.016), 0.0135, mix(red, 0xb01410, 0.65), a);
      const L = 0.85 + 0.75 * R();
      const out = 0.05 + 0.1 * R();
      const [ph, fr] = [R() * 1.4 + g, 4 + 1.6 * R()];
      const P = (t) => V(
        o.x + Math.cos(a) * out * Math.sin(t * 2.6) + (drift[0] * 0.18 - 0.1) * L * t ** 1.6 + 0.045 * Math.sin(t * fr + ph) * t,
        o.y - L * t,
        o.z + Math.sin(a) * out * Math.sin(t * 2.6) + drift[1] * 0.2 * L * t ** 1.6 + 0.045 * Math.cos(t * fr * 0.85 + ph) * t,
      );
      thread(f, P, { n: 7, w: (t) => 0.0052 * (1 - 0.5 * t), ph: a, twist: 2.5, hex: (t, j) => mix(mix(belly, 0xf0d0c0, 0.4 * (1 - t)), WHITE, 0.45 * hash3(i, j, g)) });
    }
  }
  return pack(glass, f, { opacity: 0.22, y: -0.42 });
}
