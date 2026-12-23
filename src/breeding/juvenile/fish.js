import { Mesh, clamp, curve, lerp, lerp3, mix, norm, cross, sub, rand } from './kit.js';
import { outlineOf } from './outline.js';
import { FIN } from '../../expedition/finTag.js';

/**
 * 魚の幼体。体の輪郭とひれは成魚のデータ（outline.js）か、S.o・S.F の数値から作り、幼体の比率と色・模様にする。
 * 位置は t（0 吻端 → 1 尾の付け根）と v（0 背 → 1 腹）。長さは全長1に対する比。
 *   h 体高の倍率 / w 体幅の倍率 / head 頭の長さの倍率 / eye 目の大きさの倍率（er で直接指定） / fin ひれの倍率（数値か {D,A,C,P,V}）
 *   c 色 [背, 体側, 腹]（1色・2色も可。無ければ成魚の色を間引いて使う）
 *   z 帯 [[t0, t1, v0, v1, 色, 傾き]] … 縦じまは v 0〜1、横じまは t 0〜1。傾きは腹側を後ろへずらす量
 *   s 斑 [[t, v, 半径, 色, 内側の半径, 内側の色]] / d 点々 [[数, 半径, 色, t0, t1, v0, v1]]
 *   f ひれの色 {D, A, C, P, V, '*'}：1色か [内, 外, 境目] / fs ひれの斑 [[ひれ, 位置0〜1, 高さ0〜1, 半径, 色, 縁の色]]
 *   l 線 [[[t, v], …], 太さ, 色] / r 弧 [[t, v, 半径, 太さ, 色, 角度, 角度]] / hammer シュモクザメの頭 [半幅, 前後, 色]
 *   eyes 平たい魚の目の位置（'pair' か [[t, v], [t, v]]）
 *   yolk 卵黄 [t, 半径, 色] / lamp 誘引突起の灯り [t, v, [dx, dy], 半径, 色]
 *   iris 虹彩の色 / x 糸・ひげ・とげ [[t, v, [dx, dy, dz], 太さ, 色]]（dz が 0 でなければ左右） / n ひれを作らない種類 'PV' など
 *   o・F 成魚のデータを使わないときの輪郭とひれ（outline.js）
 */
const KIND = { D: FIN.DORSAL, A: FIN.ANAL, C: FIN.CAUDAL, P: FIN.PAIRED, V: FIN.PELVIC };
const TS = [0, 0.03, 0.085, 0.17, 0.27, 0.39, 0.52, 0.66, 0.81, 1];
const VS = [0, 0.2, 0.46, 0.74, 1];

/** 帯の境目を区切りに入れ、近すぎる元の区切りを抜く */
function stops(base, edges, gap) {
  const e = [...new Set(edges.map((x) => Math.round(clamp(x) * 1000) / 1000))].filter((x) => x > 0.001 && x < 0.999);
  return [0, 1, ...e, ...base.filter((x) => x > 0 && x < 1 && e.every((y) => Math.abs(x - y) > gap))].sort((a, b) => a - b);
}

