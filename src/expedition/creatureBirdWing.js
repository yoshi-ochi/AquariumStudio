import * as THREE from 'three';
import { limb } from './creatureArthro.js';
import { mix, wound } from './creatureKit.js';
import { backbone, curve, Faces, hash3, V } from './creatureSpineKit.js';

/**
 * 飛ぶ形の部品：水平にのばした背骨と、広げた翼（保護区のフィールドだけで使う）。
 * 立つ形と同じ組み立て（creatureBirdBuild.js など）を FLY.now を置いて呼ぶと、creatureBirdKit.js が、たたんだ翼と脚の代わりにこれを付ける。
 * 飛ぶ形の原点は胴の中ほど。翼の開閉と羽ばたきはシェーダー（creatureBuilder.js の HAS_WING）。
 */
export const FLY = { now: null };
const D = Math.PI / 180;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ramp = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/** S字に縮めた首の向き（首の付け根 0 → 頭の付け根 1） */
const TUCK = curve([[0, -24], [0.18, -8], [0.32, 74], [0.44, 150], [0.58, 184], [0.72, 160], [0.84, 74], [1, 2]]);

/**
 * 飛ぶ背骨：胴はほぼ水平、首は前へのばす（tuck なら S字に縮める）、頭は立つ形の丸みのまま、くちばしを前へ向ける。
 * at { mid 胴の中ほど, neck 首の付け根, head 頭の付け根, bill くちばしの付け根 } は背骨に沿った位置
 */
export function flySpine(A, { mid, neck, head, bill }, end, tuck) {
  const ang = (s) => { const { t } = A(s); return Math.atan2(t.y, t.x) / D; };
  const base = ang(mid);
  const face = ang(bill + 0.012);
  const pitch = (s) => {
    const trunk = 4 + Math.min(14, Math.max(-14, 0.35 * (ang(Math.max(s, -0.05)) - base)));
    if (s <= neck - 0.03) return trunk;
    const r = (s - neck) / (head - neck);
    const n = tuck ? TUCK(clamp01(r)) : 5;
    if (s < head) return lerp(trunk, n, ramp((s - neck + 0.03) / 0.06));
    return lerp(n, ang(s) - face - 4, ramp((s - head) / (0.6 * (bill - head))));
  };
  const p = backbone({ from: 0, to: mid + 0.02, pitch })(mid).o;
  return backbone({ from: -0.82, to: end, o: [-p.x, -p.y, 0], pitch });
}

/**
 * 広げた翼（片側 q）。w は birdFlight.js の WINGS の値、span は翼開長（全長の倍数）、body [胴の高さ, 幅]、at 肩の点 [x, y]。
 * 前の縁と雨覆は厚みのある面、風切羽は1枚ずつ（となりと縁を共有し、先だけ分かれる）。
 * tone：cover(v 前0→後ろ1, h)・sec(h, r 付け根0→先1)・prim(k 外0→内1, r 付け根0→先1, h)・under(hex, h)（下から見た色）
 */
