import { mix } from '../creatureKit.js';
import { dot, eyeRings } from '../creatureCephKit.js';
import { line, oval } from '../creatureZone.js';
import { frogEye } from './frog74.js'; // 目はアマガエルと同じ部品
import { Faces, V, done, legOf, skull, spined, trunk } from './herp74.js';
import { bodyTris, limbTris, rodOn, skinned } from './skin81.js';

/**
 * 第81弾のカエル20種で共有する「寸法の表 → カエル1匹」。頭胴長1、+X が頭、y = 0 が地面。
 * 表の数値はどれも頭胴長比で、体は横から見た高さ（地面から）で書く。
 *   body  [[s, 背の高さ, 腹の高さ, 半幅, 腹の丸み, 背の丸み], …]  s は尾の端 −0.5 → 頭 0.5
 *   head  { s0 あごの付け根, top 頭頂, lip [付け根, 鼻先] の口の高さ, chin のどの高さ, w 半幅, plan 上から見た丸み（小さいほどとがる）, side 横から見た丸み, tip 鼻先の厚み, brow 眉の張り }
 * 種ごとの形は、この表と、あし・目・突起の部品の組み合わせで変える。
 */
const DEG = [0, 17, 34, 51, 68, 84, 98, 112, 130, 154, 180];
const sup = (k, p) => Math.pow(Math.max(0, 1 - Math.pow(k, p)), 1 / p);
const K = [0, 0.15, 0.3, 0.44, 0.57, 0.69, 0.79, 0.87, 0.94, 0.98, 1];

export function hullOf({ body, head: h, gap = 0.058, degs = DEG }) {
  const s1 = h.s1 ?? 0.5;
  const at = (k) => h.s0 + (s1 - h.s0) * k;
  const skulls = K.map((k) => {
    const lip = h.lip[0] + (h.lip[1] - h.lip[0]) * k;
    const top = lip + Math.max(h.tip ?? 0.02, (h.top - h.lip[0]) * sup(k, h.side ?? 2.4) + (h.tip ?? 0.02) * k);
    const chin = lip - Math.max(0.012, (h.lip[0] - h.chin) * sup(k, h.under ?? 2));
    const w = Math.max(0.014, h.w * sup(k, h.plan ?? 2.2));
    const c = lip + 0.022; // 断面の中心。口の合わせ目はいつもここから 0.022 下
    const [t, b] = [(top - c) * 1000, (chin - c) * 1000];
    const W = w * 1000;
    const m = Math.min(1, W / 60);
    return { s: at(k), c, pts: skull(t, [W * (h.brow ?? 0.64), t * 0.78], [W * 0.97, t * 0.1], [W, -22 * m], [W * 0.92, -22 * m + (b + 22 * m) * 0.5], b) };
  });
  const c0 = (body[0][1] + body[0][2]) / 2;
  const trunks = body.map(([s, top, bot, w, pb = 0.9, pt = 0.86]) => {
    // 断面の中心は、尾の端から口の高さへ向かう直線に寄せる（上下のまん中のままだと首で急に折れ、背に段ができる）
    const line = c0 + ((h.lip[0] + 0.022 - c0) * (s + 0.5)) / (h.s0 + 0.5);
    const c = Math.min(top - (top - bot) * 0.3, Math.max(bot + (top - bot) * 0.3, (top + bot) * 0.05 + line * 0.9));
    return { s, c, pts: trunk((top - c) * 1000, (c - bot) * 1000, w * 1000, pb, pt) };
  });
  const all = [...trunks, ...skulls];
  const sk = spined({ from: -0.5, to: s1 + 0.005, height: all.map((r) => [r.s, r.c]), keys: all.map((r) => [r.s, r.pts]) });
  const n = Math.max(3, Math.round((h.s0 + 0.41) / gap));
  const us = [-0.5, -0.485, -0.455, ...Array.from({ length: n }, (_, i) => -0.41 + ((h.s0 + 0.41) * i) / n), ...K.map(at)];
  return { ...sk, us, degs };
}

