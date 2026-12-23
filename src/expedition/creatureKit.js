import * as THREE from 'three';

/** 組み立ての部品で共有する小さな道具（creatureSoft と、そこから分けた体形のファイルが使う） */
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

/** a から b へ伸びる細い円柱 */
export function rod(solid, r0, r1, a, b, hex, seg = 6) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const m = new THREE.Matrix4().compose(A.clone().lerp(B, 0.5), q, new THREE.Vector3(1, 1, 1));
  return solid(new THREE.CylinderGeometry(r1, r0, len, seg, 1), hex, m);
}

export function eyes(solid, x, y, z, r, hex = 0x0c1014) {
  return [-1, 1].map((s) => solid(new THREE.SphereGeometry(r, 7, 5), hex, at(x, y, s * z)));
}

/**
 * 曲がった管（触手・首・脚）。path(v) → [x, y, z]、radius(v)、color(v, a) → hex。
 * 断面は path の進む向きに直角な円。nu 本の縦の線、nv 個の輪
 */
export function tube(grid, path, radius, color, nu = 5, nv = 8) {
  const P = (v) => new THREE.Vector3(...path(Math.min(1, Math.max(0, v))));
  const up = new THREE.Vector3(0, 1, 0);
  return grid(nu, nv, (u, v) => {
    const p = P(v);
    const d = P(v + 0.02).sub(P(v - 0.02)).normalize();
    const side = Math.abs(d.dot(up)) > 0.95 ? new THREE.Vector3(1, 0, 0) : up;
    const n1 = new THREE.Vector3().crossVectors(d, side).normalize();
    const n2 = new THREE.Vector3().crossVectors(d, n1).normalize();
    const a = u * Math.PI * 2;
    const r = radius(v);
    p.addScaledVector(n1, Math.cos(a) * r).addScaledVector(n2, Math.sin(a) * r);
    return [p.x, p.y, p.z, color(v, a)];
  });
}

const A = new THREE.Color();
const B = new THREE.Color();
/** 2色を混ぜる（t=0 で a、1 で b） */
export const mix = (a, b, t) => A.set(a).lerp(B.set(b), Math.min(1, Math.max(0, t))).getHex();
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 小さな塊（20面）。房・こぶ・いぼに使う */
export const lump = (solid, r, hex, m) => solid(new THREE.IcosahedronGeometry(r, 0), hex, m);

const C = new THREE.Color();
/**
 * 輪（同じ点数の閉じた点列 [x, y, z]）を順につないだ筒。hexFn(j, i) → 輪 j と j+1 のあいだ、i 番目の面の色。
 * grid と違って面を間引かないので、節や帯の境目を思った所に置ける。端は中心の1点でふさぐ
 */
export function loft(rings, hexFn, { capStart = true, capEnd = true } = {}) {
  const pos = [];
  const col = [];
  const tri = (a, b, c, hex) => {
    pos.push(...a, ...b, ...c);
    C.set(hex);
    for (let k = 0; k < 3; k++) col.push(C.r, C.g, C.b);
  };
  const n = rings[0].length;
  const mid = (ring) => ring.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n, m[2] + p[2] / n], [0, 0, 0]);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const hex = hexFn(j, i);
    tri(rings[j][i], rings[j + 1][i], rings[j][(i + 1) % n], hex);
    tri(rings[j][(i + 1) % n], rings[j + 1][i], rings[j + 1][(i + 1) % n], hex);
  }
  if (capStart) for (let i = 0; i < n; i++) tri(mid(rings[0]), rings[0][i], rings[0][(i + 1) % n], hexFn(0, i));
  const last = rings.length - 1;
  if (capEnd) for (let i = 0; i < n; i++) tri(mid(rings[last]), rings[last][(i + 1) % n], rings[last][i], hexFn(last - 1, i));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** x の位置に立つ卵形の輪。i=0 が背、n/2 が腹。top・bot は中心 cy からの高さ、w は半幅 */
export const oval = (x, cy, top, bot, w, n = 8) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [x, cy + Math.cos(a) * (Math.cos(a) > 0 ? top : bot), Math.sin(a) * w];
});

/**
 * 背骨（曲がった体・首・脚の芯）。pts: 通る点、radii: 各点の [XY面内の半径, Z方向の半径]（数値なら円）。
 * steps 個に取り直して、各点の位置・半径・断面の向き（n1 は XY 面内、n2 は ±Z）を返す
 */
export function spine(pts, radii, steps = pts.length) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const R = radii.map((r) => (Array.isArray(r) ? r : [r, r]));
  const Z = new THREE.Vector3(0, 0, 1);
  const out = [];
  for (let k = 0; k < steps; k++) {
    const t = k / (steps - 1);
    const f = t * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(f));
    const w = f - i;
    const d = curve.getTangent(t);
    const side = Math.abs(d.z) > 0.95 ? new THREE.Vector3(0, 1, 0) : Z;
    const n1 = new THREE.Vector3().crossVectors(side, d).normalize();
    const n2 = new THREE.Vector3().crossVectors(d, n1).normalize();
    out.push({ p: curve.getPoint(t), r: [R[i][0] + (R[i + 1][0] - R[i][0]) * w, R[i][1] + (R[i + 1][1] - R[i][1]) * w], n1, n2, t });
  }
  return out;
}

