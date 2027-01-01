import { behaviorOf } from './behaviorData.js';
import { inPoly, inPolyMargin, clampPoly } from '../tanks/polyInside.js';
import { boreCrown } from '../tanks/tunnelShape.js';
import { cornerPoly, QUADS } from '../tanks/crossTank.js';

/**
 * 泳げる範囲の区画（水槽ローカル）。ふつうの水槽は1つ（tankLife.js の swimBox そのまま）。
 * トンネル水槽は、通路のアーチが水槽の手前から奥まで通っているので、4つに分ける：
 *   around 水槽全体を回り込む（周回する魚）。通路の横を泳ぎ、奥と手前でアーチの上を越える。アーチは丘として扱い、
 *          道と体をその上へ持ち上げる（hillY。丘の斜面は SLOPE より急にしない）
 *   top    アーチの上（水槽の幅いっぱい。浅い層）
 *   side   通路の左・右（アーチの壁と外のガラスのあいだ。底から水面まで）
 * 水面がアーチの頂より低いときは、around と top は無い（左右の通路だけ）。
 * 十字トンネル（crossTank.js）は side が四隅の4つになる（輪郭 poly の中だけ）。丘は2本のアーチと中央のドームのいちばん高いもの。
 * 円窓（discTank.js）は区画1つで、体を正面から見た円の内に収める（F.disc）。
 * 生き物は自分の区画の中だけを泳ぐ（区画どうしの行き来はしない。狩り・逃避・群れの相手も同じ区画の中だけ）。区画ごとに、範囲と置き物の一覧を差し替えた
 * ctx（zoneCtx）を渡すので、泳ぎの計算（lifeMotion.js 以下）は区画を知らなくてよい。
 * どの区画に入れるか（zoneShares）
 *   ・周回する魚（mode が cruise）は around へ。体の幅が広い種（マンタなど）は、通路に入れないのでアーチの上を回る
 *   ・底で暮らす生き物（歩く・底で休む・岩穴・砂に潜る・掴まる・底の石に定位するなど）は、底のある横の通路へ
 *   ・ほかの泳ぐ生き物は top か side。横の通路は狭いので、向きを変えられる体長の種だけ（SIDE_FIT）。大きな種はアーチの上
 *   ・横の通路にしか入れられない大きな種（底で暮らす種・水位が低くアーチの上が無いとき）は、通路に収まる大きさに小さく見せる
 *   ・つがい・小さな群れは1つの区画にまとめ、大きな群れは2つに分ける。ほかは水量の比で1匹ずつ振り分ける
 * 体の収め方（zoneFit → m.fit、毎フレーム zoneKeep）。どの水槽にも掛ける
 *   ・泳ぐあいだは背を水面から出さない（跳躍・滑空・呼吸などの特別な行動のあいだと、水面に浮かぶ種 AFLOAT・底にいる種 GROUNDED は除く）
 *   ・体（向きに合わせた長方形）をガラスから出さない。around では、通路で体をガラスと平行に近づけられるよう、
 *     ガラスから離す幅 margin を体長の半分より小さくする
 *   ・アーチの上では腹をアーチに付けない
 */
const SIDE_FIT = 0.75; // 横の通路に入れる体長（通路の内幅に対する倍率）
const FILL = 0.85; // 体の高さが区画の水深のこの割合を超える種は、収まる大きさまで小さく見せる
const SPLIT = 16; // これ以上の群れは2つの区画に分ける
const SLOPE = 1.4; // 丘（アーチ）の斜面の急さの上限（高さ/水平）。通路の壁の真横は、この斜面より下へは降りない
const BLEND = 0.16; // 道を丘へ持ち上げるときの角の丸め（m）
const TURN_R = 1.2; // around の輪の曲がりの半径の目安（m）。まっすぐな体の頭と尾が輪の外へはみ出す量の見積もりに使う
const GLASS = 0.04; // 体をガラスの内面から離す幅の上限（m。小さな水槽は内寸の5%）
const SURF = 0.005; // 泳ぐあいだ、背と水面のあいだに空ける幅（m）
export const AFLOAT = 0.85; // 泳ぐ層の下端（behaviorData.js の layer）がこれ以上の種は、水面に浮かぶ生き物（ラッコ・カツオノエボシなど）：背を水面から出してよい
const GROUNDED = new Set(['walk', 'burrow', 'crevice', 'wade', 'herp']); // 底にいる生き物（水が浅ければ体が水面から出る。水鳥・ペンギンなど）：水面の決まりを掛けない
const BOTTOM = new Set(['rest', 'crevice', 'burrow', 'cling', 'walk', 'host', 'station', 'wade', 'herp']);

