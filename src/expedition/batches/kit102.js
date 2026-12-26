import * as THREE from 'three';
import { mix, smooth } from '../creatureKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { oval, strip } from '../creatureZone.js';
import { ANG, Faces, V, curve, skull, spineBody, trunk } from '../creatureSpineKit.js';
import { centerZ, done, hash3, tubeOn } from './herp74.js';

/**
 * 第102弾（ヘビ20種）で共有する部品。種と品種の表は ball102.js・colubrid102.js・boid102.js。
 * 体の長さ1（s：尾の先 −0.5 → 吻 0.5）、+X が頭、y = 0 が腹の下。太さ・頭の寸法の単位は体の長さの 1/1000。
 * snake(spec) → 部品の配列。spec：
 *   girth [[s, 半径]]（尾の先 → 首）、sec 断面 { top, bot, w：半径に掛ける割合, pb 腹の角ばり, pt 背の角ばり（1より大きいと背が尖る） }
 *   head 頭の形の表（下の headKeys）、yaw(s) 体の向き（度。0 が前）、rise [[s, 高さ]] 持ち上げる高さ
 *   degs 輪の点の角度、rings 輪の位置（数か { u, warp(deg) }）、color(u, deg, r, side, h) 面の色（h は頭の中の位置 0〜1、胴では負）
 *   marks(k) 模様の部品（k は body() の返り値）、eye・nostril・pits・mouth・tongue
 */
const D = Math.PI / 180;
const tOf = (deg) => {
  let i = 0;
  while (i < ANG.length - 2 && deg > ANG[i + 1]) i++;
  return i + Math.min(1, Math.max(0, (deg - ANG[i]) / (ANG[i + 1] - ANG[i])));
};

/** 頭の断面の列。head：{ L 長さ, w 半幅, top・bot 上下, lip 口の高さ, brow 眉の幅の割合, crown 眉の高さの割合 }（[h, 値] の列。h は 0 首 → 1 吻） */
const HS = [0.1, 0.24, 0.38, 0.5, 0.62, 0.74, 0.85, 0.94, 1];
function headKeys(head) {
  const [w, top, bot, lip, brow, crown] = ['w', 'top', 'bot', 'lip', 'brow', 'crown'].map((k) => curve(head[k]));
  return HS.map((h) => {
    const [W, T, B, M] = [w(h), top(h), bot(h), lip(h)];
    return [0.5 - (head.L / 1000) * (1 - h), skull(T, [W * brow(h), M + (T - M) * crown(h)], [W, M + (T - M) * 0.3], [W * 0.98, M], [W * 0.88, M + (B - M) * 0.5], B)];
  });
}

/** 体の芯：yaw を積み上げた道。高さは腹が地面に付くように太さから決め、rise を足す */
function frameOf(spec, bot) {
  const step = 0.002;
  const rise = spec.rise ? curve(spec.rise) : () => 0;
  const P = [V(0, bot(-0.5) + rise(-0.5), 0)];
  for (let s = -0.5 + step / 2; s < 0.53; s += step) {
    const a = spec.yaw(Math.min(0.5, s)) * D;
    const y = bot(Math.min(0.5, s + step / 2)) + rise(s + step / 2);
    const dy = y - P[P.length - 1].y;
    const run = Math.sqrt(Math.max(step * step * 0.2, step * step - dy * dy)); // 登る分だけ前へ進まない（長さを1に保つ）
    P.push(P[P.length - 1].clone().add(V(Math.cos(a) * run, dy, Math.sin(a) * run)));
  }
  const at = (s) => {
    const f = Math.min(P.length - 1.001, Math.max(0, (s + 0.5) / step));
    const i = Math.floor(f);
    return P[i].clone().lerp(P[i + 1], f - i);
  };
  return (s) => {
    const t = at(s + 0.008).sub(at(s - 0.008)).normalize();
    const b = V(-t.z, 0, t.x).normalize(); // 右手の側（水平）
    return { o: at(s), t, n: b.clone().cross(t).normalize(), b };
  };
}

export function body(spec) {
  const { girth, head, sec: { top = 0.95, bot = 0.86, w = 1.05, pb = 0.8, pt = 1 } = {} } = spec;
  const R = curve(girth);
  const H = headKeys(head);
  const neck = 0.5 - head.L / 1000;
  const keys = [...girth.map(([s, r]) => [s, trunk(r * top, r * bot, r * w, pb, pt)]), ...H];
  const chin = curve([...girth.map(([s, r]) => [s, (r * bot) / 1000]), [neck + 0.012, -Math.min(...head.bot.map((k) => k[1])) / 1000], [0.5, -Math.min(...head.bot.map((k) => k[1])) / 1000]]);
  const frame = frameOf(spec, chin);
  const sk = spineBody(frame, keys);
  const S = (s, deg, side = 1) => {
    if (deg < 0) return S(s, -deg, -side);
    if (deg > 180) return S(s, 360 - deg, -side);
    return sk.S(s, tOf(deg), side);
  };
  const hs = (h) => 0.5 - (head.L / 1000) * (1 - h);
  return { S, R, frame, neck, hs, hOf: (s) => 1 - (0.5 - s) / (head.L / 1000), on: (s, deg, side = 1, lift = 0) => sk.on(s, tOf(Math.min(180, Math.max(0, deg))), side, lift), seam: sk.seam, wide: (s) => R(s) / Math.max(...girth.map((g) => g[1])) };
}

