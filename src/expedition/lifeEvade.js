import { clamp, settle, push } from './lifeKit.js';
import { forceEvent } from './lifeCruise.js';
import { hideInHost } from './lifeHost.js';
import { PANIC } from './flockData.js';

/**
 * 獲物の逃避（lifeSocial.js の social から毎コマ呼ぶ）。数値は flockData.js の PANIC。
 *   通り道の予測  捕食者の今の位置ではなく、捕食者の速度の線上で 0〜0.5 秒先までのうち自分に最も近い点から離れる。
 *                 通り道の横にいる魚は真横へ逃げるので、群れが通り道に沿って割れ、筒のように空く（ファウンテン効果）
 *   危険度        通り道までの距離 d と反応の半径 R から (1−d²/R²)/√(d/R)。近いほど急に強くなる
 *   フラッシュ拡散 ごく近い（d が R の 0.3 倍より内側）ときは、捕食者の今の位置から四方へ散る
 *   驚きの波      危険度は驚き m.panic になり、群れの中を格子で隣へ伝わる（lifePanic.js）。捕食者が見えていない魚も、
 *                 伝わってきた驚きの強さに応じて、群れが最後に見た捕食者の通り道から横へよける
 *   再集合        捕食者が去ると、ずれを元へ戻して群れを組み直す
 * トビウオは水面から飛び出して滑空し、クマノミは宿主に潜り、チンアナゴは巣穴へ引っ込む
 */

/** p は m にとっての捕食者か（狩りをし、2.5倍以上大きい別の種） */
export const threatOf = (m, p) => p !== m && p.beh.hunt > 0 && p.L >= m.L * 2.5 && p.c.id !== m.c.id;

const C = { x: 0, y: 0, z: 0 };
const T = { x: 0, y: 0, z: 0 };

/**
 * 捕食者 p の通り道（今の位置から速度の線上、0〜PANIC.ahead 秒先）のうち m に最も近い点を out に入れ、距離を返す。
 * 速度は描画の位置の1コマの差（p.px は前のコマの位置。外から入る捕食者は p.pdt 秒前の位置）。止まっているときは今の位置
 */
function pathPoint(m, p, dt, out) {
  const k = 1 / Math.max(p.pdt ?? dt, 1e-3);
  let vx = (p.rx - p.px) * k;
  let vy = (p.ry - p.py) * k;
  let vz = (p.rz - p.pz) * k;
  const v2 = vx * vx + vy * vy + vz * vz;
  // 水槽の端で押し戻されたときなどの飛びは、突進の速さまでに抑える
  const lim = (p.cs ?? Infinity) * 6;
  if (v2 > lim * lim) {
    const s = lim / Math.sqrt(v2);
    (vx *= s), (vy *= s), (vz *= s);
  }
  const w2 = vx * vx + vy * vy + vz * vz;
  const t = w2 > 1e-10 ? clamp(((m.rx - p.rx) * vx + (m.ry - p.ry) * vy + (m.rz - p.rz) * vz) / w2, 0, PANIC.ahead) : 0;
  out.x = p.rx + vx * t;
  out.y = p.ry + vy * t;
  out.z = p.rz + vz * t;
  return Math.hypot(m.rx - out.x, m.ry - out.y, m.rz - out.z);
}

/** 通り道までの距離の割合 q（0〜1）から危険度（0〜1） */
const dangerOf = (q) => clamp(((1 - q * q) / Math.sqrt(Math.max(q, PANIC.qMin))) * PANIC.gain, 0, 1);

/** 点 P から離れる向き（水平は強く、上下は弱く）へ速さ v で逃げる。P の真上にいるときは捕食者 p の進路の決まった側へ */
function fleeFrom(m, p, P, v, rate, dt) {
  let dx = m.rx - P.x;
  const dy = m.ry - P.y;
  let dz = m.rz - P.z;
  const dl = Math.hypot(dx, dy, dz);
  if (Math.hypot(dx, dz) < m.L * 0.2) {
    // 進路の真上・真下：左右どちらかへ割れる（向きは個体ごとに決まっている）
    const f = p.ryaw;
    (dx = Math.sin(f) * m.side), (dz = Math.cos(f) * m.side);
  }
  const hl = Math.hypot(dx, dz) || 1;
  push(m, (dx / hl) * v, (dy / (dl || 1)) * v * 0.3, (dz / hl) * v, rate, dt);
}