/** 前あしの通る点：肩 [x, y, z]、out ひじの張り出し、fwd 手を前へ出す量、spread 手を外へ出す量 */
export const fore = ({ x = 0.13, y = 0.23, z = 0.14, out = 0.075, fwd = 0.105, spread = 0.06, bend = 0.6, foot = 0.0165 } = {}) => [
  [x, y, z * 0.35], [x - 0.02, y * 0.86, z], [x - 0.02 - 0.05 * (0.6 + bend), y * bend, z + out], [x + fwd * 0.12, y * bend * 0.55, z + out * 1.15], [x + fwd * 0.66, foot + 0.022, z + spread * 1.1], [x + fwd, foot, z + spread]];
/** たたんだ後ろあしの通る点：腰 hip・ひざ knee・かかと heel・足 toe の x、腰の z、横への張り出し out、ひざの高さ y */
export const hind = ({ hip = -0.375, knee = 0.022, heel = -0.36, toe = -0.175, z = 0.13, out = 0.165, y = 0.13, up = 0.125, foot = 0.0165, splay = 0.035 } = {}) => [
  [hip, up, z * 0.25], [hip + 0.085, up * 0.4 + y * 0.72, z], [(hip + knee) * 0.5 + 0.03, y * 1.14, z + out * 0.58], [knee - 0.03, y, z + out * 0.86], [knee, y * 0.8, z + out], [knee - 0.075, y * 0.66, z + out * 1.06],
  [(knee + heel) * 0.5 - 0.03, y * 0.5, z + out], [heel + 0.03, 0.043, z + out * 0.75], [heel, 0.03, z + out * 0.76], [(heel + toe) * 0.5, 0.024, z + out], [toe, foot, z + out + splay]];
const FORE_R = [[0.026, 0.034], [0.05, 0.05], [0.036, 0.036], [0.034, 0.032], [0.02, 0.023], [0.0135, 0.027]];
const HIND_R = [[0.034, 0.042], [0.072, 0.068], [0.07, 0.06], [0.045, 0.04], [0.037, 0.034], [0.042, 0.036], [0.044, 0.038], [0.025, 0.024], [0.022, 0.023], [0.02, 0.023], [0.0135, 0.03]];
const FORE_TOES = [[-52, 0.066], [-14, 0.092], [18, 0.108], [58, 0.086]];
const HIND_TOES = [[-20, 0.07], [0, 0.108], [16, 0.145], [33, 0.175], [54, 0.13]];

/** 指と水かき。list [向き, 長さ]、r 太さ、pad 吸盤の半径、hex(i, j) j は 0 根元〜1 先、web [[届く割合, 色], …] を根元から順に、notch ふちのくぼみ */
export function feet(foot, q, list, { r = 0.0115, pad = 0, hex, seg = 4, web = null, notch = 0.16, knuckle = 1.6 }) {
  const D = Math.PI / 180;
  const F = V(...foot);
  const parts = [];
  const lines = list.map(([deg, len], i) => {
    const d = V(Math.cos(deg * D), 0, q * Math.sin(deg * D));
    const at = (k, y) => F.clone().addScaledVector(d, len * k).setY(y);
    const P = pad ? [at(-0.06, Math.max(r, F.y)), at(0.42, r * knuckle), at(Math.max(0.6, 1 - (pad * 2.3) / len), r * 0.95), at(1 - pad / len, pad * 0.36), at(1, pad * 0.3)]
      : [at(-0.06, Math.max(r, F.y)), at(0.45, r * knuckle), at(1, r * 0.7)];
    const R = pad ? [r * 1.1, r, r * 0.8, [pad * 0.36, pad], [pad * 0.2, pad * 0.55]] : [r * 1.15, r, r * 0.5];
    parts.push(rodOn(P, R, (j) => hex(i, j / (P.length - 2)), seg));
    return (k) => at(k, Math.max(0.002, r * 0.75 * (1 - k * 0.4)));
  });
  if (web) {
    const f = new Faces();
    const up = V(0, 1, 0);
    for (let i = 0; i < lines.length - 1; i++) {
      let from = 0.04;
      for (const [to, tone] of web) {
        const edge = (k) => { const [a, b] = [lines[i](k), lines[i + 1](k)]; return [a, a.clone().add(b).multiplyScalar(0.5).lerp(F.clone().setY(a.y), notch * k), b]; };
        const [A, B] = [edge(from), edge(to)];
        for (const m of [0, 1]) f.tri(A[m], B[m], B[m + 1], tone, up), f.tri(A[m], B[m + 1], A[m + 1], tone, up);
        from = to;
      }
    }
    parts.push(f.build(true));
  }
  return parts;
}