/** 区画の一覧（それぞれ swimBox と同じ形。kind と、通路の内幅 width を足す） */
export function swimZones(I, box) {
  const T = I.tunnel;
  if (!T || box.poly) return [box];
  const k = box.hx / (I.swim?.halfW ?? I.halfW); // ガラスから離す割合（swimBox と同じ）
  const zones = [];
  const yTop = boreCrown(T) + 0.08;
  const depth = Math.max(0, box.surf - I.floorY);
  const y0 = Math.min(I.floorY + 0.03, Math.max(I.floorY + Math.min(0.03, depth * 0.25), box.surf - 0.06));
  if (box.y1 - yTop > 0.08) {
    zones.push({ ...box, y0, kind: 'around', room: box.y1 - yTop, hill: T });
    zones.push({ ...box, y0: yTop, kind: 'top' });
  }
  if (T.cross) {
    // 四隅。範囲の箱は z の中心が 0 のままなので奥行は全体、置き場所は輪郭で決まる
    const hx = (I.halfW - T.r) / 2;
    const gap = Math.min(I.halfW, I.halfD) - T.r;
    const pad = Math.min(0.12, gap * 0.1);
    for (const [sx, sz] of QUADS) {
      const poly = cornerPoly(I.halfW, I.halfD, T.r, T.dome).map(([x, z]) => [sx * x, sz * z]);
      zones.push({ ...box, cx: sx * (T.r + hx), hx: hx * k, y0, kind: 'side', width: gap, poly, pad, area: hx * k * (I.halfD - T.r) * 0.5 * k });
    }
    return zones;
  }
  const half = (I.halfW - T.r) / 2;
  for (const s of [-1, 1]) zones.push({ ...box, cx: s * (T.r + half), hx: half * k, y0, kind: 'side', width: half * 2 });
  return zones;
}

/** 区画の水量の目安（振り分けの重み） */
const volume = (z) => (z.area ?? z.hx * z.hz) * (z.y1 - z.y0);

/** n 匹を区画に振り分ける（区画ごとの数）。L は水槽での体長、r は乱数 */
export function zoneShares(zones, c, L, n, r) {
  if (zones.length === 1) return [n];
  const beh = behaviorOf(c);
  const bottom = BOTTOM.has(beh.mode) || !!beh.sit;
  const around = !bottom && beh.mode === 'cruise' && zones[0].kind === 'around';
  let ok = zones.map((z) => (around ? z.kind === 'around' : z.kind === 'top' ? !bottom : z.kind === 'side' && (bottom || L <= z.width * SIDE_FIT)));
  if (!ok.some(Boolean)) ok = zones.map((z) => z.kind === 'side'); // 水位が低くアーチの上が無い：大きな種も横へ（zoneScale で小さく見せる）
  const w = zones.map((z, i) => (ok[i] ? volume(z) : 0));
  const W = w.reduce((a, b) => a + b, 0);
  const pick = (skip = -1) => {
    let u = r() * (W - (w[skip] ?? 0));
    for (let i = 0; i < w.length; i++) if (i !== skip && (u -= w[i]) < 0) return i;
    return w.findIndex((v, i) => v > 0 && i !== skip);
  };
  const out = zones.map(() => 0);
  if (beh.pair || (beh.school && n < SPLIT)) out[pick()] = n;
  else if (beh.school) {
    const a = pick();
    const b = pick(a);
    out[a] = Math.ceil(n / 2);
    out[b < 0 ? a : b] += Math.floor(n / 2);
  } else for (let i = 0; i < n; i++) out[pick()]++;
  return out;
}

/** 体（外接箱 bb：全長1にそろえた寸法）が区画の水深と、横の通路の幅に収まる大きさの倍率 */
export function zoneScale(zone, bb, len, scale) {
  if (zone.width) scale = Math.min(scale, (zone.width * SIDE_FIT) / len);
  const h = (bb.max.y - bb.min.y) * len * scale;
  const depth = zone.room ?? zone.y1 - zone.y0; // around はアーチの上を越えられる高さ
  return h > depth * FILL ? (scale * depth * FILL) / h : scale;
}

