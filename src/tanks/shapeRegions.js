import { inPoly } from './polyInside.js';

/**
 * 重ねた四角と円を、輪郭どうしの交わりで領域に分ける。水槽建造の「図形を重ねる」（shapeCombo.js）で使う。
 * 図形：{ id, kind: 'rect' | 'circle', x, z, w, d }（中心と大きさ、cm。円は w = d = 直径）
 *   regionsOf(図形の一覧)     → 領域の一覧 { outer, holes, ids（その領域を含む図形）, at（内側の1点）, area（cm²） }
 *   outlineOf(領域, 選んだか) → 選んだ領域をつないだ輪郭 { loop } か、水槽にできない理由 { error }
 */
const SEG = 64; // 円を分ける数。4の倍数（上下左右の端が、四角の辺とぴったり接する）
const EPS = 0.05; // これより近い点は同じ点とみなす（cm）
const SLIVER = 4; // これより小さい領域（cm²）は選ばせず、隣に合わせる

export function ringOf(s) {
  if (s.kind === 'rect') {
    const [a, b] = [s.w / 2, s.d / 2];
    return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, z]) => [s.x + x, s.z + z]);
  }
  return Array.from({ length: SEG }, (_, i) => {
    const q = (i / SEG) * Math.PI * 2;
    return [s.x + (Math.cos(q) * s.w) / 2, s.z + (Math.sin(q) * s.w) / 2];
  });
}

const signedArea = (pts) => pts.reduce((a, [x, z], i) => a + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * z, 0) / 2;
export const inRegion = (r, x, z) => inPoly(r.outer, x, z) && !r.holes.some((h) => inPoly(h, x, z));

/** 近い点をまとめて番号を付ける */
function vertexSet() {
  const pts = [];
  const cells = new Map();
  const cell = (v) => Math.floor(v / 1);
  return {
    pts,
    id(x, z) {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        for (const k of cells.get(`${cell(x) + i},${cell(z) + j}`) ?? []) if (Math.hypot(pts[k][0] - x, pts[k][1] - z) < EPS) return k;
      }
      const key = `${cell(x)},${cell(z)}`;
      pts.push([x, z]);
      cells.set(key, [...(cells.get(key) ?? []), pts.length - 1]);
      return pts.length - 1;
    },
  };
}

/** 輪郭の辺を、ほかの図形との交点で切り分ける。戻り値：点と、向きの無い辺 [a, b, 円の図形か null] */
function splitEdges(shapes) {
  const V = vertexSet();
  const segs = [];
  for (const s of shapes) {
    const ring = ringOf(s);
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      segs.push({ s, a, b, cut: [[0, V.id(...a)], [1, V.id(...b)]], box: [Math.min(a[0], b[0]) - EPS, Math.min(a[1], b[1]) - EPS, Math.max(a[0], b[0]) + EPS, Math.max(a[1], b[1]) + EPS] });
    });
  }
  // 点 p が辺 g の途中に載っていれば、そこで切る
  const touch = (g, p) => {
    const [dx, dz] = [g.b[0] - g.a[0], g.b[1] - g.a[1]];
    const t = ((p[0] - g.a[0]) * dx + (p[1] - g.a[1]) * dz) / (dx * dx + dz * dz);
    if (t > 0 && t < 1 && Math.hypot(g.a[0] + dx * t - p[0], g.a[1] + dz * t - p[1]) < EPS) g.cut.push([t, V.id(...p)]);
  };
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const [g, h] = [segs[i], segs[j]];
    if (g.s === h.s || g.box[0] > h.box[2] || h.box[0] > g.box[2] || g.box[1] > h.box[3] || h.box[1] > g.box[3]) continue;
    for (const p of [h.a, h.b]) touch(g, p);
    for (const p of [g.a, g.b]) touch(h, p);
    const [ax, az, bx, bz] = [g.b[0] - g.a[0], g.b[1] - g.a[1], h.b[0] - h.a[0], h.b[1] - h.a[1]];
    const den = ax * bz - az * bx;
    if (Math.abs(den) < 1e-9) continue;
    const [wx, wz] = [h.a[0] - g.a[0], h.a[1] - g.a[1]];
    const t = (wx * bz - wz * bx) / den;
    const u = (wx * az - wz * ax) / den;
    if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
    const v = V.id(g.a[0] + ax * t, g.a[1] + az * t);
    g.cut.push([t, v]);
    h.cut.push([u, v]);
  }
  const edges = new Map();
  for (const g of segs) {
    g.cut.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < g.cut.length; i++) {
      const [a, b] = [g.cut[i - 1][1], g.cut[i][1]];
      if (a === b) continue;
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      if (!edges.get(key)?.[2]) edges.set(key, [a, b, g.s.kind === 'circle' ? g.s : null]);
    }
  }
  return { pts: V.pts, edges: [...edges.values()] };
}

