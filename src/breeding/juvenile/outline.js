import { projector, unpack } from '../../expedition/creatureTraced.js';
import { pelvicSet } from '../../expedition/finTag.js';
import { lerp } from './kit.js';

/**
 * 魚の幼体の輪郭。成魚のデータ（creatureAnatomy.js）を間引いて使うか、S.o・S.F の数値から作る。
 * 返す値：top・bot・wid … [t, 値] の折れ線（t = 0 吻端 → 1 尾の付け根）、fins … { k, base, outer, hex, pair }、eye … [t, v, 半径, 虹彩]
 */
const avgHex = (l) => {
  if (!l.length) return 0x888888;
  const s = l.reduce((m, h) => [m[0] + ((h >> 16) & 255), m[1] + ((h >> 8) & 255), m[2] + (h & 255)], [0, 0, 0]);
  return s.reduce((m, v) => m * 256 + Math.round(v / l.length), 0);
};

/** 点列の形を保って n 点以下に間引く（いちばん離れた点から残す） */
function thin(pts, n) {
  const keep = new Set([0, pts.length - 1]);
  while (keep.size < Math.min(n, pts.length)) {
    const ks = [...keep].sort((a, b) => a - b);
    let [best, at] = [-1, -1];
    for (let q = 0; q < ks.length - 1; q++) for (let i = ks[q] + 1; i < ks[q + 1]; i++) {
      const [a, b, p] = [pts[ks[q]], pts[ks[q + 1]], pts[i]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const d = l < 1e-6 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / l;
      if (d > best) [best, at] = [d, i];
    }
    if (at < 0 || best < 0.003) break;
    keep.add(at);
  }
  return [...keep].sort((a, b) => a - b);
}

const cache = new WeakMap();
function fromAnatomy(a0) {
  if (cache.has(a0)) return cache.get(a0);
  const a = unpack(a0);
  const P = projector(a.photo);
  const R = a.stations[0].length - 1;
  const st = a.stations.map((s, i) => ({ x: P(s[0])[0], t: P(s[0])[1], b: P(s[R])[1], w: a.depth[i], i }));
  const x0 = P(a.snout)[0];
  const x1 = st.at(-1).x;
  const L = x0 - x1;
  const T = (x) => (x0 - x) / L;
  const sy = P(a.snout)[1];
  const top = [[0, sy + (st[0].t - sy) * 0.4], ...st.map((s) => [T(s.x), s.t])];
  const bot = [[0, sy + (st[0].b - sy) * 0.4], ...st.map((s) => [T(s.x), s.b])];
  const wid = [[0, st[0].w * 0.5], ...st.map((s) => [T(s.x), s.w])];
  const yAt = (l, t) => { let i = 1; while (i < l.length - 1 && l[i][0] < t) i++; return lerp(l[i - 1][1], l[i][1], Math.min(1, Math.max(0, (t - l[i - 1][0]) / Math.max(1e-6, l[i][0] - l[i - 1][0])))); };

  const sample = (t, v) => {
    const l = [];
    if (a.cells) for (let i = 0; i < a.cells.length; i++) if (Math.abs(T(st[i].x) - t) < 0.045) for (let r = 0; r < R; r++) if (Math.abs((r + 0.5) / R - v) < 0.14) l.push(...[a.cells[i][r]].flat());
    if (l.length) return avgHex(l);
    if (!a.cells) return null;
    let [bi, bd] = [0, 9];
    st.forEach((s, i) => { const d = Math.abs(T(s.x) - t); if (d < bd) [bi, bd] = [i, d]; });
    return avgHex([a.cells[bi][Math.min(R - 1, Math.floor(v * R))]].flat());
  };

  const fins = [];
  const pelvic = a.topView ? new Set() : pelvicSet(a.fins, P);
  for (const f of a.fins) {
    const [B, U] = [f.base.map((p) => P(p)), f.outer.map((p) => P(p))];
    const near = (p) => { const t = T(p[0]); const h = Math.max(1e-6, yAt(top, t) - yAt(bot, t)); const v = Math.min(1, Math.max(0, (yAt(top, t) - p[1]) / h)); return yAt(wid, Math.min(1, t)) * Math.sin(Math.PI * v) ** 0.6; };
    const keep = thin(U, f.lift ? 4 : 7);
    const mx = B.reduce((s, p) => s + p[0], 0) / B.length;
    const my = B.reduce((s, p) => s + p[1], 0) / B.length;
    const spanY = Math.max(...B.map((p) => p[1])) - Math.min(...B.map((p) => p[1]));
    const spanX = Math.max(...B.map((p) => p[0])) - Math.min(...B.map((p) => p[0]));
    const mid = (yAt(top, T(mx)) + yAt(bot, T(mx))) / 2;
    const k = f.lift ? (pelvic.has(f) ? 'V' : 'P') : f.tail || (mx < -0.32 && spanY >= spanX * 0.6) ? 'C' : my >= mid ? 'D' : 'A';
    fins.push({
      k, pair: !!f.lift, hex: f.cols ? avgHex(f.cols) : f.hex ?? 0x9a9a9a,
      base: keep.map((i) => [B[i][0], B[i][1], f.lift ? near(B[i]) * 0.85 : 0]),
      outer: keep.map((i) => [U[i][0], U[i][1], f.lift ? near(U[i]) + 0.006 + f.lift : 0]),
    });
  }
  if (!a.topView) join(fins, { x1, top, bot, T, yAt });
  fins.push(...plateFins(a, P, T));
  const rays = (a.rays ?? []).filter((r, i, l) => l.length <= 26 || i % 2 === 0).map((r) => {
    const [p0, , p2] = r.pts.map((p) => P(p));
    const t = T(p0[0]);
    const z = r.lift ? yAt(wid, Math.min(1, Math.max(0, t))) * 0.8 : 0;
    return { a: [...p0.slice(0, 2), z], b: [...p2.slice(0, 2), r.lift ? z + r.lift + 0.02 : 0], w: Math.max(0.004, r.w / a.photo.length / 2), pair: !!r.lift, cols: r.colors.slice(0, 4) };
  });
  const e = P(a.eye.at);
  const te = T(e[0]);
  const eh = Math.max(1e-6, yAt(top, te) - yAt(bot, te));
  const out = {
    x0, L, top: slim(top), bot: slim(bot), wid: slim(wid), sample, fins, rays, topView: !!a.topView, under: a.ventral, mode: a.mode ?? 0,
    eye: [te, Math.min(0.85, Math.max(0.12, (yAt(top, te) - e[1]) / eh)), a.eye.ring, a.eye.iris],
  };
  cache.set(a0, out);
  return out;
}
/** 写真の切れ目で3枚以上に分かれているひれを、すき間のない1〜2枚にまとめる */
function join(fins, { x1, top, bot, T, yAt }) {
  for (const k of ['D', 'A', 'C']) {
    const l = fins.filter((f) => f.k === k && !f.pair);
    if (l.length < 3) continue;
    const hex = avgHex(l.map((f) => f.hex));
    const all = l.flatMap((f) => f.outer.map((o, i) => ({ b: f.base[i], o })));
    const add = [];
    if (k === 'C') {
      const [t, b] = [yAt(top, 1), yAt(bot, 1)];
      const c = [x1 + 0.03, (t + b) / 2];
      const ps = all.map(({ o }) => o).filter((o) => o[0] < x1 + 0.01).map((o) => ({ o, a: Math.atan2(o[1] - c[1], c[0] - o[0]), d: Math.hypot(o[0] - c[0], o[1] - c[1]) }));
      const [a0, a1] = [Math.min(...ps.map((q) => q.a)), Math.max(...ps.map((q) => q.a))];
      const outer = [];
      for (let i = 0; i < 7; i++) { const near = ps.filter((q) => Math.abs((q.a - a0) / (a1 - a0) - 1 + i / 6) < 0.09); if (near.length) outer.push(near.reduce((m, q) => (q.d > m.d ? q : m)).o); }
      if (outer.length > 2) add.push({ k, pair: false, hex, outer: outer.map((o) => [o[0], o[1], 0]), base: outer.map((_, i) => [x1 + 0.004, lerp(t, b, i / (outer.length - 1)), 0]) });
    } else {
      const line = k === 'D' ? top : bot;
      const sg = k === 'D' ? 1 : -1;
      const ps = all.map(({ b, o }) => ({ x: b[0], o, h: (o[1] - yAt(line, T(b[0]))) * sg })).sort((p, q) => q.x - p.x);
      const runs = [[ps[0]]];
      for (const q of ps.slice(1)) (runs.at(-1).at(-1).x - q.x > 0.045 ? runs.push([q]) : runs.at(-1).push(q));
      for (const r of runs) {
        const [u0, u1] = [r[0].x, r.at(-1).x];
        if (u0 - u1 < 0.02) continue;
        const n = u0 - u1 > 0.25 ? 8 : 5;
        const pts = [];
        for (let i = 0; i <= n; i++) { const x = lerp(u0, u1, i / n); const near = r.filter((q) => Math.abs(q.x - x) <= ((u0 - u1) / n) * 0.55); if (near.length) { const q = near.reduce((m, v) => (v.h > m.h ? v : m)); pts.push({ x, o: q.o, dx: q.o[0] - q.x, h: q.h }); } }
        const ok = pts.filter((q) => q.h > 0.004);
        if (ok.length > 1) add.push({ k, pair: false, hex, base: ok.map((q) => [q.x, yAt(line, T(q.x)) - sg * 0.003, 0]), outer: ok.map((q) => [q.x + q.dx, q.o[1], 0]) });
      }
    }
    if (!add.length) continue;
    for (const f of l) fins.splice(fins.indexOf(f), 1);
    fins.push(...add);
  }
}

const slim = (l) => l.filter((p, i) => i === 0 || i === l.length - 1 || p[0] - l[i - 1][0] > 1e-4);

/** 立体の板（胸びれ・イルカの尾びれなど）を、付け根の前後と先の4点のひれにまとめる */
function plateFins(a, P, T) {
  const groups = { P: [], C: [], V: [] };
  for (const p of a.plates ?? []) {
    const pts = [...p.a, ...p.b].map(([x, y, z]) => P([x, y], z));
    const t = T(pts.reduce((s, q) => s + q[0], 0) / pts.length);
    if (pts.reduce((s, q) => s + q[2], 0) <= 0) continue; // 片側だけ読み、左右に写す
    (t > 0.86 ? groups.C : t > 0.56 && !p.flap ? groups.V : groups.P).push({ pts, hex: p.hex, flap: p.flap });
  }
  const out = [];
  for (const [k, l] of Object.entries(groups)) {
    if (!l.length) continue;
    const pts = l.flatMap((q) => q.pts);
    const zs = pts.map((q) => q[2]);
    const [z0, z1] = [Math.min(...zs), Math.max(...zs)];
    if (z1 - z0 < 0.012) continue;
    const root = pts.filter((q) => q[2] < z0 + (z1 - z0) * 0.12);
    const o = root.reduce((m, q) => m.map((v, i) => v + q[i] / root.length), [0, 0, 0]);
    const far = (q) => Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]);
    const tip = pts.reduce((m, q) => (far(q) > far(m) ? q : m));
    const by = (fn, list) => list.reduce((m, q) => (fn(q) > fn(m) ? q : m));
    const [rf, rb] = [by((q) => q[0], root), by((q) => -q[0], root)];
    const half = pts.filter((q) => { const u = far(q) / Math.max(1e-6, far(tip)); return u > 0.35 && u < 0.8; });
    const [mf, mb] = half.length ? [by((q) => q[0] + q[1] * 0.3, half), by((q) => -q[0] - q[1] * 0.3, half)] : [tip, tip];
    out.push({ k, pair: true, hex: avgHex(l.map((q) => q.hex)), base: [rf, rf, rb, rb], outer: [rf, mf, tip, mb].map((q, i) => (i === 0 ? mf : q)), plate: true });
  }
  return out;
}