/**
 * あし1本。q 左右、kind 'fore' | 'hind'、pts 通る点（右の値）、r 太さの倍率（数値か [付け根側, 先側]）、base(t, a, h) 地の色、layers 模様、
 * toes { …feet の指定, len 指の長さの倍率, turn 向き（度）, list }、extra(P) あしと一緒に動く部品
 */
export function limb(q, kind, { pts, r = 1, base, layers = [], steps, seg = 7, toes, bumps = null, extra = null }) {
  const front = kind === 'fore';
  const P = pts.map(([x, y, z]) => [x, y, q * z]);
  const n = P.length - 1;
  const [r0, r1] = Array.isArray(r) ? r : [r, r];
  const table = front ? FORE_R : HIND_R;
  const R = P.map((_, i) => { // 点の数が違う姿勢でも、付け根から先への太さの変わり方は同じ
    const f = Math.min(table.length - 1.001, (i / n) * (table.length - 1));
    const [a, b, w] = [table[Math.floor(f)], table[Math.floor(f) + 1], f % 1];
    const k = r0 + (r1 - r0) * (i / n);
    return [0, 1].map((j) => (a[j] + (b[j] - a[j]) * w) * k);
  });
  const { len = 1, turn = 0, list = front ? FORE_TOES : HIND_TOES, ...o } = toes;
  const tris = limbTris(P, R, base, { steps: steps ?? (front ? 10 : 17), seg, q });
  return legOf([skinned(tris, layers), ...(bumps ? [sprout(tris, bumps)] : []), ...feet(P[n], q, list.map(([d, l]) => [d + turn, l * len]), o), ...(extra ? extra(P) : [])], P[0], P[n]);
}

/** 目。{ s, deg, r, sink 沈める深さ（r 比）, …frogEye の指定 } */
export function eye(H, q, { s, deg, r, sink = 0.42, ...o }) {
  return frogEye(H.on(s, deg, q, -r * sink), r, { k: 10, ...o });
}

/** 鼻の穴 */
export function nostril(H, q, s, deg, r, rim, hole = 0x14100c) {
  const { p, n } = H.on(s, deg, q, 0.001);
  return eyeRings(p, n, [[r, 0, rim], [r * 0.6, r * 0.18, hole]], { k: 5 });
}
/** 鼓膜 */
export function drum(H, q, s, deg, r, rim, tone) {
  const { p, n } = H.on(s, deg, q, 0.0005);
  return eyeRings(p, n, [[r, 0, rim], [r * 0.76, r * 0.12, tone]], { k: 9 });
}

/** 同じ回り方で並べた面 [[a, b, c, 色], …] を、全体として up の側が表になる向きにそろえる（1枚ずつ決めると、立った面で表裏が食い違う） */
function oneSided(list, up) {
  const vote = list.reduce((v, [a, b, c]) => v + b.clone().sub(a).cross(c.clone().sub(a)).dot(up), 0);
  const f = new Faces();
  for (const [a, b, c, hex] of list) vote < 0 ? f.tri(a, c, b, hex) : f.tri(a, b, c, hex);
  return f.build(true);
}

