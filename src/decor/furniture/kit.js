import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * 家具・置き物の組み立て道具。部品を頂点色つきで足していき、最後に質感（bin）ごとの1メッシュへまとめる。
 * 1点の描画は「使った質感の数＋絵（art）の数」だけで済む。形は定義ごとに1回だけ作り、置いた数だけ使い回す（index.js）。
 * 単位は m。正面は +z、底は y=0。箱と円柱の y は底の高さ（回転の軸も底の中心）、球・輪は中心。
 * 色は 0xrrggbb か [下の色, 上の色]。向きは { rx, ry, rz }、大きさは { s }、質感は { m }。
 */
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o });
const basic = (o) => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o });
const BINS = {
  solid: std(),
  gloss: std({ roughness: 0.25 }),
  metal: std({ roughness: 0.35, metalness: 0.4 }),
  rock: std({ roughness: 0.95, flatShading: true }),
  sheet: std({ side: THREE.DoubleSide }), // 布・葉など裏も見える薄い面
  glow: basic({ side: THREE.DoubleSide }),
  glass: std({ roughness: 0.08, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }),
  ice: std({ roughness: 0.12, transparent: true, opacity: 0.72, depthWrite: false, flatShading: true }),
  mist: basic({ transparent: true, opacity: 0.16, depthWrite: false }),
  aurora: basic({ transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
};
for (const m of Object.values(BINS)) m.userData.shared = true;
const NO_SHADOW = new Set(['glow', 'glass', 'ice', 'mist', 'aurora']);
const SEE_THROUGH = new Set(['glass', 'ice', 'mist', 'aurora']);

const v3 = (p) => new THREE.Vector3(...p);
const matrixOf = (x, y, z, { rx = 0, ry = 0, rz = 0, s = 1 }) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, y, z),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
  Array.isArray(s) ? v3(s) : new THREE.Vector3(s, s, s),
);
export const times = (n, fn) => {
  for (let i = 0; i < n; i++) fn(i, n);
};
/** 決まった並びの乱数（同じ家具はいつも同じ形） */
export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

export class Kit {
  constructor() {
    this.bins = {};
    this.arts = [];
    this.world = new THREE.Matrix4();
  }

  /** 部品の座標系を移して組む（中の部品がまとめて動く） */
  at(x, y, z, o, fn) {
    const prev = this.world;
    this.world = prev.clone().multiply(matrixOf(x, y, z, o));
    fn(this);
    this.world = prev;
  }

  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const n = geo.attributes.position.count;
    if (!geo.attributes.color) {
      const [a, b] = (Array.isArray(color) ? color : [color, color]).map((c) => new THREE.Color(c));
      geo.computeBoundingBox();
      const { min, max } = geo.boundingBox;
      const col = new Float32Array(n * 3);
      const c = new THREE.Color();
      for (let i = 0; i < n; i++) c.lerpColors(a, b, (geo.attributes.position.getY(i) - min.y) / (max.y - min.y || 1)).toArray(col, i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(name)) geo.deleteAttribute(name);
    if (!geo.index) geo.setIndex([...Array(n).keys()]);
    geo.clearGroups();
    geo.applyMatrix4(matrixOf(x, y, z, o)).applyMatrix4(this.world);
    (this.bins[o.m ?? 'solid'] ??= []).push(geo);
    return this;
  }

