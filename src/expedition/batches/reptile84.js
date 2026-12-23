import * as THREE from 'three';
import { loft, mix, smooth, spine, wound } from '../creatureKit.js';
import { finish, gaitLeg, hash3, spikes } from '../creatureHerpKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { ANG, Faces, V, curve, fitLength, spineBody, thorns, trunk } from '../creatureSpineKit.js';

/**
 * 第84弾（爬虫類30種）で共有する部品。1種 約2,000 三角形に収めるため、面の数を引数で決められるものだけを置く。
 * - pathBody：通り道（[x, z, 浮かせる高さ] の点。尾 → 頭）に沿って断面を並べる体。長さは体に沿って1。折り返しても、立ち上がっても、背の向きがひっくり返らない
 * - skin：色の境（背から何度か）を輪切りごとに変えて、菱形・銭形・帯を面の辺そのもので描く皮。左右で違う模様も描ける
 * - headKeys：頭の断面の表（形の型と寸法から作る）
 * - eyeOn・tongue・leanLeg：面数を抑えた目・舌・あし
 */
const D = Math.PI / 180;
const pick = (hex, ...a) => (typeof hex === 'function' ? hex(...a) : hex);

/** 角度（背 0°〜腹 180°）→ 断面の点の番号 */
export const tOf = (deg) => {
  let i = 0;
  while (i < ANG.length - 2 && deg > ANG[i + 1]) i++;
  return i + Math.min(1, Math.max(0, (deg - ANG[i]) / (ANG[i + 1] - ANG[i])));
};

/** 通り道の枠。points：[x, z, 浮かせる高さ]（単位は自由。全体の長さを1にする）、belly(s)：中心から腹までの高さ（地面に寝かせる分）。背の向きは尾から（rev なら頭から）受け渡す。real なら点の座標をそのまま使う（s は 0〜1 の割合） */
export function pathFrame(points, belly = () => 0, rev = false, real = false) {
  const c = new THREE.CatmullRomCurve3(points.map(([x, z, y = 0]) => V(x, y, z)), false, 'centripetal');
  c.arcLengthDivisions = 600;
  const N = 400;
  const k = real ? 1 : 1 / c.getLength();
  const P = Array.from({ length: N + 1 }, (_, i) => { const p = c.getPointAt(i / N).multiplyScalar(k); p.y += belly(i / N); return p; });
  const T = P.map((_, i) => P[Math.min(N, i + 2)].clone().sub(P[Math.max(0, i - 2)]).normalize());
  let n = V(0, 1, 0);
  const order = rev ? [...T].reverse() : T;
  const U = order.map((t) => { // 前の輪の背の向きを受け渡し、寝ている所では真上へ戻す
    n = n.clone().addScaledVector(t, -n.dot(t)).normalize();
    const up = V(0, 1, 0).addScaledVector(t, -t.y).normalize();
    const w = smooth(0.92, 0.6, Math.abs(t.y));
    if (n.dot(up) > -0.2) n = n.lerp(up, w * 0.35).addScaledVector(t, 0).normalize();
    return n.clone();
  });
  if (rev) U.reverse();
  return (s) => {
    const f = Math.min(N - 0.001, Math.max(0, s * N));
    const i = Math.floor(f);
    const t = T[i].clone().lerp(T[i + 1], f - i).normalize();
    const m = U[i].clone().lerp(U[i + 1], f - i);
    m.addScaledVector(t, -m.dot(t)).normalize();
    return { o: P[i].clone().lerp(P[i + 1], f - i), t, n: m, b: t.clone().cross(m) };
  };
}

/** 枠と断面の表から、角度で指せる体の面を作る。S(s, deg, side)、on(s, deg, side, lift) → { p, n, f } */
export function surface(frame, keys) {
  const sk = spineBody(frame, keys);
  const S = (s, deg, side = 1) => {
    if (deg < 0) return S(s, -deg, -side);
    if (deg > 180) return S(s, 360 - deg, -side);
    return sk.S(s, tOf(deg), side);
  };
  const on = (s, deg, side = 1, lift = 0) => (deg < 0 ? on(s, -deg, -side, lift) : sk.on(s, tOf(deg), side, lift));
  /** 口の合わせ目：[s, 角度] の列（先頭が鼻先） */
  const mouth = (line, w, hex, lift) => {
    const dense = line.slice(1).flatMap((q, i) => [1, 2].map((k) => line[i].map((v, j) => v + (q[j] - v) * (k / 2))));
    return sk.seam([line[0], ...dense].map(([s, d]) => [s, tOf(d)]), w, hex, lift);
  };
  return { S, on, mouth, frame };
}

