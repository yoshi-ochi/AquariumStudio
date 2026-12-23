/**
 * 四足の哺乳類を作る道具 2：立体（field.mjs）の左半分に皮を張り、場所ごとの細かさ size(p)（辺の長さ）の三角形に張り直す。
 * 体の真ん中（z=0）の縁は平面に残すので、右半分は裏返して貼り合わせるだけでつながる。
 */
import { gradient, project } from './field.mjs';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** 立体の表面を、格子を四面体に分けて取り出す（min〜max、刻み h。z は 0 から） */
export function polygonise(F, min, max, h) {
  const n = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k]) / h) + 1);
  const id = (i, j, k) => i + n[0] * (j + n[1] * k);
  const at = (v) => { const i = v % n[0]; const r = (v - i) / n[0]; const j = r % n[1]; return [min[0] + i * h, min[1] + j * h, min[2] + ((r - j) / n[1]) * h]; };
  const val = new Float64Array(n[0] * n[1] * n[2]);
  for (let v = 0; v < val.length; v++) val[v] = F(...at(v)) || 1e-9;
  const V = []; const T = []; const key = new Map();
  const cut = (a, b) => {
    if (a > b) [a, b] = [b, a];
    const k = a * val.length + b;
    if (!key.has(k)) { const t = Math.min(0.95, Math.max(0.05, val[a] / (val[a] - val[b]))); const [p, q] = [at(a), at(b)]; key.set(k, V.push(p.map((c, i) => c + (q[i] - c) * t)) - 1); }
    return key.get(k);
  };
  const TETS = [[0, 1, 3, 7], [0, 3, 2, 7], [0, 2, 6, 7], [0, 6, 4, 7], [0, 4, 5, 7], [0, 5, 1, 7]];
  const put = (a, b, c) => {
    const m = [0, 1, 2].map((i) => (V[a][i] + V[b][i] + V[c][i]) / 3);
    T.push(dot(cross(sub(V[b], V[a]), sub(V[c], V[a])), gradient(F, m).n) < 0 ? [a, c, b] : [a, b, c]);
  };
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => id(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2)));
    for (const t of TETS) {
      const q = t.map((b) => c[b]); const A = q.filter((v) => val[v] < 0); const B = q.filter((v) => val[v] >= 0);
      if (A.length === 1 || A.length === 3) { const [o, r] = A.length === 1 ? [A[0], B] : [B[0], A]; put(cut(o, r[0]), cut(o, r[1]), cut(o, r[2])); }
      else if (A.length === 2) { const [a, b, d, e] = [cut(A[0], B[0]), cut(A[0], B[1]), cut(A[1], B[1]), cut(A[1], B[0])]; put(a, b, d); put(a, d, e); }
    }
  }
  return { V, T };
}

/** 面の向きを隣どうしでそろえる（細い三角形は、計算の誤差で逆向きに始まることがある）。少ないほうを裏返す */
function orient(T) {
  const E = new Map(); T.forEach((t, i) => { for (let k = 0; k < 3; k++) { const [a, b] = [t[k], t[(k + 1) % 3]]; const q = a < b ? `${a},${b}` : `${b},${a}`; if (!E.has(q)) E.set(q, []); E.get(q).push([i, a < b]); } });
  const side = new Int8Array(T.length); const next = T.map(() => []);
  for (const l of E.values()) if (l.length === 2) { const [[i, p], [j, q]] = l; next[i].push([j, p === q ? -1 : 1]); next[j].push([i, p === q ? -1 : 1]); }
  let fixed = 0;
  for (let s = 0; s < T.length; s++) {
    if (side[s]) continue;
    side[s] = 1; const part = [s]; for (let h = 0; h < part.length; h++) for (const [j, k] of next[part[h]]) if (!side[j]) { side[j] = side[part[h]] * k; part.push(j); }
    const less = part.filter((v) => side[v] > 0).length * 2 >= part.length ? -1 : 1;
    for (const v of part) if (side[v] === less) { T[v] = [T[v][0], T[v][2], T[v][1]]; fixed++; }
  }
  return fixed;
}

