import { mix } from './creatureKit.js';
import { limb } from './creatureArthro.js';
import { LIMB, tagLimb } from './creaturePose.js';
import { both, eye, line, oval } from './creatureZone.js';
import { backbone, curve, Faces, hash3, thorns, trunk, V } from './creatureSpineKit.js';
import { FLY } from './creatureBirdWing.js';
import { beside, birdBody, feather, finishBird, tailFan, webLeg, wingFold } from './creatureBirdKit.js';

/**
 * 鳥を寸法の表から組み立てる（第56弾の50種）。種の値は creatureBird*.js。長さは cm で書き、ここで全長＝1 に直す。
 * 体の位置 u：0 尾の付け根 → 1 首の付け根 → 2 頭の付け根 → 3 くちばしの付け根 → 4 くちばしの先（区間の長さは seg）。
 *
 * spec：
 *   seg [尾, 胴, 首, 頭, くちばし]（cm。足すと全長）　body [高さ, 幅]　neck [付け根, 中ほど, 上] の太さ　head [高さ, 幅]
 *   bill [[f, 上, 下, 半幅], …]（f は 0〜1）　pitch [[u, 上向きの角度], …]　n 色帯ごとの分割　edges 色帯の境 [[u, 背からの角度], …] の列　color(z, u, deg, h)
 *   cuts 色や形の境にする u　wing・tail・eye・leg・mouth・extra（下の各関数）
 */
const FAR = -0.8;
const D = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 断面の表（1/1000）。胴は卵形、頭は球に近く、くちばしの付け根へなめらかに細る */
function sections({ body: [H, W], neck, head: [hh, hw], bill, plump = 0.54, headKeys }, sOf, K) {
  const row = (u, top, bot, w) => [sOf(u), trunk(top * K * 1000, bot * K * 1000, w * K * 1000)];
  const [d0, d1, d2] = neck;
  const trunkRow = ([u, r, k = 1]) => row(u, H * (1 - plump) * r, H * plump * r, (W / 2) * r * k);
  const round = (u, d) => row(u, d / 2, d / 2, d * 0.48);
  const [, t0, b0, w0] = bill[0];
  const skullRow = ([g, k, m = 0]) => {
    const f = (a, b) => lerp(lerp(d2 / 2, a, k), b, m);
    return row(2 + g, f(hh / 2, t0), f(hh / 2, b0), f(hw / 2, w0));
  };
  const near = (r) => (0.3 * d0) / H + 0.7 * r;
  return [
    ...[[-0.18, 0.1, 1.5], [0, 0.32, 1.3], [0.1, 0.53, 1.12], [0.25, 0.8, 1.04], [0.45, 0.97], [0.6, 1], [0.76, 0.94], [0.89, near(0.82)]].map(trunkRow),
    round(1, d0), round(1.5, d1), round(1.97, d2),
    ...(headKeys ?? [[0.2, 0.66], [0.44, 1], [0.62, 0.98], [0.8, 0.86, 0.12], [0.93, 0.62, 0.62]]).map(skullRow),
    ...bill.map(([f, t, b, w]) => row(3 + f, t, b, w)),
  ];
}

/** たたんだ翼と、その後ろへ出る初列風切。wing：end 三列風切の先・tip 初列風切の先（尾の付け根から後ろへ cm）、hex(x 前0→後ろ1, y 上0→下1, h, 升目の上半分0・下半分1)、prim(k) か色、low 下の縁の角度を下げる量 */
function wings(spec, bd, sOf, K) {
  const { end, tip, hex, prim, low = 0, high = 0, n = 4, w = 0.075, droop = 0, rows = 6 } = spec.wing;
  const [H, W] = spec.body.map((v) => v * K);
  const T = [[1.03, 62, 96, 0.012], [0.96, 40, 111, 0.055], [0.85, 22, 118, 0.085], [0.68, 12, 119, 0.1], [0.5, 8, 116, 0.1], [0.3, 7, 108, 0.095], [0.13, 7, 97, 0.085]];
  const st = T.map(([u, a, b, l]) => ({ s: sOf(u), t: [a + high * (u < 1 ? 1 : 0), b + low * (u < 1 ? 1 : 0.4)], lift: l * H }));
  for (const [f, au, bu, bs] of [[0.08, 0.24, 0, 0.29], [0.55, 0.235, 0.06, 0.2], [1, 0.21, 0.11, 0.1]]) st.push({ s: -end * K * f, a: [(au - droop * f) * H, 0.02 * W], b: [(bu - droop * f) * H, bs * W] });
  return both((q) => [
    wingFold({ ...bd, q, rows, stations: st, color: (j, i, h, k) => hex((j + 0.5) / (st.length - 1), (i + 0.5) / rows, h, k) }),
    ...Array.from({ length: n }, (_, k) => {
      const L = tip * K * (1 - 0.075 * k);
      const up = (0.17 - 0.035 * k) * H;
      const pts = [[0.2 * spec.seg[1] * K, up * 0.3, 0.36 * W], [-0.05 * L, up - 0.3 * droop * H, 0.22 * W], [-0.5 * L, up * 1.05 - 0.7 * droop * H, 0.1 * W], [-0.8 * L, up - droop * H, 0.05 * W], [-L, up * 0.95 - 1.2 * droop * H, 0.015 * W]];
      return feather(pts.map(([s, u, z]) => beside(bd.frame, s, u, z, q)), w * H, bd.frame(0).n, (j) => (typeof prim === 'function' ? prim(k, j) : mix(prim, 0x8a8680, 0.07 * k)), [0.6, 0.95, 1, 0.8, 0.25]);
    }),
  ]);
}

