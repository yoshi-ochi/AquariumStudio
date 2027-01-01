import { TAU, clamp, ease, insideXZ, randXZ, solidPush, solidTop } from './lifeKit.js';

/**
 * 陸と水ぎわ（半陸生の生き物。lifeDiver.js・lifeSeal.js・lifeWade.js の共通部品）。
 * 陸＝海獣水槽の陸地（box.land。tankBuilder.js の buildMammalTank）・水面から出ている岩・流木の上・水を抜いた浅い水槽の底。
 * 陸・流氷の置き物（tanks/landData.js）にも上がる。
 * 岩・流木は当たり判定（lifeAnchors.js の solids）から読む。水位を下げるか岩を積んで水面から出せば、そこへ上がる。陸が無ければ水面で休む。
 */

/** 床（砂の上面）の高さ */
export const floorY = (ctx) => ctx.box.floor ?? ctx.box.y0;
/** 水深（m） */
export const depthOf = (ctx) => Math.max(0, ctx.box.surf - floorY(ctx));
/** 足の下の高さ：床・陸地・硬い置き物の上 */
export function groundY(ctx, x, z, pad = 0) {
  const { land } = ctx.box;
  return Math.max(land && x > land.x0 ? land.y + (land.relief?.(x, z) ?? 0) : floorY(ctx), solidTop(ctx.anchors?.solids ?? [], x, z, pad));
}

/** 泳ぐ生き物から見た底の高さ（浮いている流氷は、下をくぐれるので数えない） */
export function bedY(ctx, x, z) {
  const A = ctx.anchors;
  if (!A?.land?.length) return groundY(ctx, x, z);
  A.bed ??= A.solids.filter((s) => !s.float);
  return Math.max(floorY(ctx), solidTop(A.bed, x, z));
}

/** (x, z) まで、段差や水をはさまずに歩いて行けるか */
export function landPath(m, ctx, x, z) {
  let y = groundY(ctx, m.x, m.z);
  const step = Math.max(m.L * 0.2, (Math.hypot(x - m.x, z - m.z) / 6) * 0.75); // 坂は歩ける
  for (let i = 1; i <= 6; i++) {
    const g = groundY(ctx, m.x + ((x - m.x) * i) / 6, m.z + ((z - m.z) * i) / 6);
    if (Math.abs(g - y) > step || g < ctx.box.surf - m.L * 0.1) return false;
    y = g;
  }
  return true;
}

/** 水面のすぐ下が、今の所から向き (ux, uz) へ体長の n 倍先まで、陸・流氷でふさがれているか（息つぎ・跳躍をしない所。lifeCruise.js） */
export function lidAhead(m, ctx, ux, uz, n) {
  const A = ctx.anchors;
  if (!A?.land?.length) return false;
  A.lids ??= A.solids.filter((s) => s.prism);
  for (let k = 0; k <= n; k += 0.5) if (solidPush(A.lids, m.x + ux * m.L * k, ctx.box.surf - 0.01, m.z + uz * m.L * k, m.L * 0.35)) return true;
  return false;
}

/** 水の中の点が、岩などの硬い物の外か */
const open = (m, ctx, x, y, z) => !solidPush(ctx.anchors?.solids ?? [], x, y, z, m.L * 0.28) && !solidPush(ctx.anchors?.ramp ?? [], x, y, z, m.L * 0.15);

/** 今の位置から (x, y, z) まで、岩に当たらずにまっすぐ行けるか */
export function clearLine(m, ctx, x, y, z) {
  for (let i = 1; i <= 8; i++) {
    const k = i / 8;
    if (!open(m, ctx, m.x + (x - m.x) * k, m.y + (y - m.y) * k, m.z + (z - m.z) * k)) return false;
  }
  return true;
}

