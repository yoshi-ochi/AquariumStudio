import { rayFin } from '../../src/expedition/creatureRayFin.js';
import { mix } from '../../src/expedition/creatureKit.js';
import { inPoly, normals, normalAt, split, surface, weld } from './mesh.js';
import { FIN_NAMES } from './model.js';

const rgb = (h) => [h >> 16, (h >> 8) & 255, h & 255];
const part = (Q, I, t) => [0, 1, 2].map((a) => (Q[I[t * 3] * 3 + a] + Q[I[t * 3 + 1] * 3 + a] + Q[I[t * 3 + 2] * 3 + a]) / 3);

/** 囲んだ線の中にある面：部品 → 面番号の Set。through は裏側の面も選ぶ */
export function facesIn(model, view, poly, { through, ok }) {
  const out = new Map();
  const dir = view.dir;
  const mirror = model.sym && model.mode === 'swim';
  for (const p of model.parts) {
    if (view.hidden.has(p.g) || !ok(p)) continue;
    const set = new Set();
    for (let t = 0; t < p.I.length / 3; t++) {
      const m = part(p.Q, p.I, t);
      const [a, b, c] = [0, 1, 2].map((k) => p.I[t * 3 + k] * 3);
      const q = p.Q;
      const n = [0, 1, 2].map((i) => { const [j, k] = [(i + 1) % 3, (i + 2) % 3]; return (q[b + j] - q[a + j]) * (q[c + k] - q[a + k]) - (q[b + k] - q[a + k]) * (q[c + j] - q[a + j]); });
      for (const s of mirror ? [1, -1] : [1]) {
        if (!inPoly(view.screen([m[0], m[1], m[2] * s]), poly)) continue;
        const facing = p.role === 'fin' || n[0] * dir[0] + n[1] * dir[1] + n[2] * s * dir[2] < 0;
        if (through || facing) set.add(t);
      }
    }
    if (set.size) out.set(p, set);
  }
  return out;
}

/** 一部の面だけの部品を作る */
function take(p, tris, extra) {
  const map = new Map();
  const [P, R, I, C] = [[], [], [], []];
  for (const t of tris) {
    for (let k = 0; k < 3; k++) {
      const v = p.I[t * 3 + k];
      if (!map.has(v)) {
        map.set(v, map.size);
        for (let a = 0; a < 3; a++) P.push(p.P[v * 3 + a]), R.push(p.R[v * 3 + a]);
      }
      I.push(map.get(v));
    }
    C.push(...p.C.slice(t * 3, t * 3 + 3));
  }
  return { ...p, P: Float32Array.from(P), R: Float32Array.from(R), I, C, B: p.B?.filter((v) => map.has(v)).map((v) => map.get(v)) ?? null, ...extra, map };
}

/** 選んだ面を部品から外す。体なら穴をふさぐ。外した側の { p, inn, edge } を返す */
function cutOut(model, p, set) {
  const { inn, out, edge, loops } = split(p.I, set);
  const rest = take(p, out, {});
  if (p.role === 'body') for (const loop of loops) {
    const v = loop.map((i) => rest.map.get(i));
    const c = rest.P.length / 3;
    const mean = (A) => [0, 1, 2].map((a) => v.reduce((s, i) => s + A[i * 3 + a], 0) / v.length);
    const [mp, mr] = [mean(rest.P), mean(rest.R)];
    rest.P = Float32Array.from([...rest.P, ...mp]);
    rest.R = Float32Array.from([...rest.R, ...mr]);
    const t0 = out.find((t) => [0, 1, 2].some((k) => p.I[t * 3 + k] === loop[0])) ?? 0;
    v.forEach((a, k) => { rest.I.push(a, v[(k + 1) % v.length], c); rest.C.push(...p.C.slice(t0 * 3, t0 * 3 + 3)); });
  }
  const piece = take(p, inn, {});
  Object.assign(p, { P: rest.P, R: rest.R, I: rest.I, C: rest.C, B: rest.B });
  piece.edge = [...edge].map((v) => piece.map.get(v)).filter((v) => v !== undefined);
  return piece;
}

