import { blade, mix, wound } from './creatureKit.js';
import { limb } from './creatureArthro.js';
import { LIMB, setPose, tagLimb } from './creaturePose.js';
import { zoned } from './creatureZone.js';
import { ANG, curve, spineBody, thorns, hash3, Faces, V } from './creatureSpineKit.js';
import { FLY, flyBird, flySpine, unused } from './creatureBirdWing.js';

/**
 * 水辺に立つ海鳥の部品（第55弾：ウミウ・ウミネコ・モモイロペリカン・ワタリアホウドリ）。
 * 尾の付け根からくちばしの先までを背骨に沿った1枚の皮（creatureSpineKit.js）で作り、翼・尾羽・足を付ける。
 * 単位は、首を伸ばして測った全長（くちばしの先〜尾の先）を1。+X が顔の向き、y=0 が足の裏。
 * 姿勢 A（首を下ろして食べる）・B（体を寝かせて浮く。ウミウだけ）は、背骨をもう1本ずつ用意し、皮の点を同じ s・同じ断面の位置へ移して作る。
 */
const key = (p) => `${Math.fround(p.x)},${Math.fround(p.y)},${Math.fround(p.z)}`;
/** 背 0°〜腹 180° を、断面の点の番号に直す */
const tOf = (deg) => { let i = 0; while (i < ANG.length - 2 && ANG[i + 1] < deg) i++; return i + (deg - ANG[i]) / (ANG[i + 1] - ANG[i]); };

/** 輪切りの位置：[始まり, 終わり, 分割] の列 */
export const steps = (list) => list.flatMap(([a, b, n], i) => Array.from({ length: n + (i === list.length - 1 ? 1 : 0) }, (_, k) => +(a + ((b - a) * k) / n).toFixed(4)));

/** 首を下ろした背骨の向き：head より先（頭とくちばし）は、立つ形を drop 度だけ傾けたまま。head より手前は dip の値（最後の点は自動でつなぐ） */
export const dipped = (rest, dip, head, drop) => { const c = curve([...dip, [head, rest(head) + drop]]); return (s) => (s < head ? c(s) : rest(s) + drop); };

/**
 * 体。A 立つ背骨、others { aPoseA, aPoseB } ほかの姿勢の背骨、keys 断面の表、us 輪切り、zones 色帯（creatureZone.js の zoned）。
 * S(s, 角度, 側) は体の面。pose(部品, s) は、その部品を背骨の s の所に付けたまま、姿勢に合わせて動かす
 */
export function birdBody({ A, others, keys, us, zones }) {
  const T = FLY.now;
  if (T) others = { aPoseA: (T.F = flySpine((T.A = A), T.mark, us[us.length - 1], T.tags.has('s'))) }; // 飛ぶ形（creatureBirdWing.js）
  const a = spineBody(A, keys);
  const S = (s, deg, side = 1) => a.S(s, tOf(deg), side);
  const seen = new Map();
  const skin = zoned((s, deg, side) => { const p = S(s, deg, side); seen.set(key(p), [s, tOf(deg), side]); return p; }, us, zones);
  for (const [name, B] of Object.entries(others)) {
    const b = spineBody(B, keys);
    const [m0, m1] = [us[0], us[us.length - 1]].map((s) => [S(s, 0).add(S(s, 180)).multiplyScalar(0.5), s]); // 両端のふたの中心
    setPose(skin, name, (p) => {
      const q = seen.get(key(p));
      if (q) return p.copy(b.S(...q));
      const s = p.distanceTo(m0[0]) < p.distanceTo(m1[0]) ? m0[1] : m1[1];
      return p.copy(b.S(s, 0).add(b.S(s, 11)).multiplyScalar(0.5));
    });
  }
  const pose = (g, s) => {
    for (const [name, B] of Object.entries(others)) {
      const [f, h] = [A(s), B(s)];
      setPose(g, name, (p) => {
        const v = p.clone().sub(f.o);
        p.copy(h.o).addScaledVector(h.t, v.dot(f.t)).addScaledVector(h.n, v.dot(f.n)).addScaledVector(h.b, v.dot(f.b));
      });
    }
    return g;
  };
  const on = (s, deg, side = 1, lift = 0) => a.on(s, tOf(deg), side, lift);
  return { S, on, frame: A, skin, pose };
}

/** 背骨 frame の位置 s から、上へ up・横へ side（左右 q）離れた点 */
export const beside = (frame, s, up, side, q) => { const f = frame(s); return f.o.addScaledVector(f.n, up).addScaledVector(f.b, q * side); };