/** 皮。rings：輪切りの位置、zones：背 → 腹の色帯 { n 分割, to(s, side) 下の境の角度, hex 色か (s, deg, h, side, j) => 色 }（最後の帯は 180°） */
export function skin(S, rings, zones, { caps = [true, true] } = {}) {
  const f = new Faces();
  const mid = (s) => S(s, 0, 1).add(S(s, 180, 1)).multiplyScalar(0.5);
  const M = rings.map(mid);
  for (const side of [1, -1]) {
    const rows = rings.map((s) => {
      let from = 0;
      const out = [[0, 0]];
      zones.forEach((z, k) => {
        const to = k === zones.length - 1 ? 180 : Math.min(180, Math.max(from, z.to(s, side)));
        for (let i = 1; i <= z.n; i++) out.push([from + ((to - from) * i) / z.n, k]);
        from = to;
      });
      return out;
    });
    const P = rows.map((r, j) => r.map(([deg]) => S(rings[j], deg, side)));
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < rows[0].length - 1; i++) {
      const [a, b, c, d] = [P[j][i], P[j + 1][i], P[j][i + 1], P[j + 1][i + 1]];
      const s = (rings[j] + rings[j + 1]) / 2;
      const deg = (rows[j][i][0] + rows[j][i + 1][0] + rows[j + 1][i][0] + rows[j + 1][i + 1][0]) / 4;
      const face = (p, q, r) => {
        const m = p.clone().add(q).add(r).divideScalar(3);
        const hex = pick(zones[rows[j][i + 1][1]].hex, s, deg, hash3(m.x, m.y, m.z), side, j);
        if (side > 0) f.tri(p, r, q, hex); // 向きは輪の並びから決める（きつく曲がった内側でも裏返らない）
        else f.tri(p, q, r, hex);
      };
      if ((i + j) % 2) face(a, b, c), face(c, b, d);
      else face(a, b, d), face(a, d, c);
    }
    [0, rings.length - 1].forEach((j, e) => {
      if (!caps[e]) return;
      const out = M[j].clone().sub(M[e ? j - 1 : 1]);
      for (let i = 0; i < rows[0].length - 1; i++) f.tri(M[j], P[j][i], P[j][i + 1], pick(zones[rows[j][i + 1][1]].hex, rings[j], (rows[j][i][0] + rows[j][i + 1][0]) / 2, 0.5, side, Math.min(j, rings.length - 2)), out);
    });
  }
  return f.build(true);
}

/** 頭の型：[首 0 → 鼻先 1 の位置, 幅, 背の高さ, 腹の深さ]（最大に対する割合） */
const HEADS = {
  oval: [[0.14, 0.8, 0.86, 0.9], [0.36, 1, 1, 0.92], [0.58, 0.9, 0.96, 0.82], [0.78, 0.68, 0.74, 0.7], [0.92, 0.47, 0.55, 0.56], [1, 0.2, 0.2, 0.36]],
  viper: [[0.08, 0.7, 0.84, 0.9], [0.24, 1, 0.95, 0.95], [0.46, 0.93, 1, 0.86], [0.7, 0.66, 0.86, 0.74], [0.9, 0.46, 0.68, 0.62], [1, 0.26, 0.3, 0.4]],
  broad: [[0.14, 0.8, 0.88, 0.9], [0.36, 1, 1, 0.95], [0.58, 0.88, 0.95, 0.86], [0.78, 0.7, 0.76, 0.76], [0.94, 0.52, 0.55, 0.62], [1, 0.3, 0.28, 0.42]],
  beak: [[0.08, 0.8, 0.86, 0.88], [0.28, 1, 1, 1], [0.52, 0.93, 0.98, 0.94], [0.74, 0.68, 0.84, 0.84], [0.92, 0.42, 0.6, 0.7], [1, 0.22, 0.34, 0.5]],
  lizard: [[0.1, 0.82, 0.88, 0.92], [0.3, 1, 1, 1], [0.5, 0.88, 0.98, 0.9], [0.7, 0.66, 0.76, 0.74], [0.88, 0.42, 0.53, 0.54], [1, 0.16, 0.2, 0.3]],
  pointed: [[0.12, 0.88, 0.9, 0.9], [0.3, 1, 1, 0.95], [0.46, 0.88, 0.95, 0.85], [0.62, 0.55, 0.62, 0.65], [0.82, 0.32, 0.4, 0.42], [1, 0.07, 0.1, 0.12]],
};

