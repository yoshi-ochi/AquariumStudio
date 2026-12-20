/** 面の操作（位置は Float32Array、面は頂点番号の配列）。画面や種には依存しない */

/** 同じ位置の頂点をまとめる。pos：3頂点ずつの位置、col(面番号) → [r, g, b] */
export function weld(pos, col) {
  const [map, P, I, C] = [new Map(), [], [], []];
  for (let t = 0; t < pos.length / 9; t++) {
    const v = [0, 1, 2].map((k) => {
      const p = [0, 1, 2].map((a) => pos[t * 9 + k * 3 + a]);
      const key = p.map((x) => Math.round(x * 1e5)).join();
      if (!map.has(key)) {
        map.set(key, P.length / 3);
        P.push(...p);
      }
      return map.get(key);
    });
    if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
    I.push(...v);
    C.push(...col(t));
  }
  return { P: Float32Array.from(P), I, C };
}

/** 頂点ごとの隣の頂点 */
export function neighbours(I, n) {
  const s = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) {
    s[I[t + k]].add(I[t + ((k + 1) % 3)]);
    s[I[t + k]].add(I[t + ((k + 2) % 3)]);
  }
  return s.map((x) => [...x]);
}

/** 頂点の法線（面積で重みづけ） */
export function normals(Q, I) {
  const N = new Float32Array(Q.length);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3];
    const [ux, uy, uz] = [Q[b] - Q[a], Q[b + 1] - Q[a + 1], Q[b + 2] - Q[a + 2]];
    const [vx, vy, vz] = [Q[c] - Q[a], Q[c + 1] - Q[a + 1], Q[c + 2] - Q[a + 2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    for (let k = 0; k < 3; k++) N[i + k] /= l;
  }
  return N;
}

/** 点 p に最も近い三角形 abc の上の点の重み [a, b, c]（Ericson の方法） */
function baryOf(p, a, b, c) {
  const sub = (x, y) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]];
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const [ab, ac, ap] = [sub(b, a), sub(c, a), sub(p, a)];
  const [d1, d2] = [dot(ab, ap), dot(ac, ap)];
  if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
  const bp = sub(p, b);
  const [d3, d4] = [dot(ab, bp), dot(ac, bp)];
  if (d3 >= 0 && d4 <= d3) return [0, 1, 0];
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return [1 - d1 / (d1 - d3), d1 / (d1 - d3), 0];
  const cp = sub(p, c);
  const [d5, d6] = [dot(ab, cp), dot(ac, cp)];
  if (d6 >= 0 && d5 <= d6) return [0, 0, 1];
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return [1 - d2 / (d2 - d6), 0, d2 / (d2 - d6)];
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + d5 - d6);
    return [0, 1 - w, w];
  }
  const s = 1 / (va + vb + vc);
  return [1 - vb * s - vc * s, vb * s, vc * s];
}

const at = (Q, v) => [Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]];

/** 体の面を、近い点をくり返し探せる形にする */
export function surface(Q, I) {
  const n = I.length / 3;
  const ball = new Float32Array(n * 4); // 面の中心と半径（遠い面を先に落とす）
  for (let t = 0; t < n; t++) {
    const T = [0, 1, 2].map((k) => at(Q, I[t * 3 + k]));
    const m = [0, 1, 2].map((a) => (T[0][a] + T[1][a] + T[2][a]) / 3);
    ball.set([...m, Math.max(...T.map((p) => Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2])))], t * 4);
  }
  /** p に最も近い面の上の点 { t 面, w 重み, p 点, n 法線 } */
  return (p) => {
    let [best, hit] = [Infinity, null];
    for (let t = 0; t < n; t++) {
      const o = t * 4;
      if (Math.hypot(p[0] - ball[o], p[1] - ball[o + 1], p[2] - ball[o + 2]) - ball[o + 3] > best) continue;
      const [a, b, c] = [at(Q, I[t * 3]), at(Q, I[t * 3 + 1]), at(Q, I[t * 3 + 2])];
      const w = baryOf(p, a, b, c);
      const q = [0, 1, 2].map((k) => a[k] * w[0] + b[k] * w[1] + c[k] * w[2]);
      const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      if (d < best) [best, hit] = [d, { t, w, p: q, d }];
    }
    return hit;
  };
}