/**
 * たたんだ翼の表面。stations：前から後ろへ { s, t: [上の縁, 下の縁]（体の面の角度）, lift } か、体から離れた所 { s, a: [up, side], b: [up, side] }。
 * rows：縦の分割。color(j, i, h, k)：前から j 番目・上から i 番目、k は升目の上半分 0・下半分 1。ふちは体の面まで折り返して厚みを見せる
 */
export function wingFold({ on, frame, stations, rows = 5, color, q }) {
  if (FLY.now) {
    const n = stations.length - 1;
    FLY.now.fold ??= (x, y, h) => color(Math.floor(x * n), Math.floor(y * rows), h, 1);
    return unused();
  }
  const f = new Faces();
  const P = stations.map((w, j) => Array.from({ length: rows + 1 }, (_, i) => {
    const k = i / rows;
    if (w.t) {
      const { p, n } = on(w.s, w.t[0] + (w.t[1] - w.t[0]) * k, q, w.lift * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(0.92, Math.max(0.12, k)))));
      return { p, n };
    }
    const [u, d] = [w.a, w.b].map(([up, side]) => beside(frame, w.s, up, side, q));
    const n = frame(w.s).b.multiplyScalar(q);
    return { p: u.lerp(d, k).addScaledVector(n, (w.bulge ?? 0) * Math.sin(Math.PI * k)), n };
  }));
  const hex = (j, i, m, k) => color(j, i, hash3(m.x, m.y, m.z * q), k);
  const quad = (a, b, c, d, j, i, n, flip) => {
    const m1 = a.clone().add(b).add(c).divideScalar(3);
    const m2 = c.clone().add(b).add(d).divideScalar(3);
    if (flip) f.tri(a, b, d, hex(j, i, m1, 0), n), f.tri(a, d, c, hex(j, i, m2, 1), n);
    else f.tri(a, b, c, hex(j, i, m1, 0), n), f.tri(c, b, d, hex(j, i, m2, 1), n);
  };
  for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < rows; i++) quad(P[j][i].p, P[j + 1][i].p, P[j][i + 1].p, P[j + 1][i + 1].p, j, i, P[j][i].n, (i + j) % 2);
  // 前と下の縁：体の中へ折り返す
  const under = ({ p, n }) => p.clone().addScaledVector(n, -0.02);
  for (let i = 0; i < rows; i++) quad(under(P[0][i]), P[0][i].p, under(P[0][i + 1]), P[0][i + 1].p, 0, i, frame(stations[0].s).t, 0);
  for (let j = 0; j < P.length - 1; j++) quad(P[j][rows].p, P[j + 1][rows].p, under(P[j][rows]), under(P[j + 1][rows]), j, rows - 1, frame(stations[j].s).n.negate(), 0);
  return f.build(true);
}

/** 羽 1枚：点列 pts に沿う細い板。wide 幅の向き、hex(j) は付け根から先への色 */
export const feather = (pts, w, wide, hex, prof = [0.7, 1, 0.92, 0.3]) => blade(pts.map((p) => p.toArray()), prof.map((k) => k * w), 0.0016, wide.toArray(), (j) => (typeof hex === 'function' ? hex(j) : hex));

/** 尾羽の扇。from 付け根の s・len 長さ・spread 外の羽の開き（度）・n 片側の枚数・hex(r, k)（r 付け根 0〜先 1、k 内側から 0〜n） */
export function tailFan({ frame, s, len, spread, n, w, hex, up = 0, droop = 0, round = 0.12 }) {
  if (FLY.now) spread = Math.min(38, spread * 1.7 + 3);
  const { o, t, n: N, b } = frame(s);
  const R = [0, 0.32, 0.6, 0.74, 0.9, 1];
  const out = [];
  for (let k = n; k >= 0; k--) for (const q of k ? [1, -1] : [1]) {
    const a = ((spread * k) / n) * (Math.PI / 180) * q;
    const L = len * (1 - round * (k / n) ** 2);
    const dir = t.clone().multiplyScalar(-Math.cos(a)).addScaledVector(b, Math.sin(a));
    const pts = R.map((r) => o.clone().addScaledVector(N, up - 0.0028 * k - droop * r * r).addScaledVector(b, q * w * 0.42 * k).addScaledVector(dir, L * r));
    out.push(feather(pts, w, b, (j) => hex((R[j] + R[j + 1]) / 2, k), [0.6, 0.9, 1, 1, 0.92, 0.35]));
  }
  if (FLY.now) out.forEach((g) => { g.userData.tail = true; });
  return out;
}