export function fishParts(c, anatomy, S) {
  const O = outlineOf(anatomy, S);
  const m = new Mesh();
  const flat = O.topView;
  const h = S.h ?? 1.1;
  const w = S.w ?? h * 1.04;
  const hk = S.head ?? 1.22;
  const TH = 0.27;
  const warp = (t) => (t <= 0 || t >= 1 ? t : t < TH ? t * hk : TH * hk + ((t - TH) * (1 - TH * hk)) / (1 - TH));
  const X = (t) => O.x0 - warp(t) * O.L;
  const M = ([x, y, z]) => [X((O.x0 - x) / O.L), y * h, z * w];
  const round = O.round ?? 0.62;
  /** 体の面の上の点（side = ±1、lift で浮かせる） */
  const at = (t, v, side = 1, lift = 0) => {
    const [a, b] = [curve(O.top, t) * h, curve(O.bot, t) * h];
    return [X(t), lerp(a, b, v), side * (curve(O.wid, t) * w * Math.sin(Math.PI * clamp(v, 0.0001, 0.9999)) ** round + lift)];
  };
  const normal = (t, v, side) => {
    const n = norm(cross(sub(at(Math.min(1, t + 0.03), v, side), at(Math.max(0, t - 0.03), v, side)), sub(at(t, Math.min(1, v + 0.08), side), at(t, Math.max(0, v - 0.08), side))));
    return n[2] * side < 0 ? n.map((q) => -q) : n;
  };

  // ---- 色 ----
  const cs = S.c == null ? null : Array.isArray(S.c) ? S.c : [S.c];
  const zones = S.z ?? [];
  const zoned = zones.map(([t0, t1, v0, v1, hex, lean = 0]) => ({ t0, t1, v0, v1, hex, lean }));
  const base = (t, v, side) => {
    if (flat && side > 0) return S.under ?? O.under ?? cs?.at(-1) ?? 0xe8e4da;
    if (!cs) return O.sample(t, v);
    if (flat) return cs[0];
    const [b, s = b, l = s] = cs;
    return v < 0.2 ? b : v < 0.46 ? mix(b, s, 0.7) : v < 0.74 ? s : l;
  };
  const hexAt = (t, v, side) => {
    let hex = base(t, v, side);
    if (!flat || side < 0) for (const q of zoned) { const k = t - q.lean * (v - 0.5); if (k >= q.t0 && k <= q.t1 && v >= q.v0 && v <= q.v1) hex = q.hex; }
    return hex;
  };

  // ---- 体 ----
  const edges = new Map();
  for (const q of zoned) for (const e of [q.t0, q.t1]) edges.set(Math.round(clamp(e) * 1000) / 1000, q.lean);
  const lean = Math.max(0, ...zoned.map((q) => Math.abs(q.lean)));
  const rows = stops(S.rows ?? VS, zoned.flatMap((q) => [q.v0, q.v1]), 0.09);
  const cols = stops(S.cols ?? O.cols ?? TS, [...edges.keys()], 0.028 + lean * 0.4);
  const shift = (t) => edges.get(t) ?? 0;
  for (const side of [1, -1]) {
    const P = (i, j) => at(clamp(cols[i] + shift(cols[i]) * (rows[j] - 0.5)), rows[j], side);
    for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < rows.length - 1; j++) {
      const [p, q, r, s] = [P(i, j), P(i, j + 1), P(i + 1, j), P(i + 1, j + 1)];
      const hex = hexAt((cols[i] + cols[i + 1]) / 2 + ((shift(cols[i]) + shift(cols[i + 1])) / 2) * ((rows[j] + rows[j + 1]) / 2 - 0.5), (rows[j] + rows[j + 1]) / 2, side);
      const o = [(p[0] + r[0]) / 2, (at(cols[i], 0)[1] + at(cols[i], 1)[1]) / 2, 0];
      if ((i + j) % 2) { m.out(o, p, r, q, hex); m.out(o, q, r, s, hex); } else { m.out(o, p, r, s, hex); m.out(o, p, s, q, hex); }
    }
  }
  // 尾の付け根と吻端の小さな口をふさぐ
  for (const [t, d] of [[1, -1], [0, 1]]) for (const side of [1, -1]) for (let j = 0; j < rows.length - 1; j++) {
    const [p, q] = [at(t, rows[j], side), at(t, rows[j + 1], side)];
    const mid = [X(t) + d * 0.002, (at(t, 0)[1] + at(t, 1)[1]) / 2, 0];
    m.out([X(t) - d * 0.05, mid[1], 0], mid, p, q, hexAt(t, (rows[j] + rows[j + 1]) / 2, side));
  }

  // ---- 斑 ----
  const sides = flat ? [-1] : [1, -1];
  const spot = (t, v, r, hex, side, lift) => {
    const n = r < 0.012 ? 4 : r < 0.03 ? 5 : 7;
    const H = Math.max(0.02, Math.abs(curve(O.top, t) - curve(O.bot, t)) * h);
    const rim = (i) => { const a = (i / n) * Math.PI * 2 + 0.5; return at(clamp(t + (Math.cos(a) * r) / O.L), clamp(v + (Math.sin(a) * r) / H, 0.01, 0.99), side, lift); };
    const mid = at(t, v, side, lift * 1.6);
    for (let i = 0; i < n; i++) m.out([mid[0], mid[1], 0], mid, rim(i), rim(i + 1), hex);
  };
  for (const side of sides) {
    for (const [t, v, r, hex, r2, hex2] of S.s ?? []) {
      spot(t, v, r, hex, side, 0.004);
      if (r2) spot(t, v, r2, hex2, side, 0.0075);
    }
    (S.d ?? []).forEach(([n, r, hex, t0 = 0.1, t1 = 0.95, v0 = 0.08, v1 = 0.7], g) => {
      for (let i = 0; i < n; i++) spot(lerp(t0, t1, (i + 0.5 + (rand(i, g) - 0.5) * 0.7) / n), lerp(v0, v1, (i * 0.618 + 0.3) % 1), r * (0.8 + rand(i, g + 9) * 0.4), hex, side, 0.004);
    });
  }

  // ---- 線（体の面に沿う折れ線 S.l [[点 [t, v], …], 太さ, 色] と、弧 S.r [t, v, 半径, 太さ, 色, 始めの角度, 終わりの角度]） ----
  const H0 = (t) => Math.max(0.02, Math.abs(curve(O.top, t) - curve(O.bot, t)) * h);
  const lines = [...(S.l ?? [])];
  for (const [t, v, r, wd, hex, a0 = 0, a1 = Math.PI * 2] of S.r ?? []) {
    const n = Math.max(6, Math.round((Math.abs(a1 - a0) * Math.max(0.12, r)) / 0.075));
    lines.push([Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [t + (Math.cos(a) * r) / O.L, v - (Math.sin(a) * r) / H0(clamp(t, 0.1, 0.9))]; }), wd, hex]);
  }
  // 長い区間は面に沿うように刻む
  const fine = lines.map(([pts, wd, hex]) => [pts.flatMap((p, i) => { const q = pts[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.ceil(Math.hypot((q[0] - p[0]) * O.L, (q[1] - p[1]) * H0(clamp(p[0], 0.1, 0.9))) / 0.075)); return Array.from({ length: n }, (_, k) => [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]); }), wd, hex]);
  for (const side of sides) for (const [pts, wd, hex] of fine) for (let i = 0; i < pts.length - 1; i++) {
    const [p, q] = [pts[i], pts[i + 1]];
    if ([p, q].some(([t, v]) => t < 0.01 || t > 0.99 || v < -0.05 || v > 1.05)) continue;
    const dir = (j) => { const [a, b] = [pts[Math.max(0, j - 1)], pts[Math.min(pts.length - 1, j + 1)]]; const k = H0(clamp(pts[j][0])); const [x, y] = [(b[0] - a[0]) * O.L, (b[1] - a[1]) * k]; const l = Math.hypot(x, y) || 1; return [(-y / l) * wd / O.L, ((x / l) * wd) / k]; };
    const at2 = ([t, v], [x, y], sg) => at(clamp(t + x * sg * 0.5, 0.005, 0.995), clamp(v + y * sg * 0.5, 0.005, 0.995), side, 0.0045);
    const [d, e] = [dir(i), dir(i + 1)];
    const [a, b, c1, d1] = [at2(p, d, 1), at2(p, d, -1), at2(q, e, 1), at2(q, e, -1)];
    const o = [(a[0] + c1[0]) / 2, (a[1] + d1[1]) / 2, 0];
    m.out(o, a, b, c1, hex); m.out(o, b, d1, c1, hex);
  }

  // ---- ひれ ----
  const finK = (k) => (typeof S.fin === 'object' ? S.fin[k] ?? 1 : S.fin ?? 1);
  const colorOf = (k, hex) => S.f?.[k] ?? S.f?.['*'] ?? hex;
  const sheet = (k, from, to, hex) => {
    const col = colorOf(k, hex);
    const kind = KIND[k];
    const spots = (S.fs ?? []).filter((q) => q[0] === k);
    if (Array.isArray(col)) {
      const [inner, outer, cut = 0.6] = col;
      const midRow = from.map((p, i) => lerp3(p, to[i], cut));
      m.strip(from, midRow, inner, kind, 0, cut);
      m.strip(midRow, to, outer, kind, cut, 1);
    } else m.strip(from, to, col, kind);
    for (const [, u, e, r, hx, ring] of spots) {
      const f = u * (from.length - 1);
      const i = Math.min(from.length - 2, Math.floor(f));
      const o = lerp3(lerp3(from[i], from[i + 1], f - i), lerp3(to[i], to[i + 1], f - i), e);
      for (const s of [1, -1]) for (const [R, col2, z] of ring ? [[r * 1.45, ring, 0.0025], [r, hx, 0.005]] : [[r, hx, 0.0025]]) for (let q = 0; q < 6; q++) {
        const p = (j) => [o[0] + Math.cos((j / 6) * Math.PI * 2) * R, o[1] + Math.sin((j / 6) * Math.PI * 2) * R, o[2] + s * z];
        m.tri([o[0], o[1], o[2] + s * z], p(q), p(q + 1), col2, kind, e, e, e);
      }
    }
  };
  const skip = S.n ?? '';
  for (const f of O.fins) {
    if (skip.includes(f.k)) continue;
    const k = finK(f.k);
    for (const side of f.pair ? [1, -1] : [1]) {
      const flip = (p) => [p[0], p[1], p[2] * side];
      const from = f.base.map(M).map(flip);
      const to = f.outer.map((p, i) => { const [a, b] = [M(f.base[i]), M(p)]; return lerp3(a, b, k); }).map(flip);
      sheet(f.k, from, to, f.hex);
    }
  }
  for (const r of skip.includes('R') ? [] : O.rays) for (const side of r.pair ? [1, -1] : [1]) {
    const [a, b] = [M(r.a), M(r.b)].map((p) => [p[0], p[1], p[2] * side]);
    const tip = lerp3(a, b, finK(r.pair ? 'P' : 'D'));
    const wd = r.w * (S.rayW ?? 1.5);
    const cols2 = S.f?.R ? [S.f.R].flat() : r.cols;
    const [dx, dy] = [tip[0] - a[0], tip[1] - a[1]];
    const l = Math.hypot(dx, dy) || 1;
    const at2 = (u, e) => { const p = lerp3(a, tip, u); const q = wd * (1 - u * 0.65) * e; return [p[0] - (dy / l) * q, p[1] + (dx / l) * q, p[2]]; };
    const N = cols2.length > 1 ? 4 : 1;
    for (let i = 0; i < N; i++) m.strip([at2(i / N, 1), at2(i / N, -1)], [at2((i + 1) / N, 1), at2((i + 1) / N, -1)], cols2[i % cols2.length], r.pair ? KIND.P : KIND.D, i / N, (i + 1) / N);
  }

  // ---- 糸・ひげ・とげ ----
  for (const [t, v, d, wd, hex] of S.x ?? []) for (const side of d[2] ? sides : [1]) {
    const o = at(t, v, d[2] ? side : 0);
    const tip = [o[0] + d[0], o[1] + d[1], o[2] + side * d[2]];
    m.sheet([o[0] + wd, o[1], o[2]], [o[0] - wd, o[1], o[2]], tip, hex);
    m.sheet([o[0], o[1] + wd, o[2]], [o[0], o[1] - wd, o[2]], tip, hex);
  }

  // ---- 腹の卵黄と、チョウチンアンコウの灯り ----
  if (S.yolk) { const [t, r, hex] = S.yolk; const o = at(t, 1, 0); m.ball([o[0], o[1] - r * 0.35, 0], [r * 1.5, r, r * 0.85], hex, { n: 8, m: 5 }); }
  if (S.lamp) { const [t, v, d, r, hex] = S.lamp; const o = at(t, v, 0); m.ball([o[0] + d[0], o[1] + d[1], 0], [r, r, r], hex, { n: 6, m: 4 }); }

  // ---- シュモクザメの頭の板（目は両端） ----
  if (S.hammer) {
    const [span, chord, hex] = S.hammer;
    const y = at(0.05, 0.5)[1];
    const row = (u) => { const [z, bk] = [span * u, chord * 0.45 * u * u]; const x = X(0) - bk; const th = 0.02 * (1 - u * 0.45); return [[x, y, z], [x - chord * 0.45, y + th, z], [x - chord, y, z], [x - chord * 0.45, y - th, z]]; };
    for (const side of [1, -1]) {
      m.loft([0, 0.4, 0.8, 1].map((u) => row(u).map((p) => [p[0], p[1], p[2] * side])), (j, i) => (i > 1 ? cs?.at(-1) ?? 0xe8e4da : hex));
      m.eye([X(0) - chord * 0.8, y + 0.002, side * (span + 0.002)], [0.15, 0.1, side], S.er ?? 0.013, { iris: S.iris ?? 0x9a968c });
    }
  } else
  // ---- 目と口 ----
  if (O.eye) {
    // 平たい魚は、エイなら左右の対（eyes: 'pair'）、カレイなら片面に2つ（eyes: [[t, v], [t, v]]）
    const eyes = !flat ? [O.eye] : S.eyes === 'pair' ? [O.eye, [O.eye[0], 1 - O.eye[1]]] : S.eyes ?? [O.eye];
    for (const [t, v] of eyes) {
      const H = Math.abs(curve(O.top, t) - curve(O.bot, t)) * h;
      const r = Math.min(S.er ?? Math.max(0.011, O.eye[2] * (S.eye ?? 1.9)), H * 0.3);
      for (const side of sides) {
        const n = normal(t, v, side);
        const o = at(t, v, side);
        m.eye(o.map((q, i) => q + n[i] * r * 0.22), n, r, { iris: S.iris ?? O.eye[3] ?? 0xd8c89a, pupil: S.pupil ?? 0x0a0c10, k: S.pk ?? 0.7, sides: r > 0.02 ? 8 : 6 });
      }
    }
    if (!flat) for (const side of [1, -1]) {
      const v0 = S.mouth ?? 0.62;
      const [p, q] = [at(0.004, v0, side, 0.002), at(Math.min(0.075, O.eye[0] * 0.55), Math.min(0.9, v0 + 0.03), side, 0.003)];
      m.tri(p, q, [q[0], q[1] - 0.006, q[2]], mix(hexAt(0.03, 0.6, side), 0x201010, 0.6));
    }
  }
  const g = m.build();
  if (flat) g.rotateX(Math.PI / 2);
  return { parts: [g], mode: O.mode ?? 0, opacity: S.op ?? 1 };
}