/** S.F の1枚。[種類, …] を点列にする。x0・L・top・bot は体の輪郭 */
function finOf(q, O, at) {
  const [k] = q;
  const X = (t) => O.x0 - t * O.L;
  if (k === 'C') {
    const [, len, span, type = 'r'] = q;
    const n = 6;
    const [t, b] = [at(O.top, 1), at(O.bot, 1)];
    const shape = { r: (s) => Math.sqrt(1 - s * s * 0.75), f: (s) => 0.45 + 0.55 * Math.abs(s), l: (s) => 0.25 + 0.75 * Math.abs(s) ** 1.5, t: () => 0.92, p: (s) => 1 - Math.abs(s) * 0.75, h: (s) => (s > 0 ? 0.35 + 0.65 * s : 0.35 + 0.15 * -s), q: (s) => 0.35 + Math.max(0, s) * 0.65 }[type];
    const s = Array.from({ length: n + 1 }, (_, i) => 1 - (2 * i) / n);
    const low = type === 'h' ? 0.55 : 1;
    return { k, base: s.map((v) => [X(1) + 0.004, (t + b) / 2 + ((t - b) / 2) * v, 0]), outer: s.map((v) => [X(1) - len * shape(v), (t + b) / 2 + (span / 2) * v * (v < 0 ? low : 1), 0]) };
  }
  if (k === 'P' || k === 'V') {
    const [, t, v, len, wd, down = 0.5, out = 0.4] = q;
    const y = lerp(at(O.top, t), at(O.bot, t), v);
    const z = at(O.wid, t) * Math.sin(Math.PI * Math.min(0.98, v)) ** 0.6 * 0.85;
    const d = [-Math.cos(down) * len, -Math.sin(down) * len, len * out];
    const x = X(t);
    const p = (u, s) => [x + d[0] * u - Math.sin(down) * s * wd * -0.5, y + d[1] * u + Math.cos(down) * s * wd * 0.5, z + d[2] * u];
    return { k, pair: true, base: [p(0, 0.6), p(0, 0.2), p(0, -0.2), p(0, -0.6)], outer: [p(0.75, 1), p(1, 0.45), p(0.96, -0.35), p(0.6, -1)] };
  }
  const [, t0, t1, ht, back = 0.3, type = 'r'] = q;
  const line = k === 'D' ? O.top : O.bot;
  const sg = k === 'D' ? 1 : -1;
  const n = t1 - t0 > 0.3 ? 7 : 4;
  const shape = { r: (u) => Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.12)) ** 0.5, t: (u) => (u < 0.25 ? 0.25 + u * 3 : 1.2 - u * 0.95), s: () => 0.95, b: (u) => 0.35 + u * 0.65, z: (u, i) => (i % 2 ? 1 : 0.55) }[type];
  const us = Array.from({ length: n + 1 }, (_, i) => i / n);
  return {
    k, base: us.map((u) => [X(lerp(t0, t1, u)), at(line, lerp(t0, t1, u)) - sg * 0.004, 0]),
    outer: us.map((u, i) => [X(lerp(t0, t1, u)) - ht * back * (0.4 + u), at(line, lerp(t0, t1, u)) + sg * ht * shape(u, i), 0]),
  };
}

