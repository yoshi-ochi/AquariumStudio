import * as THREE from 'three';
import { loft, mirrorAngles } from './creatureKit.js';

/**
 * 一枚の皮で体を作る（部品の立体を組み合わせない）。
 *
 * 横から見た輪郭を「背の線」と「腹の線」の2本で持ち、対応する点どうしを結ぶ断面を、尾の先から口先まで順に並べる。
 * 断面は体の向きに合わせて扇のように向きを変えていくので、胴 → 首 → 頭 → くちばしが継ぎ目なくつながる
 * （うなじ・のど・あごの線は、2本の輪郭そのものになる）。そこから局所的に、押し出し（張り出し）と削り込みで形を付ける。
 *
 * 断面（section）：[Bx, By, Fx, Fy, w, m, p]
 *   B：背の線の点、F：腹の線の点、w：左右の半幅、m：いちばん幅の広い所（B から F への割合。既定 0.5）、
 *   p：角の丸み（1 で楕円、小さいほど箱形。既定 1）
 * 断面のあいだは Catmull-Rom でなめらかに補う（sub：1区間を何枚に割るか）。
 * 輪の点の角度は、背の点 B が 0°、腹の点 F が 180°。帯 k は 0（背の中央）… K（腹の中央）
 */
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

export function skin(sections, { sub = 2, half = [0, 25, 50, 70, 85, 105, 130, 155, 180], zScale = null } = {}) {
  const S = sections.map((s) => [s[0], s[1], s[2], s[3], s[4], s[5] ?? 0.5, s[6] ?? 1]);
  const n = S.length;
  const angles = mirrorAngles(half);
  const N = angles.length;
  /** 断面の番号 u（小数）での断面の値 */
  const sectionAt = (u) => {
    const i = Math.min(n - 2, Math.max(0, Math.floor(u)));
    const t = Math.min(1, Math.max(0, u - i));
    const [a, b, c, d] = [S[Math.max(0, i - 1)], S[i], S[i + 1], S[Math.min(n - 1, i + 2)]];
    const v = b.map((_, k) => cr(a[k], b[k], c[k], d[k], t));
    v[4] = Math.max(0.0005, v[4]); // 幅は負にしない
    v[5] = Math.min(0.95, Math.max(0.05, v[5]));
    return v;
  };
  /** 断面 u、角度 a（ラジアン）の点 */
  const point = (u, a, kz = 1) => {
    const [bx, by, fx, fy, w, m, p] = sectionAt(u);
    const cx = bx + (fx - bx) * m;
    const cy = by + (fy - by) * m;
    const c = spow(Math.cos(a), p);
    const z = w * spow(Math.sin(a), p) * kz;
    return c >= 0 ? [cx + (bx - cx) * c, cy + (by - cy) * c, z] : [cx - (fx - cx) * c, cy - (fy - cy) * c, z];
  };
  const U = [];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sub; k++) U.push(i + k / sub);
  U.push(n - 1);
  const zoneOf = (i) => Math.min(i, N - i); // 輪の点の番号 → 背 0 … 腹 half.length-1
  const rings = U.map((u) => angles.map((a, i) => point(u, a, zScale ? zScale(u, zoneOf(i)) : 1)));
  /** 面の上の点と外向きの法線。lift で面から浮かせる */
  const at = (u, a, lift = 0) => {
    const p = new THREE.Vector3(...point(u, a));
    const du = new THREE.Vector3(...point(Math.min(n - 1, u + 0.05), a)).sub(new THREE.Vector3(...point(Math.max(0, u - 0.05), a)));
    const da = new THREE.Vector3(...point(u, a + 0.05)).sub(new THREE.Vector3(...point(u, a - 0.05)));
    const nrm = new THREE.Vector3().crossVectors(du, da).normalize();
    const s = sectionAt(u);
    const out = p.clone().sub(new THREE.Vector3((s[0] + s[2]) / 2, (s[1] + s[3]) / 2, 0));
    if (nrm.dot(out) < 0) nrm.negate();
    return { p: p.addScaledVector(nrm, lift), n: nrm };
  };
  return { rings, U, N, K: half.length - 1, at, sectionAt };
}

/** 皮を張る。hexFn(u, k) → 面の色（u：断面の番号、k：背 0 … 腹 K-1 の帯） */
export function skinLoft(sk, hexFn) {
  return loft(sk.rings, (j, i) => hexFn((sk.U[j] + sk.U[j + 1]) / 2, Math.min(i, sk.N - 1 - i), j, i));
}

/** 画像の座標（px。x は右、y は下）で読んだ断面を、模型の座標へ直す。flip：顔が左向きの画像 */
export const fromImage = (rows, { x0, y0, scale, flip = false }) => rows.map(([bx, by, fx, fy, ...rest]) => [((bx - x0) / scale) * (flip ? -1 : 1), (y0 - by) / scale, ((fx - x0) / scale) * (flip ? -1 : 1), (y0 - fy) / scale, ...rest]);

/**
 * 首やくちばしのような管の部分の断面を、芯の線と太さから作る。pts：[x, y]、r：芯から背・腹までの半径、w：左右の半幅。
 * 背の側は、進む向きの左（上向きに進むなら後ろ）
 */
export function tubeSections(pts, r, w, extra = []) {
  return pts.map(([x, y], k) => {
    const a = pts[Math.max(0, k - 1)];
    const b = pts[Math.min(pts.length - 1, k + 1)];
    const d = new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize();
    const nx = -d.y;
    const ny = d.x;
    return [x + nx * r[k], y + ny * r[k], x - nx * r[k], y - ny * r[k], w[k], ...(extra[k] ?? [])];
  });
}

/**
 * 体の芯 [x, y, 芯から背まで, 芯から腹まで, 半幅, …] を、芯の線に直角な断面へ直す。
 * 背は進む向きの左（頭へ +X に進むなら上）。flip で右（仰向けの体）
 */
export const coreSections = (core, flip = false) => core.map(([x, y, rb, rf, ...rest], k) => {
  const a = core[Math.max(0, k - 1)];
  const b = core[Math.min(core.length - 1, k + 1)];
  const d = new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize().multiplyScalar(flip ? -1 : 1);
  return [x - d.y * rb, y + d.x * rb, x + d.y * rf, y - d.x * rf, ...rest];
});