/** 切り取る（面を消して、体の穴はふさぐ） */
export function erase(model, marked) {
  for (const [p, set] of marked) cutOut(model, p, set);
  tidy(model);
}

const tidy = (model) => {
  model.parts = model.parts.filter((p) => p.I.length);
  for (const g of Object.keys(model.groups)) if (!model.of(g).length) delete model.groups[g];
  for (const g of Object.values(model.groups)) if (g.pair && !model.groups[g.pair]) g.pair = null;
  for (const p of model.parts) delete p.map, delete p.edge;
  model.refresh();
};

function newGroup(model, kind, pair) {
  let n = 1;
  while (model.groups[`made${n}`] || model.groups[`made${n}L`]) n++;
  const used = Object.values(model.groups).map((g) => g.name);
  let count = 2;
  while (used.some((v) => v.startsWith(`${FIN_NAMES[kind]} ${count}`))) count++;
  const name = kind ? `${FIN_NAMES[kind]} ${count}` : `部品 ${n}`;
  if (!pair) {
    model.groups[`made${n}`] = { name, pair: null };
    return [`made${n}`];
  }
  model.groups[`made${n}`] = { name: `${name}（右）`, pair: `made${n}L` };
  model.groups[`made${n}L`] = { name: `${name}（左）`, pair: `made${n}` };
  return [`made${n}`, `made${n}L`];
}

/** 囲んだ面をヒレにする。opt：{ kind, clear 透け具合（0 は透けない）, color 塗る色（null は今のまま） } */
export function toFin(model, marked, { kind, clear, color }) {
  const pieces = [...marked].map(([p, set]) => Object.assign(cutOut(model, p, set), { from: p }));
  const pair = kind >= 4;
  const ids = newGroup(model, kind, pair);
  const near = surface(model.body.P, model.body.I);
  for (const q of pieces) for (const [k, id] of ids.entries()) {
    const tris = Array.from({ length: q.I.length / 3 }, (_, t) => t).filter((t) => !pair || part(q.P, q.I, t)[2] >= 0 === (k === 0));
    if (!tris.length) continue;
    const r = take(q, tris, { g: id, role: kind ? 'fin' : 'skin', fin: kind, clear });
    r.B = null;
    if (kind) {
      r.B = q.edge.map((v) => r.map.get(v)).filter((v) => v !== undefined);
      if (!r.B.length) { // 体とつながっていない面：体に近い頂点を付け根にする
        const d = Array.from({ length: r.P.length / 3 }, (_, i) => near(Array.from(r.P.subarray(i * 3, i * 3 + 3))).d);
        const lo = Math.min(...d);
        const hi = Math.max(...d);
        r.B = d.flatMap((v, i) => (v <= lo + (hi - lo) * 0.12 + 1e-5 ? [i] : []));
      }
    }
    if (color !== null) r.C = tris.flatMap(() => rgb(color));
    model.parts.push(r);
  }
  tidy(model);
  return model.groups[ids[0]] ? ids[0] : ids[1];
}

/** 囲んだ形（画面の点の列）で、条のあるヒレを新しく作る。作れないときは理由を { error } で返す */
export function drawFin(model, view, poly, { kind, rays, clear }) {
  const line = resample(poly, 80);
  const made = kind >= 4 ? pairedShape(model, view, line) : midShape(model, view, line);
  if (typeof made === 'string') return { error: made };
  const { base, tips, bulge } = made;
  const ids = newGroup(model, kind, kind >= 4);
  addFin(model, ids[0], { kind, base, tips, rays, clear, bulge });
  return { id: ids[0] };
}