export function evade(m, ctx, dt, time) {
  let threat = null;
  let best = 0;
  let bq = 1;
  let attack = false;
  for (const p of ctx.agents) {
    if (!threatOf(m, p)) continue;
    const attacking = !!(p.hunt && p.hunt.ph !== 'back' && p.hunt.ph !== 'home' && p.hunt.t > 0);
    // 襲ってくる捕食者には早めに、ただ通り過ぎる捕食者にはすぐ近くでだけ反応する
    // 外から入ってくる捕食者（保護区で泳いでいる人。lifeIntruder.js）は、近づく速さで気づく距離が決まる
    const R = p.reach ?? (attacking ? Math.max(m.L * 6, p.L * 1.0) : p.L * 0.5 + m.L * 1.5);
    const q = pathPoint(m, p, dt, T) / R;
    if (q >= 1) continue;
    const g = dangerOf(q);
    if (g <= best) continue;
    (best = g), (bq = q), (threat = p), (attack = attacking);
    (C.x = T.x), (C.y = T.y), (C.z = T.z);
  }
  m.danger = best;
  const F = m.fk ? m.sh?.flock : null;
  // 群れの驚きは格子で伝わり、そちらで減っていく（lifePanic.js）。群れでない魚はここで減らす
  m.panic = F ? Math.max(m.panic, best) : Math.max(best, m.panic * PANIC.keep ** (dt * PANIC.hz));
  if (m.panic < PANIC.floor) m.panic = 0;
  if (threat && F) (F.threatP = threat), (F.threatT = time);
  if (!threat) {
    // 捕食者は見えていないが、驚きが伝わってきた：群れが最後に見た捕食者の通り道から横へよける
    const P = F?.threatP;
    if (P && m.panic > PANIC.wake && time - F.threatT < PANIC.memory && (P.visible || P.pdt)) {
      pathPoint(m, P, dt, C);
      const far = Math.hypot(m.ox, m.oz) > m.L * 3 + P.L * 0.5;
      if (!far) return fleeFrom(m, P, C, m.L * (m.beh.escape ?? 8) * PANIC.wave * m.panic, 6 * (1 + PANIC.turn * m.panic), dt);
    }
    return settle(m, dt, m.beh.school ? 2.5 : 1.5);
  }
  // 隠れられる生き物は隠れる
  if (m.mode === 'host') return hideInHost(m, ctx), settle(m, dt);
  if (m.mode === 'burrow') {
    if (m.col) m.col.scareT = Math.min(m.col.scareT ?? 0, 0);
    else m.scareT = Math.min(m.scareT, 0);
    return;
  }
  if (attack && best > 0.4 && (m.beh.events ?? []).includes('glide') && forceEvent(m, ctx, 'glide')) return settle(m, dt);
  const p = threat;
  // 捕食者の体をかわせるだけ離れたら、それ以上は逃げない（群れはすぐ後ろで組み直す）
  const far = Math.hypot(m.ox, m.oz) > m.L * 3 + p.L * 0.5;
  const v = far ? 0 : m.L * (m.beh.escape ?? 8) * (0.35 + 0.65 * best) * (1 + PANIC.speed * m.panic);
  const rate = far ? 3 : 8 * (1 + PANIC.turn * m.panic);
  // ごく近い：捕食者の今の位置から四方へ散る（フラッシュ拡散）。それ以外は通り道から横へ（ファウンテン効果）
  if (bq < PANIC.flash) (C.x = p.rx), (C.y = p.ry), (C.z = p.rz);
  fleeFrom(m, p, C, v, rate, dt);
}
