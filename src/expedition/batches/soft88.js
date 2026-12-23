import { V, Faces, TAU, mix, noise, rng, bend, sides, skin, pipe, bloom, done, clamp, lerp } from './kit88.js';

/**
 * 第88弾：骨のかたくない八放サンゴ3種（参照なし型）。数値の出どころは docs/model/batches/88.md
 *   ootogetosaka オオトゲトサカ：透ける太い幹と枝、枝先に丸く固まる赤〜桃のポリプの房、突き出す白い骨片
 *   umisaboten   ウミサボテン：こん棒形の体の全面から、8本の羽状触手をもつポリプが開く。下の柄は砂にささる
 *   togeumiera   トゲウミエラ：羽ペン形。軸の両側に約30対の扇形の葉、そのふちから針のような骨片が突き出す
 */
export function ootogetosaka(c) {
  const { body, belly, fin } = c.colors;
  const [f, t, q] = [new Faces(), new Faces(), new Faces()];
  const r = rng(8804);
  const milk = mix(belly, body, 0.25);
  const rose = mix(body, 0xffffff, 0.35);
  const red = mix(fin, 0xc81e48, 0.5);
  /** 透ける皮と、中の淡い芯（水の通る管） */
  const limb = (P, R, n) => {
    pipe(q, P, R, (k, a) => mix(milk, a % 2 ? 0xffffff : body, 0.35), { n, capB: false });
    pipe(f, P, (s) => R(s) * 0.5, (k, a) => mix(rose, a % 2 ? 0xffffff : body, 0.3), { n: Math.max(4, n - 3) });
    // 皮の中に透けて見える、白い骨片
    const m = Math.round(P.length * n * 0.5);
    for (let k = 0; k < m; k++) {
      const s = (k + r()) / m;
      const i = Math.min(P.length - 2, Math.floor(s * (P.length - 1)));
      const d = P[i + 1].clone().sub(P[i]).normalize();
      const [e1, e2] = sides(d);
      const a = r() * TAU;
      const o = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
      const p = P[i].clone().lerp(P[i + 1], s * (P.length - 1) - i).addScaledVector(o, R(s) * 0.97);
      const u = d.clone().addScaledVector(o.clone().cross(d), (r() - 0.5) * 1.6).normalize();
      const w = u.clone().cross(o).multiplyScalar(0.0028);
      f.tri(p.clone().addScaledVector(u, -0.02).add(w), p.clone().addScaledVector(u, 0.022), p.clone().addScaledVector(u, -0.02).sub(w), 0xfffaf4, o);
    }
  };
  /** 房：小さい丸い芯の上に、ポリプがすき間なく並ぶ。1つずつ骨片のとげが突き出す */
  const tuft = (p, d, R, tone) => {
    const [a, b] = sides(d);
    const n = Math.round(6 + R * 86);
    const pts = Array.from({ length: n }, (_, k) => { const y = 1 - (1.25 * (k + 0.4)) / n; const s = Math.sqrt(1 - y * y); const w = k * 2.39996; return a.clone().multiplyScalar(Math.cos(w) * s).addScaledVector(b, Math.sin(w) * s).addScaledVector(d, y).normalize(); });
    const ring = (y, k) => Array.from({ length: 6 }, (_, i) => { const w = (i / 6) * TAU; return p.clone().addScaledVector(a, Math.cos(w) * R * k).addScaledVector(b, Math.sin(w) * R * k).addScaledVector(d, R * y); });
    skin(f, [ring(-0.75, 0.3), ring(-0.1, 0.74), ring(0.5, 0.56)], () => mix(rose, red, 0.6 + 0.25 * r()), { capB: true });
    pts.forEach((o, k) => {
      const m = p.clone().addScaledVector(o, R * (0.72 + 0.12 * r()));
      const hex = mix(tone, r() < 0.5 ? 0xffb0c0 : 0xa81038, 0.32 * r());
      bloom(t, m, o, { R: R * 0.4, h: R * 0.22, r0: R * 0.12, h0: R * 0.02, n: 5, w: 1.15, turn: r() * 3, hex: (i) => (i % 2 ? hex : mix(hex, 0xffd8dc, 0.28)) });
      if (k % 2) { const e = o.clone().cross(V(0.3, 0.8, 0.5)).normalize().multiplyScalar(0.0028); const s = m.clone().addScaledVector(o, -R * 0.1).addScaledVector(e, 5); f.tri(s.clone().add(e), s.clone().addScaledVector(o, R * 0.62), s.clone().sub(e), 0xfff0ec, o.clone().cross(e)); }
    });
  };
  // 幹：下が太く、ゆるく曲がる
  const trunk = bend([V(0, 0, 0), V(0.012, 0.16, 0.008), V(-0.01, 0.34, 0), V(0.018, 0.52, -0.012), V(0.006, 0.7, 0.008)], 9);
  limb(trunk, (s) => 0.118 * (1 - 0.5 * s) * (1 + 0.16 * Math.exp(-s * 14)) * (1 + 0.05 * Math.sin(s * 17)), 10);
  tuft(trunk[9].clone().add(V(0, 0.05, 0)), V(0.05, 1, 0).normalize(), 0.105, red);
  const N = 10;
  for (let k = 0; k < N; k++) {
    const s = 0.34 + (0.62 * k) / (N - 1);
    const a = k * 2.39996 + 0.5 * (r() - 0.5);
    const o = V(Math.cos(a), 0, Math.sin(a) * 0.9);
    const L = lerp(0.33, 0.17, (s - 0.34) / 0.62) * (0.85 + 0.35 * r());
    const i = Math.min(8, Math.floor(s * 9));
    const p = trunk[i].clone().lerp(trunk[i + 1], s * 9 - i);
    const e = p.clone().addScaledVector(o, L).add(V(0, L * (0.45 + 0.4 * r()), 0));
    const P = bend([p, p.clone().addScaledVector(o, L * 0.5).add(V(0, L * 0.14, 0)), e], 3);
    limb(P, (x) => 0.05 * (1 - 0.42 * x), 6);
    const d = P[3].clone().sub(P[2]).normalize();
    const tone = mix(red, 0xf07a90, 0.45 * r());
    tuft(e.clone().addScaledVector(d, 0.03), d, 0.084 + 0.022 * r(), tone);
    for (const g of [-1, 1]) { // 枝のわきの小さい房
      const b = P[2].clone().lerp(P[1], 0.3 + 0.3 * r());
      const u = o.clone().cross(V(0, 1, 0)).multiplyScalar(g * (0.8 + 0.3 * r())).addScaledVector(o, 0.25).add(V(0, 0.45 * r() + (g > 0 ? 0.25 : -0.15), 0)).normalize();
      const w = b.clone().addScaledVector(u, 0.085);
      pipe(f, [b, w], [0.026, 0.021], (_, i2) => mix(rose, i2 % 2 ? 0xffffff : body, 0.3), { n: 4, capB: false });
      tuft(w.clone().addScaledVector(u, 0.02), u, 0.056 + 0.022 * r(), tone);
    }
  }
  pipe(f, [V(0, -0.004, 0), V(0, 0.01, 0), V(0, 0.04, 0)], [0.17, 0.155, 0.11], () => mix(rose, 0x9a6a68, 0.25 + 0.2 * r()), { n: 11 });
  return done([f, t], [q, 0.42]);
}

