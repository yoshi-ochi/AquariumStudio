import * as THREE from 'three';
import { rand } from '../../../src/decor/wood/noise.js';
import { buildTubes } from './tubeMesh.js';

/**
 * Space colonization（Runions ほか 2007）を自前で書いたもの。依存なし。
 * 「引き寄せる点の雲」の形で枝ぶりが決まるので、根張り・アーチ・倒木も雲の置き方だけで作れる。
 */
function grow({ start, dir, attractors, D = 0.03, di = 0.25, dk = 0.05, tropism = new THREE.Vector3(), r, maxIter = 400 }) {
  const nodes = [{ p: start.clone(), parent: -1, children: [] }];
  const att = attractors.map((a) => a.clone());
  const step = (pi, d) => {
    const n = { p: nodes[pi].p.clone().addScaledVector(d, D), parent: pi, children: [] };
    nodes[pi].children.push(nodes.length);
    nodes.push(n);
  };
  // 雲に届くまで幹をまっすぐ伸ばす
  const d0 = dir.clone().normalize();
  for (let k = 0; k < 80 && !att.some((a) => a.distanceTo(nodes[nodes.length - 1].p) < di); k++) step(nodes.length - 1, d0);
  for (let it = 0; it < maxIter && att.length; it++) {
    const pull = new Map();
    for (const a of att) {
      let best = -1, bd = di;
      for (let i = 0; i < nodes.length; i++) {
        const dd = nodes[i].p.distanceTo(a);
        if (dd < bd) (bd = dd), (best = i);
      }
      if (best < 0) continue;
      const v = pull.get(best) ?? new THREE.Vector3();
      pull.set(best, v.add(a.clone().sub(nodes[best].p).normalize()));
    }
    if (!pull.size) break;
    const before = nodes.length;
    for (const [i, v] of pull) {
      v.normalize().add(tropism);
      if (v.lengthSq() < 1e-6) v.set(r() - 0.5, r() - 0.5, r() - 0.5);
      v.x += (r() - 0.5) * 0.15;
      v.z += (r() - 0.5) * 0.15;
      step(i, v.normalize());
    }
    for (let j = att.length - 1; j >= 0; j--) {
      for (let i = before; i < nodes.length; i++) if (nodes[i].p.distanceTo(att[j]) < dk) { att.splice(j, 1); break; }
    }
  }
  return nodes;
}

/** 先から根元へ太さを足していく（パイプモデル＋長さによる先細り） */
function radii(nodes, { rTip = 1, taper = 0.02, n = 2.4, rBase = 0.08, rMin = 0.32 }) {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const c = nodes[i].children;
    nodes[i].r = c.length ? Math.pow(c.reduce((s, j) => s + Math.pow(nodes[j].r, n), 0), 1 / n) + taper : rTip;
  }
  const k = rBase / nodes[0].r;
  // 流木は細い枝が折れて残らないので、先も太さの rMin 倍より細くしない
  nodes.forEach((q) => (q.r = Math.max(q.r * k, rBase * rMin)));
}

/** ジグザグをならす（根元は動かさない） */
function smooth(nodes, iter = 3) {
  for (let t = 0; t < iter; t++) {
    const np = nodes.map((q) => q.p.clone());
    nodes.forEach((q, i) => {
      if (q.parent < 0 || !q.children.length) return;
      const c = q.children.reduce((s, j) => s.add(nodes[j].p), new THREE.Vector3()).divideScalar(q.children.length);
      np[i].copy(q.p).multiplyScalar(2).add(nodes[q.parent].p).add(c).divideScalar(4);
    });
    nodes.forEach((q, i) => q.p.copy(np[i]));
  }
}

