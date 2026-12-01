import * as THREE from 'three';
import { V, tube } from './creatureSlug.js';

/** 輪切り式のドーリス類（creatureSlugMantle.js）の部品：なめらかな表、面に貼る模様（斑・線）、触角、えら。 */
export const rnd = (i, row = 0) => (((Math.sin(i * 12.9898 + row * 78.233) * 43758.5453) % 1) + 1) % 1;

/** 表 [[t, 値], …] をなめらかにつなぐ関数にする（数だけなら一定） */
export function curve(pts) {
  if (typeof pts === 'number') return () => pts;
  const m = pts.map((p, i) => {
    const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
    return (b[1] - a[1]) / (b[0] - a[0] || 1);
  });
  return (t) => {
    if (t <= pts[0][0]) return pts[0][1];
    if (t >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
    let i = 0;
    while (pts[i + 1][0] < t) i++;
    const h = pts[i + 1][0] - pts[i][0];
    const s = (t - pts[i][0]) / h;
    return (2 * s ** 3 - 3 * s * s + 1) * pts[i][1] + (s ** 3 - 2 * s * s + s) * h * m[i] + (-2 * s ** 3 + 3 * s * s) * pts[i + 1][1] + (s ** 3 - s * s) * h * m[i + 1];
  };
}

/**
 * 外套の面 P(t, v)（t：前 0 → 後ろ 1、v：中央 0 → ふち ±1）に模様を貼る道具。面からわずかに浮かせる。
 *   blob(t, v, r, 色, { sides, jag：輪郭のゆらぎ, sx・sz：前後・左右の伸び, raise：盛り上がり, cap：いぼの肩の輪の大きさ, top：いぼの上の色, seed, rot })　ふぞろいな形の斑
 *   streak([[t, v, 半幅], …], 色, { sub })　点をなめらかにつないだ、太さの変わる線
 */
export function decals(out, P) {
  const frame = (t, v) => {
    const p = P(t, v);
    const a = P(Math.min(1, t + 0.01), v).sub(P(Math.max(0, t - 0.01), v));
    const b = P(t, Math.min(1, v + 0.02)).sub(P(t, Math.max(-1, v - 0.02)));
    if (b.lengthSq() < 1e-10) b.set(0, 0, 1e-3);
    const n = new THREE.Vector3().crossVectors(b, a).normalize();
    if (n.y < 0) n.negate();
    return { p, n, la: a.length() / 0.02, lb: b.length() / 0.04 }; // la・lb：t・v を 1 動かしたときの長さ
  };
  const on = (t, v, lift) => {
    const f = frame(t, v);
    return f.p.addScaledVector(f.n, lift);
  };
  const blob = (t, v, r, hex, { sides = 7, jag = 0.22, sx = 1, sz = 1, lift = 0.0035, raise = 0, cap = 0, top: topHex = hex, seed = 0, rot = 0 } = {}) => {
    const f = frame(t, v);
    const at = (k, lf) => Array.from({ length: sides }, (_, i) => {
      const ang = (i / sides) * Math.PI * 2 + rot;
      const rr = r * k * (1 + jag * (rnd(i + seed * 7.3, seed + 1) - 0.5) * 2);
      return on(Math.min(1, Math.max(0, t + (Math.cos(ang) * rr * sx) / f.la)), Math.min(1, Math.max(-1, v + (Math.sin(ang) * rr * sz) / f.lb)), lf);
    });
    const ring = at(1, lift);
    const peak = f.p.clone().addScaledVector(f.n, lift + raise);
    if (!cap) {
      if (!raise && r < 0.012) for (let i = 1; i < sides - 1; i++) out.push([ring[0], ring[i], ring[i + 1], hex]); // 小さな平たい斑は、面を減らす
      else for (let i = 0; i < sides; i++) out.push([ring[i], ring[(i + 1) % sides], peak, hex]);
      return;
    }
    // 丸いいぼ：すそ（hex）から肩の輪へ上がり、上は平たい（top の色）
    const hi = at(cap, lift + raise * 0.8);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      out.push([ring[i], ring[j], hi[i], hex], [ring[j], hi[j], hi[i], hex], [hi[i], hi[j], peak, topHex]);
    }
  };
  const streak = (ctrl, hex, { sub = 3, lift = 0.004 } = {}) => {
    const at = (i) => ctrl[Math.min(ctrl.length - 1, Math.max(0, i))];
    const pts = [];
    for (let i = 0; i < ctrl.length - 1; i++) {
      for (let k = 0; k < sub; k++) {
        const s = k / sub;
        // Catmull-Rom（t・v・半幅をまとめてなめらかにする）
        pts.push([0, 1, 2].map((d) => 0.5 * (2 * at(i)[d] + (at(i + 1)[d] - at(i - 1)[d]) * s + (2 * at(i - 1)[d] - 5 * at(i)[d] + 4 * at(i + 1)[d] - at(i + 2)[d]) * s * s + (3 * at(i)[d] - at(i - 1)[d] - 3 * at(i + 1)[d] + at(i + 2)[d]) * s ** 3)));
      }
    }
    pts.push(ctrl[ctrl.length - 1]);
    const mid = pts.map(([t, v]) => frame(Math.min(1, Math.max(0, t)), Math.min(1, Math.max(-1, v))));
    const edge = pts.map(([, , w], j) => {
      const dir = mid[Math.min(pts.length - 1, j + 1)].p.clone().sub(mid[Math.max(0, j - 1)].p).normalize();
      const s = new THREE.Vector3().crossVectors(mid[j].n, dir).normalize().multiplyScalar(Math.max(0, w));
      const o = mid[j].p.clone().addScaledVector(mid[j].n, lift);
      return [o.clone().add(s), o.sub(s)];
    });
    for (let j = 0; j < edge.length - 1; j++) out.push([edge[j][0], edge[j + 1][0], edge[j + 1][1], hex], [edge[j][0], edge[j + 1][1], edge[j][1], hex]);
  };
  return { blob, streak, on };
}

