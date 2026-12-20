import { neighbours, normals, subdivide } from './mesh.js';
import { follow } from './follow.js';

const LIMIT = 9000; // 面の数の上限（水槽に群れで入るので、増やしすぎない）
const fall = (d, r) => (d >= r ? 0 : (1 - (d / r) ** 2) ** 2);

/**
 * ブラシの1回（押してから離すまで）。hit は押した所の { part, p }、opt は { tool, size, power, parts さわる部品 }。
 * tool：inflate ふくらます・carve 削る・grab つまむ・smooth ならす・detail 細かくする
 */
export class Stroke {
  constructor(model, hit, opt) {
    Object.assign(this, { model, opt, hit });
    this.parts = opt.parts;
    this.both = model.sym && model.mode === 'swim';
    this.onBody = this.parts.some((p) => p.role === 'body');
    this.start = this.parts.map((p) => Float32Array.from(p.Q));
    this.prepare();
  }

  prepare() {
    this.follow = this.onBody ? follow(this.model, new Set(this.parts)) : null;
    this.near = this.parts.map((p) => neighbours(p.I, p.Q.length / 3));
    this.side = this.parts.map((p) => (p.role === 'body' && this.both ? Array.from({ length: p.P.length / 3 }, (_, i) => (Math.abs(p.P[i * 3 + 2]) < 2e-4 ? 0 : Math.sign(p.P[i * 3 + 2]))) : null));
  }

  /** 中心 p と、左右対称ならその反対側の点での効き方 [手前, 反対側] */
  weights(Q, i, p) {
    const d = (z) => fall(Math.hypot(Q[i] - p[0], Q[i + 1] - p[1], Q[i + 2] - z), this.opt.size);
    return [d(p[2]), this.both ? d(-p[2]) : 0];
  }

  /** ふくらます・削る・ならす・細かくする：当てているあいだ毎回呼ぶ */
  dab(p, dt) {
    const { tool, size, power } = this.opt;
    if (tool === 'detail') return this.detail(p);
    this.parts.forEach((part, k) => {
      const { Q, I } = part;
      const N = normals(Q, I);
      const old = Float32Array.from(Q);
      const fin = part.role === 'fin' && part.B?.length;
      let front = null; // ブラシの中心に最も近い頂点の向き。裏側の面（薄い尾など）は動かさない
      let best = Infinity;
      for (let i = 0; i < Q.length; i += 3) {
        const d = Math.hypot(Q[i] - p[0], Q[i + 1] - p[1], Q[i + 2] - p[2]);
        if (d < best) [best, front] = [d, [N[i], N[i + 1], N[i + 2]]];
      }
      for (let i = 0; i < Q.length; i += 3) {
        const [a, b] = this.weights(old, i, p);
        let w = Math.max(a, b);
        if (!w) continue;
        const n = [N[i], N[i + 1], N[i + 2]];
        if (tool === 'smooth') {
          const near = this.near[k][i / 3];
          const f = Math.min(0.9, w * power * dt * 14);
          for (let j = 0; j < 3; j++) Q[i + j] += (near.reduce((s, v) => s + old[v * 3 + j], 0) / near.length - old[i + j]) * f;
        } else {
          let dir = n;
          if (fin) dir = this.away(part, old, i); // ひれ：付け根から先へのばす・ちぢめる
          else {
            const face = n[0] * front[0] + n[1] * front[1] + n[2] * front[2] * (b > a ? -1 : 1);
            w *= Math.min(1, Math.max(0, face * 2 + 0.6));
          }
          const f = (tool === 'carve' ? -1 : 1) * w * power * size * dt * 1.6;
          for (let j = 0; j < 3; j++) Q[i + j] += dir[j] * f;
        }
        this.keepSide(Q, i, k);
      }
    });
    return this.finish();
  }

  away(part, Q, i) {
    let [best, d] = [Infinity, [0, 0, 0]];
    for (const v of part.B) {
      const e = [0, 1, 2].map((j) => Q[i + j] - Q[v * 3 + j]);
      const l = Math.hypot(...e);
      if (l < best) [best, d] = [l, e];
    }
    const k = 1 / Math.max(0.05, best); // 付け根そのものは動かない
    return d.map((v) => v * k);
  }

  /** つまむ：押した時の形から、画面の動きの分だけ引く */
  pull(d) {
    this.parts.forEach((part, k) => {
      const from = this.start[k];
      for (let i = 0; i < from.length; i += 3) {
        const [a, b] = this.weights(from, i, this.hit.p);
        const w = Math.max(a, b);
        part.Q[i] = from[i] + d[0] * w;
        part.Q[i + 1] = from[i + 1] + d[1] * w;
        part.Q[i + 2] = from[i + 2] + d[2] * (a - b);
        if (w) this.keepSide(part.Q, i, k);
      }
    });
    return this.finish();
  }

  /** 細かくする：ブラシの中の長い辺を割る */
  detail(p) {
    if (this.model.tris > LIMIT) return 'limit';
    const long = this.opt.size * (0.62 - 0.4 * this.opt.power);
    let n = 0;
    for (const part of this.parts) {
      const r = subdivide([part.P, part.R, part.Q], part.I, part.C, part.Q, (m, len) => len > Math.max(0.012, long) && (Math.hypot(m[0] - p[0], m[1] - p[1], m[2] - p[2]) < this.opt.size || (this.both && Math.hypot(m[0] - p[0], m[1] - p[1], m[2] + p[2]) < this.opt.size)));
      if (!r.n) continue;
      [part.P, part.R, part.Q] = r.arrays;
      Object.assign(part, { I: r.I, C: r.C });
      n += r.n;
    }
    if (n) this.changed = true;
    return n > 0;
  }

  /** 左右対称のとき、正中の頂点は正中に、左右の頂点は自分の側にとどめる */
  keepSide(Q, i, k) {
    const s = this.side[k]?.[i / 3];
    if (s === undefined) return;
    Q[i + 2] = s === 0 ? 0 : s * Math.max(0.0005, Q[i + 2] * s);
  }

  finish() {
    this.changed = true;
    this.moved = new Set([...(this.moved ?? []), ...this.parts, ...(this.follow?.() ?? [])]);
    return true;
  }

  end() {
    this.model.commit([...(this.moved ?? [])]);
    if (!this.onBody) for (const g of new Set(this.parts.map((p) => p.g))) this.model.mirror(g);
  }
}
