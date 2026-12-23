import { V, Faces, TAU, mix, noise, rng, bend, sides, skin, pipe, done, clamp, lerp } from './kit88.js';

/**
 * 第88弾：腕を広げる棘皮動物3種（参照なし型）。数値の出どころは docs/model/batches/88.md
 *   umishida     ニッポンウミシダ：3回分かれて約40本になる黒褐色の羽の腕（先は橙）、底をつかむ多数の巻枝
 *   torinoashi   トリノアシ：五角の長い茎、節ごとに5本ずつ輪に出る巻枝、上で花のように開く約50本の腕
 *   tezurumozuru オキノテヅルモヅル：五角の盤から出る5対の腕が何度も二股に分かれ、先が巻く
 */
const polar = (a, r, y) => V(Math.cos(a) * r, y, Math.sin(a) * r);
/** 羽枝のついた腕：点列 P に沿う細い芯と、両わきの羽枝（1本が三角形1枚）。face は羽の表（口の側）の向き */
function plume(f, t, P, { w, m, L, face, hex, tip, n = 3 }) {
  const N = P.length - 1;
  pipe(f, P, (q) => w * (1 - 0.72 * q), (k, i) => hex((k + 0.5) / N, i), { n, capB: false });
  const at = (q) => { const x = clamp(q) * N; const k = Math.min(N - 1, Math.floor(x)); return P[k].clone().lerp(P[k + 1], x - k); };
  for (let k = 0; k < m; k++) {
    const q = 0.06 + (0.93 * (k + 0.5)) / m;
    const p = at(q);
    const d = at(q + 0.03).sub(at(q - 0.03)).normalize();
    const u = face.clone().addScaledVector(d, -face.dot(d)).normalize();
    const s = u.clone().cross(d);
    const l = L * (q < 0.12 ? 0.7 : 1) * (1 - 0.72 * Math.max(0, q - 0.45) / 0.55) * (k % 2 ? 1 : 0.88);
    for (const g of [-1, 1]) {
      const e = p.clone().addScaledVector(s, g * l * 0.86).addScaledVector(d, l * 0.46).addScaledVector(u, l * 0.3);
      const b = d.clone().multiplyScalar(Math.min(0.0062, l * 0.13));
      t.tri(p.clone().sub(b), e, p.clone().add(b), tip(q, k), u);
    }
  }
}

export function umishida(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8813);
  const dark = mix(body, 0x3a1a12, 0.35);
  const amber = mix(belly, 0xf0902c, 0.6);
  const Y = 0.115;
  // 盤と中心の背板
  skin(f, [polarRing(0.026, Y - 0.05), polarRing(0.045, Y - 0.03), polarRing(0.058, Y), polarRing(0.045, Y + 0.022), polarRing(0.014, Y + 0.03)], (j) => mix(dark, fin, 0.3 * r() + (j > 2 ? 0.35 : 0)), { capA: true, capB: true });
  // 腕：5本の付け根 → 10 → 20 → 40（2本はさらに分かれる）
  const arms = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) arms.push({ a: ((i + (j + 0.5) / 8 - 0.5) / 5) * TAU, i, j });
  arms.push({ a: 0.42, i: 0, j: 9 }, { a: 2.9, i: 2, j: 9 });
  for (const { a, j } of arms) {
    const up = [0.35, 1.0, 0.62, 1.35, 0.5, 1.2, 0.8, 0.22, 0, 1.5][j] * (0.85 + 0.3 * r()); // となりの腕と高さを変え、わん形に広げる
    const l = (j > 8 ? 0.36 : 0.47) * (0.9 + 0.18 * r());
    const yaw = a + (r() - 0.5) * 0.1;
    const cu = (r() - 0.5) * 0.24;
    const e = V(Math.cos(yaw), 0, Math.sin(yaw));
    const s = V(-e.z, 0, e.x);
    const c0 = Math.cos(up * 0.95);
    const s0 = Math.sin(up * 0.95);
    const P = bend([polar(a, 0.045, Y + 0.004), polar(a, 0.045, Y + 0.004).addScaledVector(e, l * 0.28 * lerp(1, c0, 0.4)).add(V(0, l * 0.27 * s0 + 0.012, 0)),
      polar(a, 0.045, Y).addScaledVector(e, l * lerp(0.64, 0.64 * c0, 0.75)).add(V(0, l * 0.66 * s0 + 0.02, 0)).addScaledVector(s, l * cu * 0.35),
      polar(a, 0.045, Y).addScaledVector(e, l * lerp(0.93, 0.8 * c0 + 0.06, 0.85)).add(V(0, l * (0.88 * s0 + 0.05), 0)).addScaledVector(s, l * cu),
      polar(a, 0.045, Y).addScaledVector(e, l * lerp(0.97, 0.72 * c0 + 0.05, 0.9)).add(V(0, l * (0.95 * s0 + 0.13), 0)).addScaledVector(s, l * cu * 1.4)], 7);
    const inner = V(-Math.cos(yaw) * s0, c0 + 0.15, -Math.sin(yaw) * s0);
    plume(f, t, P, { w: 0.0098, m: 15, L: 0.082, face: inner, hex: (q, i) => mix(mix(dark, fin, 0.45 * (i % 2)), amber, clamp((q - 0.72) * 2.2)), tip: (q, k) => mix(mix(dark, fin, k % 2 ? 0.75 : 0.25), amber, 0.12 + clamp((q - 0.55) * 1.7)) });
  }
  // 巻枝：背板から下へ弧を描き、底をつかむ
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996;
    const l = 0.075 + 0.055 * r();
    const o = polar(a, 1, 0);
    const p = polar(a, 0.03, Y - 0.026 - 0.018 * (i % 3) / 2);
    const Q = [p, p.clone().addScaledVector(o, l * 0.55).add(V(0, 0.012, 0)), V(p.x + o.x * l, 0.035 + 0.02 * r(), p.z + o.z * l), V(p.x + o.x * l * 0.95, 0.002, p.z + o.z * l * 0.95)];
    pipe(f, Q, [0.0062, 0.0056, 0.0046, 0], (k) => mix(mix(fin, belly, 0.3), amber, k * 0.2), { n: 3, turn: i });
  }
  return done([f, t]);
}
const polarRing = (R, y, n = 10) => Array.from({ length: n }, (_, i) => polar((i / n) * TAU, R, y));