/** 丘（アーチを体の幅と腹の深さのぶん太らせ、斜面を SLOPE までにしたもの）の高さ。体の中心はこれより下へ行かない */
function ridge(h, x) {
  const a = Math.abs(x);
  return a <= h.xt ? h.y + h.B * Math.sqrt(1 - (a / h.A) ** 2) : h.yt - SLOPE * (a - h.xt);
}
export function hillY(h, x, z) {
  const y = ridge(h, x);
  if (!h.cross) return y;
  return Math.max(y, ridge(h, z), h.dome ? ridge(h.dome, Math.hypot(x, z)) : -Infinity);
}

/** 道の高さ y を丘の上へ持ち上げる（角を丸めた max。いつも丘より上になる） */
export function hillLift(h, x, y, z) {
  const b = hillY(h, x, z);
  return 0.5 * (y + b + Math.sqrt((y - b) ** 2 + BLEND * BLEND));
}

/** 半径 r・まっすぐな壁の高さ y の通路の丘。wide・keel は体の幅と腹の深さ */
function ridgeOf(r, y, wide, keel) {
  const A = r + wide + 0.04;
  const B = r + keel + 0.04;
  const q = (SLOPE * A) / B;
  const u = q / Math.sqrt(1 + q * q);
  return { A, B, y, xt: A * u, yt: y + B * Math.sqrt(1 - u * u) };
}

/**
 * 体（外接箱 bb：全長1にそろえた寸法、水槽での体長 L）の水槽への収め方。同じ種・同じ区画で共有する（tankLife.js → m.fit）。
 * どの水槽でも作る。I は水槽の内寸（tankBuilder.js の interior）
 */
export function zoneFit(zone, bb, L, I, c) {
  const k = L * 0.9; // ひれの先はやわらかいので、外接箱の9割を体とみなす
  const keel = -bb.min.y * k;
  const F = { fore: bb.max.x * k, aft: -bb.min.x * k, wide: ((bb.max.z - bb.min.z) / 2) * L * 0.8, low: -bb.min.y * L };
  (F.tall = (bb.max.y - bb.min.y) * L), (F.mid = ((bb.max.y + bb.min.y) / 2) * L); // 体の高さと、その真ん中（ほかの生き物との接触。lifeContact.js）
  const beh = behaviorOf(c);
  if (!(beh.layer?.[0] >= AFLOAT) && !GROUNDED.has(beh.mode)) F.roof = bb.max.y * k;
  const g = Math.min(GLASS, Math.min(I.halfW, I.halfD) * 0.05);
  const rim = zone.poly ?? I.rim; // I.rim：楕円のプールの縁（泳ぐ範囲は楕円、体の収め方は輪郭で見る）
  if (rim) (F.poly = rim), (F.g = g);
  else {
    if (zone.round) F.gr = (I.radius ?? I.halfW) - g;
    else if (I.disc) (F.disc = { r: I.disc.r - g, cy: I.disc.cy }), (F.cx = 0), (F.gx = I.halfW - g), (F.gz = I.halfD - g);
    else (F.g = g), (F.cx = I.swim?.cx ?? 0), (F.gx = (I.swim?.halfW ?? I.halfW) - g), (F.cz = I.swim?.cz ?? 0), (F.gz = (I.swim?.halfD ?? I.halfD) - g);
  }
  if (zone.kind === 'top') F.keel = keel;
  if (zone.kind !== 'around') return F;
  const T = zone.hill;
  F.hill = ridgeOf(T.r, T.straightH, F.wide, keel);
  if (T.cross) (F.hill.cross = true), (F.hill.dome = T.dome ? ridgeOf(T.dome, T.straightH, F.wide, keel) : null);
  // 道の上では体はガラスとほぼ平行：体の幅と、曲がりで頭と尾が外へ出るぶんだけ離せばよい（範囲はもともとガラスの内側にある）
  F.margin = Math.min(L / 2, Math.max(0.06, F.wide + (L * L) / (8 * TURN_R) + 0.05 - (F.gx - zone.hx)));
  return F;
}

