import * as THREE from 'three';
import { loft, wound } from '../creatureKit.js';
import { finish, gaitLeg } from '../creatureHerpKit.js';
import { ANG, Faces, V, backbone, curve, skull, spineBody, thorns, trunk } from '../creatureSpineKit.js';
import { claw, done, hash3 } from './herp73.js';

/**
 * 第74弾（トカゲ・ヘビ・両生類）で共有する部品。
 * - spined：背骨の通り道（高さの表と左右の振れ）に断面を並べた体の面。角度（背 0°〜腹 180°）で指せるので、creatureZone.js の zoned・oval・strip・line がそのまま使える
 * - limbTube：折れ返るあし（カエルの後ろあし）も1本の皮でつなぐ管。断面の向きを手前から順に受け渡すので、ねじれない
 * - toes：先が吸盤の円盤へ広がる指・爪のある指・水かき
 */
const D = Math.PI / 180;
const pick = (hex, ...a) => (typeof hex === 'function' ? hex(...a) : hex);

/** 角度 → 断面の点の番号 */
const tOf = (deg) => {
  let i = 0;
  while (i < ANG.length - 2 && deg > ANG[i + 1]) i++;
  return i + Math.min(1, Math.max(0, (deg - ANG[i]) / (ANG[i + 1] - ANG[i])));
};

/**
 * 体の面。height：[[s, 高さ]]、yaw(s)：右への向き（度）、keys：[[s, 断面]]。
 * 返り値の S(s, deg, side)：deg が 0 未満・180 超なら反対側へ回る（正中をまたぐ斑に使う）
 */
export function spined({ from, to, o = 0, height, yaw = () => 0, keys }) {
  const h = curve(height);
  const pitch = (s) => Math.asin(Math.max(-0.95, Math.min(0.95, (h(s + 0.004) - h(s - 0.004)) / 0.008))) / D;
  const frame = backbone({ from, to, o: [o, h(0), 0], pitch, yaw });
  const sk = spineBody(frame, keys);
  const S = (s, deg, side = 1) => {
    if (deg < 0) return S(s, -deg, -side);
    if (deg > 180) return S(s, 360 - deg, -side);
    return sk.S(s, tOf(deg), side);
  };
  /** 面の上の点 p・外向き n・前向き f */
  const on = (s, deg, side = 1, lift = 0) => sk.on(s, tOf(deg), side, lift);
  /** 口の合わせ目。line は [s, 角度] の列（先頭が鼻先）。点のあいだを分けて面に沿わせる */
  const mouth = (line, w, hex, lift) => {
    const dense = line.slice(1).flatMap((q, i) => [1, 2, 3].map((k) => line[i].map((v, j) => v + (q[j] - v) * (k / 3))));
    return sk.seam([line[0], ...dense].map(([s, d]) => [s, tOf(d)]), w, hex, lift);
  };
  return { S, on, mouth, frame };
}

