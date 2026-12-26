import { mantleSlug } from '../creatureSlugMantle.js';
import { V } from '../creatureSlug.js';
import { curve } from '../creatureSlugMantleParts.js';

/**
 * 第105弾（ドーリス類）で共有する部品。体は輪切り式（creatureSlugMantle.js）に種ごとの寸法の表を渡して作り、
 * ここには足りない分（閉じた線・触角の縦線・四角い鰓葉・わきの線・外套の大きなひだ）だけを置く。項目の意味は creatureSlugMantle.js の先頭。
 */
export const mixHex = (a, b, t) => {
  const f = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};

/** 表 S から組み立てる。draw には S と、腹部のわきに描く side を足して渡す。warp(p)：できた形の点を動かす（外套の大きなひだ） */
export function dorid(S) {
  let last = 0;
  mantleSlug({ ...S, draw: null, gill: false, paint: (q) => { last = Math.max(last, q.i); return 0; } }); // 輪切りの数を先に数える
  // 前後の端の輪切りは、外から順にふちの帯だけでうめる（内側の色が、鼻先でくさび形に出ないように）
  const fill = (q) => {
    const e = Math.min(q.i, last - q.i);
    return S.paint(e < (S.rim?.length ?? 0) && (q.rim < 0 || q.rim > e) ? { ...q, rim: e, lane: -1 } : q);
  };
  const [g] = mantleSlug({ ...S, paint: fill, draw: (D) => S.draw?.({ ...D, S, side: side(D.out, S) }) });
  if (S.warp) {
    const a = g.attributes.position;
    const p = V(0, 0, 0);
    for (let i = 0; i < a.count; i++) { S.warp(p.fromBufferAttribute(a, i)); a.setXYZ(i, p.x, p.y, p.z); }
  }
  return [g];
}

/** 前から後ろへ走る線：始まり a から終わり b まで、中央からの割合 v（数か、t の関数）、半幅 w。両端は細く閉じる */
export const line = (D, v, a, b, w, hex, { n = 6, sub = 2, lift = 0.0042, taper = true } = {}) => {
  const f = typeof v === 'function' ? v : () => v;
  const k = typeof w === 'function' ? w : () => w;
  D.streak(Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [t, f(t), taper && (i === 0 || i === n) ? 0.0006 : k(t)]; }), hex, { sub, lift });
};

/** 左右対称に閉じた輪の線：half = [[t, v], …]（前の正中 → 右側 → 後ろの正中）。左側は折り返す */
export const loop = (D, half, w, hex, o = {}) => {
  const all = [...half, ...half.slice(1, -1).reverse().map(([t, v]) => [t, -v])];
  const k = typeof w === 'function' ? w : () => w;
  D.streak([...all, all[0]].map(([t, v]) => [t, v, k(t, v)]), hex, { sub: 2, lift: 0.0042, ...o });
};

/** 背に置く丸い輪（えらや触角の穴のふち）。r は半径 */
export const ring = (D, t, v, r, w, hex, { n = 10, lift = 0.0046 } = {}) => {
  const L = (D.S.x0 ?? 0.5) - (D.S.x1 ?? -0.4);
  const W = D.W(t);
  D.streak(Array.from({ length: n + 1 }, (_, i) => [t + (Math.cos((i / n) * 6.2832) * r) / L, v + (Math.sin((i / n) * 6.2832) * r) / W, w]), hex, { sub: 1, lift });
};

/** 触角の前後（dirs）に走る縦の線。S.horn の寸法に合わせる */
export const hornLine = (D, hex, dirs = [1, -1], w = 0.0032, [f0, f1] = [0.28, 0.97]) => {
  const hn = { t: 0.15, v: 0.3, len: 0.15, fx: 0.25, out: 0.2, ...D.S.horn };
  const r = hn.ridged.r;
  for (const s of [-1, 1]) {
    const base = D.P(hn.t, s * hn.v).add(V(0, -0.006, 0));
    const d = V(hn.fx, 1, s * hn.out).normalize();
    const fore = V(d.y, -d.x, 0).normalize();
    const wide = d.clone().cross(fore).normalize().multiplyScalar(w);
    for (const e of dirs) {
      const at = (f) => base.clone().addScaledVector(d, hn.len * f).addScaledVector(fore, e * (r * (1.12 - 0.62 * ((f - f0) / (f1 - f0)) ** 1.6)));
      const fs = [0, 0.35, 0.7, 1].map((u) => f0 + (f1 - f0) * u);
      for (let i = 0; i < 3; i++) {
        const [a, b] = [at(fs[i]), at(fs[i + 1])];
        D.out.push([a.clone().add(wide), a.clone().sub(wide), b.clone().add(wide), hex], [a.clone().sub(wide), b.clone().sub(wide), b.clone().add(wide), hex]);
      }
    }
  }
};

