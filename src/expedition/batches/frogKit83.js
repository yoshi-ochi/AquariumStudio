import * as THREE from 'three';
import { eyeRings } from '../creatureCephKit.js';
import { finish } from '../creatureHerpKit.js';
import { mix } from '../creatureKit.js';
import { LIMB, tagLimb } from '../creaturePose.js';
import { oval } from '../creatureZone.js';
import { Faces, V, curve, done, hash3, limbTube, skull, spined, trunk, tubeOn, zoned } from './herp74.js';

/**
 * 第83弾のカエル22種で共有する組み立て。数値と出典は docs/model/batches/83.md。
 * 頭胴長1、+X が頭、y = 0 が地面。種は「胴と頭の比・口先の丸み・座る高さ・あし・目・色帯・飾り」の表（frogs83*.js）で分ける。
 *   胴 bw 半幅・bt 背まで・bb 腹まで・shape 前後の幅の配分／頭 hw 半幅・hl 長さ・ht 頭頂まで・a, b 口先の丸み（a 大きいほど丸い）・my 口の高さ
 *   姿勢 rear・front（尻と頭の、体の芯の高さ）
 */
const D = Math.PI / 180;
const K = 1000;
const pick = (h, ...x) => (typeof h === 'function' ? h(...x) : h);
/** 胴の断面の並び：[尻から首までの割合, 幅, 背, 腹]（最大を1とした比） */
const TRUNK = [[0, 0.09, 0.11, 0.13], [0.035, 0.3, 0.38, 0.34], [0.11, 0.53, 0.63, 0.56], [0.25, 0.78, 0.88, 0.79], [0.45, 0.95, 1, 0.93], [0.68, 1, 0.96, 1], [0.845, 0.94, 0.86, 0.96], [0.94, 0.88, 0.79, 0.89]];
const RT = [0, 0.035, 0.13, 0.27, 0.43, 0.59, 0.75, 0.9];
const RU = [0.08, 0.28, 0.46, 0.62, 0.77, 0.89, 0.965, 1];

export function frogBody(o) {
  const { bw, bt, bb, hw, hl, ht = bt * 0.78, hb = bb * 0.62, a = 2.5, b = 1.8, at = 2.3, my = -0.02, canth = 0, rear = 0.11, front = 0.34, shape = {}, pb = 0.85, pt = 0.88, nose = 0.1 } = o; // cuts・headCuts は輪切りの位置（帯の境に合わせるとき）、rt は胴の輪切りの割合（丸い体で増やすとき）
  const hs = 0.5 - hl;
  const kw = shape.w ? curve(shape.w) : () => 1;
  const keys = TRUNK.map(([t, w, u, d]) => {
    const f = t > 0.8 ? (t - 0.7) * 1.9 : 0; // 首で頭の幅へつなぐ
    return [-0.5 + t * (hs + 0.5), trunk(u * bt * K, d * bb * K, (w * bw * (1 - f) + hw * 0.97 * f) * kw(t) * K, pb, pt)];
  });
  const prof = (u, p, q) => Math.pow(1 - Math.pow(Math.min(u, 0.9995), p), 1 / q);
  for (const u of [0.1, 0.3, 0.5, 0.67, 0.81, 0.91, 0.97, 1]) {
    const L = hw * Math.max(nose, prof(u, a, b));
    const top = my + (ht - my) * Math.max(0.1, prof(u, at, 1.7));
    const bot = my - hb * (1 - 0.42 * u) * Math.max(0.16, prof(u, 7, 1.7));
    const up = top - my;
    keys.push([hs + u * hl, skull(top * K, [L * (0.63 + canth * 0.17) * K, (my + up * (0.78 + canth * 0.1)) * K], [L * 0.965 * K, (my + up * 0.24) * K], [L * K, my * K], [L * 0.87 * K, (my - (my - bot) * 0.52) * K], bot * K)]);
  }
  const dy = front - rear;
  const height = [[-0.5, 0], [-0.42, 0.08], [-0.3, 0.24], [-0.1, 0.55], [0.1, 0.84], [0.25, 0.97], [0.4, 1], [0.5, 0.96]].map(([s, k]) => [s, rear + dy * k]);
  const sk = spined({ from: -0.5, to: 0.505, height, keys });
  const rings = [...(o.cuts ?? (o.rt ?? RT).map((t) => -0.5 + t * (hs + 0.5))), ...(o.headCuts ?? RU).map((u) => hs + u * hl)];
  const y = curve(height);
  return { ...sk, rings, hs, hl, y, u: (k) => hs + k * hl, w: (s) => sk.S(s, 90, 1).z };
}

