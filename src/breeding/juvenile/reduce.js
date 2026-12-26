/**
 * 三角形の並びを、形と色の境目を保ったまま減らす（辺の縮約）／なめらかに増やす（Loop 細分割）。
 * 面は { p: [点×3], hex, … }、点は { x: [x, y, z], … }（位置以外の値は残した側の点のものを使う）。
 */
const key = (p) => `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)},${Math.round(p[2] * 2e4)}`;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const colorGap = (a, b) => Math.hypot(((a >> 16) & 255) - ((b >> 16) & 255), ((a >> 8) & 255) - ((b >> 8) & 255), (a & 255) - (b & 255)) / 255;

/** 同じ場所の点をまとめる */
export function weld(faces) {
  const map = new Map();
  const verts = [];
  const idx = faces.map((f) => f.p.map((v) => {
    const k = key(v.x);
    if (!map.has(k)) { map.set(k, verts.length); verts.push(v); }
    return map.get(k);
  }));
  return { verts, idx };
}

const addPlane = (Q, n, d, w) => {
  const [a, b, c] = n;
  const v = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d];
  for (let i = 0; i < 10; i++) Q[i] += v[i] * w;
};
const errAt = (Q, R, [x, y, z]) => {
  const q = (i) => Q[i] + R[i];
  return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9);
};

/** faces を target 枚まで減らす。weight(点) は大事な所（目・顔）ほど大きい値 */
export function reduce(faces, target, weight = () => 1) {
  if (faces.length <= target) return faces;
  const { verts, idx } = weld(faces);
  const Q = verts.map(() => new Float64Array(10));
  const live = faces.map((_, i) => new Set(idx[i]).size === 3);
  const at = verts.map(() => new Set());
  const edges = new Map();
  idx.forEach((t, i) => {
    if (!live[i]) return;
    const [a, b, c] = t.map((v) => verts[v].x);
    const n = cross(sub(b, a), sub(c, a));
    const l = Math.hypot(...n);
    if (l < 1e-12) { live[i] = false; return; }
    const u = n.map((v) => v / l);
    for (const v of t) { addPlane(Q[v], u, -dot(u, a), l); at[v].add(i); }
    for (let k = 0; k < 3; k++) { const [p, q] = [t[k], t[(k + 1) % 3]].sort((x, y) => x - y); const e = `${p}_${q}`; if (!edges.has(e)) edges.set(e, []); edges.get(e).push([i, u]); }
  });
  const rim = new Set();
  for (const [e, l] of edges) {
    const open = l.length === 1;
    if (!open && !(l.length === 2 && colorGap(faces[l[0][0]].hex, faces[l[1][0]].hex) > 0.16)) continue;
    const [p, q] = e.split('_').map(Number);
    const d = sub(verts[q].x, verts[p].x);
    for (const [, u] of l) { const n = cross(d, u); const m = Math.hypot(...n) || 1; const w = n.map((v) => v / m); const k = dot(d, d) * (open ? 6 : 3); addPlane(Q[p], w, -dot(w, verts[p].x), k); addPlane(Q[q], w, -dot(w, verts[p].x), k); }
    if (open) { rim.add(p); rim.add(q); }
  }
  let count = live.filter(Boolean).length;
  const W = verts.map((v) => weight(v.x));
  for (let pass = 0; pass < 60 && count > target; pass++) {
    const cand = [];
    const seen = new Set();
    idx.forEach((t, i) => {
      if (!live[i]) return;
      for (let k = 0; k < 3; k++) {
        const [a, b] = [t[k], t[(k + 1) % 3]];
        const e = a < b ? a * 1e6 + b : b * 1e6 + a;
        if (seen.has(e)) continue;
        seen.add(e);
        const d = sub(verts[a].x, verts[b].x);
        const len = dot(d, d);
        for (const [u, v] of [[a, b], [b, a]]) if (!rim.has(u) || rim.has(v)) cand.push([(Math.max(0, errAt(Q[u], Q[v], verts[v].x)) + len * len * 0.02) * W[u], u, v]);
      }
    });
    cand.sort((x, y) => x[0] - y[0]);
    const lock = new Uint8Array(verts.length);
    let done = 0;
    const most = Math.max(4, Math.ceil(cand.length * 0.05));
    for (const [, u, v] of cand) {
      if (count <= target || done >= most) break;
      if (lock[u] || lock[v]) continue;
      let ok = true;
      const gone = [];
      for (const i of at[u]) {
        const t = idx[i];
        if (t.includes(v)) { gone.push(i); continue; }
        const [a, b, c] = t.map((w) => verts[w].x);
        const [d, e, f] = t.map((w) => verts[w === u ? v : w].x);
        const [n, m] = [cross(sub(b, a), sub(c, a)), cross(sub(e, d), sub(f, d))];
        if (dot(n, m) < 0.35 * Math.hypot(...n) * Math.hypot(...m) || Math.hypot(...m) < 1e-10) { ok = false; break; }
      }
      if (!ok || !gone.length || gone.length > 2) continue;
      for (const i of gone) { live[i] = false; count--; for (const w of idx[i]) at[w].delete(i); }
      for (const i of [...at[u]]) { idx[i] = idx[i].map((w) => (w === u ? v : w)); at[v].add(i); for (const w of idx[i]) lock[w] = 1; }
      at[u].clear();
      for (let i = 0; i < 10; i++) Q[v][i] += Q[u][i];
      W[v] = Math.max(W[v], W[u]);
      lock[u] = lock[v] = 1;
      done++;
    }
    if (!done) break;
  }
  return faces.flatMap((f, i) => (live[i] ? [{ ...f, p: idx[i].map((v) => verts[v]) }] : []));
}