/**
 * 水かきの無い足。leg：t ふしょ・ex 羽から出たすねの長さ・r 太さ・toe 中指・hind 後ろ指（中指に対する割合）・lean かかとが後ろへ出る量・
 * zygo 前2本後ろ2本の指・lobe 弁のような指・fluff ふしょと指まで羽・talon 爪の長さ
 */
function walkLeg({ q, hip, heel, foot, L, K, plume }) {
  const { r: R, toe, hind = 0.45, hex, claw = 0x2a2622, zygo, lobe, fluff, talon = 0.22, thigh, ex = 0, bare = hex } = L;
  const r = R * K;
  const Z = ([x, y, z]) => V(x, y, q * z);
  const [P, H, F] = [hip, heel, foot].map(Z);
  const knee = ex > 0 ? H.clone().lerp(P, Math.min(0.75, (ex * K) / H.distanceTo(P))) : H; // 羽から出る所
  const skin = (j, i) => mix(hex, claw, 0.12 * hash3(j, i, 4));
  const th = thigh * K;
  const parts = [limb([P, P.clone().lerp(knee, 0.5), knee].map((p) => p.toArray()), [th, th * 0.72, r * (fluff ? 2.4 : 1.7)], (j, i) => plume(0.5 + 0.5 * hash3(j, i, 2)), { n: 8, steps: 5 })];
  if (ex > 0) parts.push(limb([knee.toArray(), H.toArray()], [r * 1.05, r * 1.35], () => bare, { n: 6, steps: 3 }));
  parts.push(limb([H.toArray(), H.clone().lerp(F, 0.5).toArray(), F.toArray()], fluff ? [r * 2.4, r * 2.1, r * 2.2] : [r * 1.35, r * 0.95, r * 1.15], fluff ? (j, i) => plume(hash3(j, i, 3)) : skin, { n: 6, steps: 4 }));
  const toes = zygo ? [[-12, 0.8], [20, 1], [158, 0.95], [-158, 0.55]] : [[-30, 0.8], [3, 1], [33, 0.84], ...(hind ? [[-172, hind]] : [])];
  const nails = [];
  for (const [deg, k] of toes) {
    const a = deg * D;
    const d = V(Math.cos(a), 0, q * Math.sin(a));
    const len = toe * K * k;
    const at = (f, y) => F.clone().addScaledVector(d, len * f).setY(y * r);
    const tip = at(1, 0.55);
    const fat = fluff ? 2 : 1;
    parts.push(limb([at(0, 1.3), at(0.5, 1.15 * fat), tip].map((p) => p.toArray()), [r * 0.85 * fat, r * 0.72 * fat, r * 0.45 * fat], fluff ? (j, i) => plume(hash3(j, i, 5)) : skin, { n: 5, steps: 4 }));
    if (lobe) parts.push(feather([at(0.1, 0.5), at(0.4, 0.45), at(0.75, 0.4), at(1.02, 0.35)], lobe * K, V(-d.z, 0, d.x), () => mix(hex, 0x9aa088, 0.25), [0.5, 1, 0.9, 0.25]));
    nails.push({ p: tip.clone().addScaledVector(d, -r * 0.3).setY(r * 0.75), n: V(0, 1, 0), dir: d.clone().setY(-0.22), len: talon * toe * K * (0.6 + 0.4 * k), w: r * 0.42 * fat, hex: claw });
  }
  parts.push(thorns(nails));
  parts.forEach((g) => tagLimb(g, q > 0 ? LIMB.LEG : LIMB.LEG_R, (p) => Math.min(1, Math.max(0, (P.y - p.y) / P.y)) ** 1.3));
  return parts;
}