/** 泳ぐ行き先：n 個の候補から、まっすぐ行けて遠い所（速く泳ぐ生き物は、近い点では小回りになる）。height() が高さ */
export function farPoint(m, ctx, n, height) {
  let best = null;
  for (let i = 0; i < n * 3; i++) {
    const p = randXZ(ctx, m);
    const y = height();
    const d = Math.hypot(p.x - m.x, p.z - m.z) - (clearLine(m, ctx, p.x, y, p.z) ? 0 : 1e3);
    if (!best || d > best.d) best = { x: p.x, y, z: p.z, d };
    if (i >= n - 1 && best.d > 0) break;
  }
  return best;
}

/** 始める位置：岩の中でない所 */
export function startPoint(m, ctx, height) {
  let p = randXZ(ctx, m);
  let y = height();
  for (let i = 0; i < 20 && !open(m, ctx, p.x, y, p.z); i++) (p = randXZ(ctx, m)), (y = height());
  return { x: p.x, y, z: p.z };
}

const DIRS = 12;

/** 陸の点 p から外へ進んで、泳いで近づける水に着く所。無ければ null */
function entryOf(ctx, p, L, margin, deep) {
  const { box } = ctx;
  let best = null;
  for (let k = 0; k < DIRS; k++) {
    const a = (k / DIRS) * TAU;
    for (let d = L * 0.5; d < L * 3; d += L * 0.15) {
      const x = p.x + Math.cos(a) * d;
      const z = p.z + Math.sin(a) * d;
      if (!insideXZ(box.whole ?? box, x, z, margin)) break;
      if (!insideXZ(box, x, z, margin)) continue; // まだ陸の上
      const top = groundY(ctx, x, z, L * 0.2);
      if (top > p.y + L * 0.2) break; // 高い所の向こう側へは出ない
      if (box.surf - top >= deep && !solidPush(ctx.anchors?.ramp ?? [], x, box.surf - L * 0.3, z, L * 0.15)) {
        if (!best || d < best.d) best = { x, z, d };
        break;
      }
    }
  }
  return best;
}

/**
 * 上がれる場所の一覧 [{ x, y, z, ex, ez, d }]（ex, ez は水ぎわの水の中、d はそこまでの水平の距離）。置き物が変わるまで覚えておく。
 *   strip 陸地（box.land）を調べる、水ぎわからの幅（m。無ければ奥まで）
 *   climb 水面からの高さの上限（m）・deep 水ぎわに要る水深（m）・flat 平らさを確かめる半径（体長の倍数。寝そべる生き物は広く）
 */
export function landSpots(m, ctx, { climb, deep, flat = 0.14, strip }) {
  const key = `${m.c.id}:${m.L.toFixed(3)}`;
  if (ctx.shoreSig !== ctx.sig) (ctx.shoreSig = ctx.sig), (ctx.shore = new Map());
  if (ctx.shore.has(key)) return ctx.shore.get(key);
  const out = [];
  const { box, anchors } = ctx;
  const { L } = m;
  const margin = Math.min(m.margin, L * 0.3);
  const { land } = box;
  const wide = land && Math.min(land.x1 - land.x0, strip ?? Infinity);
  const deck = land && { x: land.x0 + wide / 2, z: 0, w: wide, d: land.hz * 2, y0: 0, h: land.y };
  const list = [...(anchors?.rocks ?? []), ...(anchors?.land ?? []), ...(deck ? [deck] : [])].filter((a) => a.y0 + a.h >= box.surf + L * 0.02 && Math.min(a.w, a.d) >= L * 0.25);
  // 足場の間隔：陸が広いほどあける（全部で約200か所まで）
  const gap = Math.max(L * 0.2, Math.sqrt(list.reduce((s, a) => s + a.w * a.d, 0) / 200));
  out.gap = gap;
  for (const a of list) {
    const nx = Math.max(2, Math.round(a.w / gap));
    const nz = Math.max(2, Math.round(a.d / gap));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = a.x + ((i + 0.5) / nx - 0.5) * a.w;
      const z = a.z + ((j + 0.5) / nz - 0.5) * a.d;
      if (!insideXZ(box.whole ?? box, x, z, margin)) continue;
      const y = groundY(ctx, x, z);
      if (y < box.surf + L * 0.01 || y > box.surf + climb) continue;
      // 足場の平らさ：まわり4点との高さの差
      const r = L * flat;
      const rough = Math.max(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dz]) => Math.abs(groundY(ctx, x + dx, z + dz) - y)));
      if (rough > L * 0.14) continue;
      const e = entryOf(ctx, { x, y, z }, L, margin, deep);
      if (e) out.push({ x, y, z, ex: e.x, ez: e.z, d: e.d });
    }
  }
  out.L = L;
  out.near = out.reduce((a, s) => Math.min(a, s.d), Infinity); // 水ぎわにいちばん近い足場
  ctx.shore.set(key, out);
  return out;
}

