import { clamp, smooth, wrap, ease, span, insideXZ } from './lifeKit.js';
import { turnRate } from './lifeTurn.js';

/**
 * 水面から跳ぶ（イルカ・マンタ・シイラ・マグロ・サケ）。
 *   助走  表層〜中層の上部から、周回の道に沿って加速しながら斜め上へ泳いで水面へ向かう（頭は進行方向の斜め上）
 *   空中  水面を抜けた所の向きのまま、まっすぐ放物線（重力は実物と同じ）。空中では向きを変えない。頭は常に速度の向き
 *   着水  頭から入って水の抵抗で減速しながら、周回の道の少し先を目指して舵を切り始める
 *   戻り  周回の道・元の泳ぐ高さ・そのときの道の速さへなめらかに戻る
 * 跳ぶ前に、水面を抜ける所から先のまっすぐな余地（ガラスまでの距離）と道の曲がりを調べ、収まるように
 * 跳ぶ角度を立て、それでも足りなければ高さを下げる（狭い水槽では、ほぼ真上へ低く跳ぶ）。収まらない所では跳ばない。
 * 高さは水槽ローカル。周回の道の上の位置は呼び出し側（lifeCruise.js）が、魚の真横に並ぶよう vh・adv に合わせて進める
 *
 * 体の使い方（尾の振り幅 kick と上下の弓なり arch。描画は lifeTurn.js の flexBody とシェーダーの uKick・uArch）
 *   助走  尾を速く（3倍）大きく（KICK 倍）振る。水面を抜ける直前がいちばん強い
 *   空中  水を抜けると尾は効かないので、振りをすぐ止めて体を伸ばし、惰性で飛ぶ。体は放物線の弧に沿って反る
 *         （頂点を越えるとき背中が丸くなる。イルカ・エイはよく反り、魚は上下にはあまり曲がらない）
 *   着水  頭から入り、尾の振りを戻しながら引き起こす
 * もとにした知見（調査は Gemini。書誌は DOI で確かめた。本文は読んでおらず、数値は見た目で合わせている）：
 *   ・イルカの尾びれの振れ幅は体長の約2割でほぼ一定、速さは振る回数で上げる（Fish 1993 doi:10.1242/jeb.185.1.179）。
 *     跳ぶ前の加速では約3.7回/秒で強く打つ（カマイルカ：Tanaka ほか 2019 doi:10.1371/journal.pone.0210860）
 *   ・水面を抜けたあとは打たずに弾道で飛ぶ（Au・Weihs 1980 doi:10.1038/284548a0）。頂点で頭を下げるとき体はゆるく弓なりになる
 *     （数値モデル：Bergmann 2022 doi:10.1088/1748-3190/ac8fc8）
 *   ・魚は水中の強いしなり（S字の踏み切り）で加速し、空中では体を伸ばして惰性で飛ぶ（ベニザケ：Lauritzen ほか 2005
 *     doi:10.1111/j.0022-1112.2005.00799.x、アロワナ：Lowry ほか 2005 doi:10.1007/s10641-005-3214-4）。体が水を抜けるにつれ
 *     尾の振れ幅は小さくなる（テッポウウオ：Shih ほか 2017 doi:10.1242/jeb.145623）
 */

const LEAP_FROM = 0.5; // 水底0〜水面1 で、これより上にいるときだけ跳ぶ（低層からは跳ばない）
const G = 9.8; // 重力（m/秒²）
const AIR_MIN = 0.4; // 空中の時間の下限（秒。小さな魚の低い跳躍が一瞬で終わらないよう、重力を弱める）
const STEEP = 6; // 水面を抜ける角度の上限（tan。約80度）
const DRIFT = 0.6; // 空中をまっすぐ進むあいだに、曲がっていく道から離れてよい幅（体長の倍数）
const LOW = 0.3; // 高さをこの割合より下げないと収まらないときは跳ばない
const SINK = 0.4; // 着水してから沈みきるまでの時間の下限（秒。浅い水槽では、これに収まる高さまで下げる）
const KICK = 1.8; // 助走の終わり（水面を抜ける直前）に、尾の振り幅を巡航の何倍にするか（振る速さは3倍）
const STILL = 0.12; // 水面を抜けてから、尾の振りが収まるまでの時間（秒）
const STILL_AMP = 0.12; // 空中での尾の振り幅（巡航に対する割合。ほぼ止まる）
// 上下の弓なり：体の反り ÷（軌道の上下の曲率 × 体長 ÷ 2）と、その上限（頭と尾の先が体長の 上限÷4 倍 下がる）。
// 体を上下に振って泳ぐ種（イルカ・エイ）は軌道の弧によく沿い、魚は上下にはあまり曲がらない
const ARCH = [0.5, 0.2];
const ARCH_DV = [1, 0.45];
const TIP = 8; // 空中で頭が下がる速さの上限（ラジアン/秒。ほぼ真上へ跳ぶとき、頂点で急に裏返らない）
const LAG = 0.3; // 体の向きが道の向きからこれより遅れているあいだ（曲がり角を回った直後）は跳ばない（ラジアン）
const ALIGN = 1.6; // 助走のあいだに道の向きがこれより変わる所からは跳ばない（ラジアン。体が回りきれる量 turnRate×助走の時間 まで）