/** 模様と飾り羽の部品。dots 散らした斑・streaks 体の軸に沿う短いすじ・bars 軸と直角の細い帯・plume 面から生える羽 */
function marks({ on, sOf, K, line, oval }) {
  const pin = (g, u) => { g.userData.at = sOf(u); return g; }; // 姿勢を変えるとき、その場所の背骨について動く
  const spread = (n, [u0, u1], [d0, d1], fn) => { // ずらした格子に置く（重ならない）
    const cols = Math.max(1, Math.round(Math.sqrt(n * 1.6)));
    return Array.from({ length: n }, (_, i) => {
      const [c, r] = [i % cols, Math.floor(i / cols)];
      const [a, b] = [hash3(i, 1, n), hash3(i, 2, n)];
      return fn(u0 + ((u1 - u0) * (c + 0.5 * (r % 2) + 0.5 * a)) / (cols + 0.5), d0 + ((d1 - d0) * (r + 0.2 + 0.6 * b)) / Math.ceil(n / cols));
    });
  };
  return {
    dots: ({ n, u, deg, r, rd, hex, side }) => spread(n, u, deg, (x, d) => pin(oval({ u: x, deg: d, ru: r, rd, hex, side, n: 5, lift: 0.0013 }), x)),
    streaks: ({ n, u, deg, len, w, hex, side }) => spread(n, u, deg, (x, d) => pin(line([[x, d], [x + len, d]], w, { hex, side, lift: 0.0016 }), x)),
    bars: ({ n, u, deg, w, hex, side }) => Array.from({ length: n }, (_, i) => { const x = u[0] + ((u[1] - u[0]) * (i + 0.5)) / n; const m = (deg[0] + deg[1]) / 2; return pin(line([[x, deg[0]], [x - 0.012, m], [x, deg[1]]], w, { hex, side, lift: 0.0018 }), x); }),
    /** dir：[前へ, 面の外へ, 真上へ]、curl：先の反り（上が＋）、crest：横から見て幅が見える向き（冠羽） */
    plume: (u, deg, side, { dir, len, w, hex, curl = 0, prof = [0.6, 1, 0.9, 0.2], lift = -0.001, crest = false }) => {
      const { p, n, f } = on(sOf(u), deg, side, lift);
      const d = f.clone().multiplyScalar(dir[0]).addScaledVector(n, dir[1]).add(V(0, dir[2], 0)).normalize();
      const pts = [0, 0.4, 0.75, 1].map((r) => p.clone().addScaledVector(d, len * K * r).add(V(0, curl * K * r * r, 0)));
      return pin(feather(pts, w * K, crest ? d.clone().cross(V(0, 0, 1)) : n.clone().cross(d), hex, prof), u);
    },
    /** 面に接する平らな円（フクロウの目） */
    disc: ({ u, deg, r, hex, side, lift = 0.001, n = 12 }) => {
      const { p, n: N } = on(sOf(u), deg, side, lift);
      const a = V(0, 1, 0).addScaledVector(N, -N.y).normalize();
      const b = a.clone().cross(N);
      const at = (i) => p.clone().addScaledVector(a, Math.cos((i / n) * 2 * Math.PI) * r * K).addScaledVector(b, Math.sin((i / n) * 2 * Math.PI) * r * K);
      const f = new Faces();
      for (let i = 0; i < n; i++) f.tri(p, at(i), at(i + 1), hex, N);
      return f.build(true);
    },
  };
}

/** 首を下ろした背骨の向き。k は曲げる量（くちばしの先が地面に着く値を buildBird が探す） */
const ARCH = curve([[0.9, 40], [1.1, 34], [1.4, -22], [1.75, -74], [2.1, -84]]);
const dipPitch = (rest, uOf, k, { tilt, neck, drop, from, to, arch }) => (s) => {
  const u = uOf(s);
  const low = rest(s) - tilt * k;
  const bent = arch
    ? lerp(low, ARCH(u) - 70 * (k - 0.6), ramp(0.85, 1.15, u)) // 長い首は、いったん前へ張り出してから下ろす
    : lerp(low, neck, ramp(from, to, u) * Math.min(1.15, k));
  return lerp(bent, rest(s) + drop * Math.min(1.3, k), ramp(1.75, 2.15, u));
};

