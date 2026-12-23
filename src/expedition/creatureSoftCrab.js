import { mix } from './creatureKit.js';
import { RAD, hash, dir, go, lerp3, limb, spike, standLeg, shellPlate, stalkEye, chela, finish, legTag } from './creatureArthro.js';
import { CRABS } from './creatureCrabData.js';

/**
 * カニ（ズワイガニ・ベニズワイガニ・ケガニ）とタラバガニの組み立て。種ごとの数値と出典は creatureCrabData.js。
 * 一番広く見える真上からの輪郭（甲のふち・脚の広がり）を最優先に決めた。+X が頭、海底が y = 0。長さは甲長 CL の倍数で書く。
 */
const bump = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);

export function crabKind(c, { solid }) {
  const Q = CRABS[c.id];
  if (!Q) return null;
  const L = Q.CL;
  const { back, dark, pale, under, leg, legLow, tip, spine: spineHex } = Q.hex;
  const parts = [];
  const tags = [];
  const put = (...g) => (parts.push(...g), g[0]);
  const CX = Q.cx;
  const CY = Q.cy;
  const X = (x) => CX + x * L;

  // ---- 甲 ----
  const half = Q.outline.map(([x, z]) => [X(x), z * L]);
  const relief = (x, z) => {
    const [u, w] = [(x - CX) / L, Math.abs(z) / L];
    let y = 0;
    for (const [cx, cz, rx, rz, h] of Q.bumps) y += h * bump(u, w, cx, cz, rx, rz);
    return y * L;
  };
  const topY = (x, z, r) => CY + Q.dome * L * Math.max(0, 1 - r ** Q.pow) ** 0.6 + relief(x, z) * (1 - r ** 5);
  const lowY = (r) => CY - 0.012 * L - Q.belly * L * Math.sqrt(Math.max(0, 1 - r * r));
  const groove = (x, z) => Math.min(1, Q.bumps.reduce((s, [cx, cz, rx, rz, h]) => (h < 0 ? s + bump((x - CX) / L, Math.abs(z) / L, cx, cz, rx, rz) : s), 0));
  const shell = shellPlate(half, X(Q.centre ?? 0), topY, lowY, (x, z, r, low, i, j) => {
    if (low) return r > 0.93 ? mix(back, under, 0.6) : mix(under, pale, 0.4 * hash(i, j));
    const k = hash(Math.min(i, 2 * half.length - 2 - i) * 3.1, j * 1.7);
    return mix(mix(back, dark, 0.4 * groove(x, z) * Math.min(1, r * 2.5) + 0.26 * k), pale, (r > 0.9 ? 0.2 : 0) + (k > 0.84 ? 0.2 : 0));
  });
  put(shell.g);
  const thorn = (x, z, r, h, tilt = 0, hex = spineHex, seg = 3) => {
    const p = shell.on(X(x), z * L);
    const n = shell.normal(X(x), z * L);
    put(spike(solid, p, [n[0] + tilt, n[1], n[2]], r * L, h * L, hex, seg));
  };
  for (const [x, z, r, h, seg] of Q.warts) for (const s of z ? [-1, 1] : [1]) thorn(x, s * z, r, h, 0, spineHex, seg);
  // ふちのとげ：[x, z, 太さ, 長さ, 前への傾き, 上への傾き]
  for (const [x, z, r, h, fwd, lift = 0.15] of Q.edge) for (const s of [-1, 1]) put(spike(solid, [X(x), CY + 0.004 * L, s * z * L], [fwd, lift, s * 1], r * L, h * L, spineHex, 4));
  // 額：[x, z, 長さ, 根元の太さ, 外への傾き, 上への傾き]
  for (const [x, z, h, r, out, lift] of Q.front) for (const s of z ? [-1, 1] : [1]) put(spike(solid, [X(x), CY + 0.02 * L, s * z * L], [1, lift, s * out], r * L, h * L, spineHex, 4));

  // ---- 眼・触角・口・腹 ----
  for (const s of [-1, 1]) {
    const [ex, ez] = Q.eye;
    put(...stalkEye(solid, [X(ex - 0.05), CY, s * (ez - 0.02) * L], [X(ex + 0.02), CY + 0.035 * L, s * (ez + 0.012) * L], Q.eyeR * L, 0x15110f, mix(back, pale, 0.5)));
    put(limb([[X(ex - 0.04), CY - 0.02 * L, s * 0.06 * L], [X(ex + 0.08), CY + 0.01 * L, s * 0.1 * L], [X(ex + 0.2), CY + 0.05 * L, s * 0.17 * L]], [0.012 * L, 0.008 * L, 0.003 * L], () => pale, { n: 3 }));
    put(limb([[X(0.2), CY - Q.belly * L * 0.9, s * 0.07 * L], [X(0.36), CY - Q.belly * L * 0.75, s * 0.075 * L], [X(0.43), CY - 0.06 * L, s * 0.06 * L]], [[0.05 * L, 0.03 * L], [0.055 * L, 0.03 * L], [0.03 * L, 0.02 * L]], () => mix(under, back, 0.2), { n: 5 }));
  }
  // 甲の後ろで腹側へ折りたたむ腹
  put(limb([[X(-0.48), CY - 0.01 * L, 0], [X(-0.45), CY - Q.belly * L * 0.85, 0], [X(-0.15), CY - Q.belly * L * 1.07, 0], [X(0.12), CY - Q.belly * L * 1.0, 0]],
    Q.flap.map((w) => [w * L, 0.03 * L]), (j) => mix(under, back, j % 2 ? 0.28 : 0.08), { n: 6, steps: 7 }));

  // ---- 歩脚 ----
  /** 1つの節。t の両端を淡くし、下の側は腹の色 */
  const seg = (a, b, r, yaw, s, key, { steps = 4, bow = 0, joint = true } = {}) => {
    const mid = lerp3(a, b, 0.5);
    mid[1] += bow;
    const g = limb([a, mid, b], r, (j, i, t) => {
      const low = s * Math.sin(((i + 0.5) / 5) * Math.PI * 2 + Q.roll * RAD * s) > 0.35;
      if (low) return mix(legLow, leg, 0.15 * hash(i, key + j));
      if (joint && (t < 0.16 || t > 0.9)) return mix(leg, pale, 0.45);
      return mix(mix(leg, dark, 0.35 * hash(key + j, i)), pale, hash(i + key, j * 3) > 0.8 ? 0.25 : 0);
    }, { side: [-Math.sin(yaw * RAD), 0, s * Math.cos(yaw * RAD)], roll: Q.roll * s, n: 5, steps });
    put(g);
    return g;
  };
  /** 節の上に並ぶとげ・毛 */
  const bristle = (a, b, yaw, s, r, row, key) => {
    const D = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const out = [-Math.sin(yaw * RAD), 0, s * Math.cos(yaw * RAD)];
    for (let k = 0; k < row.n; k++) {
      const t = (k + 0.6) / (row.n + 0.2);
      const p = lerp3(a, b, t);
      const an = ((k % row.ways) / Math.max(1, row.ways - 1) - 0.5) * (row.fan ?? 150) * RAD + (hash(k, key) - 0.5) * 0.3;
      const n = [out[0] * Math.sin(an), Math.cos(an), out[2] * Math.sin(an)];
      const rr = (r[0] + (r[1] - r[0]) * t) * 0.86;
      put(spike(solid, go(p, n, rr), n.map((v, i) => v + (D[i] / Math.hypot(...D)) * 0.45), row.r * L, row.h * L * (0.8 + 0.4 * hash(key, k)), row.hex ?? spineHex));
    }
  };
  Q.legs.forEach(([rx, rz, yaw0, up, k, thin = 1], q) => {
    for (const s of [-1, 1]) {
      const key = q * 7 + (s > 0 ? 1 : 40);
      const from = parts.length;
      const yaw = yaw0 + (hash(key) - 0.5) * 5;
      const hip = [X(rx), CY - 0.05 * L, s * rz * L];
      const [l0, l1, l2, l3, l4] = Q.seg.map((v) => v * k * L);
      const P = standLeg(hip, [[yaw, 6, l0], [yaw, up + (hash(key, 2) - 0.5) * 4, l1], [yaw + 3, Q.wrist, l2], [yaw + Q.sweep, 0, l3], [yaw + Q.sweep, 0, l4]], s, { drop: 3, dactyl: Q.dactyl });
      const R = (i) => Q.thick[i].map(([a, b]) => [a * L * thin, b * L * thin]);
      seg(P[0], P[1], R(0), yaw, s, key, { steps: 2, joint: false });
      seg(P[1], P[2], R(1), yaw, s, key + 1, { bow: 0.03 * l1 });
      seg(P[2], P[3], R(2), yaw, s, key + 2, { steps: 3 });
      seg(P[3], P[4], R(3), yaw, s, key + 3, { bow: 0.02 * l3 });
      const mid = lerp3(P[4], P[5], 0.5);
      mid[1] += 0.06 * l4;
      put(limb([P[4], mid, P[5]], R(4), (j, i, t) => (t > 0.66 ? tip : mix(leg, pale, 0.3 * (1 - t))), { side: [-Math.sin(yaw * RAD), 0, s * Math.cos(yaw * RAD)], roll: Q.roll * s, n: 5, steps: 4 }));
      Q.rows?.forEach((row) => bristle(P[row.at], P[row.at + 1], yaw, s, [Q.thick[row.at][0][1] * L * thin, Q.thick[row.at].at(-1)[1] * L * thin], row, key + row.at));
      if (Q.gait) for (const g of parts.slice(from)) tags.push(legTag(g, q + (s > 0 ? 0 : 1), hip, Q.reach * L));
    }
  });

  // ---- 鋏脚 ----
  for (const s of [-1, 1]) {
    const K = Q.claw;
    const big = s > 0 ? K.right : K.left; // +Z が右
    const key = s > 0 ? 71 : 93;
    const A = [[X(K.root[0]), CY - 0.05 * L, s * K.root[1] * L]];
    K.arm.forEach(([yaw, pitch, l], i) => A.push(go(A[i], dir(yaw, pitch, s), l * L * big)));
    K.arm.forEach(([yaw], i) => {
      seg(A[i], A[i + 1], K.r[i].map(([a, b]) => [a * L * big, b * L * big]), yaw, s, key + i, { steps: i ? 4 : 2, joint: i > 0 });
      if (K.row && i) bristle(A[i], A[i + 1], yaw, s, [K.r[i][0][1] * L * big, K.r[i].at(-1)[1] * L * big], K.row, key + i);
    });
    const hand = dir(K.hand[0], K.hand[1], s);
    const H = A.at(-1);
    put(...chela(H, hand, [0.15, 1, s * K.tilt], {
      palm: K.palm * L * big, finger: K.finger * L * big, r: K.pr.map(([a, b]) => [a * L * big, b * L * big]), gape: K.gape, curve: K.curve,
      hexFn: (j, i, t) => (Math.sin(((i + 0.5) / 7) * Math.PI * 2) > 0.6 ? mix(legLow, leg, 0.25) : mix(mix(leg, dark, 0.3 * hash(i, j + key)), pale, t > 0.8 ? 0.3 : 0.08)),
      tip: (t) => (t > 0.55 ? K.tip : mix(leg, pale, 0.45)),
    }));
    if (K.row) bristle(H, go(H, hand, K.palm * L * big), K.hand[0], s, [K.pr[0][1] * L * big, K.pr.at(-1)[1] * L * big], K.row, key + 9);
  }
  // 5番目の小さな脚（タラバガニは甲の下に隠れる）は作らない
  finish(parts, tags);
  return parts;
}