export function outlineOf(anatomy, S) {
  const A = anatomy ? fromAnatomy(anatomy) : null;
  if (!S.o && !S.F) return A;
  const o = S.o ?? {};
  const O = { ...(A ?? { rays: [], fins: [], sample: () => 0x999999, mode: 0 }) };
  if (S.o) {
    const Lb = o.L ?? 0.82;
    Object.assign(O, { x0: 0.5, L: Lb, top: o.top, bot: o.bot.map(([t, y]) => [t, -Math.abs(y) * (o.up ? -1 : 1)]), wid: o.wid, fins: [], rays: [], topView: false, round: o.round, mode: o.mode ?? 0, cols: o.cols });
    if (o.eye) O.eye = o.eye;
  }
  if (S.F) {
    const names = new Set(S.F.map((q) => q[0]));
    const at = (l, t) => { let i = 1; while (i < l.length - 1 && l[i][0] < t) i++; return lerp(l[i - 1][1], l[i][1], Math.min(1, Math.max(0, (t - l[i - 1][0]) / Math.max(1e-6, l[i][0] - l[i - 1][0])))); };
    O.fins = [...O.fins.filter((f) => !names.has(f.k)), ...S.F.map((q) => ({ hex: 0x9a9a9a, ...finOf(q, O, at) }))];
  }
  return O;
}