export function umisaboten(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8805);
  const gold = mix(body, 0xf0962a, 0.6);
  const prof = [[0, 0.062], [0.05, 0.07], [0.12, 0.072], [0.18, 0.078], [0.23, 0.098], [0.32, 0.118], [0.44, 0.132], [0.57, 0.138], [0.69, 0.13], [0.79, 0.108], [0.86, 0.074], [0.895, 0.034]];
  const axis = (y) => V(0.05 * Math.sin(y * 2.6), y, 0.018 * Math.sin(y * 4));
  const R = (y) => { let k = prof.findIndex(([h]) => h > y); if (k < 0) k = prof.length - 1; k = Math.max(1, k); const [a, b] = [prof[k - 1], prof[k]]; return lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0]))); };
  const n = 16;
  skin(f, prof.map(([y, m], j) => Array.from({ length: n }, (_, i) => { const a = ((i + (j % 2) * 0.5) / n) * TAU; const k = m * (1 + 0.05 * (noise(Math.cos(a) * 2 + 4, y * 8, Math.sin(a) * 2) - 0.5)); return axis(y).add(V(Math.cos(a) * k, 0, Math.sin(a) * k)); })), (j, i) => (j < 4 ? mix(mix(body, belly, 0.55), 0xc89058, (i % 2) * 0.14 + 0.1 * r()) : mix(gold, belly, 0.12 + 0.3 * r())), { capA: true, capB: true });
  // 管状個員：ポリプの間に散る小さい点
  for (let k = 0; k < 150; k++) {
    const y = 0.23 + 0.62 * ((k + 0.5) / 150);
    const a = k * 2.39996 + 1;
    const o = V(Math.cos(a), 0.1, Math.sin(a)).normalize();
    const p = axis(y).addScaledVector(V(Math.cos(a), 0, Math.sin(a)), R(y) * 1.012);
    const e = V(-o.z, 0, o.x).multiplyScalar(0.0052);
    f.tri(p.clone().add(e), p.clone().sub(e), p.clone().add(V(0, 0.009, 0)), mix(belly, 0xffffff, 0.3), o);
  }
  // 通常個員：長くのびる透けた筒と、8本の触手
  const N = 108;
  const crown = N - 7; // 頂をおおう分は真上へ向ける
  for (let k = 0; k < N; k++) {
    const y = k >= crown ? 0.884 : 0.215 + 0.665 * ((k + 0.5) / crown) ** 0.96;
    const a = k * 2.39996 + 0.5 * (r() - 0.5);
    const up = k >= crown ? 2.2 + 3 * r() : clamp((y - 0.7) / 0.19) * 1.5 + 0.12 + 0.3 * r();
    const o = V(Math.cos(a), up, Math.sin(a)).normalize();
    const p = axis(y).addScaledVector(V(Math.cos(a), 0, Math.sin(a)), R(y) * (k >= crown ? 0.25 + 0.1 * (k - crown) : 0.93));
    const L = (0.07 + 0.045 * r()) * (y < 0.26 ? 0.6 : 1);
    const e = p.clone().addScaledVector(o, L).add(V(0, 0.012 * (r() - 0.3), 0));
    pipe(t, [p, e], [0.0115, 0.0092], (_, i) => mix(belly, i % 2 ? gold : 0xffffff, 0.35), { n: 4, capB: false, turn: k });
    bloom(t, e, o, { R: 0.044 + 0.008 * r(), h: 0.017, r0: 0.0092, n: 8, w: 0.86, turn: r() * 3, hex: (i) => (i % 2 ? mix(fin, 0xffffff, 0.5) : mix(fin, belly, 0.5)) });
    bloom(t, e, o, { R: 0.0092, h: 0.004, r0: 0.0001, n: 3, w: 2.9, turn: 1, hex: mix(gold, 0xffffff, 0.2) });
  }
  return done([f, t]);
}