/** from → to の次にたどる辺：来た辺から時計回りに最初のもの（左側の領域に沿って進む） */
function nextOf(out, half, ok = () => true) {
  const list = out[half.to];
  const i = list.indexOf(half.twin);
  for (let k = 1; k <= list.length; k++) {
    const e = list[(i - k + list.length) % list.length];
    if (ok(e)) return e;
  }
  return null;
}

/** 輪の一覧：next をたどって1周ずつ集める */
function loopsOf(halves, next) {
  const seen = new Set();
  const loops = [];
  for (const h of halves) {
    if (seen.has(h)) continue;
    const loop = [];
    for (let e = h; e && !seen.has(e); e = next(e)) {
      seen.add(e);
      loop.push(e);
    }
    loops.push(loop);
  }
  return loops;
}

export function regionsOf(shapes) {
  const { pts, edges } = splitEdges(shapes);
  const out = pts.map(() => []);
  const halves = [];
  for (const [a, b, arc] of edges) {
    const angle = Math.atan2(pts[b][1] - pts[a][1], pts[b][0] - pts[a][0]);
    const h = { from: a, to: b, arc, angle, p: pts[a] };
    h.twin = { from: b, to: a, arc, angle: angle > 0 ? angle - Math.PI : angle + Math.PI, p: pts[b], twin: h };
    out[a].push(h);
    out[b].push(h.twin);
    halves.push(h, h.twin);
  }
  for (const list of out) list.sort((a, b) => a.angle - b.angle);
  const faces = [];
  const rims = []; // つながった図形のかたまりの外周（ほかの領域の中にあれば、その領域の穴）
  for (const loop of loopsOf(halves, (e) => nextOf(out, e))) {
    const ring = loop.map((e) => e.p);
    const area = signedArea(ring);
    if (area > 0) faces.push({ outer: ring, holes: [], loop, area });
    else rims.push({ ring, loop, area });
  }
  for (const f of faces) for (const e of f.loop) e.face = f;
  // 同じかたまりの領域は、その外周の点を中に含まない（輪郭の上にある）ので、触れている領域は除いて調べる
  const inside = [];
  for (const r of rims) {
    const own = new Set(r.loop.map((e) => e.from));
    const home = faces.filter((f) => f.area > -r.area && !f.loop.some((e) => own.has(e.from)) && inPoly(f.outer, ...r.ring[0])).sort((a, b) => a.area - b.area)[0];
    if (home) inside.push([home, r]);
  }
  for (const [home, r] of inside) {
    home.holes.push(r.ring);
    home.area += r.area;
    for (const e of r.loop) e.face = home;
  }
  const rings = shapes.map((s) => [s.id, ringOf(s)]);
  for (const f of faces) {
    f.at = innerPoint(f);
    f.ids = rings.filter(([, ring]) => inPoly(ring, ...f.at)).map(([id]) => id);
    f.sliver = f.area < SLIVER;
  }
  return Object.assign(faces, { halves, out });
}

/** 領域の内側の1点（長い辺の中ほどから、入るだけ奥へ） */
function innerPoint(f) {
  const edges = f.loop.map((e) => ({ e, l: Math.hypot(e.twin.p[0] - e.p[0], e.twin.p[1] - e.p[1]) })).sort((a, b) => b.l - a.l).slice(0, 8);
  for (const k of [37, 18.3, 8.7, 3.9, 1.7, 0.7, 0.2, 0.06, 0.02]) for (const { e, l } of edges) {
    const [ax, az, bx, bz] = [...e.p, ...e.twin.p];
    const at = (q) => [(ax + bx) / 2 - ((bz - az) / l) * q, (az + bz) / 2 + ((bx - ax) / l) * q];
    if (inRegion(f, ...at(k)) && inRegion(f, ...at(k * 1.2))) return at(k); // 向かいの辺の上にちょうど載る点は使わない
  }
  return f.outer[0];
}

