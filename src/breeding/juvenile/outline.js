import { projector, unpack } from '../../expedition/creatureTraced.js';
import { pelvicSet } from '../../expedition/finTag.js';
import { clamp, lerp } from './kit.js';

/**
 * 魚の幼体の輪郭。成魚のデータ（creatureAnatomy.js）の細かさをそのまま使うか、S.o・S.F の数値から作る。
 *   top・bot・wid(t) … 背・腹の高さと半幅（t = 0 吻端 → 1 尾の付け根。なめらかな曲線）、cols・rows … 面の区切り、cell(i, r, k) … 成魚の面の色
 *   fins … { k, pair, base, outer, cols（すじごとの色）, tier（重ねた段か） }、plates … 立体のひれの面、eye … [t, v, 半径, 虹彩]、mouth … [[t, v], [t, v]]
 */
export const lum = (h) => (0.3 * ((h >> 16) & 255) + 0.59 * ((h >> 8) & 255) + 0.11 * (h & 255)) / 255;
export const avgHex = (l) => {
  if (!l.length) return 0x888888;
  const s = l.reduce((m, h) => [m[0] + ((h >> 16) & 255), m[1] + ((h >> 8) & 255), m[2] + (h & 255)], [0, 0, 0]);
  return s.reduce((m, v) => m * 256 + Math.round(v / l.length), 0);
};