export function torinoashi(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8814);
  const rosy = mix(body, 0xee9484, 0.55); // 生きているときは淡い紅色を帯びる
  const stem = (y) => V(0.05 * Math.sin(y * 3.1), y, 0.028 * Math.sin(y * 4.4));
  const TOP = 0.66;
  // 茎：丸みのある五角形。巻枝の出る節で少しふくらむ
  const M = 11;
  const rows = [];
  for (let k = 0; k < M; k++) { const y = 0.012 + (k / M) ** 0.93 * TOP; const y1 = 0.012 + ((k + 1) / M) ** 0.93 * TOP; for (const [q, w] of [[0, 1.42], [0.16, 1], [0.84, 0.96]]) rows.push([lerp(y, y1, q), 0.0118 * w]); }
  rows.unshift([0, 0.011]);
  rows.push([TOP + 0.012, 0.0165]);
  pipe(f, rows.map(([y]) => stem(y)), rows.map(([, w]) => w), (k, i) => ((k - 1) % 3 === 0 ? mix(fin, rosy, 0.3) : mix(mix(rosy, belly, 0.45 * (i % 2)), fin, 0.12 * r())), { n: 5, capA: true, up: V(1, 0, 0) });
  // 巻枝：節ごとに5本。上へ弧を描き、先が鉤になる
  for (let k = 0; k < M; k++) {
    const y = 0.012 + (k / M) ** 0.93 * TOP + 0.004;
    for (let i = 0; i < 5; i++) {
      const a = ((i + (k % 2) * 0.5) / 5) * TAU + 0.2 * (r() - 0.5);
      const l = (0.085 + 0.03 * r()) * (k < 1 ? 0.85 : 1);
      const o = polar(a, 1, 0);
      const p = stem(y).addScaledVector(o, 0.009);
      const low = k < 2 ? 0.25 : 1; // 根元の巻枝は底にそう
      const Q = [p, p.clone().addScaledVector(o, l * 0.5).add(V(0, l * 0.1 * low, 0)), p.clone().addScaledVector(o, l * 0.9).add(V(0, l * 0.42 * low, 0)), p.clone().addScaledVector(o, l * 0.86).add(V(0, l * 0.72 * low, 0))];
      pipe(f, Q, [0.0052, 0.0046, 0.0037, 0], (j) => mix(mix(rosy, belly, 0.3), fin, 0.15 + 0.2 * j), { n: 3, turn: i });
    }
  }
  // 冠：萼 → 5本 → 10本 → … 約50本。流れの方へ少し傾いた花の形
  const o = stem(TOP + 0.012);
  const tilt = 0.32;
  const place = (x, y, z) => { const [u, v] = [x * Math.cos(tilt) + y * Math.sin(tilt), -x * Math.sin(tilt) + y * Math.cos(tilt)]; return o.clone().add(V(u, v, z)); };
  const flower = (a, q, sp = 1) => { // 腕の通る面：立ち上がってから外へ反る
    const R = 0.016 + 0.062 * q + 0.158 * q * q * sp;
    const y = 0.01 + 0.275 * q - 0.07 * q ** 3.2 * sp;
    return place(Math.cos(a) * R, y, Math.sin(a) * R);
  };
  skin(f, [[0.0165, 0], [0.026, 0.012], [0.028, 0.028], [0.012, 0.034]].map(([R, y]) => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU; return place(Math.cos(a) * R, y, Math.sin(a) * R); })), (j, i) => mix(rosy, i % 2 ? fin : belly, 0.35), { capB: true });
  const line = (a0, a1, q0, q1, w0, w1) => pipe(f, [0, 0.5, 1].map((s) => flower(lerp(a0, a1, s ** 0.8), lerp(q0, q1, s))), [w0, (w0 + w1) / 2, w1], (k, i) => mix(rosy, i % 2 ? fin : belly, 0.3), { n: 4 });
  for (let i = 0; i < 5; i++) {
    const A = (i / 5) * TAU;
    line(A, A, 0.02, 0.14, 0.0125, 0.0115);
    for (let j = 0; j < 2; j++) {
      const B = A + (j - 0.5) * (TAU / 10);
      line(A, B, 0.13, 0.25, 0.0098, 0.0088);
      for (let k = 0; k < 2; k++) {
        const C = B + (k - 0.5) * (TAU / 20);
        line(B, C, 0.24, 0.36, 0.0082, 0.0074);
        const m = k === j ? 3 : 2; // 外側の枝はもう1本多く分かれる（全部で約50本）
        for (let g = 0; g < m; g++) {
          const D = C + ((g + 0.5) / m - 0.5) * (TAU / 20) + 0.05 * (r() - 0.5);
          const [end, sp] = [0.98 + 0.12 * (r() - 0.5), 0.62 + 0.62 * ((g + k + i) % 2) * 0.75 + 0.2 * r()];
          const P = Array.from({ length: 6 }, (_, s) => flower(lerp(C, D, clamp(s / 2)), lerp(0.35, end, s / 5), lerp(1, sp, clamp(s / 3))));
          const face = place(-Math.cos(D) * 0.6, 0.8, -Math.sin(D) * 0.6).sub(o).normalize();
          plume(f, t, P, { w: 0.0072, m: 10, L: 0.052, face, hex: (q, s) => mix(mix(rosy, fin, 0.35 * (s % 2)), belly, 0.25 * q), tip: (q, s) => mix(mix(rosy, belly, s % 2 ? 0.55 : 0.2), fin, 0.15) });
        }
      }
    }
  }
  return done([f, t]);
}