/** 軸に沿った位置 p（水槽の中心から）を、体の端（lo〜hi：中心からのずれ）がガラス ±g の内に入るよう動かす。体のほうが長ければ中央へ */
const inGlass = (p, lo, hi, g) => (hi - lo >= 2 * g ? -(lo + hi) / 2 : Math.min(Math.max(p, -g - lo), g - hi));

/** 円形水槽：体の角（中心からのずれ ox, oz）が半径 gr の内に入るよう、中心を水槽の中心へ寄せる割合（今の s 以下） */
function inRound(m, gr, ox, oz, s) {
  const pp = m.rx * m.rx + m.rz * m.rz;
  const po = m.rx * ox + m.rz * oz;
  const oo = ox * ox + oz * oz - gr * gr;
  if (pp * s * s + 2 * po * s + oo <= 0) return s;
  const disc = po * po - pp * oo;
  return disc > 0 ? Math.max(0, Math.min(s, (-po + Math.sqrt(disc)) / pp)) : 0;
}

/**
 * 円窓：体の頭・尾（幅と、背・腹の高さを含む四角）が正面から見た円の内に入るよう、中心を円の中心へ寄せる。
 * 水面に近い所では、水面の決まり（zoneKeep の top）が先に効いている
 */
function inDisc(m, F, a0, a1, ux) {
  const { r, cy } = F.disc;
  const wx = F.wide * Math.sqrt(Math.max(0, 1 - ux * ux));
  const lo = Math.min(a0 * ux, a1 * ux) - wx;
  const hi = Math.max(a0 * ux, a1 * ux) + wx;
  const half = F.tall * 0.45;
  for (let k = 0; k < 2; k++) {
    for (const ox of [lo, hi]) for (const oy of [F.mid - half, F.mid + half]) {
      const x = m.rx + ox;
      const y = m.ry + oy - cy;
      const l = Math.hypot(x, y);
      if (l <= r) continue;
      m.rx -= x * (1 - r / l);
      m.ry -= y * (1 - r / l);
    }
  }
}

const Q = { x: 0, z: 0 };
/** 自由形の水槽：体の角（中心からのずれ ox, oz）が輪郭の外なら、内へ戻るぶんだけ中心を動かす（動かしたら 1） */
function inPolyGlass(m, F, ox, oz) {
  const x = m.rx + ox;
  const z = m.rz + oz;
  if (inPolyMargin(F.poly, x, z, F.g)) return 0;
  Q.x = x;
  Q.z = z;
  clampPoly(F.poly, Q, F.g);
  m.rx += Q.x - x;
  m.rz += Q.z - z;
  return 1;
}

/**
 * 描く位置（m.rx, m.ry, m.rz）を、ガラスの内・水面の下・アーチの外に収める（lifeMotion.js の stepMotion が毎フレーム呼ぶ）。
 * 体は、向き（m.ryaw・m.rpitch）に合わせた長方形（頭 fore・尾 aft・幅 wide）として扱う
 */