/** 輪を順につないだ体の面。輪は数か { u, warp }。warp(deg) は輪の点を前後へずらす量（帯のふちを腹で広げる・ふぞろいにする） */
export function skin(k, rings, degs, color) {
  const f = new Faces();
  const L = rings.map((r) => (typeof r === 'number' ? { u: r } : r));
  for (const q of [1, -1]) {
    const P = L.map((r) => degs.map((d) => k.S(r.u + (r.warp ? r.warp(d, q) : 0), d, q)));
    for (let j = 0; j < L.length - 1; j++) {
      const u = (L[j].u + L[j + 1].u) / 2;
      const m = k.S(u, 0).add(k.S(u, 180)).multiplyScalar(0.5);
      for (let i = 0; i < degs.length - 1; i++) {
        const [a, b, c, d] = [P[j][i], P[j + 1][i], P[j][i + 1], P[j + 1][i + 1]];
        const deg = (degs[i] + degs[i + 1]) / 2;
        const put = (x, y, z) => {
          const g = x.clone().add(y).add(z).divideScalar(3);
          f.tri(x, y, z, color(u, deg, hash3(g.x * 3.1, g.y * 5.3, g.z * 4.7), q, k.hOf(u)), g.sub(m));
        };
        if ((i + j) % 2) put(a, b, c), put(c, b, d);
        else put(a, b, d), put(a, d, c);
      }
    }
    for (const j of [0, L.length - 1]) { // 両端のふた
      const out = k.frame(L[j].u).t.multiplyScalar(j ? 1 : -1);
      const m = P[j][0].clone().add(P[j][degs.length - 1]).multiplyScalar(0.5);
      for (let i = 0; i < degs.length - 1; i++) f.tri(m, P[j][i], P[j][i + 1], color(L[j].u, (degs[i] + degs[i + 1]) / 2, 0.5, q, j ? 1 : -9), out);
    }
  }
  return f.build(true);
}

/** 胴の輪の位置：尾の先は細かく、胴は n 個、頭は HS */
export const bodyRings = (k, n = 44) => [-0.5, -0.488, ...Array.from({ length: n }, (_, i) => -0.47 + ((k.neck + 0.47) * i) / (n - 1)), ...HS.map(k.hs)];
export const headRings = (k) => HS.map(k.hs);

/** 角度 d0 → d1 に広がる斑。half(v) は v（0〜1）での前後の半幅の割合、ru は前後の半幅。lean は d1 の側を前後へずらす量。side を省くと背をまたげる（d0 を負に） */
export function blot(k, { u, d0, d1, ru, half = (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)), rows = 6, hex, lift = 0.0009, side = 1, lean = 0, wob = 0, seed = 0, k: cut = 1 }) {
  const row = (sgn) => Array.from({ length: rows + 1 }, (_, i) => {
    const v = i / rows;
    const j = 1 + wob * (hash3(i, seed, sgn) - 0.5) * 2;
    return [u + lean * v + sgn * ru * Math.max(0, half(v)) * j, d0 + (d1 - d0) * v];
  });
  return strip(k.S, row(-1), row(1), { hex, side, lift, k: cut });
}
/** 角の丸い四角に近い形（p が大きいほど四角い） */
export const boxy = (p = 3) => (v) => Math.pow(Math.max(0, 1 - Math.abs(2 * v - 1) ** p), 1 / p);

/** 頭の線：[h, deg] の列を芯に、幅（度）w の帯 */
export const headBand = (k, pts, hex, lift = 0.0007, side = 1) => strip(k.S, pts.map(([h, a]) => [k.hs(h), a]), pts.map(([h, , b]) => [k.hs(h), b]), { hex, lift, side, eps: 0.002 });

