import { clamp, span } from './lifeKit.js';
import { FLOCK, PANIC } from './flockData.js';
import { stepPanic } from './lifePanic.js';

/**
 * 群れの中の位置取り（分離・整列・結合、分裂と合流）。数値と出典は flockData.js。
 * 群れ全体の進み方（周回の道 lifeCruise.js・先導役 lifeRoam.js）は今までどおりで、その「群れの座標」の中で
 * 1匹ずつが近くの仲間だけを見て位置を変える。座標は a（進む向き・周回では道に沿った長さ）・u（上下）・b（左右）、単位 m。
 *   分離 … いちばん近い輪（分離の半径 d0 ＝体長の約0.9倍の内側）の仲間からだけ離れる。主に前後（速さの加減）で空け、真後ろ・真正面を避けて斜めに並ぶ
 *   密度 … 近くの仲間の数が目安より多ければ局所の中心から離れ、少なければ寄る（塊を保ちつつ、むらなく埋まる）
 *   整列 … 前後の速さは周りの仲間に、横・上下の動きは前にいる仲間に合わせる（真後ろは死角）
 *   結合 … 近い順に数匹（位相的近傍）の中心へ寄る。群れの外へはぐれたら自分の小群の中心へ戻る
 *   分裂と合流 … ときどき群れの一部が小群に分かれ、後ろ・横へ離れて泳ぎ、しばらくして追いついて合流する
 * 近傍探索は格子（セルの大きさ＝分離の半径）で、個体数に比例する計算量。力の計算は1コマに3分の1ずつ（反応の遅れ 約0.05〜0.1秒）。
 * 驚いている魚（lifePanic.js の驚きの波）は群れの中で速く動ける
 * 群れは同じ種・同じ大きさなので、遠くて省かれる水槽（tankLod.js）では群れごと呼ばれない
 */
const NA = 8;
const NU = 4;
const CELLS = NA * NU * NA;
const head = new Int16Array(CELLS);
const cellOf = (v, c, n) => ((Math.floor(v / c) % n) + n) % n;
// 近い順の数匹（位相的近傍）：距離と向きを近い順に並べて持つ（毎回使い回す）
const KMAX = 8;
const nd = new Float32Array(KMAX);
const nx = new Float32Array(KMAX * 3);

/** 近い順の一覧に1匹入れる（n は今の数。新しい数を返す） */
function keepNear(n, K, d, da, du, db) {
  let i = n < K ? n : K - 1;
  if (n >= K && d >= nd[i]) return n;
  for (; i > 0 && nd[i - 1] > d; i--) {
    nd[i] = nd[i - 1];
    nx[i * 3] = nx[i * 3 - 3];
    nx[i * 3 + 1] = nx[i * 3 - 2];
    nx[i * 3 + 2] = nx[i * 3 - 1];
  }
  nd[i] = d;
  nx[i * 3] = da;
  nx[i * 3 + 1] = du;
  nx[i * 3 + 2] = db;
  return Math.min(K, n + 1);
}

/**
 * 群れに1匹加える。S は群れの広がり（m。進む向き・左右の半幅）、off は今までの決まった位置。
 * 匹数が多くて分離の間隔では入りきらない広がりなら、入りきる大きさまで広げる（詰めて重ねない。FLOCK.pack）
 */
export function joinFlock(m, sh, S0, off) {
  const tight = !!m.beh.tight;
  const d0 = m.L * (tight ? FLOCK.repTight : FLOCK.rep);
  const S = Math.max(S0, Math.cbrt(((sh.n || 1) * FLOCK.pack * d0 ** 3) / (4.19 * FLOCK.flat * 0.5 * (FLOCK.front + FLOCK.rear))));
  const e = S0 > 0 ? S / S0 : 1;
  const F = (sh.flock ??= {
    list: [], S, d0, vmax: m.cs * FLOCK.vmax, last: -1, tick: 0,
    g: [{ a: 0, u: 0, b: 0, va: 0, vu: 0, vb: 0, ta: 0, tu: 0, tb: 0, k: 1 }], wide: 1, tall: 1, st: 'one', t: span(m.r, FLOCK.splitEvery) * (0.3 + 0.7 * m.r()), sq: 1, r: m.r,
  });
  m.fk = { a: off[0] * e, u: off[1] * e, b: off[2] * e, wa: 0, wu: 0, wb: 0, fa: 0, fu: 0, fb: 0, na: 0, nu: 0, nb: 0, g: 0, i: F.list.length, next: -1 };
  F.list.push(m);
  return F;
}