/** 骨組みを、いちばん太い子に続く「枝の列」に分ける */
function chains(nodes, minPts = 3) {
  const out = [], queue = [{ from: -1, first: 0 }];
  while (queue.length) {
    const { from, first } = queue.shift();
    const pts = from >= 0 ? [{ p: nodes[from].p, r: nodes[first].r }] : [];
    let cur = first;
    for (;;) {
      pts.push({ p: nodes[cur].p, r: nodes[cur].r });
      const c = [...nodes[cur].children].sort((a, b) => nodes[b].r - nodes[a].r);
      if (!c.length) break;
      c.slice(1).forEach((j) => queue.push({ from: cur, first: j }));
      cur = c[0];
    }
    if (from < 0 || pts.length >= minPts) out.push({ pts, capStart: from < 0 });
  }
  return out;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function cloud(r, n, fn) {
  const out = [];
  for (let i = 0; i < n * 20 && out.length < n; i++) {
    const p = fn(r);
    if (p) out.push(p);
  }
  return out;
}
const inBall = (r, c, rx, ry, rz) => V(c.x + (r() * 2 - 1) * rx, c.y + (r() * 2 - 1) * ry, c.z + (r() * 2 - 1) * rz);
const jitter = (r, p, s) => p.add(V((r() - 0.5) * s, (r() - 0.5) * s, (r() - 0.5) * s));

/** 形ごとの雲と伸ばし方。座標は幅1の箱で、高さ・奥行きは def.size の比に合わせてある（あとで def.size に合わせる） */
const FORMS = {
  branch: (r) => [{ // 斜めに伸びる幹から、先の方で枝が扇のように開く
    start: V(-0.45, 0, 0), dir: V(0.9, 0.6, 0), D: 0.04, dk: 0.07, prune: 5,
    attractors: cloud(r, 130, () => {
      const t = 0.3 + r() * 0.7, rad = 0.06 + t * 0.32, a = r() * Math.PI * 2, q = Math.sqrt(r()) * rad;
      return V(-0.45 + t * 0.95 + Math.cos(a) * q * 0.6, t * 0.55 + Math.sin(a) * q * 0.4, (r() * 2 - 1) * rad * 0.65);
    }),
    tropism: V(0, 0.05, 0), rad: { rTip: 1.5, taper: 0.035, rBase: 0.09 },
  }],
  root: (r) => [
    { // 根：株の下から床に沿って四方へ
      start: V(0, 0.3, 0), dir: V(0, -1, 0),
      attractors: cloud(r, 300, () => { const a = r() * Math.PI * 2, d = 0.12 + r() * 0.45; return V(Math.cos(a) * d, r() * 0.1, Math.sin(a) * d * 0.9); }),
      tropism: V(0, -0.08, 0), di: 0.3, prune: 5, rad: { rTip: 1, taper: 0.04, rBase: 0.09 },
    },
    { // 株：太く短く、折れた枝が少し
      start: V(0, 0.02, 0), dir: V(0.05, 1, 0),
      attractors: cloud(r, 18, () => inBall(r, V(0.04, 0.45, 0), 0.18, 0.08, 0.14)),
      tropism: V(0, 0.2, 0), di: 0.3, dk: 0.08, prune: 4, rad: { rTip: 2.5, taper: 0.05, rBase: 0.1 },
    },
  ],
  arch: (r) => [{
    start: V(-0.5, 0, 0), dir: V(0.3, 1, 0), D: 0.025, di: 0.2,
    attractors: [
      ...cloud(r, 380, () => { const t = r(); return jitter(r, V(-0.5 + t, Math.sin(t * Math.PI) * 0.46, Math.sin(t * 9) * 0.04), 0.07); }),
      ...cloud(r, 40, () => inBall(r, V(0.05, 0.5, 0.12), 0.12, 0.06, 0.05)),
    ],
    rad: { rTip: 2, taper: 0.02, rBase: 0.065 },
  }],
  log: (r) => [{
    start: V(-0.55, 0.075, 0), dir: V(1, 0.02, 0), di: 0.3,
    attractors: [
      ...cloud(r, 260, () => jitter(r, V(-0.5 + r() * 1.05, 0.075, 0), 0.04)),
      ...cloud(r, 30, () => inBall(r, V(-0.12, 0.2, 0.06), 0.05, 0.05, 0.04)),
      ...cloud(r, 25, () => inBall(r, V(0.3, 0.17, -0.1), 0.05, 0.04, 0.05)),
    ],
    rad: { rTip: 4, taper: 0.02, rBase: 0.075, rMin: 0.7 },
  }],
  twist: (r) => [{
    start: V(0, 0, 0.22), dir: V(0.3, 1, 0), D: 0.025,
    attractors: [
      ...cloud(r, 360, () => { const t = r(); return jitter(r, V(Math.sin(t * 5.5) * 0.3, t, Math.cos(t * 5.5) * 0.22), 0.1); }),
      ...cloud(r, 40, () => inBall(r, V(0.25, 0.68, -0.38), 0.1, 0.1, 0.1)),
    ],
    rad: { rTip: 1.5, taper: 0.025, rBase: 0.07 },
  }],
};

/** 骨組み（枝の列）だけを返す。realWood.js でも使う */
export function spaceColonySkeleton(kind, seed = 1, { smoothIter = 3 } = {}) {
  const r = rand(seed * 7919 + 3);
  const all = [];
  for (const g of (FORMS[kind] ?? FORMS.branch)(r)) {
    const nodes = grow({ ...g, r });
    radii(nodes, g.rad);
    smooth(nodes, smoothIter);
    all.push(...chains(nodes, g.prune ?? 3));
  }
  return all;
}

export function spaceColonyGeometry(kind, seed = 1) {
  return buildTubes(spaceColonySkeleton(kind, seed), { rRef: 0.06 });
}