/** 皮ふのひだ：面の上の道 path [[s, deg], …] に沿う、断面が山形の稜。w 半幅、h 高さ（数値か点ごとの配列）、hex 上の面・下の面の色 */
export function fold(H, q, path, w, h, hex, dip = 0.004) {
  const F = [];
  const [top, low] = Array.isArray(hex) ? hex : [hex, hex];
  const P = path.map(([s, d]) => H.on(s, d, q, -dip));
  const across = (i) => P[Math.min(P.length - 1, i + 1)].p.clone().sub(P[Math.max(0, i - 1)].p).cross(P[i].n).normalize();
  const flip = across(P.length >> 1).y < 0 ? -1 : 1; // 上の面の側。点ごとに決めると、背の正中の近くで入れ替わる
  const E = P.map(({ p, n }, i) => {
    const b = across(i).multiplyScalar(flip);
    const [W, T] = [w, h].map((v) => (Array.isArray(v) ? v[i] : v));
    return { a: p.clone().addScaledVector(b, W), m: p.clone().addScaledVector(n, T + dip), c: p.clone().addScaledVector(b, -W), b, n };
  });
  for (let i = 0; i < E.length - 1; i++) {
    const [x, y] = [E[i], E[i + 1]];
    F.push([x.a, y.a, x.m, top], [y.a, y.m, x.m, top], [x.m, y.m, x.c, low], [y.m, y.c, x.c, low]);
  }
  return oneSided(F, E[E.length >> 1].n);
}

/** あしのふちのひだ：点 P[from..to] から外（後ろの外）へ張り出す、波打った薄い板。w 幅、tones [付け根, ふち] の色 */
export function frill(P, q, from, to, w, tones, dir = [-0.5, 0, 0.86]) {
  const F = [];
  const out = V(dir[0], dir[1], q * dir[2]).normalize();
  const n = 8;
  const at = Array.from({ length: n + 1 }, (_, i) => {
    const k = from + ((to - from) * i) / n;
    const j = Math.min(P.length - 2, Math.floor(k));
    const c = V(...P[j]).lerp(V(...P[j + 1]), k - j);
    const e = Math.sin((i / n) * Math.PI) ** 0.4 * (0.82 + 0.18 * Math.cos(i * Math.PI));
    return [0, 0.6, 1].map((t) => c.clone().addScaledVector(out, w * e * t).setY(Math.max(0.004, c.y - 0.35 * w * t)));
  });
  for (let i = 0; i < n; i++) for (const m of [0, 1]) {
    F.push([at[i][m], at[i + 1][m], at[i + 1][m + 1], tones[m]], [at[i][m], at[i + 1][m + 1], at[i][m + 1], tones[m]]);
  }
  return oneSided(F, V(0, 1, 0));
}

/** いぼ：list { p, n, r, h, hex } を1つの部品に */
export function warts(list, k = 4) {
  const f = new Faces();
  list.forEach(({ p, n, r, h, hex }, i) => dot(f, p, n, r, hex, { k, h, turn: i }));
  return f.build(true);
}

/** 皮ふの三角形 tris の上に、いぼを生やす。pick(三角形) → null か { r, h, hex } */
export function sprout(tris, pick) {
  const list = [];
  for (const t of tris) {
    const w = pick(t);
    if (!w) continue;
    const [a, b, c] = t.v.map((v) => v.p);
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    list.push({ p: a.clone().add(b).add(c).divideScalar(3).addScaledVector(n, -w.r * 0.15), n, ...w });
  }
  return warts(list);
}

/** 突起（角・まぶたの先・鼻先）。from 根元、dir 向き、len 長さ、r 根元の太さ [上下, 左右]、curl 先を上へ曲げる量 */
export function spike(from, dir, len, r, hex, { curl = 0, seg = 6, steps = 3, taper = 0.8 } = {}) {
  const d = dir.clone().normalize();
  const P = Array.from({ length: steps + 1 }, (_, i) => { const k = i / steps; return from.clone().addScaledVector(d, len * k).add(V(0, curl * k * k, 0)); });
  return rodOn(P, P.map((_, i) => { const k = Math.max(0.05, 1 - Math.pow(i / steps, 1 / taper)); return [r[0] * k, r[1] * k]; }), hex, seg);
}

