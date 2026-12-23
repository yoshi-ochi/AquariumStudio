import { Unit, V, at, rgb, mix, stick, disc, bead } from './floraKit.js';
import { TAU, clamp, smooth, foot, lump, rock } from './slugHostParts.js';

/**
 * 岩を覆うカイメン（群体ボヤも同じ作り）。種で違う質感（tex）を、三角格子の面の高さと色で作り分ける。
 *   cone 円錐の突起がテントのように面を引っぱり上げる（角質海綿） / film うすくなめらかな膜（patch：岩の見える破れ目）
 *   lobe 丸くふくらんだこぶ / fold 曲がりくねった畝
 * 共通の値：c [暗色, 中間の色, 明色, 穴の色]、gap 格子の間隔、bump 大きなうねり、mott まだらの強さ、
 *   osc 出水口の数・oscR 半径・rim 縁の高さ・oscGap 間隔、pore 細かい穴の数、grain 付いた砂粒の数
 */
const TEX = {
  cone(o, r, f) { // 頂点を選んで尖らせる。隣の頂点は裾として少しだけ上がる
    const tips = pick(f, r, o.coneGap ?? 0.17, 0.25);
    for (const v of tips) { v.y += (o.amp ?? 0.075) * (0.75 + r() * 0.5); v.s = 1; for (const n of v.near) { n.y += (o.amp ?? 0.075) * 0.22; n.s = Math.max(n.s, 0.6); } }
  },
  film(o, r, f) {
    for (const v of f.pts) {
      const gapN = Math.sin(v.x * 5.2 + f.k) * Math.cos(v.z * 4.6 - f.k * 1.7) + 0.5 * Math.sin(v.x * 11 - v.z * 9 + f.k);
      if (o.patch) v.y -= 0.16 * smooth(o.patch, o.patch + 0.35, gapN) * v.f; // 破れ目は岩の下へ沈める
    }
  },
  lobe(o, r, f) {
    const c = pick(f, r, o.cell ?? 0.36, -1);
    for (const v of f.pts) {
      const d = Math.min(...c.map((q) => Math.hypot(q.x - v.x, q.z - v.z))) / ((o.cell ?? 0.36) * 0.72);
      v.y += (o.amp ?? 0.13) * Math.sqrt(Math.max(0, 1 - d * d)) * v.f;
      v.s = 1 - clamp(d) ** 3;
    }
  },
  fold(o, r, f) {
    for (const v of f.pts) {
      const w = Math.sin((v.z * 0.9 + v.x * 0.35) * (o.freq ?? 19) + 3.2 * Math.sin(v.x * 3.1 + f.k) + 2.2 * Math.sin(v.z * 4.3 - v.x * 3.7));
      v.y += (o.amp ?? 0.05) * w * (0.3 + 0.7 * v.f);
      v.s = 0.5 + 0.5 * w;
    }
  },
};

/** 格子の頂点から、間隔 gap 以上あけて選ぶ。ウミウシの下（離れ具合が min 以下）は避ける */
function pick(f, r, gap, min) {
  const out = [];
  for (const v of f.pts.map((p) => [r(), p]).sort((a, b) => a[0] - b[0]).map((e) => e[1])) {
    if (v.near.length === 6 && v.f > min && v.t < 0.92 && out.every((q) => Math.hypot(q.x - v.x, q.z - v.z) > gap)) out.push(v);
  }
  return out;
}

/** 三角格子の頂点（輪郭は不ぞろい）と面 */
function lattice(R, gap, k, edge) {
  const N = Math.ceil((R * 1.25) / gap);
  const map = new Map();
  for (let j = -N; j <= N; j++) for (let i = -2 * N; i <= 2 * N; i++) {
    const x = (i + (j & 1) * 0.5) * gap;
    const z = j * gap * 0.866;
    const a = Math.atan2(z, x);
    const t = Math.hypot(x, z) / (R * (1 + edge * (Math.sin(a * 3 + k) * 0.6 + Math.sin(a * 7 - k * 2) * 0.4)));
    if (t < 1.06) map.set(`${i},${j}`, { x, z, t, y: 0, s: 0.4, f: foot(x, z), near: [] });
  }
  const tris = [];
  for (const [key, v] of map) {
    const [i, j] = key.split(',').map(Number);
    const o = j & 1;
    const g = (a, b) => map.get(`${a},${b}`);
    v.near = [g(i + 1, j), g(i - 1, j), g(i + o, j + 1), g(i + o - 1, j + 1), g(i + o, j - 1), g(i + o - 1, j - 1)].filter(Boolean);
    for (const [p, q] of [[g(i + o - 1, j + 1), g(i + o, j + 1)], [g(i + o, j + 1), g(i + 1, j)]]) if (p && q) tris.push([v, p, q]);
  }
  return { pts: [...map.values()], tris, k };
}