/** 選んだ領域をつないだ輪郭。1つながりで穴の無い形だけ。loop は [{ p, arc }]（arc は、p から次の点までが円の弧ならその図形） */
export function outlineOf(regions, isOn) {
  const on = new Set(regions.filter((r) => !r.sliver && isOn(r)));
  if (!on.size) return { error: 'none' };
  for (const r of regions) if (r.sliver && r.loop.some((e) => on.has(e.twin.face))) on.add(r);
  const edge = (e) => on.has(e.face) && !on.has(e.twin.face);
  const loops = loopsOf(regions.halves.filter(edge), (e) => nextOf(regions.out, e, edge));
  const outer = loops.filter((l) => signedArea(l.map((e) => e.p)) > 0);
  if (outer.length !== 1) return { error: 'split' };
  if (loops.length > 1) return { error: 'hole' };
  return { loop: outer[0].map(({ p, arc }) => ({ p, arc })) };
}

/** 輪郭を max 個以下の角にする：まっすぐな辺は角だけ残し、弧は残りの数を分け合って等間隔に分け直す。収まらなければ null */
export function fitCorners(loop, max) {
  const n = loop.length;
  const start = loop.findIndex((e, i) => e.arc !== loop[(i + n - 1) % n].arc);
  const runs = []; // 同じ円の弧、または1本の辺
  for (let i = 0; i < n; i++) {
    const e = loop[((start < 0 ? 0 : start) + i) % n];
    const last = runs.at(-1);
    if (e.arc && last?.arc === e.arc) last.pts.push(e.p);
    else runs.push({ arc: e.arc, pts: [e.p] });
  }
  runs.forEach((r, i) => (r.end = runs[(i + 1) % runs.length].pts[0]));
  // まっすぐに続く辺をつなぐ
  const straight = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 0.05 * Math.hypot(c[0] - a[0], c[1] - a[1]);
  for (let i = 0; runs.length > 3 && i < runs.length; ) {
    const [r, q] = [runs[i], runs[(i + 1) % runs.length]];
    if (r.arc || q.arc || !straight(r.pts[0], r.end, q.end)) i++;
    else {
      r.end = q.end;
      runs.splice((i + 1) % runs.length, 1);
      if (i >= runs.length) break;
    }
  }
  const arcs = runs.filter((r) => r.arc);
  for (const r of arcs) {
    const { x, z, w } = r.arc;
    r.a = Math.atan2(r.pts[0][1] - z, r.pts[0][0] - x);
    const pts = [...r.pts, r.end];
    r.turn = pts.slice(1).reduce((s, p, i) => {
      const d = Math.atan2(p[1] - z, p[0] - x) - Math.atan2(pts[i][1] - z, pts[i][0] - x);
      return s + (d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d);
    }, 0);
    const size = Math.abs(r.turn);
    r.need = Math.sqrt(w / 2) * size; // 弧のふくらみの誤差がそろう配分
    r.n = Math.max(1, Math.ceil(size / (Math.PI / 3)));
    r.top = Math.max(r.n, Math.ceil((size * w) / 2 / 5)); // 5cm より細かくは分けない
  }
  let left = max - (runs.length - arcs.length) - arcs.reduce((s, r) => s + r.n, 0);
  if (left < 0) return null;
  for (; left > 0; left--) {
    const r = arcs.filter((q) => q.n < q.top).sort((a, b) => b.need / b.n - a.need / a.n)[0];
    if (!r) break;
    r.n++;
  }
  return runs.flatMap((r) => (r.arc ? Array.from({ length: r.n }, (_, i) => (i ? [r.arc.x + (Math.cos(r.a + (r.turn * i) / r.n) * r.arc.w) / 2, r.arc.z + (Math.sin(r.a + (r.turn * i) / r.n) * r.arc.w) / 2] : r.pts[0])) : [r.pts[0]]));
}
