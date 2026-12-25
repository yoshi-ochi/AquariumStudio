import { smooth } from '../creatureKit.js';
import { limb, stalkEye, finish, dir, legTag } from '../creatureArthro.js';
import { walker } from '../creatureLobsterKit.js';
import { orient } from '../creaturePaint.js';
import { claw, reach, joint } from './kit75.js';
import { V, Faces, hash3, mix, noise, TAU } from './kit79.js';

/**
 * ラマルクドロミア・ビーグル（参照なし型）。はさみから後ろあしまでを約1、+X が頭、底が y=0。値と出典は docs/model/batches/94.md。
 * 丸くふくらんだ甲と脚を、長くもつれた黄金色の毛の束で覆う。後ろの2対の小さなあしで、海綿の帽子を背に留める
 */
const C = V(0, 0.27, 0); // 甲の中心
const R = [0.34, 0.225, 0.345]; // 前後・上下・左右の半径
/** 甲の面：a 一周（0 が前）、e 高さの角度（−90 腹 〜 90 背） */
const dome = (a, e, k = 1) => {
  const [ce, se] = [Math.cos(e), Math.sin(e)];
  const low = se < 0 ? 0.72 : 1;
  return V(C.x + Math.cos(a) * ce ** 0.85 * R[0] * k, C.y + se * R[1] * low * k, C.z + Math.sin(a) * ce ** 0.85 * R[2] * k);
};
const normal = (a, e) => V((Math.cos(a) * Math.cos(e)) / R[0], Math.sin(e) / R[1], (Math.sin(a) * Math.cos(e)) / R[2]).normalize();

/** 毛の束：根元 p から d の向きへ伸び、先が垂れる。中央で折った2枚の面 */
function lock(f, p, n, d, len, w, hex) {
  const side = n.clone().cross(d).normalize().multiplyScalar(w);
  const m = p.clone().addScaledVector(d, len * 0.45).addScaledVector(n, len * 0.16);
  const tip = p.clone().addScaledVector(d, len).addScaledVector(n, len * 0.1).add(V(0, -len * 0.12, 0));
  if (tip.y < 0.004) tip.y = 0.004;
  f.tri(p, tip, m.clone().add(side), hex(0)); // 折れ目 p–tip を共有し、表をそろえる
  f.tri(p, m.clone().sub(side), tip, hex(1));
}