/** 1回で面を4倍にし、角を丸める（粗い成体モデルから作るとき） */
export function subdivide(faces) {
  const { verts, idx } = weld(faces);
  const E = new Map();
  const near = verts.map(() => new Set());
  const edge = verts.map(() => []);
  const id = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
  idx.forEach((t) => { for (let k = 0; k < 3; k++) { const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]]; const e = id(a, b); if (!E.has(e)) E.set(e, { a, b, far: [] }); E.get(e).far.push(c); near[a].add(b); near[b].add(a); } });
  for (const { a, b, far } of E.values()) if (far.length !== 2) { edge[a].push(b); edge[b].push(a); }
  const sum = (l, w) => [0, 1, 2].map((q) => l.reduce((s, v, i) => s + verts[v].x[q] * w[i], 0));
  const moved = verts.map((v, i) => {
    if (edge[i].length === 2) return { ...v, x: sum([i, ...edge[i]], [0.75, 0.125, 0.125]) };
    if (edge[i].length) return v;
    const l = [...near[i]];
    const n = l.length;
    if (n < 3) return v;
    const b = (0.625 - (0.375 + 0.25 * Math.cos((2 * Math.PI) / n)) ** 2) / n;
    return { ...v, x: sum([i, ...l], [1 - n * b, ...l.map(() => b)]) };
  });
  const mid = new Map();
  for (const [e, { a, b, far }] of E) mid.set(e, { ...verts[a], ...(verts[a].t != null && { t: (verts[a].t + verts[b].t) / 2 }), x: far.length === 2 ? sum([a, b, ...far], [0.375, 0.375, 0.125, 0.125]) : sum([a, b], [0.5, 0.5]) });
  return faces.flatMap((f, i) => {
    const [a, b, c] = idx[i];
    const [A, B, C] = [a, b, c].map((v) => moved[v]);
    const [ab, bc, ca] = [mid.get(id(a, b)), mid.get(id(b, c)), mid.get(id(c, a))];
    return [[A, ab, ca], [ab, B, bc], [ca, bc, C], [ab, bc, ca]].map((p) => ({ ...f, p }));
  });
}