/** 分裂：群れを平面で2つに分け、小さい方を後ろ・横へ離す。合流：小群が追いついて1つに戻る */
function fission(F, dt) {
  const { list, g, r } = F;
  F.t -= dt;
  if (F.st === 'one') {
    if (F.t > 0 || list.length < FLOCK.splitMin) return;
    const ang = r() * Math.PI * 2;
    const ca = Math.cos(ang);
    const cb = Math.sin(ang);
    const q = span(r, FLOCK.splitPart);
    const cut = list.map((m) => m.fk.a * ca + m.fk.b * cb).sort((x, y) => x - y)[Math.floor(list.length * (1 - q))];
    let n = 0;
    for (const m of list) if (m.fk.a * ca + m.fk.b * cb > cut) (m.fk.g = 1), n++;
    if (!n) return void (F.t = 5);
    const k1 = Math.cbrt(n / list.length);
    g[0].k = Math.cbrt(1 - n / list.length);
    const side = cb >= 0 ? 1 : -1;
    // 小群は群れの長さの1.5〜3倍だけ後ろへ（まれに前へ）離れ、左右は群れの幅に収まる所まで
    const lag = F.S * span(r, FLOCK.splitLag) * (r() < FLOCK.splitAhead ? 1 : -1);
    g[1] = { a: ca * F.S * 0.5, u: 0, b: cb * F.S * 0.5, va: 0, vu: 0, vb: 0, ta: lag, tu: (r() - 0.5) * F.S * 0.3, tb: side * F.S * (1 - k1) * r(), k: k1 };
    F.st = 'two';
    F.t = span(r, FLOCK.splitHold);
  } else if (F.st === 'two') {
    if (F.t > 0) return;
    Object.assign(g[1], { ta: 0, tu: 0, tb: 0 });
    F.st = 'merge';
  } else if (Math.hypot(g[1].a, g[1].u, g[1].b) < F.d0) {
    for (const m of list) m.fk.g = 0;
    g.length = 1;
    g[0].k = 1;
    F.st = 'one';
    F.t = span(r, FLOCK.splitEvery);
  }
}

/** 小群の中心を目標へ動かす（ばね。速さは巡航の一定割合まで：群れが後ろ向きに泳がない） */
function moveGroups(F, dt) {
  const G = F.g[1];
  if (!G) return;
  const w = F.st === 'merge' ? FLOCK.mergeRate : FLOCK.splitRate;
  const lim = F.vmax * FLOCK.groupSpeed;
  for (const [p, v, t] of [['a', 'va', 'ta'], ['u', 'vu', 'tu'], ['b', 'vb', 'tb']]) {
    G[v] += ((G[t] - G[p]) * w * w - G[v] * 2 * w) * dt;
    G[v] = clamp(G[v], -lim, lim);
    G[p] += G[v] * dt;
  }
}

/** 1匹が近くの仲間から受ける力（fk.fa, fu, fb）。格子の隣り合う27セルだけを見る */
function forces(F, m, cell) {
  const k = m.fk;
  const { d0, list } = F;
  const rAli = d0 * FLOCK.ali;
  let sa = 0, su = 0, sb = 0; // 分離
  let la = 0, an = 0; // 速さ（前後）を合わせる：周りの仲間すべて
  let lu = 0, lb = 0, ln = 0; // 横・上下の動きを合わせる：前の仲間だけ
  let cn = 0; // 結合（近い順の一覧に入っている数）
  let dn = 0, da0 = 0, du0 = 0, db0 = 0; // 密度：近くの仲間の数と、その中心へのずれ
  const K = Math.min(KMAX, FLOCK.near);
  const ia = Math.floor(k.a / (cell * FLOCK.repLong));
  const iu = Math.floor(k.u / (cell * FLOCK.repFlat));
  const ib = Math.floor(k.b / cell);
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        let j = head[((((ia + x) % NA) + NA) % NA) * NU * NA + ((((iu + y) % NU) + NU) % NU) * NA + ((((ib + z) % NA) + NA) % NA)];
        for (; j >= 0; j = list[j].fk.next) {
          const o = list[j].fk;
          if (o === k) continue;
          const da = o.a - k.a;
          const du = o.u - k.u;
          const db = o.b - k.b;
          const d = Math.hypot(da, du, db);
          if (d < 1e-6) continue;
          // 分離：前後は長め・上下は短めのだ円（体が細長い。前後に詰めず、斜め横に並ぶ）
          const e = Math.hypot(da / FLOCK.repLong, du / FLOCK.repFlat, db) / d0;
          if (e < FLOCK.densR) (dn++), (da0 += da), (du0 += du), (db0 += db);
          if (e < 1) {
            // 体が重なるほど近いとき（だ円の半分より内側）は、さらに強く押し返す
            const p = ((1 - e) * (1 + FLOCK.core * Math.max(0, 1 - 2 * e))) / d;
            sa -= da * p * FLOCK.sepAlong;
            su -= du * p;
            sb -= db * p;
          }
          if (d < rAli) (la += o.wa), an++;
          if (da < -FLOCK.blind * d) continue; // 真後ろの仲間は見えない
          if (d < rAli) (lu += o.wu), (lb += o.wb), ln++;
          cn = keepNear(cn, K, d, da, du, db);
        }
      }
  let ca = 0, cu = 0, cb = 0;
  for (let i = 0; i < cn; i++) (ca += nx[i * 3]), (cu += nx[i * 3 + 1]), (cb += nx[i * 3 + 2]);
  // 小群の中心へ：だ円（前後に長く、上下に薄い）の外へ出るほど強く戻す。
  // 左右・上下に使える幅が狭いとき（F.wide・F.tall）は、そのぶん前後に長いだ円にする（詰めずに伸びる）
  const G = F.g[k.g] ?? F.g[0];
  const S = F.S * G.k * F.sq;
  const long = Math.max(1, Math.min(4, 1 / (F.wide * F.tall), (F.span ?? Infinity) / (S * FLOCK.rear)));
  const ha = (k.a - G.a) / (S * (k.a > G.a ? FLOCK.front : FLOCK.rear) * long);
  const hu = (k.u - G.u * F.tall) / (S * FLOCK.flat * F.tall);
  const hb = (k.b - G.b * F.wide) / (S * F.wide);
  const hl = Math.hypot(ha, hu, hb);
  const out = Math.max(0, hl - FLOCK.edge) * FLOCK.home + FLOCK.homeIn * hl;
  const hk = hl > 1e-6 ? -out / hl : 0;
  const v = F.vmax;
  // 密度の圧力：目安より混んでいれば局所の中心から離れ、すいていれば寄る
  const pr = dn ? -Math.max(-1, Math.min(1, (dn - F.dens) / F.dens)) * (v * FLOCK.kDens) / (dn * d0) : 0;
  k.fa = pr * da0 + v * (sa * FLOCK.kSep + hk * ha) + (an ? (la / an - k.wa) * FLOCK.kSpeed : 0) + (cn ? (ca / cn / d0) * v * FLOCK.kCoh : 0);
  k.fu = pr * du0 + v * (su * FLOCK.kSep + hk * hu) + (ln ? (lu / ln - k.wu) * FLOCK.kAli : 0) + (cn ? (cu / cn / d0) * v * FLOCK.kCoh : 0);
  k.fb = pr * db0 + v * (sb * FLOCK.kSep + hk * hb) + (ln ? (lb / ln - k.wb) * FLOCK.kAli : 0) + (cn ? (cb / cn / d0) * v * FLOCK.kCoh : 0);
}

