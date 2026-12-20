import { surface, normals, normalAt } from './mesh.js';

/** 体の形を変えたとき、目・口・ひれなどが面から離れないように一緒に動かす */
export function follow(model, skip = new Set()) {
  const body = model.body;
  const Q0 = Float32Array.from(body.Q);
  const near = surface(Q0, body.I);
  const bound = [];
  for (const p of model.parts) {
    if (p.role === 'body' || skip.has(p)) continue;
    const start = Float32Array.from(p.Q);
    const pt = (i) => Array.from(start.subarray(i * 3, i * 3 + 3));
    const n = start.length / 3;
    let anchors;
    let of = null; // 頂点 → どの点について動くか
    if (p.role === 'skin') {
      anchors = Array.from({ length: n }, (_, i) => near(pt(i)));
      of = (i) => i;
    } else if (p.role === 'fin' && p.B?.length) {
      anchors = p.B.map((i) => near(pt(i)));
      const own = Array.from({ length: n }, (_, i) => {
        let [best, k] = [Infinity, 0];
        p.B.forEach((b, j) => {
          const d = Math.hypot(start[i * 3] - start[b * 3], start[i * 3 + 1] - start[b * 3 + 1], start[i * 3 + 2] - start[b * 3 + 2]);
          if (d < best) [best, k] = [d, j];
        });
        return k;
      });
      of = (i) => own[i];
    } else {
      anchors = [near(p.role === 'sucker' || p.role === 'fin' ? centerOf(start) : model.center(p.g, 'Q'))];
      of = () => 0;
    }
    bound.push({ p, start, anchors, of });
  }
  /** 体の今の形に合わせる。動かした部品を返す */
  return () => {
    const moved = [];
    for (const { p, start, anchors, of } of bound) {
      const D = anchors.map((h) => [0, 1, 2].map((a) => [0, 1, 2].reduce((s, k) => { const v = body.I[h.t * 3 + k] * 3 + a; return s + (body.Q[v] - Q0[v]) * h.w[k]; }, 0)));
      if (!D.some((d) => Math.hypot(...d) > 1e-6)) continue;
      for (let i = 0; i < start.length / 3; i++) for (let a = 0; a < 3; a++) p.Q[i * 3 + a] = start[i * 3 + a] + D[of(i)][a];
      moved.push(p);
    }
    return moved;
  };
}

const centerOf = (Q) => [0, 1, 2].map((a) => { let s = 0; for (let i = a; i < Q.length; i += 3) s += Q[i]; return s / (Q.length / 3); });

/**
 * 組を、体の面に沿って動かす・大きさを変える・回す。
 * 戻り値の関数に { d 動き, s [前後, 上下, 左右] の倍率, a 回す角度, axis 回す軸, out 面から出す量 } を渡すと、始めの形から作り直す
 */
export function mover(model, g) {
  const parts = model.of(g);
  const { body } = model;
  const [near, N] = [surface(body.Q, body.I), normals(body.Q, body.I)];
  const c = model.center(g, 'Q');
  const starts = parts.map((p) => Float32Array.from(p.Q));
  const role = parts[0].role;
  const flat = role === 'fin' && parts.every((p, k) => starts[k].every((v, i) => i % 3 !== 2 || Math.abs(v) < 0.02)); // 正中のひれは左右にずらさない
  const base = near(c);
  const n0 = normalAt(N, body.I, base);
  const stick = role === 'skin' ? starts.map((Q) => Array.from({ length: Q.length / 3 }, (_, i) => { const p = Array.from(Q.subarray(i * 3, i * 3 + 3)); const h = near(p); return { p: h.p, n: normalAt(N, body.I, h), o: p.map((v, a) => v - h.p[a]) }; })) : null;

  return ({ d = [0, 0, 0], s = [1, 1, 1], a = 0, axis = [0, 0, 1], out = 0, to = null }) => {
    const turn = (v) => spin(v, axis, a);
    const form = (v) => turn(v.map((x, k) => x * s[k]));
    if (stick) { // 口・筋など：1点ずつ面に沿わせ直す
      parts.forEach((p, k) => stick[k].forEach((h, i) => {
        const m = form(h.p.map((v, j) => v - c[j]));
        const want = m.map((v, j) => v + c[j] + d[j]);
        const q = near(want);
        const n = normalAt(N, body.I, q);
        const o = between(form(h.o), h.n, n);
        for (let j = 0; j < 3; j++) p.Q[i * 3 + j] = q.p[j] + o[j] + n[j] * out;
      }));
      return parts;
    }
    const free = role === 'fin' || role === 'sucker';
    const hit = free ? null : to ?? near(c.map((v, j) => v + d[j]));
    const n1 = hit ? normalAt(N, body.I, hit) : n0;
    const move = hit ? c.map((v, j) => hit.p[j] - base.p[j] + n1[j] * out) : d.map((v, j) => (flat && j === 2 ? 0 : v) + (flat ? 0 : n0[j] * out));
    parts.forEach((p, k) => {
      for (let i = 0; i < p.Q.length; i += 3) {
        let v = form([0, 1, 2].map((j) => starts[k][i + j] - c[j]));
        if (hit) v = between(v, n0, n1);
        for (let j = 0; j < 3; j++) p.Q[i + j] = c[j] + v[j] + move[j];
      }
    });
    return parts;
  };
}

/** 軸 k のまわりに a 回す（ロドリゲスの式） */
export function spin(v, k, a) {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const dot = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return v.map((q, i) => q * c + x[i] * s + k[i] * dot * (1 - c));
}

/** 向き n が m になる最短の回転 */
function between(v, n, m) {
  const x = [n[1] * m[2] - n[2] * m[1], n[2] * m[0] - n[0] * m[2], n[0] * m[1] - n[1] * m[0]];
  const s = Math.hypot(...x);
  return s < 1e-6 ? v : spin(v, x.map((q) => q / s), Math.atan2(s, n[0] * m[0] + n[1] * m[1] + n[2] * m[2]));
}
