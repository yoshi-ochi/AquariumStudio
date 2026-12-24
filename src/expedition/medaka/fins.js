import { FIN } from '../finTag.js';
import { curve, lerp, sm } from './body.js';
import { shade } from './mesh.js';
import { gain, mix, rgb } from './paint.js';
import { ANAL, DORSAL } from './spec.js';

const rad = (d) => (d * Math.PI) / 180;
const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/**
 * 条の並び rays = [{ p 付け根, d 向き, len 長さ, br 枝分かれの段数, bend 後ろへの反り }] から、条（帯）と膜を作る。
 * N はひれの面の向き、web は膜が届く割合（数か、すき間ごとの関数）、hex はひれの色
 */
function addFan(ray, web, { rays, N, kind, webTo, hex, L, wave = 0, lite, split = 0, light = 1 }) {
  const max = Math.max(...rays.map((r) => r.len));
  const glow = L.finlight;
  const side = (i) => unit(cross(N, rays[i].d));
  const path = (i, v, off = 0) => {
    const r = rays[i];
    const e = side(i);
    let p = add(r.p, r.d, r.len * v);
    p = add(p, e, r.len * ((r.bend ?? 0) * v * v + off));
    return wave ? add(p, N, wave * r.len * Math.sin(i * 1.15 + v * 7.5) * v ** 1.6) : p;
  };
  // 縁のヒレ光・黒い縁取りは、先に近いほど濃い
  const tone = (v, k, i) => {
    let c = gain(rgb(typeof hex === 'function' ? hex(i, v) : hex), k);
    if (glow) c = mix(c, rgb(glow[1]), 0.92 * light * sm(1 - glow[0] * 2.2, 1 - glow[0] * 0.5, v));
    if (L.finedge) c = mix(c, rgb(L.finedge[1]), 0.85 * sm(1 - L.finedge[0] * 1.6, 1 - L.finedge[0] * 0.6, v));
    return c;
  };
  const nn = [Math.abs(N[0]) * 0.3 + 0.1, 0.45, Math.abs(N[2]) + 0.3];
  const lit = (c, g = 0.08) => shade(c, unit(nn), g);
  if (lite) {
    const rows = [0, 0.55, 1].map((v) => rays.map((r, i) => web.v(path(i, v * lerp(webTo, 1, 0.5)), lit(tone(v, i % 2 ? 0.94 : 1.04, i)), kind, (v * r.len) / max)));
    web.sheet(rows);
    return rays.length;
  }
  const strip = (i, v0, v1, o0, o1, w0, w1, steps) => {
    const e = side(i);
    for (const s of [-1, 1]) {
      const rows = Array.from({ length: steps + 1 }, (_, j) => {
        const q = j / steps;
        const v = lerp(v0, v1, q);
        const p = add(path(i, v, lerp(o0, o1, q)), N, s * 0.0007);
        // 節：分節ごとに、わずかに明暗をつける
        const c = lit(gain(tone(v, 1.12, i), v < 0.2 ? 1 : 1 - 0.09 * (Math.round(v * 22) % 2)), 0.16);
        const w = lerp(w0, w1, q);
        return [-w, w].map((k) => ray.v(add(p, e, k), c, kind, (v * rays[i].len) / max));
      });
      ray.sheet(rows);
    }
  };
  const W0 = 0.0015;
  rays.forEach((r, i) => {
    const br = (r.br ?? 0) + split;
    const spread = r.fan ?? 0.03;
    if (!br) return strip(i, 0, 1, 0, 0, W0, W0 * 0.34, 6);
    const b1 = split && !r.br ? 0.5 : 0.42;
    strip(i, 0, b1, 0, 0, W0 * 1.08, W0 * 0.8, 3);
    for (const s of [-1, 1]) {
      const b2 = br > 1 ? 0.7 : 1;
      strip(i, b1, b2, 0, s * spread * (br > 1 ? 0.55 : 0.8), W0 * 0.62, W0 * (br > 1 ? 0.5 : 0.26), 2);
      if (br > 1) for (const q of [-1, 1]) strip(i, b2, 1 - (q === s ? 0.03 : 0) * split, s * spread * 0.55, s * spread * 0.55 + q * spread * (0.42 + 0.35 * split), W0 * 0.42, W0 * 0.2, 2);
    }
  });
  for (let i = 0; i < rays.length - 1; i++) {
    const m = typeof webTo === 'function' ? webTo(i) : webTo;
    const rows = [0, 0.18, 0.4, 0.62, 0.82, 1].map((v) => [0, 0.5, 1].map((q) => {
      const k = v * (q === 0.5 ? m * 0.965 : m);
      const [a, b] = [path(i, k), path(i + 1, k)];
      return web.v([lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)], lit(tone(k, q === 0.5 ? 0.86 : 0.98, i)), kind, (k * lerp(rays[i].len, rays[i + 1].len, q)) / max);
    }));
    web.sheet(rows);
  }
  return rays.length;
}