/** creatureZone.js の zoned の写し。端のふたの向きを、体が左右へ曲がっていても正しく決める（元は端が z = 0 にある前提） */
export function zoned(S, us, zones) {
  const f = new Faces();
  const rows = us.map((u) => {
    let from = 0;
    const out = [[0, 0]];
    zones.forEach((z, k) => {
      const to = k === zones.length - 1 ? 180 : Math.min(180, Math.max(from, z.to(u)));
      for (let i = 1; i <= z.n; i++) out.push([from + ((to - from) * i) / z.n, k]);
      from = to;
    });
    return out;
  });
  const N = rows[0].length;
  for (const side of [1, -1]) {
    const pts = rows.map((r, j) => r.map(([deg]) => S(us[j], deg, side)));
    const face = (a, b, c, u, deg, k) => {
      const m = a.clone().add(b).add(c).divideScalar(3);
      f.tri(a, b, c, pick(zones[k].hex, u, deg, hash3(m.x, m.y, m.z)), m.clone().sub(S(u, 0, 1).add(S(u, 180, 1)).multiplyScalar(0.5)));
    };
    for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < N - 1; i++) {
      const [a, b, c, d] = [pts[j][i], pts[j + 1][i], pts[j][i + 1], pts[j + 1][i + 1]];
      const k = rows[j][i + 1][1];
      const u = (us[j] + us[j + 1]) / 2;
      const deg = (rows[j][i][0] + rows[j][i + 1][0] + rows[j + 1][i][0] + rows[j + 1][i + 1][0]) / 4;
      if ((i + j) % 2) face(a, b, c, u, deg, k), face(c, b, d, u, deg, k);
      else face(a, b, d, u, deg, k), face(a, d, c, u, deg, k);
    }
    for (const j of [0, us.length - 1]) { // 両端のふた
      const mid = S(us[j], 0, 1).add(S(us[j], 180, 1)).multiplyScalar(0.5);
      const k = us[j === 0 ? 1 : j - 1];
      const out = mid.clone().sub(S(k, 0, 1).add(S(k, 180, 1)).multiplyScalar(0.5)).normalize();
      for (let i = 0; i < N - 1; i++) f.tri(mid, pts[j][i], pts[j][i + 1], pick(zones[rows[j][i + 1][1]].hex, us[j], (rows[j][i][0] + rows[j][i + 1][0]) / 2, 0.5), out);
    }
  }
  return f.build(true);
}


/** 点列 P と半径 R（[上下, 左右]）の管。up は最初の断面の上向き。断面の向きは、曲がりに合わせて順に受け渡す */
export function tubeOn(P, R, hexFn, seg = 8, up = V(0, 1, 0)) {
  const T = P.map((_, i) => P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  let n = up.clone().addScaledVector(T[0], -up.dot(T[0])).normalize();
  const rings = P.map((p, i) => {
    if (i) n = n.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(T[i - 1], T[i])).addScaledVector(T[i], -n.dot(T[i])).normalize();
    const b = T[i].clone().cross(n);
    const [ra, rb] = Array.isArray(R[i]) ? R[i] : [R[i], R[i]];
    return Array.from({ length: seg }, (_, k) => {
      const a = (k / seg) * Math.PI * 2;
      return p.clone().addScaledVector(n, Math.cos(a) * ra).addScaledVector(b, Math.sin(a) * rb).toArray();
    });
  });
  return wound([loft(rings, hexFn)])[0]; // 外向きにそろえる（specks が向きを使う）
}

/** あしの皮：通る点 pts と、点ごとの半径 radii（[上下, 左右] か数値）をなめらかにつなぐ */
export function limbTube(pts, radii, hexFn, { steps = 14, seg = 8, up } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal');
  const n = pts.length - 1;
  const R = [0, 1].map((k) => curve(radii.map((r, i) => [i, Array.isArray(r) ? r[k] : r])));
  const P = Array.from({ length: steps }, (_, i) => c.getPoint(i / (steps - 1)));
  return tubeOn(P, P.map((_, i) => R.map((f) => f((i / (steps - 1)) * n))), (j, i) => hexFn(((j + 0.5) / (steps - 1)) * n, i, j), seg, up);
}

/**
 * 指。list：[向き（度。0 が前、+ が外）, 長さ]、side：左右。r 太さ、pad 先の円盤の半径（0 なら細くなる）、knuckle まん中を浮かせる高さ（r の倍数）、
 * claw 爪の長さ、web 水かきの色、reach 水かきの届く割合。hex(i, j) は指 i の根元から j 番目の色
 */