/** 管の根元のふた（体や足の中に隠れて見えない面）を外す。seg は断面の点の数 */
export function openRoot(g, seg) {
  const n = g.attributes.position.count;
  const [a, b] = [n - seg * 6, n - seg * 3]; // 並びは 側面 → 根元のふた → 先のふた
  for (const k of ['position', 'color']) {
    const src = g.attributes[k].array;
    g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from([...src.subarray(0, a * 3), ...src.subarray(b * 3)]), 3));
  }
  return g;
}

/** 目：まぶた → ふち → 虹彩 → 瞳 → 光の点。turn は向きの直し、brow は目の上のまぶた（{ hex, up 高さ, k 大きさ }） */
export function eye({ p, n }, r, { lid, rim, iris, inner = iris, pupil = 0x0b0a0a, stretch = 1.6, size = 0.45, out = 1, turn = [0.1, -0.3, 0], glint = 0.13, brow = null, k = 9 }) {
  const N = n.clone().add(V(...turn)).normalize();
  const up = V(0, 1, 0).addScaledVector(N, -N.y).normalize();
  const parts = [
    eyeRings(p, N, [[r * 1.16, -r * 0.3, lid], [r * 1.05, r * 0.36 * out, rim], [r * 0.86, r * 0.68 * out, iris], [r * 0.5, r * 0.94 * out, inner]], { k }),
    eyeRings(p.clone().addScaledVector(N, r * 0.985 * out), N, [[r * size, 0, pupil]], { k: 8, stretch, glint: r * glint }),
  ];
  if (brow) {
    const m = brow.k ?? 1;
    parts.push(eyeRings(p.clone().addScaledVector(up, r * (brow.up ?? 0.32)), N.clone().addScaledVector(up, 0.9).normalize(), [[r * 1.15 * m, -r * 0.35, brow.hex], [r * 0.86 * m, r * 0.5, brow.hex]], { k }));
  }
  return parts;
}

/** 指の断面は三角（上に稜、下が平ら）。真上から見た輪郭は多角の管と同じで、枚数が少ない */
const SEG = 3;
const flat3 = (v) => (Array.isArray(v) ? [v[0], v[1] * 1.15] : [v, v * 1.15]);

/** 指と水かき（herp74.js の toes を、点と断面を減らして写したもの）。list：[向き, 長さ] */
export function digits(foot, side, list, { r, pad = 0, hex, knuckle = 1.5, web = null, reach = 0.8, notch = 0.2 }) {
  const parts = [];
  const F = V(...foot);
  const lines = list.map(([deg, len], i) => {
    const d = V(Math.cos(deg * D), 0, side * Math.sin(deg * D));
    const at = (k, y) => F.clone().addScaledVector(d, len * k).setY(y);
    const P = pad
      ? [at(-0.08, Math.max(r, F.y)), at(0.42, r * knuckle), at(0.98 - (pad * 1.7) / len, r * 0.95), at(1 - (pad * 0.8) / len, pad * 0.36), at(1, pad * 0.3)]
      : [at(-0.08, Math.max(r, F.y)), at(0.45, r * knuckle), at(0.82, r * 0.95), at(1, r * 0.6)];
    const R = pad ? [r * 1.15, r, r * 0.8, [pad * 0.36, pad], [pad * 0.2, pad * 0.5]] : [r * 1.2, r, r * 0.8, r * 0.45];
    const low = P.map((p, j) => p.clone().setY(p.y - flat3(R[j])[0] * 0.4)); // 三角の底は芯に近いので、その分だけ下げて地面に着ける
    parts.push(openRoot(tubeOn(low, R.map(flat3), (j) => pick(hex, i, j / (P.length - 2)), SEG), SEG));
    return [F.clone(), P[1], P[1].clone().lerp(P[P.length - 1], Math.max(0.05, reach * 1.6 - 0.6))].map((p) => p.clone().setY(Math.max(0.0014, r * 0.7)));
  });
  if (web) {
    const f = new Faces();
    for (let i = 0; i < lines.length - 1; i++) for (const s of [1, -1]) {
      const [[a0, a1, a2], [b0, b1, b2]] = [lines[i], lines[i + 1]].map((l) => l.map((p) => p.clone().setY(p.y + s * r * 0.12)));
      const mid = a2.clone().add(b2).multiplyScalar(0.5).lerp(a0, notch * Math.max(0, reach * 1.6 - 0.6)); // 水かきが浅いと、切れこみが指の線より手前へ回って裏返る
      for (const t of [[a0, a1, b1], [a1, a2, mid], [a1, mid, b1], [b1, mid, b2]]) f.tri(...t, web, V(0, s, 0));
    }
    parts.push(f.build(true));
  }
  return parts;
}