  box(w, h, d, c, x, y, z, o) {
    return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), c, x, y, z, o);
  }

  /** 角の丸い箱（クッション・機械の箱） */
  soft(w, h, d, c, x, y, z, o = {}) {
    return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(o.r ?? 0.04, w / 2.01, h / 2.01, d / 2.01)).translate(0, h / 2, 0), c, x, y, z, o);
  }

  /** 円柱。o.top：上の半径、o.seg：角の数、o.open：ふた無し */
  cyl(r, h, c, x, y, z, o = {}) {
    return this.add(new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg ?? 16, 1, !!o.open).translate(0, h / 2, 0), c, x, y, z, o);
  }

  ball(r, c, x, y, z, o = {}) {
    return this.add(new THREE.SphereGeometry(r, o.seg ?? 14, o.rows ?? 10), c, x, y, z, o);
  }

  /** 半球（上半分） */
  dome(r, c, x, y, z, o = {}) {
    return this.add(new THREE.SphereGeometry(r, o.seg ?? 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z, o);
  }

  /** 輪。立った向き（穴が z を向く）。寝かせるときは rx: Math.PI / 2 */
  ring(R, r, c, x, y, z, o = {}) {
    return this.add(new THREE.TorusGeometry(R, r, o.rs ?? 8, o.seg ?? 24, o.arc ?? Math.PI * 2), c, x, y, z, o);
  }

  /** 2点を結ぶ棒 */
  rod(a, b, r, c, o = {}) {
    const [A, B] = [v3(a), v3(b)];
    const dir = B.clone().sub(A);
    const geo = new THREE.CylinderGeometry(o.top ?? r, r, dir.length(), o.seg ?? 8).translate(0, dir.length() / 2, 0);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    return this.add(geo, c, ...a, { m: o.m });
  }

  /** 点を通るなめらかな管 */
  tube(pts, r, c, o = {}) {
    return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v3), !!o.closed), o.n ?? pts.length * 4, r, o.seg ?? 6, !!o.closed), c, 0, 0, 0, { m: o.m });
  }

  /** ろくろの形 profile = [[半径, 高さ], …]（下から上へ） */
  lathe(profile, c, x, y, z, o = {}) {
    return this.add(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), o.seg ?? 20), c, x, y, z, o);
  }

  /** 平たい形 pts = [[x, y], …] に厚みを付ける（正面が +z） */
  slab(pts, t, c, x, y, z, o = {}) {
    const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
    for (const h of o.holes ?? []) s.holes.push(new THREE.Path().absarc(h[0], h[1], h[2], 0, Math.PI * 2, true));
    return this.add(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -t / 2), c, x, y, z, o);
  }

  /** 曲面 fn(u, v) → [x, y, z]。c は色か (u, v) → 色 */
  surf(nu, nv, fn, c, x = 0, y = 0, z = 0, o = {}) {
    const pos = [];
    const col = [];
    const idx = [];
    const k = new THREE.Color();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      pos.push(...fn(i / nu, j / nv));
      k.set(typeof c === 'function' ? c(i / nu, j / nv) : c);
      col.push(k.r, k.g, k.b);
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i;
        idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return this.add(geo, 0, x, y, z, { m: 'sheet', ...o });
  }

  /** ごつごつした岩・氷のかたまり */
  rock(r, c, x, y, z, o = {}) {
    const geo = new THREE.IcosahedronGeometry(r, o.detail ?? 1);
    const p = geo.attributes.position;
    const seen = new Map(); // 同じ角は同じだけ動かす（すき間を作らない）
    const rand = rng(o.seed ?? 1);
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => n.toFixed(3)).join();
      if (!seen.has(key)) seen.set(key, 1 + (rand() - 0.5) * (o.rough ?? 0.35));
      p.setXYZ(i, ...[p.getX(i), p.getY(i), p.getZ(i)].map((n) => n * seen.get(key)));
    }
    geo.computeVertexNormals();
    return this.add(geo, c, x, y, z, { m: 'rock', ...o });
  }

  /**
   * 絵・文字の板（正面 +z）。draw(ctx, w, h) はキャンバスに描く。
   * o.lit：光る（明かりの影響を受けない）、o.both：裏からも見える、o.clear：描いていない所が透ける、o.px：1m あたりの画素
   */
  art(w, h, x, y, z, draw, o = {}) {
    const px = Math.min(o.px ?? 320, 640 / Math.max(w, h));
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * px);
    cv.height = Math.round(h * px);
    draw(cv.getContext('2d'), cv.width, cv.height);
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const opt = { map, side: o.both ? THREE.DoubleSide : THREE.FrontSide, ...(o.clear && { alphaTest: 0.5 }) };
    const material = o.lit ? new THREE.MeshBasicMaterial({ ...opt, toneMapped: false }) : new THREE.MeshStandardMaterial({ ...opt, roughness: 0.8 });
    material.userData.shared = true;
    const geo = new THREE.PlaneGeometry(w, h, o.bend ? 12 : 1, 1);
    if (o.bend) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, o.bend(p.getX(i) / w + 0.5, p.getY(i) / h + 0.5));
      geo.computeVertexNormals();
    }
    geo.applyMatrix4(matrixOf(x, y, z, o)).applyMatrix4(this.world);
    this.arts.push({ geo, material });
    return this;
  }

  /** まとめた部品 [{ geo, material, shadow, order }] */
  finish() {
    // 岩などの床より下は、床の面までつぶす
    for (const list of Object.values(this.bins)) for (const { attributes: { position: p } } of list) for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0);
    const out = Object.entries(this.bins).map(([bin, list]) => ({ geo: mergeGeometries(list), material: BINS[bin], shadow: !NO_SHADOW.has(bin), order: SEE_THROUGH.has(bin) ? 2 : 0 }));
    for (const list of Object.values(this.bins)) for (const g of list) g.dispose();
    out.push(...this.arts.map((a) => ({ ...a, shadow: false, order: 0 })));
    for (const p of out) p.geo.userData.shared = true;
    return out;
  }
}