/** 水面の高さ（tankLife.js の swimBox が水位から入れる） */
export const surfaceOf = (box) => box.surf ?? box.y1 + 0.03;

const A = { x: 0, y: 0, z: 0 };
const B = { x: 0, y: 0, z: 0 };
const C = { x: 0, y: 0, z: 0 };

/** 道 at(角度, 出力) を、角度 phi から水平に s（m）進んだ先の位置・向き・曲がり（ラジアン/m）。dir は進む向き（±1） */
export function pathAhead(at, phi, dir, s) {
  const h = 0.02 * dir;
  for (let i = 0; i < 6; i++) {
    at(phi, A);
    at(phi + h, B);
    phi += (s / 6 / Math.max(Math.hypot(B.x - A.x, B.z - A.z), 1e-6)) * h;
  }
  at(phi, A);
  at(phi + h, B);
  at(phi + 2 * h, C);
  const l = Math.hypot(B.x - A.x, B.z - A.z) || 1e-6;
  const k = Math.abs(wrap(Math.atan2(C.z - B.z, C.x - B.x) - Math.atan2(B.z - A.z, B.x - A.x))) / l;
  return { x: A.x, z: A.z, dx: (B.x - A.x) / l, dz: (B.z - A.z) / l, k };
}

/**
 * 頭を上下に向けているあいだ、ガラスから離す幅を狭める割合（体が立つと、水平に占める長さが短くなる）。
 * 狭い水槽でも、ほぼ真上へなら跳べる
 */
export const leapMargin = (pitch) => clamp(Math.cos(pitch), 0.3, 1);

/**
 * ガラスから離す幅（m.margin）を、もとの幅（m.wall）の k 倍へ寄せる。狭めるのはすぐ、戻すのはゆっくり（急に押し戻さない）。
 * 跳躍が終わったあとも、戻りきるまで周回（lifeCruise.js）が k = 1 で呼ぶ
 */
export function leapWall(m, k, dt) {
  if (m.wall === undefined) (m.wall = m.margin), (m.wk = 1);
  m.wk = k < m.wk ? k : ease(m.wk, k, 1.2, dt);
  m.margin = m.wall * m.wk;
  if (k >= 1 && m.wk > 0.995) (m.margin = m.wall), (m.wall = undefined);
}

/** 点 o から向き (dx, dz) へ、水槽の中をまっすぐ進める距離（need まで調べる）。margin はガラスから離す幅 */
function room(box, m, o, need, margin) {
  const step = m.L * 0.05;
  let d = 0;
  while (d < need + step && insideXZ(box, o.x + o.dx * (d + step), o.z + o.dz * (d + step), margin)) d += step;
  return d;
}

/**
 * 跳躍の計画。y は今の高さ、v0 は今の水平の速さ（m/秒）、ahead(s) は道を s（m）進んだ先（pathAhead）。
 * 跳べない（低い・浅い・まっすぐな余地が無い・円窓で上がふさがっている）ときは null
 */
export function planLeap(m, ctx, y, v0, ahead) {
  const { box } = ctx;
  const top = surfaceOf(box);
  if (box.shallow || box.disc || (y - box.y0) / Math.max(1e-3, top - box.y0) < LEAP_FROM) return null;
  if (Math.abs(wrap(m.yaw - m.ryaw)) > LAG) return null;
  const H0 = m.L * Math.max(0.2, m.beh.leapH ?? (m.whale?.breach ? 0.3 : 0.8));
  const D = Math.max(1e-3, top - y);
  let H = H0;
  let tan = Math.tan(0.7 + m.r() * 0.3); // 水面を抜ける角度（40〜57度）
  for (let i = 0; i < 8 && H >= H0 * LOW; i++) {
    const g = Math.min(G, (8 * H) / AIR_MIN ** 2);
    const vy = Math.sqrt(2 * g * H); // 水面を抜ける縦の速さ
    const vh = vy / tan;
    const T1 = Math.max(0.7, (2 * D) / vy);
    const dive = Math.min(Math.max(m.L * 0.7, H * 0.6), (top - box.y0) * 0.5);
    const Ta = (2 * vy) / g;
    const T3 = (3 * dive) / vy;
    const sink = box.sink ?? SINK;
    if (T3 < sink) {
      H *= (T3 / sink) ** 2 * 0.98;
      continue;
    }
    const o = ahead(T1 * (v0 + (vh - v0) / 3));
    if (Math.abs(wrap(Math.atan2(-o.dz, o.dx) - m.yaw)) > Math.min(ALIGN, turnRate(m) * T1)) return null;
    // 空中をまっすぐ進む長さと、着水してから向きを変えるのに要る長さが、水面を抜ける所から先の余地に収まるか
    const air = vh * Ta;
    const span = air + (vh * 0.5) / turnRate(m);
    const free = room(box, m, o, span + m.L * 0.1, m.margin * leapMargin(Math.atan2(vy, Math.max(vh, g / TIP)))) - m.L * 0.1;
    const fit = Math.min(free / span, Math.sqrt((2 * DRIFT * m.L) / Math.max(o.k, 1e-6)) / air);
    if (fit >= 1) return { y, v0, top, H, vy, vh, g, D, T1, Ta, T3, T4: 1.6, dive };
    if (fit <= 0) return null;
    // 収まらない：まず角度を立てる（立てるとガラス際の余白も狭くてすむ）。立てきっても足りなければ高さを下げる
    if (tan < STEEP) tan = Math.min((tan / fit) * 1.05, STEEP);
    else H *= Math.max(fit, 0.5) * 0.95;
  }
  return null;
}