/**
 * 脚と水かき足。hip 腿の付け根・heel かかと（外に見える逆向きのひざ）・foot 足首、leg [腿の太さ, かかと, ふしょ]、toe 中指の長さ。
 * four：後ろ指まで水かきがつながる足（ウ・ペリカン）。hind：後ろ指の長さ（0 なら無い）
 */
export function webLeg({ q, hip, heel, foot, thigh, r, toe, hex, web, claw, plume, four = false, hind = 0.3 }) {
  const F = V(foot[0], 0.011, q * foot[1]);
  const Z = (p) => [p[0], p[1], q * p[2]];
  const H = Z(heel);
  const parts = [
    limb([Z(hip), Z(hip).map((v, i) => v * 0.45 + H[i] * 0.55), H], [thigh, thigh * 0.62, r * 1.15], (j, i) => plume(j, hash3(j, i, 2)), { n: 8, steps: 5 }),
    limb([H, F.toArray()], [r * 1.12, r], (j, i) => mix(hex, claw, 0.1 * hash3(j, i, 4)), { n: 6, steps: 3 }),
  ];
  // 指：内 → 中 → 外（後ろ指が水かきでつながる足は、その前に後ろ指）
  const toes = [[-22, 0.78], [3, 1], [27, 0.98]];
  if (four) toes.unshift([-82, 0.5]);
  const ray = (deg, len, k, y) => { const a = ((deg + 6) * Math.PI) / 180; return F.clone().add(V(Math.cos(a) * len * toe * k, 0, q * Math.sin(a) * len * toe * k)).setY(y); };
  const f = new Faces();
  const up = V(0, 1, 0);
  const K = [0, 0.45, 0.8, 1];
  const high = [0.013, 0.0085, 0.006, 0.003];
  const rows = toes.map(([d, l]) => K.map((k, j) => ray(d, l, k, high[j])));
  const tone = (h, hx) => mix(hx, claw, 0.14 * h);
  rows.forEach((A, i) => {
    const w = V(-(A[3].z - A[0].z), 0, A[3].x - A[0].x).normalize().multiplyScalar(r * 0.62);
    for (let j = 0; j < 3; j++) for (const u of [1, -1]) {
      const g = (p, k) => p.clone().addScaledVector(w, u * (1 - 0.35 * k)).setY(0.001);
      const [a, b, c, d] = [A[j], A[j + 1], g(A[j], j), g(A[j + 1], j + 1)];
      f.tri(a, b, c, tone(hash3(i, j, u), hex), up), f.tri(c, b, d, tone(hash3(i, j, u + 3), hex), up);
    }
    if (!i) return;
    // 水かき：指のあいだは少し内側へくぼむ
    const B = rows[i - 1];
    const M = K.map((k, j) => A[j].clone().lerp(B[j], 0.5).lerp(F, j === 3 ? 0.13 : 0).setY(0.003));
    for (let j = 0; j < 3; j++) for (const E of [A, B]) f.tri(E[j], E[j + 1], M[j], tone(hash3(i, j, 7), web), up), f.tri(M[j], E[j + 1], M[j + 1], tone(hash3(i, j, 9), web), up);
  });
  parts.push(f.build(true));
  const nails = rows.map((A) => ({ p: A[3].clone().setY(0.004), n: up, dir: A[3].clone().sub(A[1]).setY(-0.001), len: r * 1.5, w: r * 0.32, hex: claw }));
  if (!four && hind) {
    const p = F.clone().add(V(-r, 0.008, 0));
    nails.push({ p, n: up, dir: V(-1, -0.35, -q * 0.2), len: toe * hind, w: r * 0.45, hex });
  }
  parts.push(thorns(nails));
  const top = hip[1];
  parts.forEach((g) => tagLimb(g, q > 0 ? LIMB.LEG : LIMB.LEG_R, (p) => Math.min(1, Math.max(0, (top - p.y) / top)) ** 1.3));
  return parts;
}

/** 仕上げ：面の向きをそろえ、姿勢を付ける。head：頭の s と部品、trunk：胴の s と部品、legs は動かさない */
export function finishBird(body, head, trunk, legs) {
  if (FLY.now) return flyBird(FLY.now, body, head, trunk, legs);
  const parts = [body.skin, ...head.parts, ...trunk.parts, ...legs];
  wound(parts.filter((g) => !g.userData.wound));
  head.parts.forEach((g) => body.pose(g, head.s));
  trunk.parts.forEach((g) => body.pose(g, trunk.s));
  parts.forEach((g) => { g.userData.photo = true; }); // 陰影で色相を動かさない
  return parts;
}