/** 背びれ・尻びれ：体の正中の縁から立つ */
function median(body, spec, n, dir, long, wide) {
  const f = curve(spec.len.map((v, i) => [i / (spec.len.length - 1), v]));
  const size = body.SL * body.S.fin;
  return Array.from({ length: n }, (_, i) => {
    const v = i / (n - 1);
    const t = lerp(spec.base[0], spec.base[1], v);
    const s = body.sec(t);
    // 付け根の輪郭に垂直な向きから、後ろへ傾ける
    const e = body.sec(t + 0.01);
    const slope = Math.atan2((dir > 0 ? s.yt - e.yt : e.yb - s.yb), 0.01 * body.SL);
    const lean = rad(lerp(spec.lean[0] - (wide ? 34 : 0), spec.lean[1] + (wide ? 14 : 0), v)) + slope * 0.35;
    const grow = 1 + (long - 1) * (wide ? 1 : lerp(0.75, 1.1, v));
    return { p: [body.X(t), (dir > 0 ? s.yt - 0.003 : s.yb + 0.003), 0], d: [-Math.sin(lean), dir * Math.cos(lean), 0], len: f(v) * size * grow, bend: dir * 0.05 * Math.sqrt(long) };
  });
}

/** 尾びれ：主鰭条 上5・下6（両端は枝分かれしない）と、付け根の上下の副鰭条 */
function caudal(body, type, L) {
  const [cu, cl] = body.S.count.C;
  const n = cu + cl;
  const s = body.sec(1);
  const diamond = !!body.S.mirror;
  const Lc = (diamond || type.tail === 'lobes' ? 1 - body.SL : Math.min(1 - body.SL, 0.17 * body.S.fin)) * (type.tail === 'lobes' ? 0.98 : type.tail === 'fan' ? 0.95 : 0.98);
  const span = body.SL * body.S.fin * (diamond ? (type.long[2] > 1.3 ? 0.3 : 0.25) : { cut: 0.235, lobes: 0.3, fan: 0.335 }[type.tail]) * (type.wide ? 1.1 : 1);
  const mid = (s.yt + s.yb) / 2;
  const rays = Array.from({ length: n }, (_, i) => {
    const e = 1 - (2 * i) / (n - 1);
    const k = Math.abs(e);
    const p = [body.X(0.992), mid + (e * (s.yt - s.yb)) / 2.12, 0];
    let [x, y] = [Lc * (0.99 - 0.05 * k ** 3), (span / 2) * e];
    if (diamond) [x, y] = [Lc * (0.44 + 0.56 * (1 - k ** 1.25)), (span / 2) * Math.sign(e) * k ** 0.9];
    else if (type.tail === 'lobes') x = Lc * (0.74 + 0.26 * k ** 2);
    else if (type.tail === 'fan') [x, y] = [Lc * (1 - 0.27 * k ** 2.3), ((span / 2) * Math.sin(e * 1.2)) / Math.sin(1.2)];
    const d = [body.X(1) - x - p[0], mid + y - p[1], 0];
    const outer = i === 0 || i === n - 1;
    return { p, d: unit(d), len: Math.hypot(...d), br: outer ? 0 : 2, fan: 0.036, bend: 0 };
  });
  const pro = [1, -1].flatMap((q) => Array.from({ length: body.S.count.pro[q > 0 ? 0 : 1] }, (_, i) => {
    const t = 0.988 - i * 0.009;
    const c = body.sec(t);
    return { p: [body.X(t), q > 0 ? c.yt - 0.002 : c.yb + 0.002, 0], d: unit([-1, q * 0.3, 0]), len: Lc * (0.44 - i * 0.075) * (diamond ? 0.6 : 0.8) };
  }));
  return { rays, pro, L };
}