export function sponge(r, o) {
  const u = new Unit();
  rock(u, r, { R: 2.1 });
  const [lo, mid, hi, pit] = o.c.map((h) => rgb(h));
  const k = o.k ?? 2;
  const f = lattice(o.R ?? 1.2, o.gap ?? 0.07, k, o.edge ?? 0.1);
  const tone = (s) => (s < 0.5 ? mix(lo, mid, s * 2) : mix(mid, hi, s * 2 - 1));
  for (const v of f.pts) {
    v.x += (r() - 0.5) * f.pts.length ** -0.5 * 0.5; // 格子の目をくずす
    v.z += (r() - 0.5) * f.pts.length ** -0.5 * 0.5;
    v.y = lump(v.x, v.z, k) * (o.bump ?? 0.05) * v.f + (o.thick ?? 0.03) * smooth(0.5, 0.95, Math.hypot(v.x, v.z)) * v.f;
  }
  TEX[o.tex](o, r, f);
  for (const v of f.pts) {
    v.y -= 0.42 * smooth(0.78, 1.06, v.t) ** 1.5; // 縁は岩の中へ丸く落とす
    v.c = tone(clamp(v.s + lump(v.x * 1.3, v.z * 1.3, k + 4) * (o.mott ?? 0.2) + (r() - 0.5) * (o.noise ?? 0.14)));
  }
  for (const t of f.tris) for (const v of t) { u.pos.push(v.x, v.y, v.z); u.col.push(...v.c); u.sway.push(0); }

  // 面の上に付くもの：出水口・細かい穴・砂粒。格子の三角形の中心に、その面の向きで置く
  const spots = f.tris.map(([a, b, c]) => ({ a, b, c, p: V((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3), f: Math.min(a.f, b.f, c.f), t: Math.max(a.t, b.t, c.t) }))
    .filter((q) => q.f > 0.6 && q.t < 0.9 && q.p.y > -0.05).map((q) => [r(), q]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
  const used = [];
  const take = (n, gap, fn) => {
    for (const q of spots) {
      if (n <= 0) return;
      if (used.some((w) => w.p.distanceTo(q.p) < Math.max(gap, w.gap))) continue;
      const nrm = V(q.b.x - q.a.x, q.b.y - q.a.y, q.b.z - q.a.z).cross(V(q.c.x - q.a.x, q.c.y - q.a.y, q.c.z - q.a.z)).normalize();
      if (nrm.y < 0) nrm.negate();
      used.push({ p: q.p, gap });
      fn(q.p, nrm);
      n--;
    }
  };
  take(o.osc ?? 0, o.oscGap ?? 0.22, (p, n) => {
    const w = (o.oscR ?? 0.04) * (0.6 + r() * 0.8);
    const h = o.rim ?? 0.03;
    n.lerp(V(0, 1, 0), 0.5).normalize();
    u.add(stick(w * 1.8, w, h + 0.012, 8), (i, q, v) => mix(tone(0.45), tone(0.95), clamp(v.clone().sub(p).dot(n) / h)), at(p.clone().addScaledVector(n, -0.012), n));
    u.add(disc(w * 0.96, 8, 1), pit, at(p.clone().addScaledVector(n, h * 0.88), n));
  });
  take(o.pore ?? 0, 0.05, (p, n) => u.add(disc(0.006 + r() * 0.009, 5, 1), mix(pit, lo, r() * 0.3), at(p.clone().addScaledVector(n, 0.003), n)));
  take(o.grain ?? 0, 0.045, (p, n) => u.add(bead(), rgb([0xd8d2bc, 0xb8a888, 0x8a8468][Math.floor(r() * 3)]), at(p.clone().addScaledVector(n, 0.002), [0, r() * TAU, 0], 0.007 + r() * 0.01)));
  return { unit: u, seat: { y: 0 } };
}