export function toes(foot, side, list, { r, pad = 0, hex, knuckle = 1.6, seg = 5, claw: nail = 0, clawHex = 0x15150f, web = null, reach = 0.85, notch = 0.2 }) {
  const parts = [];
  const nails = new Faces();
  const F = V(...foot);
  const tone = typeof hex === 'function' ? hex : () => hex;
  const lines = list.map(([deg, len], i) => {
    const d = V(Math.cos(deg * D), 0, side * Math.sin(deg * D));
    const at = (k, y) => F.clone().addScaledVector(d, len * k).setY(y);
    const P = pad
      ? [at(-0.08, Math.max(r, F.y)), at(0.4, r * knuckle), at(0.72, r * 0.95), at(0.86, pad * 0.36), at(0.95, pad * 0.34), at(1, pad * 0.3)]
      : [at(-0.08, Math.max(r, F.y)), at(0.45, r * knuckle), at(0.8, r * 0.95), at(1, r * 0.7)];
    const R = pad ? [r * 1.1, r, r * 0.8, [pad * 0.36, pad * 0.95], [pad * 0.34, pad], [pad * 0.2, pad * 0.55]] : [r * 1.15, r, r * 0.8, r * 0.5];
    parts.push(tubeOn(P, R, (j) => tone(i, j / (P.length - 2)), seg));
    if (nail) claw(nails, P[P.length - 1].clone().addScaledVector(d, -r * 0.2), d, nail, r * 0.6, clawHex);
    return [F.clone().setY(r), P[1], P[1].clone().lerp(P[P.length - 1], Math.max(0.05, reach * 1.6 - 0.6))].map((p) => p.clone().setY(Math.max(0.0012, r * 0.7)));
  });
  if (nail) parts.push(nails.build(true));
  if (web) {
    const f = new Faces();
    for (let i = 0; i < lines.length - 1; i++) for (const s of [1, -1]) {
      const [[a0, a1, a2], [b0, b1, b2]] = [lines[i], lines[i + 1]].map((l) => l.map((p) => p.clone().setY(p.y + s * r * 0.12)));
      const mid = a2.clone().add(b2).multiplyScalar(0.5).lerp(a0, notch);
      const out = V(0, s, 0);
      f.tri(a0, a1, b1, web, out);
      f.tri(a1, a2, mid, web, out);
      f.tri(a1, mid, b1, web, out);
      f.tri(b1, mid, b2, web, out);
      f.tri(a0, b0, b1, web, out);
    }
    parts.push(f.build(true));
  }
  return parts;
}

/**
 * 部品 g の面の上に散らす小さな点（丸に近い六角形）。pick(p, h) → null か { r, hex }。面の重心に、面と平行に置くので浮いて見えない。
 * 三角形は2枚で1つの四角なので、1枚おきに使う
 */
export function specks(g, pick, lift = 0.0005) {
  const f = new Faces();
  const pos = g.attributes.position;
  const [a, b, c] = [V(), V(), V()];
  for (let i = 0; i < pos.count; i += 6) {
    [a, b, c].forEach((v, k) => v.fromBufferAttribute(pos, i + k));
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-14) continue;
    n.normalize();
    const m = b.clone().add(c).multiplyScalar(0.5); // 四角のまん中（対角線の中央）
    const spot = pick(m, hash3(m.x, m.y, m.z));
    if (!spot) continue;
    const e = b.clone().sub(a).normalize();
    const w = n.clone().cross(e);
    const at = (k) => m.clone().addScaledVector(n, lift).addScaledVector(e, Math.cos((k * Math.PI) / 3) * spot.r).addScaledVector(w, Math.sin((k * Math.PI) / 3) * spot.r * 0.8);
    for (let k = 1; k < 5; k++) f.tri(at(0), at(k), at(k + 1), spot.hex, n);
  }
  return f.build(true);
}

/** 左右へ曲がった体の、左右のまん中を z = 0 へ動かす */
export function centerZ(parts) {
  const box = new THREE.Box3();
  parts.forEach((g) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  parts.forEach((g) => g.translate(0, 0, -(box.min.z + box.max.z) / 2));
  return parts;
}

/** 泳ぐ種の仕上げ：外向きにそろえ、色相を動かさない印を付ける（底の種の done と違い、y = 0 で切らない） */
export function floating(parts) {
  finish(parts);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}

/** 歩くときに振るあしの印を付ける */
export const legOf = (parts, root, foot) => gaitLeg(parts, root, foot);

export { Faces, V, curve, done, hash3, skull, thorns, trunk };