/** 背骨の k 番目の断面で、角度 phi（0 が n1 の向き）の面上の点と外向きの法線。lift で面から浮かせる */
export function onSpine(sp, k, phi, lift = 0) {
  const s = sp[Math.min(sp.length - 1, Math.max(0, k))];
  const n = s.n1.clone().multiplyScalar(Math.cos(phi) * s.r[1]).addScaledVector(s.n2, Math.sin(phi) * s.r[0]).normalize();
  const p = s.p.clone().addScaledVector(s.n1, Math.cos(phi) * s.r[0]).addScaledVector(s.n2, Math.sin(phi) * s.r[1]).addScaledVector(n, lift);
  return { p, n };
}

/** 背骨に沿った体。hexFn(j, i, t) → 面の色（i=0 が n1 の向き） */
export function body(sp, hexFn, n = 8, caps = {}) {
  const rings = sp.map((s, k) => Array.from({ length: n }, (_, i) => onSpine(sp, k, (i / n) * Math.PI * 2).p.toArray()));
  return loft(rings, (j, i) => hexFn(j, i, sp[j].t), caps);
}

/** 面に貼る薄い円盤（斑・うろこ）。p: 位置、n: 法線、rx・rz: 半径 */
export function patch(solid, p, n, rx, rz, hex, seg = 7) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().normalize());
  return solid(new THREE.CylinderGeometry(1, 1, 1, seg, 1), hex, new THREE.Matrix4().compose(p, q, new THREE.Vector3(rx, 0.004, rz)));
}

/** 薄い板（はさみ・うちわ形の付属肢・ひれ足）。XZ 面に寝た楕円の板を matrix で立てる */
export const plate = (solid, rx, rz, thick, hex, m, seg = 9) => solid(new THREE.CylinderGeometry(1, 1, 1, seg, 1).scale(rx, thick, rz), hex, m);

/** 位置 p に、部品の Y 軸を normal へ、X 軸を long の向きへ合わせて置く行列（板・円すい・円盤の向き決め） */
export function basis(p, normal, long = [1, 0, 0]) {
  const y = new THREE.Vector3(...normal).normalize();
  const x = new THREE.Vector3(...long);
  x.addScaledVector(y, -x.dot(y)).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(...p);
}

/** 左右対称の角度の列：half（0〜180 の度数）を鏡映しにして一周にする。面 i の帯は min(i, N-1-i)（0 が角度 0 の側） */
export const mirrorAngles = (half) => [...half, ...half.slice(1, -1).reverse().map((d) => 360 - d)].map((d) => (d * Math.PI) / 180);

/**
 * 平たい羽根（翼・ひれ足・尾羽・長い飾り羽）。pts: 芯の点列、widths: 各点の半幅、thick: 半分の厚み（数値か各点の配列）、
 * wdir: 幅の向き。hexFn(j, side, i) → 面の色（side 0 = 表（芯の向き × 幅の向き の側）、1 = 裏。i は 0 表の前半分・1 表の後ろ半分・2 裏の後ろ半分・3 裏の前半分）
 */
export function blade(pts, widths, thick, wdir, hexFn) {
  const P = pts.map((p) => new THREE.Vector3(...p));
  const W = new THREE.Vector3(...wdir).normalize();
  const rings = P.map((p, k) => {
    const d = P[Math.min(P.length - 1, k + 1)].clone().sub(P[Math.max(0, k - 1)]).normalize();
    const w = W.clone().addScaledVector(d, -W.dot(d)).normalize();
    const n = new THREE.Vector3().crossVectors(d, w).normalize();
    const t = Array.isArray(thick) ? thick[k] : thick;
    return [p.clone().addScaledVector(w, widths[k]), p.clone().addScaledVector(n, t), p.clone().addScaledVector(w, -widths[k]), p.clone().addScaledVector(n, -t)].map((v) => v.toArray());
  });
  return loft(rings, (j, i) => hexFn(j, i === 0 || i === 1 ? 0 : 1, i));
}

/**
 * 部品の面を外向きにそろえて印を付ける（閉じた部品の体積の符号で判定）。全部品に印があると、creatureFacet は
 * 面の向きを体の軸から推し量らずにそのまま使う（立ち姿の体・首・脚で陰影が裏返らない）
 */
export function wound(parts) {
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const g of parts) {
    const pos = g.attributes.position;
    const col = g.attributes.color;
    let vol = 0;
    for (let i = 0; i < pos.count; i += 3) vol += a.fromBufferAttribute(pos, i).dot(b.fromBufferAttribute(pos, i + 1).cross(c.fromBufferAttribute(pos, i + 2)));
    if (vol < 0) {
      const { aPoseA, aPoseB } = g.attributes; // 姿勢のずれ（creaturePose.js）も頂点と一緒に入れ替える
      for (let i = 0; i < pos.count; i += 3) for (const at of [pos, col, aPoseA, aPoseB]) {
        if (!at) continue;
        const [x, y, z] = [at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1)];
        at.setXYZ(i + 1, at.getX(i + 2), at.getY(i + 2), at.getZ(i + 2));
        at.setXYZ(i + 2, x, y, z);
      }
      // 脚・翼の振れ具合（tagLimb）も入れ替える。残すと、歩くときに面がばらける
      const { aFin, aFinT } = g.attributes;
      for (let i = 0; i < pos.count; i += 3) for (const at of [aFin, aFinT]) {
        if (!at) continue;
        const v = at.getX(i + 1);
        at.setX(i + 1, at.getX(i + 2));
        at.setX(i + 2, v);
      }
    }
    g.userData.wound = true;
  }
  return parts;
}
