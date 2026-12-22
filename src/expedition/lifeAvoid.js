import { clamp, ease, turnTo, wrap, solidPush, solidTop, insideXZ, clampXZ } from './lifeKit.js';
import { shapePush } from './solidShape.js';

/**
 * 魚の体全体の当たり判定と、岩をよける泳ぎ（lifeSocial.js の avoidSolids から呼ぶ。魚の体形を持つ生き物だけ）。座標は水槽ローカル。
 *   体   … 体軸に沿って頭から尾まで並べた球（数は体の細長さで3〜5個）。半径は体の幅と高さから（モデルの外接箱、fishBody）
 *          めり込んだ球は、すべての硬い物から押し出される向きを足し合わせて外へ戻す（すき間の両側から押されても行ったり来たりしない）
 *   先読み … 頭の少し先（体の太さぶん太らせた硬い物）に当たるなら、早めに舵を切って面に沿って泳ぐ。体が通らない狭いすき間も
 *          太らせた両側が重なって「ふさがっている」とみなされ、入らずに曲がる
 *          曲がる側は左右の先読みで空いている方を選び、しばらく覚えておく（真正面からぶつかっても左右に迷わない）
 *          左右もふさがった行き止まりでは、ほぼ止まってその場で向きを変える
 *   行き詰まり … 行き止まり・押し返され続ける・岩の近くで進めない（よけては戻る）が続いたら、
 *          面から離れる向きへ向き直って泳ぎ去り、目的地を選び直す。目的地はまっすぐ泳いで行ける所から選ぶ（pathClear）
 * 舵を切っているあいだ（m.dodgeT > 0）は、目標へ向かう舵（lifeKit.js の steer）が向きを取り合わない。
 * 周回・並走する魚は道筋に重ねるずれでよける（avoidPath）。
 * 毎フレームの計算は、近くの硬い物（外接球が届く物）だけに絞る
 */

/** 体の外接箱（全長1にそろえた寸法、頭が +x）と水槽での全長 L から、当たり判定の球の列を決める */
export function fishBody(box, L) {
  const halfW = ((box.max.z - box.min.z) / 2) * L;
  const halfH = ((box.max.y - box.min.y) / 2) * L;
  // 胸びれ・背びれの張り出しは柔らかいので、幅は8割・高さは半分弱を体の太さとみなす
  const r = clamp(Math.max(halfW * 0.8, halfH * 0.45), L * 0.04, L * 0.3);
  const head = Math.max(0, box.max.x * L - r);
  const tail = Math.min(0, box.min.x * L + r);
  const n = clamp(Math.ceil((head - tail) / (r * 3)) + 1, 3, 5);
  return { r, head, tail, n };
}

const near = []; // 近くの硬い物（毎フレーム使い回す）
const P = { x: 0, z: 0, d: 0 };

/** 中心 (x, y, z) から reach 以内に外接球がかかる硬い物だけを near に集める */
function gather(solids, x, y, z, reach) {
  near.length = 0;
  for (const s of solids) {
    const R = (s.t === 'shape' ? s.br : s.r) + reach;
    if ((x - s.x) ** 2 + (y - s.y) ** 2 + (z - s.z) ** 2 < R * R) near.push(s);
  }
  return near.length;
}

/** 点 (x, y, z) を、半径 pad の球として、重なるすべての硬い物の外へ押し出す向きの合計（P.x, P.z）といちばん深いめり込み（P.d） */
function pushAll(x, y, z, pad) {
  P.x = 0;
  P.z = 0;
  P.d = 0;
  for (const s of near) {
    let tx;
    let tz;
    let d;
    if (s.t === 'shape') {
      const h = shapePush(s, x, y, z, pad);
      if (!h) continue;
      ({ tx, tz, depth: d } = h);
    } else {
      const R = s.r + pad;
      const dy = y - s.y;
      if (Math.abs(dy) >= R) continue;
      const rr = Math.sqrt(R * R - dy * dy);
      let ux = (x - s.x) / rr;
      let uz = (z - s.z) / rr;
      let l = Math.hypot(ux, uz);
      if (l >= 1) continue;
      if (l < 1e-4) (ux = 1), (uz = 0), (l = 1);
      d = 1 - l;
      tx = s.x + (ux / l) * rr * 1.02;
      tz = s.z + (uz / l) * rr * 1.02;
    }
    P.x += tx - x;
    P.z += tz - z;
    P.d = Math.max(P.d, d);
  }
  return P.d > 0;
}

