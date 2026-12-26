import { clamp, cross, lerp, lerp3, mix, norm, rand, sub } from './kit.js';

/**
 * 背骨に沿う1枚の皮（魚以外の幼体の胴・首・頭・尾）。
 * st: [[x, y, 上の厚み, 下の厚み, 半幅], …] 尾（または尻）→ 口先の順。t はその道のり（0 → 1）、v は 0 背 → 1 腹。
 * S.c [背, 体側, 腹]・S.z 帯 [[t0, t1, v0, v1, 色]]・S.s 斑 [[t, v, 半径, 色, 内側の半径, 内側の色]]・S.d 点々 [[数, 半径, 色, t0, t1, v0, v1]]
 * 返す値：at(t, v, side, lift) 面の上の点、normal(t, v, side)、hexAt
 */
export function skin(m, st, S, { rows = [0, 0.22, 0.5, 0.78, 1], sub: div = 1, k = 0, tag = null, square = 1, gap = 0.02 } = {}) {
  const P = [0];
  for (let i = 1; i < st.length; i++) P.push(P[i - 1] + Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]));
  const T = P.map((p) => p / P.at(-1));
  /** なめらかな補間（通る点を保つ） */
  const seat = (t) => {
    let i = 0;
    while (i < st.length - 2 && t > T[i + 1]) i++;
    const u = clamp((t - T[i]) / Math.max(1e-9, T[i + 1] - T[i]));
    const [p0, p1, p2, p3] = [st[Math.max(0, i - 1)], st[i], st[i + 1], st[Math.min(st.length - 1, i + 2)]];
    return p1.map((_, q) => {
      if (q > 1) return lerp(p1[q], p2[q], u * u * (3 - 2 * u) * 0.5 + u * 0.5);
      return 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * u + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * u * u + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * u * u * u);
    });
  };
  const at = (t0, v, side = 1, lift = 0) => {
    const t = clamp(t0);
    const [x, y, up, dn, w] = seat(t);
    const [a, b] = [seat(Math.max(0, t - 0.015)), seat(Math.min(1, t + 0.015))];
    const d = norm([b[0] - a[0], b[1] - a[1], 0]);
    const a0 = v * Math.PI;
    const [cy, sz] = [Math.cos(a0), Math.sin(a0) ** square];
    const h = cy * ((cy > 0 ? up : dn) + lift);
    return [x - d[1] * h, y + d[0] * h, side * sz * (w + lift)];
  };
  const normal = (t, v, side) => {
    const n = norm(cross(sub(at(t + 0.03, v, side), at(t - 0.03, v, side)), sub(at(t, Math.min(1, v + 0.08), side), at(t, Math.max(0, v - 0.08), side))));
    return n[2] * side < 0 ? n.map((q) => -q) : n;
  };
  const zones = S.z ?? [];
  const cs = Array.isArray(S.c) ? S.c : [S.c];
  const hexAt = (t, v) => {
    const [b, s = b, l = s] = cs;
    let hex = v < 0.25 ? b : v < 0.5 ? mix(b, s, 0.7) : v < 0.76 ? s : l;
    for (const [t0, t1, v0, v1, h] of zones) if (t >= t0 && t <= t1 && v >= v0 && v <= v1) hex = h;
    return hex;
  };
  const cut = (base, edges, g) => {
    const e = [...new Set(edges.map((x) => Math.round(clamp(x) * 1000) / 1000))].filter((x) => x > 0.001 && x < 0.999);
    return [0, 1, ...e, ...base.filter((x) => x > 0 && x < 1 && e.every((y) => Math.abs(x - y) > g))].sort((a, b) => a - b);
  };
  const base = [];
  for (let i = 0; i < T.length - 1; i++) for (let j = 0; j < div; j++) base.push(lerp(T[i], T[i + 1], j / div));
  const cols = cut(base, zones.flatMap((z) => [z[0], z[1]]), gap);
  const vs = cut(rows, zones.flatMap((z) => [z[2], z[3]]), 0.08);
  for (const side of [1, -1]) for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
    const [p, q, r, s] = [at(cols[i], vs[j], side), at(cols[i], vs[j + 1], side), at(cols[i + 1], vs[j], side), at(cols[i + 1], vs[j + 1], side)];
    const c = seat((cols[i] + cols[i + 1]) / 2);
    const o = [c[0], c[1], 0];
    const hex = hexAt((cols[i] + cols[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2);
    const [t0, t1] = tag ? [tag(cols[i]), tag(cols[i + 1])] : [0, 0];
    if ((i + j) % 2) { m.out(o, p, r, q, hex, k, t0, t1, t0); m.out(o, q, r, s, hex, k, t0, t1, t1); } else { m.out(o, p, r, s, hex, k, t0, t1, t1); m.out(o, p, s, q, hex, k, t0, t1, t0); }
  }
  for (const t of [0, 1]) for (const side of [1, -1]) for (let j = 0; j < vs.length - 1; j++) {
    const [c, i] = [seat(t), seat(t ? 0.96 : 0.04)];
    if (c[2] + c[3] + c[4] < 0.004) continue;
    m.out([i[0], i[1], 0], [c[0], c[1], 0], at(t, vs[j], side), at(t, vs[j + 1], side), hexAt(t, (vs[j] + vs[j + 1]) / 2), k, tag ? tag(t) : 0, tag ? tag(t) : 0, tag ? tag(t) : 0);
  }
  const spot = (t, v, r, hex, side, lift) => {
    const n = r < 0.014 ? 4 : r < 0.03 ? 5 : 6;
    const s = seat(t);
    const H = Math.max(0.02, (s[2] + s[3]) * 1.35);
    const rim = (i) => { const a = (i / n) * Math.PI * 2 + 0.4; return at(t + (Math.cos(a) * r) / P.at(-1), clamp(v + (Math.sin(a) * r) / H, 0.02, 0.98), side, lift); };
    const mid = at(t, v, side, lift * 1.5);
    for (let i = 0; i < n; i++) m.out([s[0], s[1], 0], mid, rim(i), rim(i + 1), hex);
  };
  for (const side of [1, -1]) {
    for (const [t, v, r, hex, r2, hex2] of S.s ?? []) {
      spot(t, v, r, hex, side, 0.004);
      if (r2) spot(t, v, r2, hex2, side, 0.008);
    }
    (S.d ?? []).forEach(([n, r, hex, t0 = 0.1, t1 = 0.95, v0 = 0.06, v1 = 0.7], g) => {
      for (let i = 0; i < n; i++) spot(lerp(t0, t1, (i + 0.5 + (rand(i, g + (side > 0 ? 0 : 3)) - 0.5) * 0.7) / n), lerp(v0, v1, (i * 0.618 + 0.3) % 1), r * (0.8 + rand(i, g + 9) * 0.4), hex, side, 0.004);
    });
  }
  return { at, normal, hexAt, seat, length: P.at(-1) };
}