/** 三角形の張り直し（長い辺を割る・短い辺を縮める・辺を入れ替える・点をならして面に戻す、のくり返し） */
export function remesh(F, mesh, size, rounds = 10, { safe = 4, calm = 10 } = {}) { // safe：終わりの何回を「裏返さない」回にするか、calm：最後のほどきで均す回数（脚の細い種は safe を全部、calm を 0 に。均すと足先が縮んで消える）
  let V = mesh.V.map((p) => [...p]); let T = mesh.T.map((t) => [...t]); orient(T);
  const mid = (p) => p[2] < 1e-7;
  let VF;
  const link = () => { VF = V.map(() => new Set()); T.forEach((t, i) => t && t.forEach((v) => VF[v].add(i))); };
  const edges = () => { const E = new Map(); T.forEach((t) => { if (t) for (let k = 0; k < 3; k++) { const [a, b] = [t[k], t[(k + 1) % 3]]; E.set(a < b ? `${a},${b}` : `${b},${a}`, a < b ? [a, b] : [b, a]); } }); return [...E.values()]; };
  const of = (a, b) => [...VF[a]].filter((f) => VF[b].has(f));
  const ring = (v) => { const s = new Set(); for (const f of VF[v]) for (const w of T[f]) if (w !== v) s.add(w); return s; };
  const normal = (a, b, c) => cross(sub(b, a), sub(c, a));
  const want = (a, b) => Math.min(size(V[a]), size(V[b]));
  const put = (t) => { const i = T.push(t) - 1; t.forEach((v) => VF[v].add(i)); };
  const drop = (i) => { T[i].forEach((v) => VF[v].delete(i)); T[i] = null; };
  const fit = (p, flat) => project(F, p, 3, flat);
  for (let r = 0; r < rounds; r++) {
    link();
    for (const [a, b] of edges()) {
      if (dist(V[a], V[b]) < want(a, b) * 1.36) continue;
      const fs = of(a, b); if (!fs.length) continue;
      const onMid = fs.length === 1;
      const m = V.push(fit(V[a].map((c, i) => (c + V[b][i]) / 2), onMid)) - 1; VF.push(new Set());
      for (const f of fs) { const t = T[f]; drop(f); put(t.map((v) => (v === a ? m : v))); put(t.map((v) => (v === b ? m : v))); }
    }
    const sorted = edges().map((e) => [dist(V[e[0]], V[e[1]]) / want(...e), e]).filter((e) => e[0] < 0.76).sort((p, q) => p[0] - q[0]);
    for (const [, [a0, b0]] of sorted) {
      let [a, b] = [a0, b0];
      const fs = of(a, b); if (!fs.length || dist(V[a], V[b]) > want(a, b) * 0.76) continue;
      const [ma, mb] = [mid(V[a]), mid(V[b])];
      if (ma && mb && fs.length !== 1) continue; // 真ん中の縁をまたぐ
      if (mb && !ma) [a, b] = [b, a];
      const [ra, rb] = [ring(a), ring(b)];
      if ([...ra].filter((v) => rb.has(v)).length !== fs.length) continue;
      const to = ma !== mb ? V[a] : fit(V[a].map((c, i) => (c + V[b][i]) / 2), ma && mb);
      const bad = (v, w) => [...VF[v]].some((f) => { if (T[f].includes(w)) return false; const q = T[f].map((x) => (x === v ? to : V[x])); const n1 = normal(...q); return dot(n1, gradient(F, [0, 1, 2].map((i) => (q[0][i] + q[1][i] + q[2][i]) / 3)).n) < 0.45 * Math.hypot(...n1); }); // 立体の面の向きと比べる（つぶれた三角形の向きは当てにならない）
      if (bad(a, b) || bad(b, a)) continue;
      if ([...rb].some((v) => v !== a && dist(V[v], to) > want(a, v) * 1.4)) continue;
      for (const f of fs) drop(f);
      for (const f of [...VF[b]]) { const t = T[f].map((v) => (v === b ? a : v)); drop(f); put(t); }
      V[a] = to;
    }
    for (const [a, b] of edges()) {
      const fs = of(a, b); if (fs.length !== 2) continue;
      const [c, d] = fs.map((f) => T[f].find((v) => v !== a && v !== b));
      if (c === d || of(c, d).length) continue;
      const aim = (v) => (mid(V[v]) ? 4 : 6); const deg = (v) => ring(v).size;
      const cost = (q, e) => q.reduce((s, v, i) => s + (deg(v) + e[i] - aim(v)) ** 2, 0);
      const Q = [a, b, c, d];
      const t = T[fs[0]]; const fwd = t[(t.indexOf(a) + 1) % 3] === b; // 面 0 は a→b の向きか
      const [n1, n2] = fwd ? [[a, d, c], [d, b, c]] : [[a, c, d], [c, b, d]];
      const old = fs.map((f) => normal(...T[f].map((v) => V[v]))); const neu = [n1, n2].map((q) => normal(...q.map((v) => V[v])));
      const unit = (n) => { const l = Math.hypot(...n) || 1e-12; return n.map((v) => v / l); };
      if (neu.some((n) => Math.hypot(...n) < 1e-8)) continue;
      const avg = unit([0, 1, 2].map((i) => unit(old[0])[i] + unit(old[1])[i]));
      if (neu.some((n) => dot(unit(n), avg) < 0.6)) continue;
      // 面が立体からどれだけ離れるか（辺の中点）も見る：筋肉の峰や谷を横切る辺は選ばない
      const off = (p, q) => Math.abs(F(...V[p].map((v, i) => (v + V[q][i]) / 2))) / size(V[p]);
      if (cost(Q, [-1, -1, 1, 1]) + off(c, d) * 60 >= cost(Q, [0, 0, 0, 0]) + off(a, b) * 60) continue;
      fs.forEach(drop); put(n1); put(n2);
    }
    const careful = r >= rounds - safe; // 終わりの数回は、面を裏返す動きをしない（裏返っていたら直る向きにだけ動かす）
    const worst = (v, p) => Math.min(...[...VF[v]].map((f) => { const q = T[f].map((x) => (x === v ? p : V[x])); const m = normal(...q); return dot(m, gradient(F, [0, 1, 2].map((i) => (q[0][i] + q[1][i] + q[2][i]) / 3)).n) / (Math.hypot(...m) || 1e-12); }));
    const next = V.map((p, v) => {
      if (!VF[v].size) return p;
      const flat = mid(p); const R = [...ring(v)].filter((w) => !flat || (mid(V[w]) && of(v, w).length === 1)); if (!R.length) return p;
      const c = [0, 0, 0]; let W = 0;
      for (const w of R) { const k = 1 / size(V[w]); W += k; for (let i = 0; i < 3; i++) c[i] += V[w][i] * k; }
      const { n } = gradient(F, p); const d = sub(c.map((q) => q / W), p); const k = dot(d, n);
      const q = p.map((o, i) => o + (d[i] - n[i] * k) * 0.6); if (!flat) q[2] = Math.max(q[2], 1e-4); else q[2] = 0;
      const to = fit(q, flat); if (!careful) return to;
      if (flat) to[2] = 0;
      const now = worst(v, p); if (worst(v, to) < Math.min(0.25, now + 1e-6)) return p;
      V[v] = to; return to;
    });
    V = next.map((p, v) => (mid(V[v]) ? [p[0], p[1], 0] : p));
    T = T.filter(Boolean);
  }
  // 折れて裏返ったまま残った所は、まわりの点の平均へ引いてほどき、面に戻す
  link();
  const wrong = () => T.filter((t) => { const q = t.map((v) => V[v]); return dot(normal(...q), gradient(F, [0, 1, 2].map((i) => (q[0][i] + q[1][i] + q[2][i]) / 3)).n) < 0; });
  for (let i = 0; i < (calm ? 12 : 0); i++) {
    const bad = wrong(); if (!bad.length) break;
    let S = new Set(bad.flat()); for (let g = 0; g < (i > 5 ? 2 : 1); g++) S = new Set([...S].flatMap((v) => [v, ...ring(v)]));
    for (let k = 0; k < calm; k++) for (const v of S) if (!mid(V[v])) { const R = [...ring(v)]; V[v] = [0, 1, 2].map((c) => R.reduce((s, w) => s + V[w][c], 0) / R.length); }
    for (const v of S) if (!mid(V[v])) V[v] = fit(V[v], false);
  }
  const map = new Map(); const out = [];
  const tris = T.map((t) => t.map((v) => { if (!map.has(v)) map.set(v, out.push(V[v]) - 1); return map.get(v); }));
  return { V: out, T: tris };
}