const GLASS = { depth: 0.5 };

/**
 * 向き yaw の先 dist（頭から）を、体の太さの球として調べる。当たれば solidPush の結果。
 * glass なら水槽のガラスも壁とみなす（岩とガラスの角に追い込まれて、ガラスへ向かって止まらないように。左右の先読みだけ）
 */
function probe(m, ctx, cx, y, cz, yaw, dist, glass) {
  const B = m.body;
  const h = B.head * Math.cos(m.pitch);
  const x = cx + Math.cos(m.yaw) * h + Math.cos(yaw) * dist;
  const z = cz - Math.sin(m.yaw) * h - Math.sin(yaw) * dist;
  return solidPush(near, x, y, z, B.r) ?? (glass && !insideXZ(ctx.box, x, z, m.margin * 0.5) ? GLASS : null);
}

/** 泳いでは止まる魚など（目標へ自分で舵を切る魚）の当たり判定とよけ方 */
export function avoidFish(m, ctx, solids, y, dt, repick) {
  const B = m.body;
  m.dodgeT = Math.max(0, (m.dodgeT ?? 0) - dt);
  m.sideT = Math.max(0, (m.sideT ?? 0) - dt);
  const cx = m.x + m.ox;
  const cz = m.z + m.oz;
  const look = B.r + m.L * 0.35 + (m.v ?? 0) * 0.6;
  if (!gather(solids, cx, y, cz, Math.max(B.head + look, -B.tail) + B.r)) {
    m.blockT = Math.max(0, (m.blockT ?? 0) - dt);
    m.pg = null;
    m.avW = 0;
    return;
  }
  // 1) 体のめり込み：頭から尾までの球を、すべての硬い物の外へ押し出す（押し出す量はなめらかにする）
  const cp = Math.cos(m.pitch);
  const sp = Math.sin(m.pitch);
  const fx = Math.cos(m.yaw);
  const fz = -Math.sin(m.yaw);
  let ax = 0;
  let az = 0;
  let n = 0;
  let deep = 0;
  for (let i = 0; i < B.n; i++) {
    const t = B.tail + ((B.head - B.tail) * i) / (B.n - 1);
    if (!pushAll(cx + fx * t * cp, y + sp * t, cz + fz * t * cp, B.r)) continue;
    ax += P.x;
    az += P.z;
    n++;
    deep = Math.max(deep, P.d);
  }
  if (n) {
    const k = Math.min(1, 10 * dt);
    m.x += (ax / n) * k;
    m.z += (az / n) * k;
  }
  // 2) 行き詰まり：面から離れる向きへ向き直って泳ぎ去る（そのあいだは先読みしない）
  if (m.escT > 0) {
    m.escT -= dt;
    m.avW = 0;
    m.yaw = turnTo(m.yaw, m.escYaw, Math.max(3, m.turn * 2.5) * dt);
    m.dodgeT = Math.max(m.dodgeT, 0.1);
    m.dodgeSlow = Math.abs(wrap(m.escYaw - m.yaw)) > 1 ? 0.2 : 0.8;
    return;
  }
  // 3) 先読み：止まっている魚・目標のすぐ手前の魚は舵を切らない
  const moving = (m.v ?? 0) > m.cs * 0.15;
  const aim = m.aimT === ctx.last ? Math.hypot(m.aimX - cx, m.aimZ - cz) : Infinity;
  const ahead = moving && aim > B.head + look * 0.7 ? probe(m, ctx, cx, y, cz, m.yaw, look) : null;
  // 進めているか：岩の近くで泳ごうとしているのに、2.5秒で体長の0.6倍も進めていない（よけては戻るを繰り返す）なら行き詰まり
  const pg = (m.pg ??= { x: cx, z: cz, t: 0, d: 0, w: 0 });
  pg.t += dt;
  if (moving) pg.w += dt;
  if (ahead || n) pg.d += dt;
  if (pg.t > 2.5) {
    if (pg.d > 0.1 && pg.w > 2 && Math.hypot(cx - pg.x, cz - pg.z) < m.L * 0.6) m.blockT = 3;
    m.pg = null;
  }
  if (!ahead) {
    // よけた直後、目標が岩の側に残っているなら、目標へ少し向けた先が空くまで今の向きのまま進む
    // （すぐ目標へ向き直って、また岩に当たって曲がる…と首を振り続けない）
    if (moving && m.sideT > 0 && m.aimT === ctx.last && wrap(Math.atan2(-(m.aimZ - cz), m.aimX - cx) - m.yaw) * m.avSide < -0.05 && probe(m, ctx, cx, y, cz, m.yaw - m.avSide * 0.35, look)) {
      m.dodgeT = Math.max(m.dodgeT, 0.1);
      m.dodgeSlow = 0.85;
    }
    // 曲がる速さは急に0にせず、少し曲がり続けてから収める（先読みの当たり外れで向きが段々にならない）
    m.avW = m.dodgeT > 0 ? ease(m.avW ?? 0, 0, 5, dt) : 0;
    m.yaw += m.avW * dt;
    m.blockT = Math.max(0, (m.blockT ?? 0) - dt * (n ? 0.2 : 1));
    if (n && deep > 0.15) m.blockT += dt * 1.2; // 押し返され続けている
    return stuck(m, ctx, ax, az, repick);
  }
  // 左右の先読み。空いている側へ曲がる。いったん決めた側はしばらく変えない（真正面でも迷わない）
  const L = probe(m, ctx, cx, y, cz, m.yaw + 0.75, look * 0.85, true);
  const R = probe(m, ctx, cx, y, cz, m.yaw - 0.75, look * 0.85, true);
  const dead = L && R;
  let side = m.sideT > 0 ? m.avSide : 0;
  if (side && (side > 0 ? L : R) && !(side > 0 ? R : L)) side = -side; // 覚えた側がふさがり、反対が空いた
  if (!side) {
    if (!L !== !R) side = L ? -1 : 1;
    else if (L && R && Math.abs(L.depth - R.depth) > 0.05) side = L.depth < R.depth ? 1 : -1;
    else {
      // どちらも同じなら、目標のある側。なければ個体ごとの決まった側
      const want = m.aimT === ctx.last ? wrap(Math.atan2(-(m.aimZ - cz), m.aimX - cx) - m.yaw) : 0;
      side = Math.abs(want) > 0.05 ? Math.sign(want) : m.side || 1;
    }
  }
  m.avSide = side;
  m.sideT = 2.5;
  // 正面の先読みが空くまで、決めた側へ曲がり続ける（面に沿って滑るように進む。岩の形の向きには頼らない）。
  // 近いほど・行き止まりほど強く曲がり、速さを落とす（行き止まりではほぼ止まってその場で向きを変える）
  const rate = Math.max(2.5, m.turn * 2) * (1 + ahead.depth * 2) * (dead ? 1.5 : 1);
  m.avW = ease(m.avW ?? 0, side * rate, 12, dt);
  m.yaw += m.avW * dt;
  m.dodgeT = 0.3;
  m.dodgeSlow = dead ? 0.1 : clamp(1 - ahead.depth * 1.5, 0.25, 0.8);
  // よけ続けても回り込めない（目的地が岩の向こう）・押し返され続けるなら、離れて目的地を選び直す
  m.blockT = (m.blockT ?? 0) + dt * (dead ? 1 : n ? 0.7 : 0.4);
  stuck(m, ctx, ax, az, repick);
}

