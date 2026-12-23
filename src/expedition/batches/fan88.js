import { V, Faces, TAU, mix, noise, rng, pipe, bloom, bud, colonize, chains, done, clamp, sides } from './kit88.js';

/**
 * 第88弾：扇の形の3種（参照なし型）。数値の出どころは docs/model/batches/88.md
 *   isobana   イソバナ：根元から細かく分かれる赤い扇。枝の分かれ目に節のふくらみ、黄色いポリプ
 *   akasango  アカサンゴ：太く硬い枝がまばらに広がる濃い赤の扇。表の側と枝先に白いポリプ、枝先は淡い桃色
 *   umiuchiwa ムラサキウミウチワ：主な脈から先まで、細い枝が網の目につながる紫の扇
 */
/** 扇の中の目指す点。R(角度) は根元からの長さ（角度 0 が真上） */
const fanGoals = (r, n, R, span, low) => { const out = []; while (out.length < n) { const a = (r() * 2 - 1) * span; const m = R(a); const q = low + (1 - low) * Math.sqrt(r()); out.push([Math.sin(a) * m * q, Math.cos(a) * m * q]); } return out; };

export function isobana(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8803);
  const R = (a) => 0.86 + 0.1 * Math.sin(a * 5 + 1) + 0.06 * Math.sin(a * 11);
  const goals = fanGoals(r, 900, R, 1.28, 0.22).map(([x, y]) => [x * 0.82, y + 0.12]);
  const N = colonize({ goals, start: [[0, 0], [0.004, 0.035], [0, 0.07], [0.006, 0.105]], step: 0.027, reach: 0.3, kill: 0.0265, rnd: r, wild: 0.7 });
  const bow = (x, y) => 0.05 * Math.sin(x * 4 + 0.6) * y + 0.035 * (noise(x * 5 + 3, y * 5, 2) - 0.5) + 0.09 * x * x; // 扇はわずかに反り、枝は前後へ少しずれる
  const P = N.map((m) => V(m.x, m.y, bow(m.x, m.y)));
  const w = (i) => 0.0042 + 0.0013 * N[i].load ** 0.52;
  const dark = mix(body, 0x7a1210, 0.45);
  for (const line of chains(N)) {
    const keep = line.filter((i, k) => k === 0 || k === line.length - 1 || N[i].kids.length > 1 || k % 3 === 0);
    if (keep.length < 2) continue;
    const thick = w(keep[1]) > 0.0095;
    pipe(f, keep.map((i) => P[i]), keep.map((i, k) => (k === 0 ? Math.min(w(i), w(keep[1]) * 1.1) : k === keep.length - 1 ? 0 : w(i))), (k, a) => mix(a % 2 ? dark : body, 0xf0584a, 0.3 * r()), { n: thick ? 4 : 3, turn: r() * 6 });
  }
  // 節のふくらみ：枝の分かれ目
  N.forEach((m, i) => { if (m.kids.length > 1 && r() < 0.75) bud(f, P[i], w(i) * 1.5 + 0.0012, mix(body, 0x8a1810, 0.35 * r()), 1.15); });
  // ポリプ：枝の両わきと表に散る黄色い花
  N.forEach((m, i) => {
    if (m.up < 0 || m.y < 0.16) return;
    const d = P[i].clone().sub(P[m.up]).normalize();
    for (const s of [-1, 1]) {
      if (r() < 0.62) continue;
      const o = V(-d.y, d.x, 0).multiplyScalar(s).add(V(0, 0, 0.75 + 0.5 * r())).normalize();
      const p = P[m.up].clone().lerp(P[i], r()).addScaledVector(o, w(i) * 0.85);
      bloom(t, p, o, { R: 0.0105 + 0.003 * r(), h: 0.0055, r0: 0.0028, n: 3, w: 1.25, turn: r() * 3, hex: (j) => mix(0xf4c024, fin, j % 2 ? 0.7 : 0.15) });
    }
  });
  pipe(f, [V(0, -0.006, 0), V(0, 0.012, 0), V(0, 0.04, 0)], [0.062, 0.045, w(0) * 1.1], () => mix(dark, 0x4a1010, 0.4 * r()), { n: 9 });
  return done([f, t]);
}