/**
 * 1フレーム進める。b は跳ばなかったときの位置・高さ・頭の上下・道の向き・道の速さ { x, z, y, pitch, dx, dz, v }。
 * { y, pitch, vh, tail, done } を返す（vh は今の水平の速さ）。水面を抜けてからは x・z・yaw と、
 * 道の上の位置を魚の真横に合わせるための速さの足しぶん adv も返す
 */
export function stepLeap(m, ctx, ev, dt, b) {
  const P = ev.plan;
  ev.t += dt;
  const { T1, Ta, T3, T4, vy, vh, top } = P;
  let t = ev.t;
  let y;
  let dy;
  let h = vh;
  let tail = 1;
  let kick = 1; // 尾の振り幅の倍率
  let blend = 1;
  let ret = 0; // 着水してから、周回の道へ戻った割合
  if (t < T1) {
    // 助走：y = y0 + D·f(u)、f(0)=0・f'(0)=0・f(1)=1・f'(1)=vy·T1/D（浅いときは一度少し沈んで勢いをつける）
    const u = t / T1;
    const s = (vy * T1) / P.D;
    y = P.y + P.D * ((s - 2) * u ** 3 + (3 - s) * u * u);
    dy = (P.D * (3 * (s - 2) * u * u + 2 * (3 - s) * u)) / T1;
    h = b.v + (vh - b.v) * u * u;
    tail = 1 + 2 * u;
    kick = 1 + (KICK - 1) * smooth(u * 2);
    blend = smooth(u / 0.2);
  } else if ((t -= T1) < Ta) {
    // 空中：放物線
    y = top + vy * t - (P.g * t * t) / 2;
    dy = vy - P.g * t;
    // 空中：水を抜けると尾は効かないので、振りをすぐ弱めて体を伸ばし、惰性で飛ぶ（弧に沿う反りだけが残る）
    tail = 3 - 2 * smooth(t / STILL);
    kick = STILL_AMP + (KICK - STILL_AMP) * (1 - smooth(t / STILL));
  } else {
    t -= Ta;
    ret = clamp(t / (T3 + T4), 0, 1);
    h = b.v + (vh - b.v) * (1 - ret) ** 2;
    tail = 1 + 0.8 * (1 - ret) ** 2;
    kick = 1 + (KICK - 1) * 0.7 * (1 - ret) ** 2;
    if (t < T3) {
      // 着水：水の抵抗で縦の速さが0へ
      const k = 1 - t / T3;
      y = top - P.dive * (1 - k ** 3);
      dy = -vy * k * k;
    } else {
      // 元の泳ぐ高さへ戻る
      const w = clamp((t - T3) / T4, 0, 1);
      const yE = top - P.dive;
      y = yE + (b.y - yE) * smooth(w);
      dy = ((b.y - yE) * 6 * w * (1 - w)) / T4;
      blend = 1 - smooth(w);
    }
  }
  m.air = y > ctx.box.y1 - m.L * 0.3;
  // 頭は速度の向き。助走で沈むあいだだけは、下げすぎない（約35度まで）
  const lean = Math.atan2(dy, Math.max(h, ev.t < T1 ? -dy * 1.4 : 0, P.g / TIP));
  const out = { y, pitch: b.pitch + (lean - b.pitch) * blend, vh: h, tail, kick, arch: 0, roll: 0, done: false };
  // ブリーチング（保護区の大型のクジラ）：空中で体をひねって背を下にし、頭を下げずに倒れ込む。着水してから、ゆっくり元へ戻る
  if (m.whale?.breach) {
    P.twist ??= (m.r() < 0.8 ? 0.85 * Math.PI : 0.12) * (m.r() < 0.5 ? 1 : -1);
    const u = clamp((ev.t - T1) / Ta, 0, 1);
    out.roll = P.twist * smooth(u * 1.15) * (1 - smooth(ret * 1.4));
    if (ev.t > T1) out.pitch = Math.max(out.pitch, -0.3 - 0.4 * ret);
  }
  // 頭の上下の向きが変わる速さから、体を軌道の弧に沿って反らせる（頂点を越えるとき背中が丸く、引き起こすとき反る）
  if (dt > 0) {
    const [gain, max] = m.dv ? ARCH_DV : ARCH;
    const w = (out.pitch - (ev.pp ?? out.pitch)) / dt;
    out.arch = clamp(((-w * m.L) / (2 * Math.max(Math.hypot(h, dy), m.cs * 0.4))) * gain, -max, max);
  }
  ev.pp = out.pitch;
  if (ev.t >= T1) {
    // 水面を抜けた所の向きのまま、まっすぐ進む。着水してからは、道の少し先を目指して舵を切る
    if (P.x === undefined) Object.assign(P, { x: b.x, z: b.z, yaw: Math.atan2(-b.dz, b.dx) });
    else {
      if (ret > 0) {
        const look = Math.max(m.L * 0.8, h * 0.6);
        const want = Math.atan2(-(b.z + b.dz * look - P.z), b.x + b.dx * look - P.x);
        const W = turnRate(m);
        P.yaw += clamp(wrap(want - P.yaw) * 3, -W, W) * smooth(ret * 8) * dt;
      }
      P.x += Math.cos(P.yaw) * h * dt;
      P.z -= Math.sin(P.yaw) * h * dt;
    }
    out.x = P.x;
    out.z = P.z;
    out.yaw = P.yaw;
    out.adv = ((P.x - b.x) * b.dx + (P.z - b.z) * b.dz) * 2;
    // 道のそばまで戻ったら終わる（戻りきれなくても、少し待って終える）
    const end = ev.t - (T1 + Ta + T3 + T4);
    out.done = end >= 0 && (Math.hypot(P.x - b.x, P.z - b.z) < m.L * 0.12 || end > 2.5);
  }
  return out;
}

