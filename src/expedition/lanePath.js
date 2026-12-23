import { TAU, clamp, layerY, solidPush } from './lifeKit.js';
import { LANE } from './laneData.js';

/**
 * 大きな生き物の周回の道：長い直線と、体が曲がれる半径の半円をつないだ輪（陸上のトラックの形）。
 * 体は道に沿って向くので、頭から尾まで（体の太さの幅で）岩を通らないかを調べ、通らない道を選ぶ。選べたら P.clear。
 * 使うのは箱形の水槽で単独で周回する大きな種だけ（群れ・トンネル・円形・自由形は lifeCruise.js の楕円のまま）。
 */
export function laneFor(m, ctx) {
  const F = m.fit;
  if (m.beh.school || !F || F.gx === undefined || F.hill || ctx.box.poly || ctx.box.round || ctx.box.whole) return null;
  if (m.L < LANE.big * Math.min(ctx.box.hx, ctx.box.hz)) return null;
  const alongX = F.gx >= F.gz;
  const gl = alongX ? F.gx : F.gz;
  const gs = alongX ? F.gz : F.gx;
  const w = F.wide + Math.min(LANE.gap, gs * 0.05);
  const half = m.L * LANE.half;
  // 半円を回るあいだ、斜めになった頭と尾がガラスに付かない半径の上限（√(R²+半身²) が体の端までの最大の張り出し）
  const lim2 = (gs - w) ** 2 - half * half;
  const maxR = lim2 > 0 ? Math.sqrt(lim2) * LANE.slack : 0;
  if (maxR < m.L * 0.2) return null;
  return { alongX, gl, gs, w, half, maxR, cx: F.cx ?? ctx.box.cx, cz: F.cz ?? ctx.box.cz ?? 0 };
}

/** 道の候補を1つ作る。k（0〜1）を小さくすると、曲がりの半径と長さを縮めて、中心を水槽の中でずらす */
function draw(m, ctx, G, k) {
  const { r } = m;
  const R = Math.min(G.maxR, Math.max(m.L * LANE.minR, G.maxR * k));
  const reach = Math.sqrt(R * R + G.half * G.half) + G.w;
  const room = Math.max(0, G.gl - reach);
  const hs = room * (0.6 + 0.4 * r()) * k;
  const shift = (r() * 2 - 1) * (room - hs);
  const side = (r() * 2 - 1) * Math.max(0, G.maxR - R);
  const cy = layerY(ctx, m);
  const lift = Math.min(cy - ctx.box.y0, ctx.box.y1 - cy);
  const per = hs * 4 + TAU * R;
  return {
    lane: { hs, R, per, alongX: G.alongX },
    cx: G.cx + (G.alongX ? shift : side),
    cz: G.cz + (G.alongX ? side : shift),
    ax: G.alongX ? hs + R : R,
    az: G.alongX ? R : hs + R,
    R: per / TAU,
    p1: r() * TAU,
    p2: r() * TAU,
    p3: r() * TAU,
    dir: r() < 0.5 ? 1 : -1,
    cy,
    ay: Math.max(0, Math.min((ctx.box.y1 - ctx.box.y0) * 0.08, lift - m.L * 0.1)),
  };
}

/** 道の上の位置（phi は 2π で1周。1周の速さは一定） */
export function lanePos(P, phi, out) {
  const { hs, R, per, alongX } = P.lane;
  let s = ((((phi + P.p1) / TAU) % 1) + 1) % 1 * per;
  let u;
  let v;
  if (s < hs * 2) (u = s - hs), (v = -R);
  else if ((s -= hs * 2) < Math.PI * R) (u = hs + Math.sin(s / R) * R), (v = -Math.cos(s / R) * R);
  else if ((s -= Math.PI * R) < hs * 2) (u = hs - s), (v = R);
  else (s -= hs * 2), (u = -hs - Math.sin(s / R) * R), (v = Math.cos(s / R) * R);
  out.x = P.cx + (alongX ? u : v);
  out.z = P.cz + (alongX ? v : -u);
  out.y = P.cy + Math.sin(phi * 1.7 + P.p3) * P.ay;
  return out;
}

const A = { x: 0, y: 0, z: 0 };
const B = { x: 0, y: 0, z: 0 };

/** 道が岩などを通る度合い（0 なら、頭から尾まで当たらない）。stop を超えたら打ち切る */
export function laneCost(P, m, solids, stop = Infinity) {
  // 平たい体（マンタ・エイ）は、厚みの球を左右の翼の先まで並べて調べる
  const wide = (m.fit?.wide ?? m.L * 0.12) * 0.9;
  const pad = Math.max(m.body?.r ?? 0, Math.min(wide, (m.fit?.tall ?? wide * 2) * 0.5), m.L * 0.05);
  const wing = Math.max(0, wide - pad);
  const near = solids.filter((s) => Math.abs(s.y - P.cy) < (s.t === 'shape' ? s.br : s.r) + pad + P.ay);
  if (!near.length) return 0;
  const n = clamp(Math.ceil(P.lane.per / (pad * 1.5)), 48, 120);
  let cost = 0;
  for (let i = 0; i < n && cost < stop; i++) {
    const phi = (i / n) * TAU;
    lanePos(P, phi, A);
    lanePos(P, phi + 0.01, B);
    const hl = Math.hypot(B.x - A.x, B.z - A.z) || 1;
    for (const t of [0, 0.35, -0.35]) {
      const d = (t * m.L) / hl;
      if (solidPush(near, A.x + (B.x - A.x) * d, A.y, A.z + (B.z - A.z) * d, pad)) cost += t ? 1 : 2;
    }
    if (wing > pad * 0.3) for (const s of [wing, -wing]) if (solidPush(near, A.x - ((B.z - A.z) / hl) * s, A.y, A.z + ((B.x - A.x) / hl) * s, pad)) cost += 1;
  }
  return cost / n;
}

/** 先に決まっている大きな生き物の道と、高さが重なる度合い（すれ違いやすいよう、なるべく違う高さを選ぶ） */
function crowd(P, m, lanes) {
  let n = 0;
  for (const o of lanes) if (o.m !== m) n += clamp(1 - Math.abs(o.P.cy - P.cy) / ((m.L + o.m.L) * 0.2), 0, 1);
  return n;
}

/** 大きな生き物の道を選ぶ。使えない水槽・種なら null */
export function pickLane(m, ctx) {
  const G = laneFor(m, ctx);
  if (!G) return null;
  const solids = ctx.anchors?.solids ?? [];
  const lanes = (ctx.lanes ??= []);
  let best = null;
  let cost = Infinity;
  for (let i = 0; i < LANE.tries; i++) {
    const P = draw(m, ctx, G, i < 12 ? 1 : 1 - 0.75 * m.r());
    const hit = laneCost(P, m, solids, cost);
    const c = hit * 10 + crowd(P, m, lanes) * 0.1 + (1 - P.lane.per / (G.gl * 4 + TAU * G.maxR)) * 0.3;
    if (c < cost) (best = P), (cost = c), (P.clear = hit === 0);
    if (P.clear && i >= 11) break;
  }
  const at = lanes.findIndex((o) => o.m === m);
  if (at >= 0) lanes[at].P = best;
  else lanes.push({ m, P: best });
  // ガラスから離す幅：この道の端まで動けるように狭める（体そのものは swimZones.js の zoneKeep が収める）
  const { box } = ctx;
  m.margin = Math.max(0.01, Math.min(box.hx - (G.alongX ? G.gl : G.gs) + G.w, box.hz - (G.alongX ? G.gs : G.gl) + G.w, m.L / 2));
  return best;
}