/** 空いている場所を選ぶ（ほかの生き物と重ならない、近いほどよい）。無ければ null */
export function pickSpot(m, spots, gap = 0.42) {
  const mates = m.shore ?? [];
  let best = null;
  let cost = Infinity;
  for (const s of spots) {
    if (mates.some((o) => o !== m && o.spot && Math.hypot(o.spot.x - s.x, o.spot.z - s.z) < ((m.L + o.L) / 2) * gap)) continue;
    const c = Math.hypot(s.ex - m.x, s.ez - m.z) * (0.6 + m.r());
    if (c < cost) (cost = c), (best = s);
  }
  return best;
}

/** 陸にいる・向かっている生き物の一覧（水槽ごと。種を問わず場所を取り合わない）に入れる */
export const joinShore = (m, ctx) => (m.shore = ctx.ashore ??= []);

/** 場所を取る（spot が null なら空ける） */
export function claim(m, spot) {
  m.spot = spot;
  const list = m.shore;
  if (spot && !list.includes(m)) list.push(m);
  if (!spot && list.includes(m)) list.splice(list.indexOf(m), 1);
}

/** 足もとの高さへ、段差をならして近づける */
export function stepOnto(m, ctx, dt, extra = 0) {
  const g = groundY(ctx, m.x, m.z) + extra;
  m.y = g > m.y ? ease(m.y, g, 14, dt) : ease(m.y, g, 8, dt);
}

/** 仲間（list）と重ならないよう、ゆっくり間をあける。near は間隔（体長の倍数） */
export function spread(m, list, near, dt) {
  for (const o of list) {
    if (o === m || o.fly) continue;
    const dx = m.x - o.x;
    const dz = m.z - o.z;
    const d = Math.hypot(dx, dz);
    const r = m.L * near;
    if (d >= r || d < 1e-5) continue;
    const s = ((r - d) / r) * m.L * 0.25 * dt;
    m.x += (dx / d) * s;
    m.z += (dz / d) * s;
  }
}

/** 高さを y へ、速さ v（m/秒）までで近づける（段差で飛び上がって見えないように） */
export const glideY = (m, y, v, dt) => (m.y += clamp(y - m.y, -v * dt, v * dt));

/** 放物線の途中の高さ（p 0→1、a から b へ、頂は高いほうより h 上） */
export function arcY(a, b, h, p) {
  const top = Math.max(a, b) + h;
  const u = Math.sqrt(Math.max(1e-6, top - a));
  const w = Math.sqrt(Math.max(1e-6, top - b));
  const t = p * (u + w) - u;
  return top - t * t;
}

/** 地面の傾き（体の向きに、前後 r の高さの差から） */
export function slopeAt(ctx, m, r) {
  const ux = Math.cos(m.yaw) * r;
  const uz = -Math.sin(m.yaw) * r;
  return Math.atan2(groundY(ctx, m.x + ux, m.z + uz) - groundY(ctx, m.x - ux, m.z - uz), r * 2);
}