/** 付け根と縁の点列から、縁の丸いヒレを組 g に作る（対のヒレは右側で作り、左へ写す）。clear 0 は透けないヒレ */
export function addFin(model, g, { kind, base, tips, rays, clear, bulge = null, thick = clear ? 0 : 0.008, rows = 2 }) {
  const { fin, body } = model.def.colors;
  const pair = kind >= 4;
  const hex = mix(fin, 0xa8483c, pair ? 0.35 : 0.5);
  const made = rayFin(base, tips, rays, clear
    ? { w: 0.0033, hex, webHex: mix(fin, 0xf6e4e0, 0.55), bulge, rows }
    : { w: 0, webHex: (u, t, i) => mix(body, i % 2 ? hex : 0xf6e4e0, (i % 2 ? 0.02 : 0.08) + 0.14 * t), bulge, rows, thick });
  const root = seg(base, 60);
  for (const [geo, glass] of [[made.rays, 0], [made.web, clear]]) {
    if (!geo) continue;
    const col = geo.attributes.color.array;
    const w = weld(geo.attributes.position.array, (t) => [0, 1, 2].map((k) => Math.round(srgb(col[t * 9 + k]) * 255)));
    const B = Array.from({ length: w.P.length / 3 }, (_, i) => i).filter((i) => Math.min(...root.map((q) => Math.hypot(w.P[i * 3] - q[0], w.P[i * 3 + 1] - q[1], w.P[i * 3 + 2] - q[2]))) < Math.max(0.008, thick * 1.3));
    model.parts.push({ g, role: 'fin', fin: kind, clear: glass, P: w.P, Q: Float32Array.from(w.P), R: new Float32Array(w.P.length), I: w.I, C: w.C, B });
  }
  if (!pair) return;
  const { sym } = model;
  model.sym = true;
  model.mirror(g);
  model.sym = sym;
}

const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** 点の列を、長さで等間隔の n 点に取り直す */
function resample(P, n, closed = true) {
  const L = closed ? [...P, P[0]] : P;
  const len = [0];
  for (let i = 1; i < L.length; i++) len.push(len[i - 1] + Math.hypot(...L[i].map((v, k) => v - L[i - 1][k])));
  const total = len.at(-1);
  return Array.from({ length: n }, (_, j) => {
    const d = (total * j) / (closed ? n : n - 1);
    let i = len.findIndex((v) => v >= d);
    i = Math.max(1, i < 0 ? L.length - 1 : i);
    return lerp(L[i - 1], L[i], len[i] > len[i - 1] ? (d - len[i - 1]) / (len[i] - len[i - 1]) : 0);
  });
}
const seg = (P, n) => resample(P, n, false);

/** 背びれ・尻びれ・尾びれ：体の正中の面（z = 0）に、囲んだ形のうち体からはみ出した部分を作る */
function midShape(model, view, line) {
  const d = view.dir;
  if (Math.abs(d[2]) < 0.6) return '背びれ・尻びれ・尾びれは、横から見た向きで囲んでください';
  const box = view.el.getBoundingClientRect();
  const L = line.map(([x, y]) => {
    const r = view.aim(x + box.left, y + box.top);
    const t = -r.origin.z / r.direction.z;
    return [r.origin.x + r.direction.x * t, r.origin.y + r.direction.y * t];
  });
  const { Q, I } = model.body;
  const inside = ([x, y]) => {
    for (let t = 0; t < I.length; t += 3) if (inPoly([x, y], [0, 1, 2].map((k) => [Q[I[t + k] * 3], Q[I[t + k] * 3 + 1]]))) return true;
    return false;
  };
  const on = L.map(inside);
  if (on.every(Boolean)) return '囲んだ線が体の中に入っています。体の外へはみ出すように囲んでください';
  if (!on.some(Boolean)) return '体に少し重なるように囲んでください（重なった所が付け根になります）';
  let [best, from] = [0, 0]; // 体の外にある、いちばん長い続き
  for (let i = 0; i < L.length; i++) if (!on[i] && on[(i + L.length - 1) % L.length]) {
    let n = 0;
    while (!on[(i + n) % L.length]) n++;
    if (n > best) [best, from] = [n, i];
  }
  const N = 14;
  const edge = Array.from({ length: best + 2 }, (_, k) => L[(from - 1 + k + L.length) % L.length]);
  const tips = seg(edge, N);
  const ins = L.filter((_, i) => on[i]);
  const mid = [0, 1].map((a) => ins.reduce((s, p) => s + p[a], 0) / ins.length);
  const base = tips.map((tip, j) => {
    const goal = lerp(lerp(edge[0], edge.at(-1), j / (N - 1)), mid, 0.6);
    for (let k = 0; k <= 60; k++) {
      const p = lerp(tip, goal, k / 60);
      if (inside(p)) return lerp(p, goal, 0.12);
    }
    return goal;
  });
  const z = (P) => P.map(([x, y]) => [x, y, 0]);
  return { base: z(base), tips: z(tips), bulge: null };
}