/** 歩くときに振るあしの印。creatureHerpKit.js の gaitLeg は前後を付け根の x（0.1）で見分けるので、頭の長い種の前あしが後ろあしに化ける。前後を渡して決める */
function tagLeg(parts, root, foot, front) {
  const [r, f] = [V(...root), V(...foot)];
  finish(parts);
  for (const g of parts) tagLimb(g, front === foot[2] > 0 ? LIMB.LEG : LIMB.LEG_R, (p) => Math.min(1, p.distanceTo(r) / r.distanceTo(f)));
  return parts;
}

/** あし1本：皮の管と指。front 前あしか。hex(t, i, j)：i は断面の番号（0 が上、3 が下。左右でそろう） */
export function limb(q, pts, radii, { front, hex, steps, foot, extra = () => [] }) {
  const P = pts.map(([x, y, z]) => [x, y, q * z]);
  const [a, b] = [P[0], P[P.length - 1]];
  const skin = openRoot(limbTube(P, radii, (t, i, j) => hex(t, q > 0 ? i : 5 - i, j), { steps, seg: 6 }), 6);
  const { list, ...o } = foot;
  return tagLeg([skin, ...digits(b, q, list, o), ...extra(skin, P)], a, b, front);
}

const HAND = [[-52, 0.07], [-14, 0.098], [18, 0.112], [58, 0.092]];
const FOOT = [[-20, 0.075], [0, 0.115], [16, 0.155], [33, 0.185], [54, 0.14]];
const scale = (list, k) => list.map(([d, l]) => [d, l * k]);
const fat = (list, k) => list.map((r, i) => (i === list.length - 1 ? r : r.map((v) => v * k)));

/** 前あし：k 長さ、th 太さ、x 付け根をずらす量、out 横への張り出し、list 指、toe 指の長さ */
export function foreleg(q, B, { k = 1, th = 1, x = 0, out = 0, list = HAND, toe = 1, r = 0.0125, pts = null, y = null, steps = 9, thumb = null, ...foot }, hex, extra) {
  const ax = B.hs - 0.075 + x;
  const w = B.w(ax);
  const ry = Math.max(0.06, y ?? B.y(ax) - 0.075);
  const P = pts ?? [[ax, ry, 0.3 * w], [ax - 0.025 * k, ry * 0.88, 0.82 * w], [ax - 0.07 * k, Math.max(0.05, ry * 0.6), w + 0.042 * k + out], [ax - 0.005 * k, Math.max(0.042, ry * 0.35), w + 0.058 * k + out], [ax + 0.065 * k, Math.max(0.028, ry * 0.15), w + 0.035 * k + out], [ax + 0.11 * k, r * 1.3, w + 0.025 * k + out]];
  const bulb = thumb ? [eyeRings(V(P[5][0] - 0.006, thumb.r * 0.75, q * (P[5][2] - thumb.r * 0.75)), V(0.15, 0.45, -q).normalize(), [[thumb.r, -thumb.r * 0.4, thumb.hex], [thumb.r * 0.92, thumb.r * 0.35, thumb.hex], [thumb.r * 0.5, thumb.r * 0.85, thumb.tip ?? thumb.hex]], { k: 7 })] : []; // 拇指のふくらみ
  return limb(q, P, fat([[0.03, 0.04], [0.06, 0.06], [0.043, 0.043], [0.041, 0.038], [0.025, 0.027], [r * 1.15, 0.0145 + r * 1.2]], th), { front: true, hex, steps, extra: (g, p) => [...bulb, ...(extra?.(g, p) ?? [])], foot: { list: scale(list, toe), r, ...foot } });
}

/** たたんだ後ろあし：k 長さ、th 太さ、wide 横への広がり（胴の幅に合わせた値への倍率）、up 高さの倍率 */
export function hindleg(q, B, { k = 1, th = 1, wide = 1, up = 1, x = 0, list = FOOT, toe = 1, r = 0.0125, pts = null, steps = 14, bw, ...foot }, hex, extra) {
  const W = (bw / 0.212) * wide;
  const P = pts ?? [[-0.375, 0.125, 0.03], [-0.29, 0.14, 0.13], [-0.14, 0.15, 0.225], [-0.005, 0.132, 0.27], [0.022, 0.106, 0.292], [-0.05, 0.088, 0.305], [-0.2, 0.066, 0.292], [-0.335, 0.043, 0.25], [-0.36, 0.03, 0.252], [-0.27, 0.024, 0.292], [-0.175, r * 1.3, 0.33]]
    .map(([px, py, pz], i) => [-0.375 + x + (px + 0.375) * k, i === 10 ? py : Math.max(0.024, py * up), pz * W]);
  return limb(q, P, fat([[0.04, 0.05], [0.082, 0.078], [0.078, 0.066], [0.05, 0.046], [0.042, 0.04], [0.048, 0.042], [0.05, 0.043], [0.028, 0.026], [0.025, 0.025], [0.022, 0.025], [r * 1.15, 0.016 + r * 1.2]], th), { front: false, hex, steps, extra, foot: { list: scale(list, toe), r, ...foot } });
}

