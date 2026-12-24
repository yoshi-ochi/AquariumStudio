import { clamp, cross, lerp, rand, sub } from './kit.js';

/**
 * 面を模様の境目で切って塗り分ける。頂点は数の並び [x, y, z, t, v, …そのほかの値]（切った点は全部の値を直線で補うので、すき間ができない）。
 * 三角形は { p: [頂点×3], hex, tone（明るさの倍率）, side（1 左・-1 右・0 両方） }。
 */
const mixV = (a, b, u) => a.map((q, i) => q + (b[i] - q) * u);
const T = 3;
const V = 4;

/** 凸多角形 poly（[t, v] の並び）の内側を hex にする */
export function paintPoly(tris, poly, hex, side = 0) {
  const area = poly.reduce((s, [x, y], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; return s + x * y2 - x2 * y; }, 0);
  const pts = area < 0 ? [...poly].reverse() : poly;
  const [t0, t1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
  const [v0, v1] = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
  const out = [];
  const push = (ps, base, h) => {
    for (let i = 1; i < ps.length - 1; i++) {
      const [a, b, c] = [ps[0], ps[i], ps[i + 1]];
      if (Math.abs((b[T] - a[T]) * (c[V] - a[V]) - (c[T] - a[T]) * (b[V] - a[V])) < 2e-6) continue;
      out.push({ ...base, p: [a, b, c], hex: h });
    }
  };
  for (const tri of tris) {
    const q = tri.p;
    if ((side && tri.side && tri.side !== side) || Math.max(q[0][T], q[1][T], q[2][T]) <= t0 || Math.min(q[0][T], q[1][T], q[2][T]) >= t1 || Math.max(q[0][V], q[1][V], q[2][V]) <= v0 || Math.min(q[0][V], q[1][V], q[2][V]) >= v1) { out.push(tri); continue; }
    let inside = q;
    const rest = [];
    for (let i = 0; i < pts.length && inside.length > 2; i++) {
      const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
      const f = (p) => (b[0] - a[0]) * (p[V] - a[1]) - (b[1] - a[1]) * (p[T] - a[0]);
      const ds = inside.map(f);
      if (ds.every((d) => d >= -1e-7)) continue;
      const [ins, outs] = [[], []];
      inside.forEach((p, k) => {
        const n = (k + 1) % inside.length;
        if (ds[k] >= 0) ins.push(p);
        if (ds[k] <= 0) outs.push(p);
        if ((ds[k] > 0 && ds[n] < 0) || (ds[k] < 0 && ds[n] > 0)) { const m = mixV(p, inside[n], ds[k] / (ds[k] - ds[n])); ins.push(m); outs.push(m); }
      });
      rest.push(outs);
      inside = ins;
    }
    if (inside.length < 3) { out.push(tri); continue; }
    if (!rest.length) { out.push({ ...tri, hex }); continue; }
    for (const r of rest) if (r.length > 2) push(r, tri, tri.hex);
    push(inside, tri, hex);
  }
  return out;
}

/**
 * 帯 [t0, t1, v0, v1, 色, 傾き] を、縁が少しゆらぐ細切れの凸四角形にする。H は体高/体長（縦横の比）
 */
export function bandPolys([t0, t1, v0, v1, , lean = 0], H, rough = 1, most = 5) {
  const upright = t1 - t0 < (v1 - v0) * H;
  const n = Math.max(1, Math.min(most, Math.round(upright ? (v1 - v0) / 0.22 : (t1 - t0) / 0.16)));
  const wide = upright ? t1 - t0 : v1 - v0;
  const seed = Math.round(((t0 + t1) / 2) * 60) + Math.round(((v0 + v1) / 2) * 40) * 7;
  const amp = Math.min(upright ? 0.007 : 0.02, wide * 0.1) * rough;
  const open = upright ? [v0 <= 0.01, v1 >= 0.95] : [t0 <= 0.02, t1 >= 0.95]; // 体の端まで届く側は細らせない
  const edge = (i) => {
    const u = i / n;
    const mid = 1 - ((i === 0 && !open[0]) || (i === n && !open[1]) ? 0.4 : 0);
    const [a, b] = [(rand(seed, i) - 0.5) * 2 * amp, (rand(seed, i + 31) - 0.5) * 2 * amp];
    if (upright) { const v = lerp(v0, v1, u); const c = (t0 + t1) / 2 + lean * (v - 0.5); const r = (wide / 2) * mid; return [[c - r + a, v], [c + r + b, v]]; }
    const t = lerp(t0, t1, u);
    const c = (v0 + v1) / 2;
    const r = (wide / 2) * mid;
    const flat = (q, e, lim) => (Math.abs(lim - e) < 0.011 ? lim : q); // 背や腹の端に接する帯は端まで塗る
    return [[t + lean * (v0 - 0.5), flat(c - r + a, v0, 0)], [t + lean * (v1 - 0.5), flat(c + r + b, v1, 1)]];
  };
  return Array.from({ length: n }, (_, i) => { const [p, q] = [edge(i), edge(i + 1)]; return [p[0], p[1], q[1], q[0]]; });
}

/** 丸い斑（縁は少しいびつ）。r は全長に対する半径、L 体長、H その場所の体高 */
export function spotPoly(t, v, r, L, H, n = 9) {
  const ps = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.3; const k = r * (0.94 + rand(Math.round(t * 97) + i, Math.round(v * 53)) * 0.12); return [t + (Math.cos(a) * k) / L, clamp(v + (Math.sin(a) * k) / H, -0.02, 1.02)]; });
  return ps;
}

/** 三角形の面積が 0 でないものだけを Mesh に積む。o(tri) は中（面を外へ向けるための点） */
export function emit(m, tris, shade, o) {
  for (const t of tris) {
    const [a, b, c] = t.p.map((p) => p.slice(0, 3));
    const n = cross(sub(b, a), sub(c, a));
    if (n[0] * n[0] + n[1] * n[1] + n[2] * n[2] < 1e-15) continue;
    m.out(o(t), a, b, c, shade(t.hex, t.tone ?? 1));
  }
}

/**
 * 明るさ tone を掛けた色。白に近い色は、上限で頭打ちになって黄色や水色へ転ばないように抑える
 * （陰影の焼き込みは HSL の彩度を保ったまま暗くするので、わずかな色味が強く出る）
 */
export function calm(hex, tone = 1) {
  const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  const [hi, lo] = [Math.max(...c), Math.min(...c)];
  const k = Math.min(tone, hi > 0 ? Math.max(1, 247 / hi) * (hi > 247 ? 247 / hi : 1) : 1);
  const mean = (hi + lo) / 2;
  const pale = mean > 190 ? 1 - 0.6 * Math.min(1, (mean - 190) / 50) : 1; // 淡い色ほど灰に寄せる
  return c.reduce((n, v) => n * 256 + Math.max(0, Math.min(255, Math.round((mean + (v - mean) * pale) * k))), 0);
}