/** 四角い鰓葉：断面が四角の細長い葉。面は face、4つの稜だけ edge の色。dir へ伸び、先は内（後ろ）へ曲がる */
export const quill = (out, base, dir, len, w, face, edge, { bend = 0.18, tip = edge, thin = 0.2 } = {}) => {
  const d = dir.clone().normalize();
  const u = V(d.y, -d.x, 0).normalize();
  const v = d.clone().cross(u).normalize();
  const o = (f) => base.clone().addScaledVector(d, len * f).add(V(-dir.x * bend * len * f * f, 0, -dir.z * bend * len * f * f));
  const at = (f, k) => {
    const c = o(f);
    const q = Array.from({ length: 4 }, (_, i) => V(0, 0, 0).addScaledVector(u, Math.cos(i * 1.5708) * w * k).addScaledVector(v, Math.sin(i * 1.5708) * w * k));
    return q.flatMap((p, i) => [c.clone().add(p.clone().lerp(q[(i + 3) % 4], thin)), c.clone().add(p.clone().lerp(q[(i + 1) % 4], thin))]);
  };
  const [a, b] = [at(0, 0.45), at(0.55, 1)];
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8;
    const hex = i % 2 ? face : edge;
    out.push([a[i], a[n], b[i], hex], [a[n], b[n], b[i], hex]);
  }
  for (let i = 0; i < 8; i++) out.push([b[i], b[(i + 1) % 8], o(1), i % 2 ? face : tip]);
};

/** 腹部のわきに描く道具：stripe(f, [u0, u1], 半幅, 色)＝前後に走る線、spot(u, f, r, 色)＝丸い斑。u は体の前 0 → 尾の先 1、f はわきの高さ（足のふち 0 → 背 1） */
function side(out, S) {
  const x0 = S.x0 ?? 0.5;
  const x1 = S.x1 ?? -0.4;
  const xb = x0 - (S.head ?? 0.035);
  const E = curve(S.E ?? 0.06);
  const th = S.th ?? 0.012;
  const bw = curve(S.bwT ?? [[0, 0.5], [0.07, 0.88], [0.2, 1], [0.6, 1], [0.78, 0.74], [0.9, 0.42], [1, 0.06]]);
  const tail = curve([...(S.tail ?? [[x1, E(1) - th - 0.004], [(x1 - 0.5) / 2, (E(1) - th) * 0.6], [-0.5, 0.014]])].sort((a, b) => a[0] - b[0]));
  const at = (u, f, s, lift = 0.0032) => {
    const x = xb - (xb + 0.5) * u;
    const h = x >= x1 ? E((x0 - x) / (x0 - x1)) - th - 0.004 : Math.min(tail(x), E(1) - th - 0.004);
    const foot = S.foot ?? 1.1;
    const k = f < 0.32 ? 0.98 + (foot - 0.98) * Math.min(1, (0.32 * h - h * f) / Math.max(1e-3, 0.32 * h - 0.012)) : f < 0.78 ? 0.98 - 0.13 * (f - 0.32) : 0.92 - 1.9 * (f - 0.78);
    return V(x, h * f, s * (S.bw * bw(u) * k + lift));
  };
  const us = (S.bodyAt ?? [0, 0.05, 0.12, 0.22, 0.34, 0.46, 0.58, 0.69, 0.79, 0.88, 0.95]);
  return {
    at,
    stripe(f, [a, b], w, hex) {
      const g = [a, ...us.filter((u) => u > a + 0.01 && u < b - 0.01), b];
      for (const s of [-1, 1]) for (let i = 0; i < g.length - 1; i++) {
        const k = (j) => (j === 0 || j === g.length - 1 ? w * 0.3 : w);
        const [p, q] = [at(g[i], f, s), at(g[i + 1], f, s)];
        const [e, h] = [V(0, k(i), 0), V(0, k(i + 1), 0)];
        out.push([p.clone().sub(e), p.clone().add(e), q.clone().sub(h), hex], [p.clone().add(e), q.clone().add(h), q.clone().sub(h), hex]);
      }
    },
    spot(u, f, r, hex, { s: only = 0, n = 6, sx = 1.2, lift = 0.0036 } = {}) {
      for (const s of only ? [only] : [-1, 1]) {
        const c = at(u, f, s, lift);
        const p = Array.from({ length: n }, (_, i) => c.clone().add(V(Math.cos((i / n) * 6.2832) * r * sx, Math.sin((i / n) * 6.2832) * r, 0)));
        for (let i = 1; i < n - 1; i++) out.push([p[0], p[i], p[i + 1], hex]);
      }
    },
  };
}

/** 模様を散らす点：前後 nt 列 × 左右 ±nv 列の千鳥。触角とえらの根元は空ける。put(t, v, 乱数, 番号) */
export const scatter = (D, nt, nv, jt, put, { gillT = D.S.gill?.t ?? 0.8, gillR = 0.05, max = 0.97 } = {}) => {
  const hn = D.S.horn;
  const L = (D.S.x0 ?? 0.5) - (D.S.x1 ?? -0.4);
  let k = 0;
  for (let i = 0; i < nt; i++) for (let j = -nv; j <= nv; j++) {
    const t = (i + 0.5 + (D.rnd(i * 9 + j, 31) - 0.5) * jt) / nt;
    const v = (j + (i % 2) * 0.5 - 0.25) / (nv + 0.5) + ((D.rnd(i * 9 + j, 32) - 0.5) * jt) / nv;
    if (Math.abs(v) > max || t < 0.03 || t > 0.97) continue;
    const W = D.W(t);
    if (Math.hypot((t - gillT) * L, v * W) < gillR) continue;
    if (Math.hypot((t - hn.t) * L, (Math.abs(v) - hn.v) * W) < 0.024) continue;
    put(t, v, D.rnd(i * 9 + j, 33), k++);
  }
};

export { V };