/** 胸びれ・腹びれ：左右1対。付け根から後ろへ、外へ開く */
function paired(body, side, { t, r0, r1, n, len, up, down, out, br }) {
  const rays = Array.from({ length: n }, (_, i) => {
    const v = i / (n - 1);
    const p = body.at(t + 0.006 * v, body.row(t, lerp(r0, r1, v)), side, 0.0002).p;
    const a = rad(lerp(up, down, v));
    const d = unit([-Math.cos(a), Math.sin(a), side * Math.tan(rad(out)) * (1 - 0.25 * v)]);
    return { p, d, len: len * body.SL * body.S.fin * (0.72 + 0.28 * Math.sin(Math.PI * (0.18 + 0.62 * (1 - v)))) * (1 - 0.3 * v ** 2), br: br && i > 0 && i < n - 1 ? 1 : 0, bend: 0 };
  });
  return { rays, N: unit(cross(rays[0].d, rays[n - 1].d)) };
}

/** 全部のひれ。数えた条の数を返す */
export function addFins(ray, web, body, L, type, wideN, lite) {
  const n = body.S.count;
  const [ld, la, , lp, lv] = type.long;
  const F = L.fins;
  const up = [0, 0, 1];
  const base = { L, lite, wave: type.wave ? 0.09 : 0, split: type.split ?? 0 };
  const count = { P: 0, V: 0 };
  const D = (type.wide && wideN.D) || n.D;
  const A = (type.wide && wideN.A) || n.A;
  if (!L.nodorsal) {
    const rays = median(body, body.S.mirror ? { ...ANAL } : DORSAL, D, 1, body.S.mirror ? la : ld, type.wide);
    // オスの背びれ：最後の2本の間の膜は深く切れ込む（ミナミメダカ）
    count.D = addFan(ray, web, { ...base, rays, N: up, kind: FIN.DORSAL, webTo: lite ? type.web : (i) => (!body.S.mirror && !type.split && i === D - 2 ? 0.6 : type.web), hex: F.d });
  } else count.D = 0;
  count.A = addFan(ray, web, { ...base, rays: median(body, ANAL, A, -1, la, type.wide), N: up, kind: FIN.ANAL, webTo: type.web, hex: F.a });
  const { rays, pro } = caudal(body, type, L);
  count.C = addFan(ray, web, { ...base, rays, N: up, kind: FIN.CAUDAL, webTo: type.tail === 'lobes' ? 0.8 : 0.975, hex: F.t, split: 0 });
  if (!lite) for (const half of [pro.slice(0, n.pro[0]), pro.slice(n.pro[0])]) addFan(ray, web, { ...base, wave: 0, split: 0, rays: half, N: up, kind: FIN.BODY, webTo: 0.9, hex: F.t, light: 0 });
  count.pro = [n.pro[0], n.pro[1]];
  for (const side of [1, -1]) {
    const p = paired(body, side, { t: body.HL + 0.018, r0: -0.9, r1: 1.0, n: n.P, len: 0.192 * lp, up: 30, down: -24, out: 34, br: true });
    const v = paired(body, side, { t: 0.49, r0: 5.1, r1: 5.75, n: n.V, len: 0.115 * lv, up: -14, down: -46, out: 12, br: true });
    count.P = addFan(ray, web, { ...base, wave: 0, split: 0, rays: p.rays, N: p.N, kind: FIN.PAIRED, webTo: Math.max(0.9, type.web), hex: F.p, light: lp > 1 ? 0.6 : 0.3 });
    count.V = addFan(ray, web, { ...base, wave: 0, split: 0, rays: v.rays, N: v.N, kind: FIN.PELVIC, webTo: type.web, hex: F.v, light: 0.6 });
  }
  return count;
}