/** 断面 [横, 縦] を、背 t・腹 b・半幅 w から作る。sq は角ばり（0 で丸い、1 で箱）、cheek は頬の高さ */
export function headSec(t, b, w, { sq = 0.5, low = 0.8 } = {}) {
  const [rw, ry] = [w * (0.62 + 0.18 * sq), t * (0.62 + 0.22 * sq)];
  const lip = -0.32 * b;
  const g = 0.09 * b;
  const [jw, jy] = [w * low, -0.74 * b];
  return [[0, t], [rw * 0.42, t - (t - ry) * 0.12], [rw * 0.78, t - (t - ry) * 0.45], [rw, ry], [rw + (w - rw) * 0.5, ry * 0.58], [w, ry * 0.12], [w * 0.985, lip + g], [w * 0.965, lip - g], [jw, jy], [jw * 0.78, jy - (b * 0.26) * 0.6], [jw * 0.42, jy - (b * 0.26) * 0.92], [0, -b]];
}

/** 頭の断面の表。s0 首の終わり、s1 鼻先、w 半幅、t 背の高さ、b のどの深さ（1/1000） */
export const headKeys = (s0, s1, w, t, b, type = 'oval', opt) => (typeof type === 'string' ? HEADS[type] : type).map(([k, a, c, d]) => [s0 + (s1 - s0) * k, headSec(t * c, b * d, w * a, opt)]);

/** 目：まぶた → 虹彩 → 瞳。r 半径、pupil：'round'・'slit'（縦長）・'bar'（横長） */
export function eyeOn(q, r, { lid, iris, pupil = 'round', seg = 8, bulge = 0.34, sink = 0.16, glint = 0.2 }) {
  const p = q.p.clone().addScaledVector(q.n, -r * sink);
  const big = pupil === 'round' ? 0.56 : 0.6;
  const [ry, st] = pupil === 'bar' ? [0.26, 2.7] : pupil === 'slit' ? [0.7, 0.34] : [big, 1];
  return [
    eyeRings(p, q.n, [[r * 1.25, 0, lid], [r, r * bulge, iris]], { k: seg }),
    eyeRings(p.clone().addScaledVector(q.n, r * (bulge + 0.15)), q.n, [[r * ry, 0, 0x0b0a08]], { k: 6, stretch: st, glint: r * glint }),
  ];
}
/** 小さな穴（鼻・ピット・耳） */
export const pit = (q, r, rim, hex = 0x0c0a08, k = 6, stretch = 1) => eyeRings(q.p, q.n, [[r * 1.45, 0, rim], [r, r * 0.25, hex]], { k, stretch });

/** 先の割れた舌。o 根元、t 前向き、up 上向き、L 長さ、w 半幅 */
export function tongue(o, t, up, L, w, hex) {
  const f = new Faces();
  const b = t.clone().cross(up).normalize();
  const at = (x, y, z) => o.clone().addScaledVector(t, x * L).addScaledVector(up, y * L).addScaledVector(b, z);
  for (const s of [1, -1]) {
    const h = V(0, 0, 0).addScaledVector(up, s * w * 0.3);
    const n = up.clone().multiplyScalar(s);
    const q = (x, y, z) => at(x, y, z).add(h);
    f.tri(q(-0.1, 0, w), q(-0.1, 0, -w), q(0.6, -0.08, w * 0.9), hex, n);
    f.tri(q(-0.1, 0, -w), q(0.6, -0.08, -w * 0.9), q(0.6, -0.08, w * 0.9), hex, n);
    for (const e of [1, -1]) f.tri(q(0.6, -0.08, 0), q(0.6, -0.08, e * w * 0.9), at(1, 0.06, e * w * 3), hex, n);
  }
  return f.build(true);
}

/** 点の列 pts と太さ radii（[面内, 左右] か数値）の管。seg 角形、steps 輪の数 */
export function pipe(pts, radii, hexFn, { steps = 6, seg = 6 } = {}) {
  const sp = spine(pts, radii, steps);
  const rings = sp.map((s) => Array.from({ length: seg }, (_, i) => {
    const a = ((i + 0.5) / seg) * Math.PI * 2;
    return s.p.clone().addScaledVector(s.n1, Math.cos(a) * s.r[0]).addScaledVector(s.n2, Math.sin(a) * s.r[1]).toArray();
  }));
  return wound([loft(rings, typeof hexFn === 'function' ? hexFn : () => hexFn)])[0];
}