export function buildBird(spec, { solid }) {
  const { seg, leg: L } = spec;
  const K = 1 / seg.reduce((a, b) => a + b);
  const at = [0]; // u = 0〜4 の s
  for (let i = 1; i < 5; i++) at.push(at[i - 1] + seg[i] * K);
  const sOf = (u) => { const i = Math.min(3, Math.max(0, Math.floor(u))); return at[i] + (at[i + 1] - at[i]) * (u - i); };
  const uOf = (s) => { let i = 0; while (i < 3 && s > at[i + 1]) i++; return i + (s - at[i]) / (at[i + 1] - at[i]); };
  const inS = (list) => curve(list.map(([u, v]) => [sOf(u), v]));

  // 立つ高さ：かかとの上に、羽から出たすねと腹の厚みを載せる
  const hipU = L.hip ?? 0.5;
  const heelY = (L.t * Math.cos(Math.asin(Math.min(0.9, (L.lean ?? 0.25 * L.t) / L.t))) + 0.3 * L.r) * K;
  const standY = heelY + ((L.ex ?? 0) + spec.body[0] * (spec.plump ?? 0.54) * (L.sit ?? 0.9)) * K;
  const spine = (pitch) => {
    const p = backbone({ from: 0, to: at[1], pitch })(sOf(hipU)).o;
    return backbone({ from: FAR, to: at[4], o: [-p.x, standY - p.y, 0], pitch });
  };
  // 尾と翼の先が地面にもぐらない所まで、胴をねかせる
  const level = (k) => inS(spec.pitch.map(([u, p]) => (u < 0.97 && p > 0 ? [u, p * (u < 0.3 ? Math.max(0, 1 - 2.2 * (1 - k)) : k)] : [u, p])));
  const lowest = (A) => {
    const f = A(0.02 * seg[1] * K);
    const w = A(-spec.wing.tip * K);
    const tail = spec.tail ? f.o.y - (f.t.y * (spec.tail.len ?? seg[0]) + (spec.tail.droop ?? 0)) * K : 1;
    return Math.min(tail, w.o.y + w.n.y * (0.12 - 1.2 * (spec.wing.droop ?? 0)) * spec.body[0] * K);
  };
  let rest = level(1);
  for (let k = 0.96; k > 0.55 && lowest(spine(rest)) < 0.006; k -= 0.04) rest = level(k);
  // 首を下ろす形：首の短い鳥は、首だけで折れないように胴ごと傾ける
  const stiff = Math.min(1, Math.max(0, (0.42 - seg[2] / seg[1]) / 0.2));
  const dip = {
    tilt: lerp(16, 0.75 * rest(sOf(0.5)) + 14, stiff), neck: lerp(-58, -42, stiff), drop: lerp(-50, -44, stiff), from: lerp(0.9, 0.55, stiff), to: lerp(1.35, 1.75, stiff),
    arch: (seg[2] + seg[3]) * K > 1.75 * standY, ...spec.dip,
  };
  const dipped = (k) => spine(dipPitch(rest, uOf, k, dip));
  let [lo, hi] = [0, 1.5];
  const goal = (dip.y ?? 0.4) * K;
  if (dipped(hi)(at[4]).o.y > goal) lo = hi;
  else for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (dipped(m)(at[4]).o.y > goal) lo = m; else hi = m; }

  // 輪切り：区間ごとに分け、色や形の境（cuts）へいちばん近い輪を寄せる
  const R = { body: 8, neck: 5, head: 7, bill: 4, ...spec.rings };
  const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n);
  const us = [-0.18, -0.04, ...span(0.08, 1, R.body), ...span(1, 2, R.neck), ...span(2, 3, R.head), ...span(3, 4, R.bill), 4];
  for (const c of spec.cuts ?? []) { let b = 1; us.forEach((u, i) => { if (i && u < 4 && u !== 3 && Math.abs(u - c) < Math.abs(us[b] - c)) b = i; }); us[b] = c; }
  us.sort((a, b) => a - b);
  const edges = spec.edges ?? [];
  const n = spec.n ?? (edges.length ? null : [10]);
  const A = spine(rest);
  if (FLY.now) Object.assign(FLY.now, { K, mark: { mid: sOf(hipU), neck: sOf(1), head: sOf(2), bill: sOf(3) }, body: spec.body.map((v) => v * K), leg: L, prim: spec.wing.prim, belly: (h) => spec.color(n.length - 1, 0.45, 165, h) });
  const bd = birdBody({
    A, others: { aPoseA: dipped(lo) }, keys: sections(spec, sOf, K), us: [...new Set(us)].map(sOf),
    zones: n.map((c, z) => ({ n: c, to: edges[z] ? inS(edges[z]) : () => 180, hex: (s, deg, h) => spec.color(z, uOf(s), deg, h) })),
  });
  const ctx = { ...bd, K, sOf, uOf, solid, S: bd.S, line: (pts, w, o) => line(bd.S, pts.map(([u, d]) => [sOf(u), d]), Array.isArray(w) ? w.map((v) => v * K) : w * K, { lift: 0.0009, ...o }), oval: (o) => oval(bd.S, { lift: 0.0009, ...o, u: sOf(o.u), ru: o.ru * K }) };

  Object.assign(ctx, marks(ctx));

  const E = spec.eye;
  const deg = (r) => r / (spec.head[1] / 2) / D;
  const onHead = both((s) => (E.flat ? [[E.r * 1.16, E.ring ?? 0x2a2624], [E.r, E.hex], [E.r * E.pupil, 0x0b0c0e]].map(([r, hex], i) => ctx.disc({ u: E.u, deg: E.deg, r, hex, side: s, lift: (0.05 + 0.06 * i) * E.r * K })) : [
    ...(E.ring ? [ctx.oval({ u: E.u, deg: E.deg, ru: E.r * (E.ringK ?? 1.45), rd: deg(E.r * (E.ringK ?? 1.45)), hex: E.ring, side: s, n: 12, lift: 0.0007 })] : []),
    ...eye(solid, bd.S, sOf(E.u), E.deg, E.r * K, { hex: E.hex, side: s, sink: E.sink ?? 0.45 }),
    ...(E.pupil ? [ctx.oval({ u: E.u, deg: E.deg, ru: E.r * E.pupil, rd: deg(E.r * E.pupil), hex: 0x0b0c0e, side: s, n: 8, lift: E.r * K * (1.02 - (E.sink ?? 0.45)) })] : []),
    ...(spec.mouth ? [ctx.line(spec.mouth.at ?? [[3.03, 101], [3.12, 100], [3.45, 98], [3.75, 98], [3.93, 102]], spec.mouth.w, { hex: spec.mouth.hex, side: s })] : []),
  ]));
  const tl = spec.tail;
  const onTrunk = [...wings(spec, bd, sOf, K), ...(tl ? tailFan({ frame: A, s: 0.02 * seg[1] * K, len: (tl.len ?? seg[0]) * K, spread: tl.spread ?? 9, n: tl.n ?? 4, w: tl.w * K, hex: tl.hex, up: (tl.up ?? 0) * K, droop: (tl.droop ?? 0) * K, round: tl.round ?? 0.1 }) : [])];
  const more = spec.extra?.(ctx) ?? {};

  const thigh = L.thigh ?? spec.body[0] * 0.2;
  const X = (L.x ?? 0.06 * seg[1]) * K;
  const z = (L.z ?? spec.body[1] * 0.24) * K;
  const heel = [X - (L.lean ?? 0.25 * L.t) * K, heelY, z * 1.05];
  const hip = [-0.02 * seg[1] * K, standY - 0.12 * spec.body[0] * K, z * 0.85];
  const plume = L.plume ?? ((h) => spec.color(n.length - 1, 0.4, 150, h));
  const legs = both((q) => (L.web
    ? webLeg({ q, hip, heel, foot: [X, z * 1.1], thigh: thigh * K, r: L.r * K, toe: L.toe * K, hex: L.hex, web: L.web, claw: L.claw ?? 0x2a2622, plume: (j, h) => plume(h), four: L.four, hind: L.hind ?? 0.22 })
    : walkLeg({ q, hip, heel, foot: [X, 1.2 * L.r * K, z * 1.1], L: { ...L, thigh }, K, plume })));
  const [head, trunk] = [more.head ?? [], more.trunk ?? []];
  const pinned = [...head, ...trunk].filter((g) => g.userData.at !== undefined);
  pinned.forEach((g) => bd.pose(g, g.userData.at));
  const free = (list) => list.filter((g) => g.userData.at === undefined);
  return finishBird(bd, { s: sOf(2.5), parts: [...onHead, ...free(head)] }, { s: sOf(0.5), parts: [...onTrunk, ...free(trunk)] }, [...pinned, ...legs]);
}