/** 胸びれ・腹びれ：体の面に沿わせ、前（頭側）のふちを付け根にして、後ろほど体から離す */
function pairedShape(model, view, line) {
  const box = view.el.getBoundingClientRect();
  const { body } = model;
  const [near, N] = [surface(body.Q, body.I), normals(body.Q, body.I)];
  const hits = line.map(([x, y]) => view.pick(x + box.left, y + box.top, (p) => p.role === 'body')?.p ?? null);
  const ok = hits.filter(Boolean);
  if (ok.length < line.length * 0.4) return '胸びれ・腹びれは、体の横に重なるように囲んでください';
  const depth = [0, 1, 2].map((a) => ok.reduce((s, p) => s + p[a], 0) / ok.length);
  const d = view.dir;
  const L = hits.map((p, i) => {
    if (p) return p;
    const r = view.aim(line[i][0] + box.left, line[i][1] + box.top);
    const t = [0, 1, 2].reduce((s, a) => s + (depth[a] - r.origin.getComponent(a)) * d[a], 0);
    return [0, 1, 2].map((a) => r.origin.getComponent(a) + d[a] * t);
  });
  if (depth[2] < 0) L.forEach((p) => { p[2] *= -1; }); // 右側で作って、左へ写す
  const top = L.reduce((m, p, i) => (p[1] > L[m][1] ? i : m), 0);
  const low = L.reduce((m, p, i) => (p[1] < L[m][1] ? i : m), 0);
  const walk = (a, b) => { const out = [L[a]]; for (let i = a; i !== b;) out.push(L[(i = (i + 1) % L.length)]); return out; };
  const [A, B] = [walk(top, low), walk(low, top).reverse()];
  const x = (P) => P.reduce((s, p) => s + p[0], 0) / P.length;
  const [front, rear] = x(A) > x(B) ? [A, B] : [B, A];
  const put = (p, lift) => { const h = near(p); const n = normalAt(N, body.I, h); return h.p.map((v, a) => v + n[a] * lift); };
  const base = seg(front, 8).map((p) => put(p, -0.003));
  const tips = seg(rear, 8).map((p, i) => { const s = Math.sin((i / 7) * Math.PI); const q = put(p, 0.012 + 0.03 * s); return [p[0], p[1], q[2]]; });
  // 体のふくらみに埋まる所は、付け根と先の間が体の外に出るまで、先を持ち上げる
  const out = (p) => { const h = near(p); const n = normalAt(N, body.I, h); return p.reduce((s, v, a) => s + (v - h.p[a]) * n[a], 0); };
  base.forEach((b, i) => { for (let k = 0; k < 40 && [0.3, 0.5, 0.75, 1].some((t) => out(lerp(b, tips[i], t)) < 0.006); k++) tips[i][2] += 0.005; });
  return { base, tips, bulge: [0, 0, 0.012] };
}