export function zoneKeep(m, box) {
  const F = m.fit;
  const cp = Math.abs(Math.cos(m.rpitch));
  const ux = Math.cos(m.ryaw);
  const uz = -Math.sin(m.ryaw);
  const a1 = F.fore * cp;
  const a0 = -F.aft * cp;
  if (F.gx !== undefined) {
    const wx = F.wide * Math.abs(uz);
    const wz = F.wide * Math.abs(ux);
    m.rx = F.cx + inGlass(m.rx - F.cx, Math.min(a0 * ux, a1 * ux) - wx, Math.max(a0 * ux, a1 * ux) + wx, F.gx);
    const cz = F.cz ?? 0;
    m.rz = cz + inGlass(m.rz - cz, Math.min(a0 * uz, a1 * uz) - wz, Math.max(a0 * uz, a1 * uz) + wz, F.gz);
  } else if (F.gr !== undefined && m.rx * m.rx + m.rz * m.rz > 1e-8) {
    const vx = -uz * F.wide;
    const vz = ux * F.wide;
    let t = inRound(m, F.gr, a1 * ux + vx, a1 * uz + vz, 1);
    t = inRound(m, F.gr, a1 * ux - vx, a1 * uz - vz, t);
    t = inRound(m, F.gr, a0 * ux + vx, a0 * uz + vz, t);
    t = inRound(m, F.gr, a0 * ux - vx, a0 * uz - vz, t);
    if (t < 1) (m.rx *= t), (m.rz *= t);
  } else if (F.poly) {
    const vx = -uz * F.wide;
    const vz = ux * F.wide;
    // 動かしたときだけ、もう1度確かめる（1つの角を戻すと、ほかの角が出ることがある）
    for (let k = 0; k < 2; k++) {
      const moved = inPolyGlass(m, F, a1 * ux + vx, a1 * uz + vz) | inPolyGlass(m, F, a1 * ux - vx, a1 * uz - vz) | inPolyGlass(m, F, a0 * ux + vx, a0 * uz + vz) | inPolyGlass(m, F, a0 * ux - vx, a0 * uz - vz);
      if (!moved) break;
    }
  }
  // 跳躍・滑空・呼吸などのあいだは水面から出てよい（つがいの後ろの個体は、前の個体に合わせる）
  const lead = m.partner ?? m;
  const swim = !m.air && !lead.air && !lead.ev && !m.rise;
  const low = F.hill ? hillY(F.hill, m.rx, m.rz) : F.keel !== undefined ? box.y0 + F.keel : -Infinity;
  let sp = Math.abs(Math.sin(m.rpitch));
  let up = F.roof === undefined ? -Infinity : F.roof * cp + (m.rpitch > 0 ? F.fore : F.aft) * sp;
  if (swim && low > -Infinity && low + up > box.surf - SURF) {
    // アーチと水面のあいだが体の傾きに足りない：収まる角度まで体を水平に戻す（長い魚がアーチを越えるとき）
    const ext = m.rpitch > 0 ? F.fore : F.aft;
    sp = Math.min(sp, Math.max(0, (box.surf - SURF - low - F.roof) / ext));
    m.rpitch = Math.sign(m.rpitch) * Math.asin(sp);
    up = F.roof * Math.cos(m.rpitch) + ext * sp;
  }
  const top = box.surf - SURF - up;
  if (m.ry < low) {
    // 丘に押し上げられているあいだは、体を斜面に沿わせる（狩り・逃避で道を外れて丘を越えるとき）
    if (F.hill) {
      const along = (hillY(F.hill, m.rx + 0.02 * ux, m.rz + 0.02 * uz) - hillY(F.hill, m.rx - 0.02 * ux, m.rz - 0.02 * uz)) / 0.04; // 進む向きの傾き
      m.rpitch += (Math.atan(along) * 0.8 - m.rpitch) * Math.min(1, (low - m.ry) / 0.12);
    }
    m.ry = swim ? Math.min(low, Math.max(top, m.ry)) : low;
  } else if (swim && m.ry > top) m.ry = Math.max(top, Math.min(m.ry, low > -Infinity ? low : box.y0 + m.ground)); // 水が浅くて収まらないときは底まで
  if (F.disc && swim) inDisc(m, F, a0, a1, ux);
}

/** 区画にかかる置き物だけ（当たり判定の solids はそのまま全部） */
function zoneAnchors(A, box) {
  const near = (a) => (box.poly ? inPoly(box.poly, a.x, a.z) : Math.abs(a.x - box.cx) < box.hx + (a.r ?? 0) + 0.1) && a.y0 < box.y1 && a.y0 + a.h > box.y0 - 0.05;
  return { ...A, rocks: A.rocks.filter(near), holds: A.holds.filter(near), coral: A.coral.filter(near), hosts: (A.hosts ?? []).filter(near) };
}

/**
 * 区画用の ctx。範囲 box と置き物 anchors を差し替え、流れの向き・時刻は水槽の ctx を見る。
 * 生き物の一覧（agents）・定位の場所（stations）は、最初に使うときに区画ごとに作られる（lifeSocial.js・lifeStation.js の ??=）。
 * 置き物は水槽の ctx が作り直されたら（tankLife.js の updateLife）絞り直す
 */
export function zoneCtx(ctx, box) {
  const z = Object.create(ctx);
  z.box = box;
  let src = null;
  let val = null;
  Object.defineProperty(z, 'anchors', {
    get() {
      if (ctx.anchors !== src) (src = ctx.anchors), (val = zoneAnchors(src, box));
      return val;
    },
  });
  return z;
}