export function openWing({ w, span, body: [, W], at: [sx, sy], tone, q }) {
  const half = span / 2;
  const z0 = 0.32 * W;
  const c = span / w.ar;
  const reach = half - z0;
  const [arm, hand] = [reach * w.arm, reach * w.hand];
  const wrist = { x: sx + w.fwd * arm, z: z0 + arm };
  const tip = { x: wrist.x - hand * 0.25, z: wrist.z + hand };
  const cs = c * 0.86; // 次列風切の、骨から先の長さ
  const nS = Math.min(12, Math.max(6, Math.round(arm / (c * 0.24))));
  const nP = 9;
  const long = (half - tip.z) / Math.sin(w.tip * D);
  const turn = 8;
  const rays = [];
  for (let i = 0; i <= nS; i++) {
    const t = i / nS;
    rays.push({ x: lerp(sx, wrist.x, t), z: lerp(0.35 * z0, wrist.z, t), a: turn * t * t * D, len: cs * (0.94 + 0.06 * t + (i ? 0 : -0.1)), hand: i === nS ? 0.5 : 0 });
  }
  for (let j = 1; j <= nP; j++) {
    const t = j / nP;
    const full = lerp(cs, long * (1 + w.round), Math.min(1, t / (1 - 0.6 * w.round)) ** 1.15);
    rays.push({ x: lerp(wrist.x, tip.x, t), z: lerp(wrist.z, tip.z, t), a: lerp(turn, w.tip, t ** 0.92) * D, len: full * (t > 0.75 ? 1 - w.round * ((t - 0.75) / 0.25) ** 1.4 : 1), hand: 1 });
  }
  const curl = w.slot ? 0.03 : 0.07; // 外の羽は、先へ行くほど後ろへ反る
  const on = (ray, r) => V(ray.x - Math.cos(ray.a) * ray.len * r - curl * ray.len * r * r * Math.sin(ray.a), sy, q * (ray.z + Math.sin(ray.a) * ray.len * r));
  const f = new Faces();
  const fin = [];
  const up = V(0, 1, 0);
  const down = V(0, -1, 0);
  const add = (pts, tags, hex, out) => {
    const before = f.pos.length;
    f.tri(...pts, hex, out);
    if (f.pos.length === before) return;
    // tri は向きをそろえるために点を入れ替えることがあるので、位置から印を引き直す
    for (let k = before; k < f.pos.length; k += 3) fin.push(tags[pts.findIndex((p) => Math.abs(p.x - f.pos[k]) < 1e-9 && Math.abs(p.y - f.pos[k + 1]) < 1e-9 && Math.abs(p.z - f.pos[k + 2]) < 1e-9)] ?? tags[0]);
  };
  // 風切羽
  const n = rays.length - 1;
  for (let k = 0; k < n; k++) {
    const [A, B] = [rays[k], rays[k + 1]];
    const out = (k - nS) / (nP - 1); // 初列は 0（内）→ 1（外）
    const slot = w.slot && k >= n - w.slot;
    const R = slot ? [[0.25, 1], [0.5, 1], [0.66, 0.62], [0.9, 0.56]] : [[0.25, 1], [0.6, 1], [0.9, 1]];
    const point = slot ? 1 : k >= nS ? 1.02 : 1.05;
    const rows = R.map(([r, wide]) => { const [a, b] = [on(A, r), on(B, r)]; const m = a.clone().lerp(b, 0.5); return [m.clone().lerp(a, wide), m.clone().lerp(b, wide)]; });
    const end = on(A, point).lerp(on(B, point), 0.5);
    const tags = [A.hand, B.hand];
    const shade = 0.14 * (k % 2);
    const paint = (r) => { const h = hash3(k, r * 7, 3); return mix(out >= 0 ? tone.prim(1 - out, r, h) : tone.sec(h, r), 0x101010, shade); };
    const both = (pts, tg, hex) => { add(pts, tg, hex, up); add(pts.map((p) => p.clone()), tg, tone.under(hex, hash3(k, 1, 5)), down); };
    for (let j = 0; j < rows.length - 1; j++) {
      const hex = paint(R[j][0]);
      both([rows[j][0], rows[j + 1][0], rows[j][1]], [tags[0], tags[0], tags[1]], hex);
      both([rows[j][1], rows[j + 1][0], rows[j + 1][1]], [tags[1], tags[0], tags[1]], hex);
    }
    const last = rows[rows.length - 1];
    both([last[0], end, last[1]], [tags[0], (tags[0] + tags[1]) / 2, tags[1]], paint(1));
  }
  // 前の縁と雨覆：肩 → 手首 → 指先
  const thick = 0.075 * c;
  const rings = [];
  for (let k = 0; k <= n; k += k < nS ? Math.max(1, Math.floor(nS / 5)) : k === nS ? 3 : 3) rings.push(k);
  if (!rings.includes(nS)) rings.push(nS), rings.sort((a, b) => a - b);
  if (rings[rings.length - 1] !== n) rings.push(n);
  const ring = (k) => {
    const ray = rays[k];
    const o = k > nS ? (k - nS) / nP : 0;
    const [fore, th] = [c * lerp(0.13, 0.03, o), thick * lerp(1, 0.3, o)];
    const rear = Math.min(0.55 * cs, 0.42 * ray.len) / ray.len;
    const lead = V(ray.x + fore * Math.cos(o * 0.9), sy, q * (ray.z + fore * Math.sin(o * 0.9)));
    const p = (r, y) => on(ray, r).setY(sy + y);
    return { hand: ray.hand, pts: [lead, lead.clone().lerp(p(0, 0), 0.5).setY(sy + th * 0.8), p(rear * 0.25, th), p(rear * 0.65, th * 0.6), p(rear, th * 0.08), p(rear * 0.5, -th * 0.25), p(0, -th * 0.5), lead] };
  };
  const shell = rings.map(ring);
  const last = rays[n];
  shell.push({ hand: 1, pts: shell[shell.length - 1].pts.map(() => on(last, 0.3)) });
  for (let i = 0; i < shell.length - 1; i++) for (let j = 0; j < 7; j++) {
    const [a, b] = [shell[i], shell[i + 1]];
    const low = j > 3;
    const v = low ? (6 - j) / 2 : j / 3;
    const o = i >= rings.indexOf(nS) ? 1 : 0;
    const hex = (h) => { const e = o && j > 1 && !low ? mix(tone.cover(v, h), tone.prim(0.5, 0, h), 0.45) : tone.cover(v, h); return low ? tone.under(e, h) : e; };
    const face = low ? down : j === 0 ? V(1, 0.6, 0) : up;
    add([a.pts[j], b.pts[j], a.pts[j + 1]], [a.hand, b.hand, a.hand], hex(hash3(i, j, 1)), face);
    add([a.pts[j + 1], b.pts[j], b.pts[j + 1]], [a.hand, b.hand, b.hand], hex(hash3(i, j, 2)), face);
  }
  const g = f.build(true);
  g.setAttribute('aFin', new THREE.Float32BufferAttribute(new Float32Array(fin.length).fill(6), 1));
  g.setAttribute('aFinT', new THREE.Float32BufferAttribute(fin, 1));
  g.userData.wound = true; // 面の向きは、上の面と下の面を分けて作ってある
  g.userData.hinge = [z0, sy, arm, wrist.x]; // 肩の横の位置・高さ・肩から手首まで・手首の前後の位置（シェーダーの uWing）
  return g;
}