/** 目・鼻の穴・ピット・口・舌 */
export function face(k, { eye, nostril, pits = [], mouth, tongue, hex }) {
  const parts = [];
  for (const q of [1, -1]) {
    const e = k.on(k.hs(eye.h), eye.deg, q, -eye.r * 0.3);
    parts.push(eyeRings(e.p, e.n, [[eye.r * 1.28, 0, eye.rim], [eye.r, eye.r * 0.45, eye.iris], [eye.r * 0.7, eye.r * 0.6, eye.iris2 ?? eye.iris]], { k: 10 }));
    parts.push(eyeRings(e.p.clone().addScaledVector(e.n, eye.r * 0.68), e.n, [[eye.r * (eye.slit ? 0.66 : 0.52), 0, eye.pupil], [eye.r * 0.4, eye.r * 0.1, eye.pupil]], { k: 8, stretch: eye.slit ? 0.42 : 1, glint: eye.r * 0.17 }));
    const n = k.on(k.hs(nostril.h), nostril.deg, q, 0.0002);
    parts.push(eyeRings(n.p, n.n, [[nostril.r, 0, hex.nose], [nostril.r * 0.6, 0.0003, hex.hole]], { k: 6 }));
    for (const [h, deg, r] of pits) {
      const o = k.on(k.hs(h), deg, q, 0.0004);
      parts.push(eyeRings(o.p, o.n, [[r, 0, hex.hole]], { k: 6 }));
    }
  }
  const line = mouth?.line ?? [[1, 102], [0.94, 102], [0.8, 102], [0.62, 102], [0.44, 103], [0.3, 100]];
  const dense = line.slice(1).flatMap((b, i) => [1, 2].map((j) => line[i].map((v, n) => v + (b[n] - v) * (j / 2))));
  parts.push(k.seam([line[0], ...dense].map(([h, d]) => [k.hs(h), tOf(d)]), mouth?.w ?? 0.0009, hex.lip, 0.0005));
  if (tongue) parts.push(...fork(k, tongue));
  return parts;
}

/** 二又の細い舌。len 口から二又までの長さ、tip 先の長さ、droop 下がる量、from 出る所 [h, 角度]（ふつうは吻の先の口） */
function fork(k, { len = 0.018, tip = 0.014, r = 0.0011, hex = 0x2a1a22, droop = 0.004, from = [1, 102] }) {
  const { t, b } = k.frame(0.5);
  const o = k.S(k.hs(from[0]), from[1], 1).add(k.S(k.hs(from[0]), from[1], -1)).multiplyScalar(0.5);
  const at = (d, y, z) => o.clone().addScaledVector(t, d).addScaledVector(b, z).add(V(0, y, 0));
  const parts = [tubeOn([at(-0.004, 0, 0), at(len * 0.5, droop * 0.15, 0), at(len, -droop * 0.2, 0)], [r, r, r * 0.95], () => hex, 4)];
  for (const q of [1, -1]) parts.push(tubeOn([at(len * 0.93, -droop * 0.18, q * r * 0.4), at(len + tip * 0.5, -droop * 0.2, q * tip * 0.24), at(len + tip, droop * 0.35, q * tip * 0.5)], [r * 0.8, r * 0.6, r * 0.25], () => hex, 3));
  return parts;
}

/** 1匹を組み立てる */
export function snake(spec) {
  const k = body(spec);
  const rings = typeof spec.rings === 'function' ? spec.rings(k) : bodyRings(k, spec.rings);
  const parts = [skin(k, rings, spec.degs, (u, deg, r, q, h) => spec.color(u, deg, r, q, h, k)), ...(spec.marks?.(k) ?? []), ...face(k, spec.face)];
  centerZ(parts);
  const box = new THREE.Box3();
  parts.forEach((g) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  parts.forEach((g) => g.translate(-(box.min.x + box.max.x) / 2, 0, 0)); // 前後のまん中を x = 0 へ（長さは変えない）
  return done(parts);
}

/** 姿勢：頭から尾へ振れる波。amp 振れ（度）、turns 波の数、ph 位相（度）、turn 尾までに向きが変わる量（度）、calm 頭の後ろのまっすぐな長さ */
export const wave = (amp, turns, ph = 0, { turn = 0, calm = 0.1, fade = 1 } = {}) => (s) => {
  const v = 0.5 - s;
  const on = smooth(calm * 0.45, calm * 1.6, v);
  return on * amp * (1 + (fade - 1) * smooth(0.5, 1, v)) * Math.sin((v - calm * 0.6) * Math.PI * 2 * turns + ph * D) + turn * smooth(calm, 1, v);
};
/** 姿勢：[s, 向き] の列をなめらかにつなぐ */
export const bends = (list) => curve([...list].sort((a, b) => a[0] - b[0]));

/** 虹色の照り：前後にゆるく移り変わる色（青緑 → 青 → 紫 → 赤紫 → 金）を、光の当たる背の側ほど強く混ぜる */
const RAINBOW = [0x2f8f8a, 0x3f78c8, 0x5a5cb4, 0xa04a94, 0xb8883c];
export const sheen = (hex, u, deg, r, amt) => {
  const x = (0.5 + 0.5 * Math.sin(u * 46 + deg * 0.05 + r * 0.9)) * 3.999;
  return mix(hex, mix(RAINBOW[Math.floor(x)], RAINBOW[Math.floor(x) + 1], x % 1), amt * (0.45 + 0.55 * r) * smooth(100, 40, deg));
};

export { curve, hash3, mix, oval, smooth, strip };