export function akasango(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8829);
  const R = (a) => 0.84 + 0.13 * Math.sin(a * 4 + 2.2);
  const goals = fanGoals(r, 190, R, 1.22, 0.3).map(([x, y]) => [x * 0.86, y + 0.12]);
  const N = colonize({ goals, start: [[0, 0], [0.012, 0.05], [0.004, 0.1], [-0.012, 0.15]], step: 0.05, reach: 0.42, kill: 0.058, rnd: r, wild: 0.8, smooth: 1 });
  const bow = (x, y) => 0.13 * x * x + 0.1 * (noise(x * 4 + 1, y * 4, 7) - 0.5) * clamp(y * 3);
  const P = N.map((m) => V(m.x, m.y, bow(m.x, m.y)));
  const w = (i) => 0.0105 + 0.0052 * (N[i].load - 1) ** 0.56;
  const deep = mix(body, 0x5a080e, 0.45);
  const tip = mix(fin, 0xf8c8c0, 0.7);
  const paint = (load, a) => mix(a % 2 ? deep : body, fin, 0.3 * r() + (load < 2 ? 0.2 : 0));
  for (const line of chains(N)) {
    const rs = line.map((i, k) => (k === 0 ? Math.min(w(i), w(line[1]) * 1.12) : w(i) * (1 + 0.12 * (r() - 0.5))));
    const pts = line.map((i) => P[i]);
    const e = pts.length - 1; // 枝先は丸く、少し先へのばす
    pts.push(pts[e].clone().addScaledVector(pts[e].clone().sub(pts[e - 1]).normalize(), 0.014));
    rs[e] = 0.0125;
    rs.push(0.006);
    pipe(f, pts, rs, (k, a) => (k >= e ? tip : k === e - 1 ? mix(paint(1, a), tip, 0.35) : paint(N[line[k]].load, a)), { n: rs[1] > 0.03 ? 7 : 4, turn: r() * 6 });
  }
  // 表と枝のわきから出る、短いとげのような小枝
  N.forEach((m, i) => {
    if (m.up < 0 || m.y < 0.2) return;
    const d = P[i].clone().sub(P[m.up]).normalize();
    const side = V(-d.y, d.x, 0);
    if (r() < 0.16) { const o = side.clone().multiplyScalar(r() - 0.5).add(V(0, 0.25, 0.8)).normalize(); const L = 0.03 + 0.035 * r(); const a = P[i].clone(); pipe(f, [a, a.clone().addScaledVector(o, w(i) + L * 0.5), a.clone().addScaledVector(o, w(i) + L).add(V(0, 0.008, 0))], [0.0115, 0.0095, 0.0055], (k, q) => (k ? mix(body, tip, 0.65) : paint(1, q)), { n: 4 }); }
    // 白いポリプ：片面（表）に多く、枝先に集まる
    const many = N[i].load < 2 ? (r() < 0.5 ? 2 : 1) : r() < 0.45 ? 1 : 0;
    for (let k = 0; k < many; k++) {
      const o = side.clone().multiplyScalar((r() - 0.5) * 2.2).add(V(0, 0, 0.9)).normalize();
      const p = P[m.up].clone().lerp(P[i], r()).addScaledVector(o, w(i) * 0.86);
      pipe(t, [p, p.clone().addScaledVector(o, 0.009)], [0.0068, 0.0052], () => mix(belly, fin, 0.3), { n: 4, capB: false });
      bloom(t, p.clone().addScaledVector(o, 0.009), o, { R: 0.02, h: 0.008, r0: 0.0045, n: 8, w: 0.85, turn: r() * 3, hex: (j) => mix(belly, 0xffffff, j % 2 ? 0.7 : 0) });
    }
  });
  pipe(f, [V(0, -0.006, 0), V(0, 0.016, 0), V(0.003, 0.055, 0)], [0.105, 0.085, w(0) * 1.05], (k, a) => mix(paint(9, a), deep, 0.5), { n: 10 });
  return done([f, t]);
}