/** 面から盛り上がるこぶ（耳腺・鼓膜・まぶたのひだ）。ru・rd は [位置, 角度] の半径、h 高さ、hex は色か (k) => 色（k は 1 ふち → 0 まん中）。low は段を1つ減らす（小さいこぶ） */
export function dome(B, { u, deg, ru, rd, h, hex, side = 1, rot = 0, n = 10, low = h < 0.01 }) {
  const f = new Faces();
  const at = (i, k, lift) => {
    const t = (i / n) * Math.PI * 2;
    const [x, y] = [Math.cos(t) * k, Math.sin(t) * k];
    return B.on(u + ru * (x * Math.cos(rot) - y * Math.sin(rot)), deg + rd * (x * Math.sin(rot) + y * Math.cos(rot)), side, lift).p;
  };
  const c = B.on(u, deg, side, h);
  const L = (low ? [[1, -0.004], [0.6, h * 0.85]] : [[1, -0.004], [0.78, h * 0.62], [0.4, h * 0.95]]).map(([k, l]) => Array.from({ length: n }, (_, i) => at(i, k, l)));
  // 面の向きは、まん中の1枚で決めて全体にそろえる（1枚ずつ決めると、急なふちで裏返る）
  const top = L[L.length - 1];
  const flip = top[1].clone().sub(top[0]).cross(c.p.clone().sub(top[0])).dot(c.n) < 0;
  const tri = (a, b, d, k) => (flip ? f.tri(a, d, b, pick(hex, k)) : f.tri(a, b, d, pick(hex, k)));
  for (let i = 0; i < n; i++) {
    const m = (i + 1) % n;
    for (let j = 0; j < L.length - 1; j++) {
      tri(L[j][i], L[j][m], L[j + 1][i], 1 - j * 0.45);
      tri(L[j][m], L[j + 1][m], L[j + 1][i], 1 - j * 0.45);
    }
    tri(top[i], top[m], c.p, 0);
  }
  return f.build(true);
}

/** 面の上を走る細いうね（背側線の隆条・目の上の稜）。pts：[位置, 角度]、w 幅、h 高さ */
export function ridge(B, pts, { w, h, hex, side = 1 }) {
  const f = new Faces();
  const P = pts.map(([s, d]) => B.on(s, d, side));
  const L = P.map(({ p, n }, i) => {
    const t = P[Math.min(P.length - 1, i + 1)].p.clone().sub(P[Math.max(0, i - 1)].p).normalize();
    const e = i === 0 || i === P.length - 1 ? 0.25 : 1;
    const b = t.cross(n).normalize().multiplyScalar((w / 2) * e);
    return [p.clone().add(b).addScaledVector(n, -0.003), p.clone().addScaledVector(n, h * e), p.clone().sub(b).addScaledVector(n, -0.003), n, b.normalize()];
  });
  for (let i = 0; i < L.length - 1; i++) for (const [a, b, s] of [[0, 1, 1], [1, 2, -1]]) {
    const out = L[i][3].clone().addScaledVector(L[i][4], s);
    f.tri(L[i][a], L[i][b], L[i + 1][a], pick(hex, i), out);
    f.tri(L[i][b], L[i + 1][b], L[i + 1][a], pick(hex, i), out);
  }
  return f.build(true);
}

/** あしの皮の面に立てる突起。pick(p, h) → null か [半径, 高さ, 色]。三角形は2枚で1つの四角なので1枚おきに見る */
export function limbBumps(g, pick6) {
  const pos = g.attributes.position;
  const list = [];
  for (let i = 0; i < pos.count - 18; i += 6) {
    const [a, b, c] = [0, 1, 2].map((k) => V(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k)));
    const p = b.clone().add(c).multiplyScalar(0.5);
    const n = b.sub(a).cross(c.sub(a)).normalize();
    const m = p.y > 0.03 && n.y > -0.2 ? pick6(p, hash3(p.x, p.y, p.z)) : null;
    if (m) list.push({ p, n, r: m[0], h: m[1], hex: m[2] });
  }
  return bumps(list);
}