/**
 * 群れを1コマ進める（その群れの最初の1匹が呼んだときだけ動く）。
 * tight：突進・驚いたときは群れを詰める。calm：先導役が止まっているときは動きを小さくする
 */
export function stepFlock(F, dt, time, tight = false, calm = false) {
  if (F.last === time || dt <= 0) return;
  F.last = time;
  F.tick++;
  const { list } = F;
  F.sq += ((tight ? FLOCK.squeeze : 1) - F.sq) * Math.min(1, dt * 2);
  fission(F, dt);
  moveGroups(F, dt);
  // 格子に入れる（セルは分離のだ円の大きさ。隣り合う27セルに入るのは十数匹）
  const cell = F.d0 * FLOCK.cell;
  head.fill(-1);
  for (let i = 0; i < list.length; i++) {
    const k = list[i].fk;
    const h = cellOf(k.a, cell * FLOCK.repLong, NA) * NU * NA + cellOf(k.u, cell * FLOCK.repFlat, NU) * NA + cellOf(k.b, cell, NA);
    k.next = head[h];
    head[h] = i;
  }
  stepPanic(F, dt, cell);
  // 密度の目安：densR のだ円に、群れ全体と同じ密度なら入る仲間の数
  const S = F.S * F.sq;
  const near = FLOCK.densR ** 3 * FLOCK.repLong * FLOCK.repFlat * F.d0 ** 3;
  F.dens = Math.max(FLOCK.densMin, Math.min(FLOCK.densMax, (near * list.length) / (S ** 3 * FLOCK.flat * 0.5 * (FLOCK.front + FLOCK.rear))));
  const v0 = F.vmax * (calm ? 0.5 : 1);
  const damp = Math.exp(-dt / FLOCK.damp);
  const nk = Math.exp(-dt / FLOCK.noiseT);
  const ns = Math.sqrt(1 - nk * nk) * FLOCK.noise * v0;
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    const k = m.fk;
    if ((i + F.tick) % FLOCK.every === 0) forces(F, m, cell);
    const v = v0 * (1 + PANIC.flock * m.panic);
    // 気まぐれ（ゆっくり変わるゆらぎ）
    k.na = k.na * nk + (m.r() * 2 - 1) * ns;
    k.nu = k.nu * nk + (m.r() * 2 - 1) * ns * 0.5;
    k.nb = k.nb * nk + (m.r() * 2 - 1) * ns;
    k.wa = (k.wa + (k.fa + k.na) * dt) * damp;
    k.wu = (k.wu + (k.fu + k.nu) * dt) * damp;
    k.wb = (k.wb + (k.fb + k.nb) * dt) * damp;
    const sp = Math.hypot(k.wa, k.wu, k.wb);
    if (sp > v) (k.wa *= v / sp), (k.wu *= v / sp), (k.wb *= v / sp);
    k.a += k.wa * dt;
    k.u += k.wu * dt;
    k.b += k.wb * dt;
  }
}