/** 触角：柄の先が、ひだのあるこん棒形にふくらむ。cols = [柄, こん棒の下, 中, 先]。sheath があれば、根元に低いさやを付ける */
export function horn(out, base, dir, len, cols, { sides: n = 4, fat = 1, sheath = null } = {}) {
  const at = (t) => base.clone().addScaledVector(dir, len * t);
  const r = (x) => x * fat * (len / 0.15);
  if (sheath != null) tube(out, [[at(-0.04), r(0.017), sheath], [at(0.12), r(0.019), sheath]], n);
  tube(out, [[at(0), r(0.011), cols[0]], [at(0.3), r(0.012), cols[0]], [at(0.46), r(0.024), cols[1]], [at(0.58), r(0.019), cols[1]], [at(0.68), r(0.023), cols[2]], [at(0.8), r(0.015), cols[2]], [at(0.88), r(0.017), cols[3]], [at(1), 0, cols[3]]], n);
}

/**
 * えら：center から輪に並んで立つ葉。後ろを空け（open）、後ろへ傾き（back）、外へ開き（splay）、先は内へ曲がる。
 * cols = [軸の色2つ（1枚おき）, 先の色]。base があれば根元の色を変える。fine は葉の節を1つ増やす（大きなえら）
 */
export function gills(out, center, { n = 8, r = 0.028, len = 0.12, back = 0.45, open = 1.2, fat = 1, splay = 0.25, cols, base = null, fine = false }) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * (Math.PI * 2 - open); // 前を 0 として左右へ
    const d = V(Math.cos(a), 0, Math.sin(a));
    const l = len * (0.86 + 0.28 * rnd(i, 5)) * (0.85 + 0.15 * Math.cos(a));
    const p = (o, up) => center.clone().addScaledVector(d, r * o + splay * l * up).add(V(-back * l * up, l * up, 0));
    const c = cols[i % 2];
    tube(out, [[p(0.45, 0), 0.007 * fat, c], ...(base != null ? [[p(0.8, 0.22), 0.011 * fat, base]] : []), [p(1.25, 0.5), 0.016 * fat, c], ...(fine ? [[p(1.15, 0.8), 0.011 * fat, cols[(i + 1) % 2]]] : []), [p(0.75, 1), 0, cols[2]]]);
  }
}

/**
 * ひだの目立つ触角：柄の上に、dark と light の輪が交互に重なるこん棒（ひだ1枚ごとにふくらむ）。cols = [柄, ひだ, ひだのあいだ, 先]。
 * r はいちばん太い所の半径、n はひだの数、stem は柄の長さの割合、taper は先への細り方（1 に近いほど先がとがる）
 */
export function ridged(out, base, dir, len, r, [stalk, dark, light, tip = dark], { n = 5, sides = 4, stem = 0.3, taper = 0.5 } = {}) {
  const at = (t) => base.clone().addScaledVector(dir, len * t);
  const nodes = [[at(0), r * 0.55, stalk], [at(stem), r * 0.6, stalk]];
  for (let i = 0; i < n; i++) {
    const k = 1 - taper * (i / n) ** 1.5; // 先ほど細い
    nodes.push([at(stem + ((1 - stem) * (i + 0.5)) / (n + 0.6)), r * k, dark], [at(stem + ((1 - stem) * (i + 1)) / (n + 0.6)), r * k * 0.7, light]);
  }
  nodes.push([at(1), 0, tip]);
  tube(out, nodes, sides);
}