/** 後ろへそろえて伸ばした脚（脚の長い鳥だけ）。leg：creatureBirdBuild.js の spec.leg（cm）、K 1cm の長さ */
export function trailLegs({ frame, leg: L, body: [H, W], K, from }) {
  const len = ((L.ex ?? 0) + L.t) * K;
  if (len < 0.1) return [];
  return [1, -1].flatMap((q) => {
    const p = (s, u) => { const f = frame(s); return f.o.addScaledVector(f.n, u * H).addScaledVector(f.b, q * 0.16 * W); };
    const r = L.r * K;
    const a = p(from, -0.3);
    const b = p(from - len, -0.2);
    const toe = p(from - len - L.toe * K * 0.9, -0.24);
    const g = [limb([a.toArray(), a.clone().lerp(b, 0.5).toArray(), b.toArray()], [r * 1.5, r * 1.15, r], () => L.bare ?? L.hex, { n: 5, steps: 3 }), limb([b.toArray(), toe.toArray()], [[r * 1.6, r * 0.8], [r * 0.5, r * 0.4]], () => L.hex, { n: 5, steps: 3 })];
    return g;
  });
}

/** 飛ぶ形では使わない部品（たたんだ翼）の代わり */
export const unused = () => {
  const g = new Faces().build(true);
  g.userData.drop = true;
  return g;
};

/** 部品 g の頂点の、背骨 frame(s) から見た位置（前後・上下）の範囲 */
function reach(g, f) {
  const p = g.attributes.position;
  const v = V(0, 0, 0);
  let [fore, up] = [-Infinity, 0];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(f.o);
    fore = Math.max(fore, v.dot(f.t));
    up += v.dot(f.n) / p.count;
  }
  return { fore, up };
}

const luma = (hex) => (0.3 * (hex >> 16) + 0.59 * ((hex >> 8) & 255) + 0.11 * (hex & 255)) / 255;

/**
 * 飛ぶ形の仕上げ（creatureBirdKit.js の finishBird の代わり）。T は FLY.now。
 * 残す物：体の皮・頭の部品・尾・尾より後ろへ伸びる飾り羽・腹の側の模様。外す物：たたんだ翼とその上の模様・立つ脚
 */
export function flyBird(T, body, head, trunk, rest) {
  const { A, F, mark } = T;
  const [H] = T.body;
  const tail = trunk.parts.filter((g) => g.attributes.position.count && !g.userData.drop && (g.userData.tail || T.train || reach(g, A(0)).fore < 0.04));
  const marks = rest.filter((g) => !(g.attributes.aFin?.getX(0) >= 7) && (g.userData.at > mark.neck || reach(g, A(g.userData.at)).up < 0.25 * H));
  const bird = [body.skin, ...head.parts, ...tail, ...marks];
  wound(bird.filter((g) => !g.userData.wound));
  head.parts.forEach((g) => body.pose(g, head.s));
  tail.forEach((g) => body.pose(g, 0.01));
  const sh = F(lerp(mark.mid, mark.neck, 0.72));
  const at = sh.o.addScaledVector(sh.n, 0.2 * H);
  const { fold, prim, belly } = T;
  const pick = (k, r) => (typeof prim === 'function' ? prim(Math.min(3, Math.floor(k * 4)), Math.min(3, Math.floor(r * 4))) : prim);
  const tone = {
    cover: (v, h) => fold(0.16 + 0.3 * v, 0.22 + 0.42 * v, h),
    sec: (h, r) => (typeof T.sec === 'function' ? T.sec(r) : T.sec ?? fold(0.5, 0.87, h)),
    prim: (k, r) => pick(k, r),
    // 下の面は影になるので、白い羽は色みを抜く（わずかな赤みが、桃色に転ぶ）
    under: (hex, h) => { const u = mix(hex, belly(h), luma(hex) < 0.22 ? 0.14 : 0.45); return luma(u) > 0.84 ? mix(u, 0xeef1f2, 0.85) : u; },
  };
  const wings = [1, -1].map((q) => openWing({ w: T.wing, span: T.span * T.K * 100, body: T.body, at: [at.x, at.y], tone, q }));
  T.hinge = wings[0].userData.hinge;
  const legs = T.leg && !T.leg.web ? trailLegs({ frame: F, leg: T.leg, body: T.body, K: T.K, from: 0.45 * mark.mid }) : [];
  const parts = [...bird, ...wings, ...wound(legs)];
  parts.forEach((g) => { (g.userData.photo = true), (g.userData.lay = 0); });
  return parts;
}