/** 押し返され・行き止まりが続いたら（約2秒）、面から離れる向き（押し出す向き、なければ今の逆）へ向き直り、目的地を選び直す */
function stuck(m, ctx, ax, az, repick) {
  if (!(m.blockT > 2)) return;
  m.blockT = 0;
  const away = Math.hypot(ax, az) > 1e-6 ? Math.atan2(-az, ax) : m.yaw + Math.PI;
  m.escYaw = away + (m.r() - 0.5) * 0.8;
  m.escT = 1.2;
  m.avSide = -(m.avSide || 1);
  m.sideT = 0;
  repick?.(m, ctx);
}

/** 今の位置から (x, y, z) までまっすぐ泳いで、体が硬い物に当たらないか（目的地を見通せる所から選ぶ。lifeRoam.js） */
export function pathClear(solids, m, x, y, z) {
  const r = m.body.r;
  const d = Math.hypot(x - m.x, y - m.y, z - m.z);
  const n = Math.min(12, Math.ceil(d / (r * 4 + m.L * 0.5)));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (solidPush(solids, m.x + (x - m.x) * t, m.y + (y - m.y) * t, m.z + (z - m.z) * t, r)) return false;
  }
  return true;
}

/**
 * 周回する魚・並走する魚：位置は道筋から決まるので、よける向きのずれ（m.ax, m.az）を重ねて硬い物の外側を回り込む。
 * 体の長さぶん広い球として、重なるすべての硬い物から押し出す向きを足し合わせる（すき間の両側で向きが飛ばない）。
 * 体の少し先も調べ、早めに曲がり始める。押し出す先がガラスの外（岩とガラスのすき間に体が入らない）なら、
 * 横へは出られる所までにして、岩の上を越える（高さのずれ m.ay。岩が水面より高ければ越えられない）
 */