/**
 * 周回（lifeCruise.js）から呼ぶ、跳躍の計画。狩りで道から離れているあいだは跳ばない。
 * at(角度, 出力) は道の上の位置、(ax, az) は道の上の今の位置、hl は道の角度 0.02 あたりの水平の長さ
 */
export function leapPlan(m, ctx, at, phi, y, hl, ax, az) {
  if (m.hunt || Math.hypot(m.ox ?? 0, m.oz ?? 0) > m.L * 0.3) return null;
  const P = m.path;
  const ox = m.x - ax;
  const oz = m.z - az;
  return planLeap(m, ctx, y, (P.w * hl) / 0.02, (s) => {
    const o = pathAhead(at, phi, P.dir, s);
    o.x += ox;
    o.z += oz;
    return o;
  });
}

/**
 * 周回から呼ぶ、跳躍の1フレーム。魚の水平の速さに合わせて、道を余分に進める。
 * 群れの魚は共有の道を動かせないので、自分だけ先へ出たぶんを m.lphi に持つ。
 * 水面を抜けてからは道を離れてまっすぐ進むので、位置と向きを上書きする。wait は次の跳躍までの間隔（秒の範囲）
 */
export function leapStep(m, ctx, ev, dt, y, pitch, dx, dz, hl, wait) {
  const P = m.path;
  const J = hl / 0.02; // 道の角度1あたりの水平の長さ（m）
  const v0 = P.w * J; // 今の水平の速さ
  const st = stepLeap(m, ctx, ev, dt, { x: m.x, z: m.z, y, pitch, dx, dz, v: v0 });
  leapWall(m, leapMargin(st.pitch), dt);
  // 終わるときは、道の位置とのずれの残りを約1秒でならす（rejoin）
  if (st.done && st.yaw !== undefined) m.rejoin = { dx: st.x - m.x, dy: 0, dz: st.z - m.z, k: 1 };
  else if (st.yaw !== undefined) (m.x = st.x), (m.z = st.z), (m.yaw = st.yaw);
  const extra = ((st.vh + (st.adv ?? 0) - v0) / J) * dt;
  if (m.beh.school) m.lphi = (m.lphi ?? 0) + extra;
  else P.phi += extra * P.dir;
  m.kick = st.done ? 1 : st.kick;
  m.archT = st.done ? 0 : st.arch;
  if (st.done) {
    m.ev = null;
    m.evT = span(m.r, wait);
    m.air = false;
  }
  return { y: st.y, pitch: st.pitch, v: st.vh, tail: st.tail, roll: st.done ? 0 : st.roll };
}