/** 行き過ぎのないなめらかな曲線（点を必ず通り、山と谷を増やさない） */
export function smoothCurve(src) {
  const p = src.filter((q, i) => i === 0 || q[0] - src[i - 1][0] > 1e-4);
  const n = p.length;
  const d = Array.from({ length: n - 1 }, (_, i) => (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  const m = p.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (t) => {
    if (t <= p[0][0]) return p[0][1];
    if (t >= p[n - 1][0]) return p[n - 1][1];
    let i = 0;
    while (t > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0];
    const u = (t - p[i][0]) / h;
    return (2 * u ** 3 - 3 * u * u + 1) * p[i][1] + (u ** 3 - 2 * u * u + u) * h * m[i] + (3 * u * u - 2 * u ** 3) * p[i + 1][1] + (u ** 3 - u * u) * h * m[i + 1];
  };
}

const cache = new WeakMap();
function fromAnatomy(a0) {
  if (cache.has(a0)) return cache.get(a0);
  const a = unpack(a0);
  const P = projector(a.photo);
  const R = a.stations[0].length - 1;
  const st = a.stations.map((s, i) => ({ x: P(s[0])[0], t: P(s[0])[1], b: P(s[R])[1], w: a.depth[i] })).filter((s, i, l) => i === 0 || l[i - 1].x - s.x > 1e-4);
  const [x0, x1, sy] = [P(a.snout)[0], st.at(-1).x, P(a.snout)[1]];
  const L = x0 - x1;
  const T = (x) => (x0 - x) / L;
  const first = T(st[0].x) > 0.004 ? [[0, sy + (st[0].t - sy) * 0.3, sy + (st[0].b - sy) * 0.3, st[0].w * 0.4]] : [];
  const rows = [...first, ...st.map((s) => [T(s.x), s.t, s.b, s.w])];
  const [top, bot, wid] = [1, 2, 3].map((k) => smoothCurve(rows.map((r) => [r[0], r[k]])));
  const fineBody = a.stations.length >= 20 && R >= 7;
  const near = (t) => { let [b, d] = [0, 9]; st.forEach((s, i) => { const q = Math.abs(T(s.x) - t); if (q < d) [b, d] = [i, q]; }); return b; };
  const sample = (t, v, k = 0) => {
    if (!a.cells) return 0x999999;
    const c = [a.cells[near(t)][Math.min(R - 1, Math.floor(clamp(v, 0, 0.999) * R))]].flat();
    return c[k % c.length];
  };
  const zAt = (p) => { const t = clamp(T(p[0])); const h = Math.max(1e-6, top(t) - bot(t)); return wid(t) * Math.sin(Math.PI * clamp((top(t) - p[1]) / h)) ** 0.6; };
  const pelvic = a.topView ? new Set() : pelvicSet(a.fins, P);
  const fins = a.fins.map((f) => {
    const [B, U] = [f.base.map((p) => P(p)), f.outer.map((p) => P(p))];
    const mean = (l, i) => l.reduce((s, p) => s + p[i], 0) / l.length;
    const span = (l, i) => Math.max(...l.map((p) => p[i])) - Math.min(...l.map((p) => p[i]));
    const [mx, my] = [mean(B, 0), mean(B, 1)];
    const t = clamp(T(mx));
    const k = f.lift ? (pelvic.has(f) ? 'V' : 'P') : f.tail || (mx < -0.32 && span(B, 1) >= span(B, 0) * 0.6) || T(mx) > 0.985 ? 'C' : my >= (top(t) + bot(t)) / 2 ? 'D' : 'A';
    return {
      k, pair: !!f.lift, cols: f.cols ?? [f.hex ?? 0x9a9a9a],
      base: B.map((p) => [p[0], p[1], f.lift ? zAt(p) * 0.88 : 0]),
      outer: U.map((p) => [p[0], p[1], f.lift ? zAt(p) + 0.006 + f.lift : 0]),
    };
  });
  // 根元から先へ何段かに分けて重ねたひれ：段ごとの高さ（0 付け根 → 1 先）を、同じひれの広がりから決める
  for (const k of ['D', 'A', 'C']) {
    const l = fins.filter((f) => f.k === k);
    const off = (p) => (k === 'C' ? x1 - p[0] : k === 'D' ? p[1] - top(clamp(T(p[0]))) : bot(clamp(T(p[0]))) - p[1]);
    if (l.length < 2 || !l.some((f) => f.base.reduce((s, p) => s + off(p), 0) / f.base.length > 0.014)) continue;
    const key = (p) => (k === 'C' ? p[1] : p[0]);
    const tips = l.flatMap((f) => f.outer);
    const reach = (p) => Math.max(0.01, ...tips.filter((q) => Math.abs(key(q) - key(p)) < 0.03).map(off));
    for (const f of l) f.tier = [Math.max(0, Math.min(...f.base.map((p) => off(p) / reach(p)))), Math.min(1, Math.max(...f.outer.map((p) => off(p) / reach(p))))];
  }
  const plates = (a.plates ?? []).map((p) => {
    const [A, B] = [p.a, p.b].map((l) => l.map(([x, y, z]) => P([x, y], z)));
    const pts = [...A, ...B];
    const t = T(pts.reduce((s, q) => s + q[0], 0) / pts.length);
    // 吻の近くの小さな面は、口・歯・唇（J）。ひれと一緒に塗らない
    const jaw = t < 0.14 && Math.max(...pts.map((q) => T(q[0]))) < 0.21 && [0, 1, 2].every((i) => Math.max(...pts.map((q) => q[i])) - Math.min(...pts.map((q) => q[i])) < (i === 2 ? 0.3 : 0.12));
    return { a: A, b: B, hex: p.hex, t, k: jaw ? 'J' : t > 0.9 ? 'C' : t > 0.5 && !p.flap ? 'V' : 'P', flap: p.flap };
  });
  const rays = (a.rays ?? []).map((r) => {
    const [p0, p1, p2] = r.pts.map((p) => P(p));
    const z = r.lift ? zAt(p0) * 0.85 : 0;
    return { a: [p0[0], p0[1], z], m: [p1[0], p1[1], r.lift ? z + r.lift : 0], b: [p2[0], p2[1], r.lift ? z + r.lift + 0.02 : 0], w: Math.max(0.0025, r.w / a.photo.length / 2), pair: !!r.lift, cols: r.colors };
  });
  const tv = (q) => { const [x, y] = P(q); const t = clamp(T(x)); return [t, clamp((top(t) - y) / Math.max(1e-6, top(t) - bot(t)), 0.05, 0.95)]; };
  const e = tv(a.eye.at);
  const out = {
    x0, L, top, bot, wid, sample, fins, plates, rays, topView: !!a.topView, under: a.ventral, mode: a.mode ?? 0, fine: fineBody,
    cols: fineBody ? [...(first.length ? [0] : []), ...st.map((s) => T(s.x))] : null, rows: fineBody ? R : null,
    eye: [clamp(e[0], 0.02, 0.6), clamp(e[1], 0.1, 0.85), a.eye.ring, a.eye.iris], mouth: a.mouth && a.mouth.map(tv),
  };
  cache.set(a0, out);
  return out;
}

/** S.F の1枚。[種類, …] を点列にする */
function finOf(q, O) {
  const [k] = q;
  const X = (t) => O.x0 - t * O.L;
  const wave = (i) => 1 - (i % 2) * 0.045; // すじの間の膜は、すじより少し短い
  if (k === 'C') {
    const [, len, span, type = 'r'] = q;
    const n = 16;
    const [t, b] = [O.top(1), O.bot(1)];
    const shape = { r: (s) => Math.sqrt(1 - s * s * 0.7), f: (s) => 0.5 + 0.5 * Math.abs(s) ** 1.2, l: (s) => 0.28 + 0.72 * Math.abs(s) ** 1.6, t: () => 0.94, p: (s) => 1 - Math.abs(s) * 0.75, h: (s) => (s > 0 ? 0.32 + 0.68 * s ** 1.1 : 0.32 + 0.2 * -s), q: (s) => 0.35 + Math.max(0, s) * 0.65 }[type];
    const s = Array.from({ length: n + 1 }, (_, i) => 1 - (2 * i) / n);
    const low = type === 'h' ? 0.6 : 1;
    return { k, base: s.map((v) => [X(1) + 0.006, (t + b) / 2 + ((t - b) / 2) * v, 0]), outer: s.map((v, i) => [X(1) - len * shape(v) * wave(i), (t + b) / 2 + (span / 2) * v * (v < 0 ? low : 1), 0]) };
  }
  if (k === 'P' || k === 'V') {
    const [, t, v, len, wd, down = 0.5, out = 0.4] = q;
    const y = lerp(O.top(t), O.bot(t), v);
    const z = O.wid(t) * Math.sin(Math.PI * Math.min(0.98, v)) ** 0.6 * 0.88;
    const d = [-Math.cos(down) * len, -Math.sin(down) * len, len * out];
    const p = (u, s) => [X(t) + d[0] * u + Math.sin(down) * s * wd * 0.5, y + d[1] * u + Math.cos(down) * s * wd * 0.5, z + d[2] * u];
    const n = 8;
    const ss = Array.from({ length: n + 1 }, (_, i) => 1 - (2 * i) / n);
    return { k, pair: true, base: ss.map((s) => p(0, s * 0.42)), outer: ss.map((s, i) => p((0.62 + 0.38 * Math.cos((s - 0.35) * 1.15)) * wave(i), s * 1.05)) };
  }
  const [, t0, t1, ht, back = 0.3, type = 'r'] = q;
  const line = k === 'D' ? O.top : O.bot;
  const sg = k === 'D' ? 1 : -1;
  const n = Math.round(clamp(((t1 - t0) * O.L) / 0.02, 6, 26));
  const shape = { r: (u) => Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.12)) ** 0.5, t: (u) => (u < 0.25 ? 0.25 + u * 3 : 1.2 - u * 0.95), j: (u) => (u < 0.14 ? 0.35 + u * 4.6 : Math.max(0.3, 1 - (u - 0.14) * 2.4)), s: () => 0.95, b: (u) => 0.35 + u * 0.65, z: (u, i) => (i % 2 ? 1 : 0.6) }[type];
  const us = Array.from({ length: n + 1 }, (_, i) => i / n);
  return {
    k, base: us.map((u) => [X(lerp(t0, t1, u)), line(lerp(t0, t1, u)) - sg * 0.004, 0]),
    outer: us.map((u, i) => [X(lerp(t0, t1, u)) - ht * back * (0.4 + u), line(lerp(t0, t1, u)) + sg * ht * shape(u, i) * wave(i), 0]),
  };
}