/**
 * 寸法の表 T と、色・模様 P からカエル1匹。
 * T { body, head, eye { s, deg, r, … }, nose [s, deg, 半径], drum [s, deg, 半径], jaw, sag, lip 口の線の太さ, fore・hind（通る点の表、または q => 点の列）, foreR, hindR, limbSeg あしの断面の角の数（既定 7）, hindSteps 後ろあしの輪の数（既定 17）, toes, foreToes, hindToes }
 * P { dots 小さい点 { at [[s, deg, 側（0 は両側）, 半径], …], hex }, lines 細い線 [{ pts, w, hex }]（面の目より細かい模様は貼り付ける）, base, layers, limb・limbLayers, arm・armLayers, sole あしの下の面, toe, nose, lip, drum [ふち, 色], eye, bumps 体のいぼ, limbBumps }、more(H, q) 左右それぞれに足す部品
 */
export function frog(T, P, more = null) {
  const H = hullOf(T);
  const tris = bodyTris(H.S, H.us, H.degs, P.base);
  const parts = [skinned(tris, P.layers ?? []), ...(P.bumps ? [sprout(tris, P.bumps)] : [])];
  const tag = ([s, deg, side, r], hex, i) => (side ? [side] : [1, -1]).map((q) => oval(H.S, { u: s, deg, ru: r, rd: r * 330, side: q, n: 7, wob: 0.12, seed: i, hex, lift: 0.0022 }));
  for (const d of [P.dots ?? []].flat()) parts.push(...d.at.flatMap((v, i) => tag(v, d.hex, i)));
  for (const l of P.lines ?? []) for (const q of [1, -1]) parts.push(line(H.S, l.pts, l.w, { hex: l.hex, side: q, lift: 0.0024 }));
  // sole：あしの下の面の色（管の下 1/4 ほど）
  const soled = (list = []) => (P.sole === undefined ? list : [...list, [(x) => (0.135 - Math.abs(x.v - 0.5)) * 6, P.sole]]);
  const path = (make, v, q) => (typeof v === 'function' ? v(q) : make(v));
  for (const q of [1, -1]) {
    if (T.eye) parts.push(...eye(H, q, { size: 0.5, stretch: 1.1, glint: 0.16, ...T.eye, ...P.eye }));
    if (T.nose) parts.push(nostril(H, q, T.nose[0], T.nose[1], T.nose[2] ?? 0.007, P.nose));
    if (T.drum) parts.push(drum(H, q, ...T.drum, ...P.drum));
    const toes = { r: 0.0115, hex: P.toe, ...T.toes };
    parts.push(...limb(q, 'fore', { pts: path(fore, T.fore, q), r: T.foreR, seg: T.limbSeg, base: P.arm ?? P.limb, layers: soled(P.armLayers ?? P.limbLayers), bumps: P.limbBumps, toes: { ...toes, ...T.foreToes }, extra: T.foreExtra?.(q) }));
    parts.push(...limb(q, 'hind', { pts: path(hind, T.hind, q), r: T.hindR, seg: T.limbSeg, steps: T.hindSteps, base: P.limb, layers: soled(P.limbLayers), bumps: P.limbBumps, toes: { ...toes, ...T.hindToes }, extra: T.hindExtra?.(q) }));
    if (more) parts.push(...more(H, q));
  }
  if (P.lip !== undefined) parts.push(lipLine(H, T.jaw ?? 0.26, T.lip ?? 0.0055, P.lip, { sag: T.sag ?? 3, tip: T.head.s1 ?? 0.5 }));
  return done(parts);
}

/** 口の合わせ目。back あごの角の s、sag 角の下がり */
export const lipLine = (H, back, w, hex, { tip = 0.5, sag = 4 } = {}) => H.mouth([1, 0.97, 0.9, 0.76, 0.56, 0.34, 0.14, 0].map((k) => [back + (tip - back) * k, 101 - sag * Math.pow(1 - k, 4)]), w, hex, 0.0022);
export { V, done, mix };