export function umiuchiwa(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8812);
  /** 根元から放射に広がる網。輪 j の点は1つ内側の輪の近い点へつながり（親）、となりどうしも1つおきにつながる。先の枝の数がそのまま脈の太さになる */
  const net = ({ o, len, span, rows, gap, place, thin, seed }) => {
    const L = (a) => 1 - 0.16 * (a / span) ** 2 + 0.07 * Math.sin(a * 4 + seed) + 0.05 * Math.sin(a * 9 + seed * 2) - 0.13 * Math.exp(-(((a - 0.42) / 0.07) ** 2)); // ふちの浅い切れこみ
    const J = [];
    for (let j = 0; j <= rows; j++) {
      const q = 0.05 + 0.95 * (j / rows) ** 0.92;
      const n = Math.max(3, Math.round((2 * span * q * len) / gap));
      J.push(Array.from({ length: n }, (_, i) => {
        const a = (((i + 0.5 + (j % 2 ? 0.25 : -0.25) + (r() - 0.5) * 0.42) / n) * 2 - 1) * span;
        const m = (q + (r() - 0.5) * 0.5 / rows) * len;
        return { a, m, on: q <= L(a) * 0.93, load: 0, p: place(o, a, m) };
      }));
    }
    for (let j = rows; j > 0; j--) for (const m of J[j]) {
      if (!m.on) continue;
      m.up = J[j - 1].reduce((b, q) => (Math.abs(q.a - m.a) - Math.min(12, q.load) * 0.002 < Math.abs(b.a - m.a) - Math.min(12, b.load) * 0.002 ? q : b)); // 太い脈に少し寄る
      m.load = Math.max(1, m.load);
      m.up.on = true;
      m.up.load += m.load;
    }
    const w = (m) => thin + 0.00105 * Math.max(0, m.load - 1) ** 0.62;
    const strut = (p, q, a, b, hex) => { const e = q.clone().sub(p).cross(V(0, 0, 1)).normalize(); f.tri(p.clone().addScaledVector(e, a), p.clone().addScaledVector(e, -a), q.clone().addScaledVector(e, b), hex, V(0, 0, 1)); f.tri(p.clone().addScaledVector(e, -a), q.clone().addScaledVector(e, -b), q.clone().addScaledVector(e, b), hex, V(0, 0, 1)); };
    const vein = mix(body, 0x4a2468, 0.45);
    for (let j = 1; j <= rows; j++) J[j].forEach((m, i) => {
      if (!m.on) return;
      const k = clamp((m.load - 1) / 24);
      const hex = mix(mix(mix(fin, belly, 0.55 * noise(m.a * 6 + 4, m.m * 5, seed)), 0xffffff, 0.06 * r()), vein, k ** 0.5);
      if (w(m) > 0.0058) pipe(f, [m.up.p, m.p], [w(m.up.load > m.load * 2.5 ? m : m.up), w(m)], (_, a) => mix(hex, a % 2 ? 0x3a1c54 : belly, 0.14), { n: 5, capB: false });
      else strut(m.up.p, m.p, w(m), w(m), hex);
      const nx = J[j][i + 1];
      if (nx?.on && nx.a - m.a < (3.2 * gap) / (m.m + 0.05) && (i + j) % 2) strut(m.p, nx.p, thin * 0.9, thin * 0.9, mix(hex, belly, 0.25));
      if (j > 3 && r() < 0.4 && m.load < 6) bloom(t, m.p.clone().add(V(0, 0, 0.002)), V(0, 0, 1), { R: 0.0075, h: 0.004, r0: 0.002, n: 3, w: 1, turn: r() * 6, hex: mix(belly, 0xf4e8d0, 0.6) });
    });
    return J;
  };
  const flat = (o, a, m) => { const [x, y] = [Math.sin(a) * m * 1.02, Math.cos(a) * m]; return V(o.x + x, o.y + y, o.z + 0.07 * Math.sin(x * 3.4 + 0.5) * m + 0.03 * Math.sin(y * 6 + x * 2) * m + 0.08 * x * x); };
  net({ o: V(0, 0.09, 0), len: 0.86, span: 1.02, rows: 30, gap: 0.033, place: flat, thin: 0.0037, seed: 1.3 });
  // 主な扇の面から横へ出る、小さい扇
  const turn = (yaw, tilt) => (o, a, m) => { const [x, y] = [Math.sin(a + tilt) * m, Math.cos(a + tilt) * m]; return V(o.x + x * Math.cos(yaw), o.y + y, o.z + x * Math.sin(yaw) + 0.05 * Math.sin(x * 8) * m); };
  net({ o: flat(V(0, 0.09, 0), -0.32, 0.26), len: 0.3, span: 0.75, rows: 10, gap: 0.033, place: turn(1.1, 0.5), thin: 0.0036, seed: 4.1 });
  net({ o: flat(V(0, 0.09, 0), 0.5, 0.33), len: 0.24, span: 0.7, rows: 8, gap: 0.033, place: turn(-1.0, -0.55), thin: 0.0036, seed: 2.2 });
  // 柄と付着部
  const stem = mix(body, 0x4a2468, 0.5);
  pipe(f, [V(0, -0.004, 0), V(0, 0.014, 0), V(0.002, 0.045, 0), V(0, 0.1, 0), V(0, 0.15, 0.003)], [0.075, 0.056, 0.028, 0.022, 0.014], (k, a) => mix(stem, a % 2 ? 0x2e1640 : body, 0.25), { n: 8 });
  return done([f, t]);
}