export function outlineOf(anatomy, S) {
  const A = anatomy ? fromAnatomy(anatomy) : null;
  if (!S.o && !S.F && !S.nose) return A;
  const O = { ...(A ?? { rays: [], fins: [], plates: [], sample: () => 0x999999, mode: 0 }) };
  if (S.o) {
    const { o } = S;
    Object.assign(O, { x0: 0.5, L: o.L ?? 0.82, top: smoothCurve(o.top), bot: smoothCurve(o.bot.map(([t, y]) => [t, -Math.abs(y)])), wid: smoothCurve(o.wid), fins: [], plates: [], rays: [], topView: false, mode: o.mode ?? 0, fine: false, cols: null, rows: null, mouth: o.mouth ?? null });
    if (o.eye) O.eye = o.eye;
  }
  // 額のこぶが無い幼魚：吻端から S.nose[0] までの背の線を、なめらかな弧にする
  if (S.nose) {
    const [t0, p = 0.8] = S.nose;
    const { top, bot } = O;
    const y0 = lerp(bot(0), top(0), 0.6);
    const y1 = top(t0);
    O.top = (t) => (t >= t0 ? top(t) : Math.min(top(t), lerp(y0, y1, Math.sin((Math.PI / 2) * clamp(t / t0)) ** p)));
  }
  if (S.F) {
    const names = new Set(S.F.map((q) => q[0]));
    O.fins = [...O.fins.filter((f) => !names.has(f.k)), ...S.F.map((q) => ({ cols: [0x9a9a9a], ...finOf(q, O) }))];
    O.plates = O.plates.filter((p) => !names.has(p.k));
  }
  return O;
}
