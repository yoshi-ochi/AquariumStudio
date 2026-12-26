import { clamp, lerp, lerp3, mix, rand } from './kit.js';
import { avgHex, lum } from './outline.js';
import { FIN } from '../../expedition/finTag.js';

const KIND = { D: FIN.DORSAL, A: FIN.ANAL, C: FIN.CAUDAL, P: FIN.PAIRED, V: FIN.PELVIC };

/** 魚の幼体のひれ。成魚のひれの形とすじの濃淡を保ち、色だけを幼魚のもの（S.f）にする */
export function fishFins({ O, S, R, m, M, h, q, hexAt }) {
  const own = S.F ? new Set(S.F.map((f) => f[0])) : new Set();
  const finK = (k) => (typeof S.fin === 'object' ? S.fin[k] ?? 1 : S.fin ?? 1) * (k === 'C' && !own.has('C') ? R.tail : 1);
  const colorOf = (k) => S.f?.[k] ?? S.f?.['*'] ?? null;
  const skip = S.n ?? '';
  const avg = {};
  for (const k of 'DACPV') { const l = [...O.fins.filter((f) => f.k === k).flatMap((f) => f.cols), ...O.plates.filter((p) => p.k === k).map((p) => p.hex)]; avg[k] = l.length ? Math.max(0.04, lum(avgHex(l))) : 0.5; }
  /** すじの濃淡：成魚のその面の明るさ ÷ ひれ全体の平均 */
  const toned = (hex, k, src, i) => {
    const t = src == null ? 1 + (i % 2 ? -0.07 : 0.05) + (rand(i, 5) - 0.5) * 0.03 : clamp((lum(src) / avg[k]) ** 0.6, 0.8, 1.18);
    return t > 1 ? mix(hex, 0xffffff, (t - 1) * 0.9) : mix(hex, 0x000000, (1 - t) * 0.9);
  };
  /** 高さ e0〜e1 の色。[内, 外, 境目] なら境目で段を分ける */
  const levels = (k, e0, e1) => {
    const col = colorOf(k);
    if (!Array.isArray(col)) return [[e0, e1, col]];
    const [a, b, cut = 0.6] = col;
    if (e1 <= cut) return [[e0, e1, a]];
    if (e0 >= cut) return [[e0, e1, b]];
    return [[e0, cut, a], [cut, e1, b]];
  };
  const sheet = (k, from0, to0, cols, tier) => {
    // すじの粗いひれは、すじを補う
    const gap = Math.max(...to0.map((p, i) => (i ? Math.hypot(p[0] - to0[i - 1][0], p[1] - to0[i - 1][1], p[2] - to0[i - 1][2]) : 0)));
    const mul = Math.max(1, Math.min(4, Math.round((gap / 0.024) * q)));
    const more = (l) => (mul === 1 ? l : l.flatMap((p, i) => (i === l.length - 1 ? [p] : Array.from({ length: mul }, (_, j) => lerp3(p, l[i + 1], j / mul)))));
    const [from, to] = [more(from0), more(to0)];
    const src = (i) => (mul === 1 && cols.length > 1 ? cols[i % cols.length] : null);
    const plain = cols[0];
    const [e0, e1] = tier ?? [0, 1];
    const kind = KIND[k];
    const parts = levels(k, e0, e1);
    const rows = parts.length === 1 && !tier ? [[e0, (e0 + e1) / 2, parts[0][2]], [(e0 + e1) / 2, e1, parts[0][2]]] : parts;
    rows.forEach(([a, b, hex], r) => {
      const at = (e) => from.map((p, i) => lerp3(p, to[i], (e - e0) / Math.max(1e-6, e1 - e0)));
      const [lo, hi] = [at(a), at(b)];
      for (let i = 0; i < from.length - 1; i++) {
        const s = src(i);
        const base = hex ?? s ?? cols[Math.floor(i / mul) % cols.length] ?? plain;
        const tone = hex == null && s != null ? base : toned(base, k, s, i);
        m.strip([lo[i], lo[i + 1]], [hi[i], hi[i + 1]], r && rows.length > 1 && !Array.isArray(colorOf(k)) ? mix(tone, 0xffffff, 0.07) : tone, kind, a, b);
      }
    });
    if (tier && e0 > 0.02) return;
    for (const [, u, e, r, hx, ring] of (S.fs ?? []).filter((f) => f[0] === k)) {
      const f = u * (from.length - 1);
      const i = Math.min(from.length - 2, Math.floor(f));
      const o = lerp3(lerp3(from[i], from[i + 1], f - i), lerp3(to[i], to[i + 1], f - i), e);
      for (const s of [1, -1]) for (const [rr, col2, z] of ring ? [[r * 1.45, ring, 0.002], [r, hx, 0.004]] : [[r, hx, 0.002]]) for (let j = 0; j < 9; j++) {
        const p = (n) => [o[0] + Math.cos((n / 9) * Math.PI * 2) * rr, o[1] + Math.sin((n / 9) * Math.PI * 2) * rr, o[2] + s * z];
        m.tri([o[0], o[1], o[2] + s * z], p(j), p(j + 1), col2, kind, e, e, e);
      }
    }
  };
  const tierRoot = {}; // 段に分けたひれの倍率は、いちばん下の付け根から掛ける
  for (const f of O.fins) if (f.tier && !own.has(f.k)) (tierRoot[f.k] ??= []).push(...f.base.concat(f.outer).map(M));
  /** 重ねた段の付け根を、下の段へ少しもぐらせる（段の間に隙間を作らない） */
  const tuck = (p, f) => (!f.tier || f.tier[0] < 0.02 ? p : f.k === 'C' ? [p[0] + 0.01, p[1], p[2]] : [p[0], p[1] + (f.k === 'D' ? -0.012 : 0.012), p[2]]);
  for (const f of O.fins) {
    if (skip.includes(f.k) || (S.hammer && f.base.every((p) => O.x0 - p[0] < O.L * 0.14))) continue; // シュモクザメの頭は fishFace.js で作る
    const k = finK(f.k);
    const grow = (p, b) => {
      if (k === 1) return p;
      if (!f.tier) return lerp3(b, p, k);
      if (f.k === 'C') { const x = Math.max(...tierRoot.C.map((r) => r[0])); return [x + (p[0] - x) * k, p[1] * k, p[2]]; }
      const t = clamp((O.x0 - p[0]) / O.L);
      const y = (f.k === 'D' ? O.top(t) : O.bot(t)) * h;
      return [p[0], y + (p[1] - y) * k, p[2]];
    };
    for (const side of f.pair ? [1, -1] : [1]) {
      const flip = (p) => [p[0], p[1], p[2] * side];
      const base = f.base.map(M);
      sheet(f.k, base.map((b) => flip(tuck(grow(b, b), f))), f.outer.map((p, i) => flip(grow(M(p), base[i]))), f.cols, f.tier);
    }
  }
  // 立体のひれ（胸びれなど。左右の面がデータに入っている）
  const root = {};
  for (const p of O.plates) for (const s of [1, -1]) {
    const l = [...p.a, ...p.b].map(M).filter((v) => v[2] * s >= 0);
    if (l.length) (root[p.k + s] ??= []).push(...l);
  }
  const hub = Object.fromEntries(Object.entries(root).map(([key, l]) => { const s = key.endsWith('-1') ? -1 : 1; const z = Math.min(...l.map((v) => v[2] * s)); const near = l.filter((v) => v[2] * s < z + 0.02); const o = near.reduce((a, v) => a.map((n, i) => n + v[i] / near.length), [0, 0, 0]); return [key, { o, r: Math.max(0.01, ...l.map((v) => Math.hypot(v[0] - o[0], v[1] - o[1], v[2] - o[2]))) }]; }));
  for (const p of O.plates) {
    if (skip.includes(p.k)) continue;
    const mz = [...p.a, ...p.b].reduce((s, v) => s + v[2], 0);
    const { o, r } = hub[p.k + (mz < 0 ? -1 : 1)] ?? hub[p.k + 1] ?? hub[p.k + -1];
    const jaw = p.k === 'J';
    const k = jaw ? 1 : finK(p.k);
    const lip = jaw && S.c && !O.topView && lum(p.hex) < 0.8 ? mix(hexAt(clamp(p.t, 0.03, 1), 0.62), 0x1a0c0a, lum(p.hex) < 0.22 ? 0.66 : 0.14) : null;
    const col = jaw ? lip : colorOf(p.k);
    const T = (v) => clamp(Math.hypot(v[0] - o[0], v[1] - o[1], v[2] - o[2]) / r);
    const [A, B] = [p.a, p.b].map((l) => l.map((v) => lerp3(o, M(v), k)));
    for (let i = 0; i < A.length - 1; i++) for (const [a, b, d] of [[A[i], A[i + 1], B[i]], [A[i + 1], B[i + 1], B[i]]]) {
      const e = (T(a) + T(b) + T(d)) / 3 / k;
      const hex = jaw ? lip ?? p.hex : col == null ? p.hex : toned(Array.isArray(col) ? (e > (col[2] ?? 0.6) ? col[1] : col[0]) : col, p.k, p.hex, i);
      m.sheet(a, b, d, hex, KIND[p.k] ?? 0, T(a), T(b), T(d));
    }
  }
  // 棘・糸のように伸びたすじ
  for (const r of skip.includes('R') ? [] : O.rays) for (const side of r.pair ? [1, -1] : [1]) {
    const [a, c, b] = [r.a, r.m, r.b].map(M).map((p) => [p[0], p[1], p[2] * side]);
    const k = finK(r.pair ? 'P' : 'D');
    const p2 = lerp3(a, b, k);
    const p1 = lerp3(a, c, k);
    const hexes = S.f?.R ? [S.f.R].flat() : colorOf(r.pair ? 'P' : 'D') != null && S.c ? [colorOf(r.pair ? 'P' : 'D')].flat().slice(0, 2).filter((v) => v > 1) : r.cols;
    const pt = (u) => [0, 1, 2].map((i) => (1 - u) ** 2 * a[i] + 2 * u * (1 - u) * p1[i] + u * u * p2[i]);
    const N = 4;
    const edge = (u) => { const [p, n0, n1] = [pt(u), pt(Math.max(0, u - 0.05)), pt(Math.min(1, u + 0.05))]; const [dx, dy] = [n1[0] - n0[0], n1[1] - n0[1]]; const l = Math.hypot(dx, dy) || 1; const w = r.w * lerp(1, 0.28, u); return [[p[0] - (dy / l) * w, p[1] + (dx / l) * w, p[2]], [p[0] + (dy / l) * w, p[1] - (dx / l) * w, p[2]]]; };
    for (let i = 0; i < N; i++) m.strip(edge(i / N), edge((i + 1) / N), hexes[i % hexes.length], r.pair ? KIND.P : KIND.D, i / N, (i + 1) / N);
  }
}