export function togeumiera(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8806);
  const axis = (y) => V(0.045 * Math.sin(y * 2.4), y, -0.05 * y * y);
  const stem = (y) => (y < 0.06 ? lerp(0.022, 0.044, y / 0.06) : y < 0.24 ? lerp(0.044, 0.05, (y - 0.06) / 0.18) : lerp(0.046, 0.013, (y - 0.24) / 0.76));
  const Y = [0, 0.03, 0.07, 0.13, 0.19, 0.25, 0.33, 0.43, 0.54, 0.65, 0.76, 0.86, 0.95, 0.985];
  pipe(f, Y.map(axis), Y.map(stem), (k, a) => (k < 5 ? mix(mix(belly, 0xf0b070, 0.4), fin, 0.12 * (a % 2) + 0.1 * r()) : mix(body, fin, 0.2 * (a % 2) + 0.15 * r())), { n: 9, capA: true });
  // 葉：軸の横の斜めの線に付く扇形の板。ふちは波打ち、支えの骨片が針になって突き出す
  const M = 30;
  for (let k = 0; k < M; k++) {
    const s = (k + 0.5) / M;
    const y = 0.225 + 0.745 * s;
    const W = 0.235 * Math.sin(Math.PI * (0.1 + 0.8 * s ** 0.86)) ** 0.75 * (0.95 + 0.1 * r());
    for (const g of [-1, 1]) {
      const o = axis(y + (g > 0 ? 0.008 : 0));
      const rise = 0.5 + 0.35 * s + 0.5 * Math.max(0, s - 0.7) / 0.3; // 上の葉ほど立つ
      const E = 6;
      const at = (u, q) => { // u：葉のふちに沿う位置（背 0 → 腹 1）、q：付け根 0 → ふち 1
        const a = lerp(-0.95, 1.1, u);
        const [x, z] = [Math.cos(a) * W * q, Math.sin(a) * W * 0.86 * q];
        const wave = 0.013 * Math.sin(u * 15 + k * 1.7 + g) * q * q;
        return o.clone().add(V(g * (stem(y) * 0.45 + x), rise * (x * 0.95) + z * 0.22 + wave - 0.02 * q, z + lerp(-0.018, 0.026, u)));
      };
      const n = V(-g * rise, 1, -0.2).normalize();
      const tone = mix(mix(body, 0xc08a50, 0.45), belly, 0.3 * r());
      for (let i = 0; i < E; i++) {
        const [u0, u1] = [i / E, (i + 1) / E];
        const [a, b, d, e] = [at(u0, 0), at(u1, 0), at(u0, 0.68), at(u1, 0.68)];
        const [m, v] = [at(u0, 1), at(u1, 1)];
        const h = mix(tone, i % 2 ? fin : belly, 0.22);
        f.tri(a, b, d, mix(h, fin, 0.25), n); f.tri(b, e, d, h, n);
        const edge = mix(h, 0x5e3c28, 0.5 + 0.2 * r()); // ポリプの並ぶ、ふちの帯。暗い色素が入る
        f.tri(d, e, m, edge, n); f.tri(e, v, m, mix(edge, belly, 0.2), n);
      }
      for (let i = 0; i <= E; i++) { // 針
        const u = i / E;
        const [p, tip] = [at(u, 0.8), at(u, 1.17 + 0.09 * r())];
        const e = V(0.2, 1, 0).cross(tip.clone().sub(p)).normalize().multiplyScalar(0.0034);
        t.tri(p.clone().add(e), tip, p.clone().sub(e), 0xfff6e4, n);
      }
      for (let i = 0; i < 4; i++) { const u = (i + 0.3 + 0.4 * r()) / 4; bloom(t, at(u, 0.93).add(V(0, 0.003, 0)), n, { R: 0.0125, h: 0.007, r0: 0.0035, n: 4, w: 1, turn: r() * 3, hex: (j) => (j % 2 ? 0xffffff : mix(belly, fin, 0.15)) }); }
    }
  }
  return done([f, t]);
}