/**
 * 面数を抑えたあし。pts・radii：付け根 → 足の甲。list：指 [向き（度。0 が前、+ が外）, 長さ]。
 * 指は「まん中を浮かせた2節の三角の管」、claw で先に爪。web：水かきの色、dress(皮) → 一緒に動く飾り（斑・とげ）
 */
export function leanLeg(pts, radii, hexFn, side, list, { r, hex, claw = 0, clawHex = 0x16140f, web = null, steps = 7, seg = 6, knuckle = 1.5, dress = () => [], reach = 0.85 }) {
  const skinned = pipe(pts, radii, hexFn, { steps, seg });
  const parts = [skinned, ...dress(skinned, pts)];
  const F = V(...pts[pts.length - 1]);
  const f = new Faces();
  const tips = list.map(([deg, len], i) => {
    const d = V(Math.cos(deg * D), 0, side * Math.sin(deg * D));
    const b = V(-d.z, 0, d.x);
    const at = (k, y, w, z) => F.clone().addScaledVector(d, len * k).addScaledVector(b, z * w).setY(y);
    const ring = (k, y, w) => [at(k, y + w, w, 0), at(k, Math.max(0.0004, y - w), w, 1.1), at(k, Math.max(0.0004, y - w), w, -1.1)];
    const R = [ring(-0.12, Math.max(r, F.y), r * 1.15), ring(0.5, r * knuckle, r), ring(1, r * 0.85, r * 0.72)];
    const tone = pick(hex, i);
    for (let j = 0; j < 2; j++) for (let e = 0; e < 3; e++) {
      const g = (e + 1) % 3;
      const c = [...R[j], ...R[j + 1]].reduce((m, p) => m.addScaledVector(p, 1 / 6), V(0, 0, 0));
      const out = R[j][e].clone().add(R[j][g]).add(R[j + 1][e]).add(R[j + 1][g]).multiplyScalar(0.25).sub(c);
      f.tri(R[j][e], R[j][g], R[j + 1][e], tone, out);
      f.tri(R[j][g], R[j + 1][g], R[j + 1][e], tone, out);
    }
    const tip = at(1, r * 0.4, 0, 0).addScaledVector(d, claw || r * 0.9);
    for (let e = 0; e < 3; e++) f.tri(R[2][e], R[2][(e + 1) % 3], tip, claw ? clawHex : tone, R[2][e].clone().add(R[2][(e + 1) % 3]).multiplyScalar(0.5).sub(at(1, r * 0.85, 0, 0)));
    return [F.clone().addScaledVector(d, r), at(reach, r * 0.9, 0, 0)];
  });
  if (web) for (let i = 0; i < tips.length - 1; i++) for (const s of [1, -1]) {
    const y = r * (0.55 + s * 0.12);
    const [a0, a1, b0, b1] = [...tips[i], ...tips[i + 1]].map((p) => p.clone().setY(y));
    const m = a1.clone().add(b1).multiplyScalar(0.5).lerp(a0, 0.18);
    f.tri(a0, a1, m, web, V(0, s, 0));
    f.tri(b0, m, b1, web, V(0, s, 0));
    f.tri(a0, m, b0, web, V(0, s, 0));
  }
  parts.push(f.build(true));
  return gaitLeg(parts, pts[0], pts[pts.length - 1]);
}

/** 平たい多角形の貼り物：面 on の上の点 [s, deg] を順につなぐ（中心から扇形） */
export function decal(on, s, deg, side, pts, hex, lift = 0.0008, f = new Faces()) {
  const c = on(s, deg, side, lift);
  const P = pts.map(([ds, dd]) => on(s + ds, deg + dd, side, lift).p);
  P.forEach((p, i) => f.tri(c.p, p, P[(i + 1) % P.length], hex, c.n));
  return f;
}

/** 仕上げ：外向きにそろえ、暗い色が濁らない印を付ける。ground なら y = 0 より下を切り、前後と左右のまん中を原点へ */
export function settle(parts, { ground = true, fit = false } = {}) {
  finish(parts);
  const box = new THREE.Box3();
  parts.forEach((g) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  if (fit) fitLength(parts);
  const [dx, dy, dz] = [fit ? 0 : -(box.min.x + box.max.x) / 2, ground ? 0 : -(box.min.y + box.max.y) / 2, -(box.min.z + box.max.z) / 2];
  for (const g of parts) {
    g.translate(dx, dy, dz);
    const p = g.attributes.position;
    if (ground) for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0);
    g.userData.photo = true;
  }
  return parts;
}

export const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
export { Faces, V, curve, hash3, mix, smooth, spikes, thorns, trunk };