export function tezurumozuru(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8815);
  const R0 = 0.092;
  /** 盤からの道のり s と角度 a → 位置。付け根で底へ下り、外ほど立ち上がるかご形。lift は腕ごとの高さ */
  const at = (s, a, lift, bump) => polar(a, R0 * 0.82 + s * (0.98 - 0.42 * s * lift), 0.105 - 0.078 * Math.sin(clamp(s / 0.2) * Math.PI * 0.5) + 0.078 * clamp((s - 0.1) / 0.2) + lift * 1.55 * Math.max(0, s - 0.09) ** 1.55 + bump);
  const W = [0.0205, 0.0155, 0.0112, 0.008, 0.0058];
  const LEN = [0.095, 0.092, 0.082, 0.07];
  const tan = mix(body, 0xc07a48, 0.4);
  const tone = (k, i) => mix(mix(tan, i % 2 ? fin : belly, 0.35), belly, 0.07 * k);
  /** 枝1本。平面（道のり, 角度）の上で二股に分かれる。g は進む向き（0 が外向き） */
  const grow = (s, a, g, k, lift, bump, size) => {
    const l = LEN[k] * size * (0.85 + 0.3 * r());
    const seg = k < 1 ? 3 : 2;
    const wob = 0.24 * (r() - 0.5);
    const db = (r() - 0.5) * 0.045 * (k + 1) * 0.6;
    const pts = [];
    let [x, y] = [s, a];
    for (let i = 0; i <= seg; i++) { pts.push(at(x, y, lift, bump + (db * i) / seg)); if (i < seg) { const h = g + wob * Math.sin((i + 1) * 2.4); x += (Math.cos(h) * l) / seg; y += (Math.sin(h) * l) / seg / (R0 + x); } }
    pipe(f, pts, (q) => lerp(W[k], W[k] * 0.84, q), (_, i) => tone(k, i), { n: k < 2 ? 5 : k < 3 ? 4 : 3, turn: k, capB: false });
    const b = bump + db;
    if (k === 3) return [-1, 1].forEach((e) => curl(at(x, y, lift, b), pts[seg].clone().sub(pts[seg - 1]).normalize(), y, e));
    const fork = 0.38 + 0.12 * r();
    const u = r() < 0.5 ? -1 : 1; // 片方がやや太く長い（左右をそろえない）
    grow(x, y, clamp(g + u * fork * 0.8, -1, 1), k + 1, lift, b, 1.06);
    grow(x, y, clamp(g - u * fork * 1.15, -1.1, 1.1), k + 1, lift, b, 0.88);
  };
  /** 枝先：しだいに細くなって内へ巻く */
  const curl = (p, d, a, e) => {
    const s = polar(a + Math.PI / 2, 1, 0).multiplyScalar(e);
    const o = d.clone().addScaledVector(s, 0.55).normalize();
    const u = V(0, 1, 0).addScaledVector(o, -o.y).addScaledVector(s, -0.5 * r()).normalize();
    const l = 0.052 + 0.03 * r();
    const w = o.clone().cross(u);
    // 細い帯。半径を縮めながら1回転あまり巻く。面を斜めにして、横からも上からも消えないようにする
    const M = 6;
    const Q = [p];
    let [q, h] = [p.clone(), 0];
    for (let k = 1; k <= M; k++) { q = q.clone().addScaledVector(o, Math.cos(h) * l * (0.62 - 0.062 * k)).addScaledVector(u, Math.sin(h) * l * (0.62 - 0.062 * k)); h += 0.45 + 0.13 * k; Q.push(q); }
    const hex = mix(mix(tan, belly, 0.35 + 0.3 * r()), fin, 0.2 * r());
    const E = Q.map((m, k) => { const z = 0.0056 * (1 - (0.75 * k) / M); const c0 = q.clone().sub(m).normalize(); return [m.clone().addScaledVector(w, z * 0.8).addScaledVector(c0, z * 0.7), m.clone().addScaledVector(w, -z * 0.8).addScaledVector(c0, -z * 0.7)]; });
    for (let k = 0; k < M; k++) { t.tri(E[k][0], E[k][1], E[k + 1][0], hex); if (k < M - 1) t.tri(E[k][1], E[k + 1][1], E[k + 1][0], mix(hex, tan, 0.25)); }
  };
  // 腕：5対。付け根ですぐ二股に分かれる
  for (let i = 0; i < 5; i++) {
    const A = (i / 5) * TAU + 0.12;
    const lift = [0.7, 1.15, 0.85, 1.3, 0.6][i];
    pipe(f, [polar(A, R0 * 0.45, 0.118), polar(A, R0 * 0.98, 0.098)], [0.032, 0.03], (_, q) => tone(0, q), { n: 5 });
    for (const e of [-1, 1]) grow(0, A + e * 0.17, e * 0.3, 0, lift * (0.9 + 0.2 * r()), 0, 1);
  }
  // 盤：角の丸い五角形。中央から腕へ向かう10本の肋が明るい
  const n = 30;
  const ring = (k, y, rib = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + 0.12; const five = 1 - 0.13 * (0.5 - 0.5 * Math.cos(a * 5 - 0.6)); return polar(a, R0 * k * five, y + rib * (i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 0.7)); });
  skin(f, [ring(0.5, 0.075), ring(0.92, 0.088), ring(1.04, 0.112), ring(0.9, 0.132, 0.005), ring(0.6, 0.142, 0.008), ring(0.25, 0.138, 0.003)], (j, i) => (j > 1 && i % 3 === 0 ? mix(fin, 0x7a4a2a, 0.55) : mix(body, belly, j > 1 ? 0.35 + 0.25 * r() : 0.1)), { capA: true, capB: true });
  return done([f, t]);
}