/** いぼ（低い多角すい）。list：{ p, n, r, h, hex } */
export function bumps(list, k = 5) {
  const f = new Faces();
  for (const { p, n, r, h, hex } of list) {
    const e = V(0.3, 0.2, 1).cross(n).normalize();
    const g = n.clone().cross(e);
    const at = (i) => p.clone().addScaledVector(n, -r * 0.25).addScaledVector(e, Math.cos((i / k) * Math.PI * 2) * r).addScaledVector(g, Math.sin((i / k) * Math.PI * 2) * r);
    const top = p.clone().addScaledVector(n, h);
    for (let i = 0; i < k; i++) f.tri(at(i), at(i + 1), top, hex, at(i).add(at(i + 1)).multiplyScalar(0.5).sub(p).addScaledVector(n, h));
  }
  return f.build(true);
}

/** 面の上に、かたよらず散らした点。[位置の範囲]・[角度の範囲]、左右で違う並び。返り値 { u, deg, side, h, i } */
export const scatter = (n, [s0, s1], [d0, d1], seed = 0) => Array.from({ length: n }, (_, i) => {
  const [a, b] = [hash3(i, seed, 1), hash3(i, seed, 7)];
  return { i, u: s0 + (s1 - s0) * ((i * 0.5698 + 0.12 * a + seed * 0.37) % 1), deg: d0 + (d1 - d0) * ((i * 0.7549 + 0.12 * b + seed * 0.61) % 1), side: i % 2 ? 1 : -1, h: hash3(i, seed, 13) };
});
/** 散らした点に立てるいぼ。size(点) → [半径, 高さ, 色] */
export const warts = (B, pts, size, k) => bumps(pts.map((o) => { const { p, n } = B.on(o.u, o.deg, o.side); const [r, h, hex] = size(o); return { p, n, r, h, hex }; }), k);
/** ふぞろいな斑の列。list：[位置, 角度, 位置の半径, 角度の半径, 左右（0 は両方）, 傾き] */
export const blots = (B, list, hex, o = {}) => list.flatMap(([u, deg, ru, rd, side = 0, rot = 0], i) => (side ? [side] : [1, -1]).map((q) => oval(B.S, { u, deg, ru, rd, rot, side: q, n: 8, wob: 0.18, seed: i * 1.7 + u * 9, hex, lift: 0.0025, ...o })));

/** あしの皮：背側 top・腹側 low の2色と、帯 bar（bars(j) が真の輪に付く） */
export const limbSkin = ({ top, low, side = mix(top, low, 0.3), bar = null, bars = () => false, edge = null }) => (t, i, j) => {
  if (i === 2 || i === 3) return edge && i === 2 ? edge : low;
  if (bar && bars(j)) return bar;
  return i === 0 || i === 5 ? mix(top, hash3(i, j, 3) > 0.5 ? 0xffffff : 0x000000, 0.06 * hash3(j, i, 5)) : side;
};

/** カエル1匹。o：frogBody の値と { zones, eye, mouth, nostril, arm, leg, armSkin, legSkin, extras(B) } */
export function frog(o) {
  const B = frogBody(o);
  const parts = o.body ? o.body(B) : [zoned(B.S, B.rings, o.zones(B))];
  const { u, deg, r, sink = 0.45, ...e } = o.eye;
  for (const q of [1, -1]) {
    parts.push(...eye(B.on(B.u(u), deg, q, -r * sink), r, e));
    if (o.nostril !== null) {
      const n = B.on(B.u(o.nostrilAt?.[0] ?? 0.9), o.nostrilAt?.[1] ?? 58, q, 0.001);
      parts.push(eyeRings(n.p, n.n, [[0.0056, 0.0008, 0x14100c]], { k: 5 }));
    }
    parts.push(...foreleg(q, B, o.arm, o.armSkin, o.extra), ...hindleg(q, B, { bw: o.bw, ...o.leg }, o.legSkin ?? o.armSkin, o.extra));
  }
  const m = o.mouth ?? {};
  const end = m.end ?? 0.1;
  parts.push(B.mouth((m.line ?? [[1, 101], [0.9, 101], [0.55, 101], [end + 0.18, 101 + (m.dip ?? 0) * 0.4], [end, 98 + (m.dip ?? 0)]]).map(([k, d]) => [B.u(k), d]), m.w ?? 0.006, m.hex ?? 0x3a2c20, 0.0022));
  parts.push(...(o.extras?.(B) ?? []).flat());
  return done(parts);
}
export { Faces, V, curve, done, eyeRings, hash3, mix, oval, tubeOn, zoned };