export function avoidPath(m, ctx, solids, y, dt) {
  const B = m.body;
  const bx = m.x + m.ox;
  const bz = m.z + m.oz;
  const pad = B.r + m.L * (m.path?.lane ? 0.1 : 0.5); // 大きな生き物は道に沿って向くので、体の太さぶんだけ離せばよい（lanePath.js）
  const fx = Math.cos(m.yaw) * m.L * 0.8;
  const fz = -Math.sin(m.yaw) * m.L * 0.8;
  let tx = 0;
  let tz = 0;
  let ty = 0;
  if (gather(solids, bx, y, bz, pad + m.L)) {
    if (pushAll(bx, y, bz, pad)) (tx += P.x), (tz += P.z);
    if (pushAll(bx + fx, y, bz + fz, pad)) (tx += P.x * 0.5), (tz += P.z * 0.5);
    if (tx || tz) {
      Q.x = bx + tx;
      Q.z = bz + tz;
      clampXZ(ctx.box, Q, m.margin);
      if (Math.hypot(Q.x - bx - tx, Q.z - bz - tz) > B.r) {
        tx = Q.x - bx;
        tz = Q.z - bz;
        const top = solidTop(near, bx, bz, B.r);
        if (top > y - B.r && top + B.r < ctx.box.y1) ty = top + B.r * 1.5 - y;
      }
    }
  }
  shiftAside(m, ease(m.ax ?? 0, tx, 6, dt), ease(m.az ?? 0, tz, 6, dt), ctx.anchors.land?.length ? m.L * 8 * dt : Infinity);
  m.ay = ease(m.ay ?? 0, ty, ty > (m.ay ?? 0) ? 6 : 2, dt);
}
const Q = { x: 0, z: 0 };

/**
 * よけるずれ（m.ax, m.az）を (ax, az) へ。1コマに動かすのは max まで：
 * 大きな陸・流氷のそばでは、よける向きが変わる所でずれが一気に入れ替わるため（陸の無い水槽では制限しない）
 */
export function shiftAside(m, ax, az, max) {
  const dx = ax - (m.ax ?? 0);
  const dz = az - (m.az ?? 0);
  const k = Math.min(1, max / Math.max(1e-9, Math.hypot(dx, dz)));
  m.ax = (m.ax ?? 0) + dx * k;
  m.az = (m.az ?? 0) + dz * k;
}