export function fluffycrab(c, { solid }) {
  const { body, belly, fin } = c.colors;
  const gold = mix(body, 0xd49a4c, 0.45);
  const honey = mix(body, 0xa86c30, 0.5);
  const cream = mix(belly, 0xf6e2b8, 0.4);
  const pink = mix(fin, 0xf6c8bc, 0.45);
  const parts = [];
  const tags = [];
  const f = new Faces();
  const tone = (p, r) => { const k = noise(p.x * 9 + 4, p.y * 9, p.z * 9); return k > 0.5 ? mix(gold, cream, 0.75 * (k - 0.35) + 0.35 * r) : mix(gold, honey, 0.8 * (0.62 - k) + 0.25 * r); };

  // ---- 甲の芯 ----
  const [NA, NE] = [18, 8];
  for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) {
    const e = (k) => ((k / NE) * 180 - 90) * (Math.PI / 180);
    const q = (x, y) => dome((x / NA) * TAU, e(y), 0.94);
    const [a, b, d, g] = [q(i, j), q(i + 1, j), q(i, j + 1), q(i + 1, j + 1)];
    const o = a.clone().add(g).multiplyScalar(0.5).sub(C);
    f.tri(a, b, d, honey, o); f.tri(b, g, d, honey, o);
  }
  // ---- 毛の束：背の中央から外へ流れ、ふちで長く垂れる ----
  const face = (a, e) => Math.cos(a) > 0.86 && e < 0.42 && e > -0.35; // 顔の前は短くして目と額を出す
  const N = 640;
  for (let k = 0; k < N; k++) {
    const y = 0.985 - 1.52 * ((k + 0.5) / N);
    const e = Math.asin(y);
    const a = (k * 2.399963 + 0.25 * hash3(k, 1, 1)) % TAU;
    const p = dome(a, e, 0.95);
    const n = normal(a, e);
    const down = V(Math.cos(a) * 0.9, -0.55 - 0.6 * Math.cos(e), Math.sin(a) * 0.9).add(V(hash3(k, 2, 1) - 0.5, 0, hash3(k, 3, 1) - 0.5).multiplyScalar(0.75));
    const d = down.addScaledVector(n, -down.dot(n)).normalize();
    const len = (face((a + Math.PI) % TAU - Math.PI, e) ? 0.04 : 0.1) * (0.8 + 0.5 * hash3(k, 4, 1));
    lock(f, p, n, d, len, 0.0185 + 0.008 * hash3(k, 5, 1), (s) => tone(p, hash3(k, 6, s)));
  }

  /** 脚・はさみ脚に毛を巻く：P の折れ線に沿って、外と上へ向く束を並べる */
  const furry = (P, r, count, len, seed, from = 0) => {
    const F = new Faces();
    for (let k = 0; k < count; k++) {
      const t = from + (1 - from) * ((k + 0.5) / count);
      const v = t * (P.length - 1);
      const j = Math.min(P.length - 2, Math.floor(v));
      const [a, b] = [V(...P[j]), V(...P[j + 1])];
      const d = b.clone().sub(a).normalize();
      const u = V(0, 1, 0).addScaledVector(d, -d.y).normalize();
      const w = d.clone().cross(u);
      const g = k * 2.4 + seed;
      const n = u.multiplyScalar(Math.cos(g)).addScaledVector(w, Math.sin(g)).normalize();
      const p = a.lerp(b, v - j).addScaledVector(n, r(t) * 0.8);
      lock(F, p, n, d.clone().multiplyScalar(0.9).add(V(0, -0.45, 0)).addScaledVector(n, 0.25).normalize(), len * (0.75 + 0.5 * hash3(k, seed, 1)), 0.0155, (s) => tone(p, hash3(k, seed, s + 3)));
    }
    return F.build(true);
  };

  for (const s of [-1, 1]) {
    // ---- 第2・第3脚：短く太い。毛の下から爪が出る ----
    [[0.13, 0.235, 52, 1.0], [-0.0, 0.27, 86, 1.0]].forEach(([x, z, yaw, k], q) => {
      const hip = [x, 0.17, s * z];
      const { P, parts: g } = walker(hip, [[yaw, 12, 0.095 * k], [yaw + 4, -20, 0.065 * k], [yaw + 6, 0, 0.075 * k], [yaw + 6, 0, 0.055 * k]], [0.032, 0.034, 0.029, 0.022, 0.0025], s, (m, t) => (m === 3 ? mix(pink, cream, 0.4 * (1 - t)) : honey), { n: 5, dactyl: -16, steps: 2 });
      const fur = furry(P.slice(0, 4), () => 0.032, 38, 0.07, q * 3 + s + 5);
      parts.push(...g, fur);
      for (const p of [...g, fur]) tags.push(legTag(p, q + (s > 0 ? 0 : 1), hip, 0.26));
    });
    // ---- 第4・第5脚：小さく、背へ折り返して海綿のふちを爪でつかむ ----
    [[[-0.16, 0.19, 0.235], [-0.2, 0.26, 0.345], [-0.175, 0.37, 0.33], [-0.135, 0.425, 0.262]], [[-0.24, 0.2, 0.15], [-0.335, 0.27, 0.205], [-0.32, 0.38, 0.175], [-0.245, 0.435, 0.13]]].forEach((L, q) => {
      const P = L.map(([x, y, z]) => [x, y, s * z]);
      parts.push(limb(P, [0.025, 0.022, 0.018, 0.0125], () => honey, { n: 5, steps: 6 }));
      parts.push(limb([P[3], [P[3][0] + 0.02, P[3][1] + 0.012, P[3][2] - s * 0.022], [P[3][0] + 0.035, P[3][1] - 0.008, P[3][2] - s * 0.044]], [0.01, 0.007, 0.001], () => pink, { n: 4, steps: 3 }));
      parts.push(furry(P, () => 0.022, 20, 0.052, q * 5 + s + 20));
    });
    // ---- はさみ脚：太く毛に包まれ、指だけが淡い桃色で出る ----
    const A = reach([0.21, 0.17, s * 0.17], [[46, 2, 0.08], [30, 2, 0.1], [-24, -10, 0.05]], s);
    parts.push(joint(A[0], A[1], 0.035, 0.038, () => honey), joint(A[1], A[2], 0.038, 0.046, () => honey), joint(A[2], A[3], 0.04, 0.046, () => honey));
    const hand = dir(-50, -14, s);
    const K = claw(A[3], hand, [0.4, 1, 0], {
      len: 0.175, n: 8, hinge: [0.5, 0.12], gape: 14,
      palm: [[0, -0.17, 0.17, 0.17], [0.16, -0.27, 0.27, 0.23], [0.4, -0.27, 0.27, 0.22], [0.54, -0.24, 0.0, 0.16], [0.78, -0.2, -0.05, 0.1], [1, -0.06, 0.02, 0.03]],
      dact: [[-0.05, -0.1, 0.12, 0.13], [0.14, -0.04, 0.14, 0.11], [0.34, -0.03, 0.09, 0.07], [0.5, -0.12, -0.05, 0.02]],
      hexFn: (d, t, i, j) => (d || t > 0.52 ? mix(pink, 0xfff0e8, 0.45 * smooth(d ? 0.1 : 0.7, d ? 0.45 : 1, t) + 0.12 * hash3(i, j, 1)) : honey),
    });
    parts.push(...K.parts);
    parts.push(furry([...A, K.at(0.42, 0.0)], (t) => 0.04 + 0.006 * t, 62, 0.066, s + 40));
    // ---- 顔：毛のあいだの目と短い触角 ----
    parts.push(...stalkEye(solid, [0.3, 0.262, s * 0.06], [0.352, 0.278, s * 0.078], 0.0185, 0x120e0c, honey));
    parts.push(limb([[0.31, 0.24, s * 0.095], [0.37, 0.236, s * 0.12], [0.42, 0.25, s * 0.15]], [0.006, 0.004, 0.001], () => pink, { n: 3, steps: 3 }));
  }
  // 額の3つの鈍い歯
  for (const z of [-0.036, 0, 0.036]) parts.push(limb([[0.29, 0.285, z], [0.345, 0.275 - (z ? 0 : 0.016), z * 1.15]], [0.02, 0.006], () => mix(honey, cream, 0.3), { n: 4 }));

  // ---- 海綿の帽子：甲の後ろ半分にかぶさる、孔のある丸い塊 ----
  const sponge = 0x86604a;
  const cap = new Faces();
  const [SA, SE] = [20, 6];
  const O = V(-0.085, 0.415, 0);
  const cs = (i, j) => { // j 0 頂 → SE ふち（甲に沿う）
    const a = (i / SA) * TAU;
    const q = j / SE;
    const w = 1 + 0.09 * Math.sin(a * 3 + 0.8) + 0.05 * Math.sin(a * 5 + 2);
    const r = Math.sin(q * 1.62) * w;
    const [x, z] = [O.x + Math.cos(a) * 0.195 * r, O.z + Math.sin(a) * 0.25 * r];
    const under = C.y + R[1] * Math.sqrt(Math.max(0, 1 - (x / R[0]) ** 2 - (z / R[2]) ** 2)); // 甲の高さ
    const top = 0.59 + 0.03 * Math.sin(x * 14 + 1) * Math.cos(z * 11);
    const y = under + (top - under) * Math.cos(q * 1.5) ** 0.8 + 0.016;
    return V(x, q > 0.99 ? under - 0.012 : y, z);
  };
  const holes = [[0.6, 2.2], [2.5, 2], [4.4, 2.6], [5.7, 3.4], [1.6, 3.6], [3.5, 3.6]];
  for (let j = 0; j < SE; j++) for (let i = 0; i < SA; i++) {
    const [a, b, d, e] = [cs(i, j), cs(i + 1, j), cs(i, j + 1), cs(i + 1, j + 1)];
    const o = a.clone().add(e).multiplyScalar(0.5).sub(V(O.x, 0.38, 0));
    const h = (q) => mix(mix(sponge, 0xb48a68, 0.6 * hash3(i, j, q)), 0x5c4030, 0.35 * noise(i * 0.8, j, q));
    cap.tri(a, b, d, h(1), o); cap.tri(b, e, d, h(2), o);
  }
  for (const [a, j] of holes) { // 出水孔：低い火口
    const p = cs((a / TAU) * SA, j);
    const n = p.clone().sub(V(O.x, 0.3, 0)).normalize();
    const e1 = V(1, 0, 0).addScaledVector(n, -n.x).normalize();
    const u2 = n.clone().cross(e1);
    const ring = (r, h) => Array.from({ length: 7 }, (_, k) => p.clone().addScaledVector(e1, Math.cos((k / 7) * TAU) * r).addScaledVector(u2, Math.sin((k / 7) * TAU) * r).addScaledVector(n, h));
    const [r0, r1] = [ring(0.034, -0.01), ring(0.02, 0.016)];
    for (let k = 0; k < 7; k++) {
      const m = (k + 1) % 7;
      const o = r0[k].clone().sub(p).add(n.clone().multiplyScalar(0.02));
      cap.tri(r0[k], r0[m], r1[k], 0xb48c6c, o); cap.tri(r0[m], r1[m], r1[k], 0xa67c60, o);
      cap.tri(p.clone().addScaledVector(n, 0.013), r1[k], r1[m], 0x40221e, n);
    }
  }
  parts.push(f.build(true), cap.build(true));
  const locks = new Set(parts.filter((g) => g.userData.wound));
  const rest = parts.filter((g) => !locks.has(g));
  finish(rest, [() => orient(rest)]);
  for (const g of parts) g.userData.photo = true;
  tags.forEach((t) => t());
  return parts;
}