/** 皮の上に目を置く（左右） */
export function eyesOn(m, sk, [t, v, r], opt = {}) {
  for (const side of [1, -1]) {
    const n = sk.normal(t, v, side);
    m.eye(sk.at(t, v, side).map((q, i) => q + n[i] * r * 0.25), n, r, { sides: r > 0.02 ? 8 : 6, ...opt });
  }
}

/** 口の線（左右でつながる細い帯）。t0 が口角、v は高さ */
export function mouthOn(m, sk, t0, v, hex, w = 0.03) {
  for (const side of [1, -1]) {
    const row = [t0, (t0 + 1) / 2, 0.985].map((t) => [sk.at(t, v, side, 0.003), sk.at(t, v + w, side, 0.003)]);
    m.strip(row.map((r) => r[0]), row.map((r) => r[1]), hex);
  }
}

/** 脚：付け根 → 関節 → 足首 → 指。foot: 指の数（0 なら丸い足先）。k・tag は歩く印 */
export function leg(m, pts, r, hex, { toes = 0, toe = 0.03, spread = 0.5, dir = [1, 0, 0], web = null, n = 4, k = 0, toeHex = hex, pad = 0 } = {}) {
  m.tube(pts, r, hex, { n, k, cap0: false });
  const end = pts.at(-1);
  const w = r.at(-1);
  const rw = Array.isArray(w) ? w[1] : w;
  const ang = Math.atan2(dir[2], dir[0]);
  const tips = Array.from({ length: toes }, (_, i) => {
    const a = ang + (toes === 1 ? 0 : (i / (toes - 1) - 0.5) * 2 * spread);
    return [end[0] + Math.cos(a) * toe, Math.max(0.001, end[1] - rw * 0.6), end[2] + Math.sin(a) * toe];
  });
  for (const t of tips) {
    m.cone([end[0], end[1], end[2]], t, Math.max(0.0035, rw * 0.55), toeHex, 3, k, 1, 1);
    if (pad) m.ball(t, [pad, pad * 0.5, pad], toeHex, { n: 4, m: 2, k, tag: () => 1 });
  }
  if (web != null) for (let i = 0; i < tips.length - 1; i++) m.sheet(end, tips[i], tips[i + 1], web, k, 1, 1, 1);
}

/** 左右の点列を写す */
export const flipZ = (pts, side) => pts.map((p) => [p[0], p[1], p[2] * side]);
export { lerp3 };