/** 面の上の点の、なめらかな法線 */
export function normalAt(N, I, h) {
  const n = [0, 1, 2].map((a) => [0, 1, 2].reduce((s, k) => s + N[I[h.t * 3 + k] * 3 + a] * h.w[k], 0));
  const l = Math.hypot(...n) || 1;
  return n.map((v) => v / l);
}

/** test(中点, 長さ) を満たす辺を2つに割る。arrays は頂点ごとの値（位置など）。{ arrays, I, C, n 増えた面の数 } */
export function subdivide(arrays, I, C, Q, test) {
  const out = arrays.map((a) => [...a]);
  const mids = new Map();
  let count = Q.length / 3;
  const mid = (a, b) => {
    const key = a < b ? `${a}_${b}` : `${b}_${a}`;
    if (mids.has(key)) return mids.get(key);
    const [p, q] = [at(Q, a), at(Q, b)];
    const ok = test([0, 1, 2].map((k) => (p[k] + q[k]) / 2), Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
    if (ok) arrays.forEach((arr, j) => { for (let k = 0; k < 3; k++) out[j].push((arr[a * 3 + k] + arr[b * 3 + k]) / 2); });
    mids.set(key, ok ? count++ : -1);
    return mids.get(key);
  };
  const [J, D] = [[], []];
  for (let t = 0; t < I.length; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]];
    const m = [mid(v[0], v[1]), mid(v[1], v[2]), mid(v[2], v[0])];
    const c = C.slice(t, t + 3);
    const put = (...x) => { J.push(...x); D.push(...c); };
    const k = m.filter((x) => x >= 0).length;
    if (k === 0) put(...v);
    else if (k === 3) put(v[0], m[0], m[2]), put(m[0], v[1], m[1]), put(m[2], m[1], v[2]), put(m[0], m[1], m[2]);
    else {
      let r = 0; // 割る辺が先頭に来るように回す（2本のときは、割らない辺が最後）
      while (k === 1 ? m[r] < 0 : m[(r + 2) % 3] >= 0) r++;
      const [a, b, d] = [v[r], v[(r + 1) % 3], v[(r + 2) % 3]];
      const [p, q] = [m[r], m[(r + 1) % 3]];
      if (k === 1) put(a, p, d), put(p, b, d);
      else put(p, b, q), put(a, p, q), put(a, q, d);
    }
  }
  return { arrays: out.map((a) => Float32Array.from(a)), I: J, C: D, n: (J.length - I.length) / 3 };
}

/** 面を pick（面番号の Set）の内と外に分ける。edge は境の頂点、loops は外側に残った穴のふち */
export function split(I, pick) {
  const [inn, out, dir] = [[], [], new Set()];
  for (let t = 0; t < I.length / 3; t++) {
    (pick.has(t) ? inn : out).push(t);
    if (!pick.has(t)) for (let k = 0; k < 3; k++) dir.add(`${I[t * 3 + k]}_${I[t * 3 + ((k + 1) % 3)]}`);
  }
  const next = new Map();
  for (const t of inn) for (let k = 0; k < 3; k++) {
    const [a, b] = [I[t * 3 + k], I[t * 3 + ((k + 1) % 3)]];
    if (!dir.has(`${b}_${a}`)) continue;
    if (!next.has(a)) next.set(a, []);
    next.get(a).push(b);
  }
  const edge = new Set([...next].flatMap(([a, b]) => [a, ...b]));
  const loops = [];
  for (const a of next.keys()) while (next.get(a)?.length) {
    const loop = [a];
    let v = next.get(a).pop();
    while (v !== a && next.get(v)?.length) {
      loop.push(v);
      v = next.get(v).pop();
    }
    if (loop.length > 2) loops.push(loop);
  }
  return { inn, out, edge, loops };
}

/** 画面の点が、囲んだ線の中か */
export function inPoly([x, y], poly) {
  let on = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [[a, b], [c, d]] = [poly[i], poly[j]];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on;
  }
  return on;
}
