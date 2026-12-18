import { lifeOf } from '../tanks/tankLod.js';

/** 泳いでいる人の体の長さ（m）。これの 1/2.5 より小さい魚が逃げる（lifeSocial.js の threatOf） */
const BODY = 1.7;
/** この速さ（m/秒）より速く近づいてくると「襲ってくる」と見て、遠くから逃げる */
const CHARGE = 1.0;

/**
 * 水槽の生き物にとっての、外から入ってくる大きな捕食者（保護区のフィールドで泳いでいる人）。
 * 狩りをする大きな魚と同じ形の「相手」を ctx.agents に1つ置き、lifeSocial.js の逃避（左右に割れる・四方へ散る・組み直す）にそのまま反応させる。
 * 気づく距離（reach）は近づく速さで決まる（速く突っ込むほど遠くから逃げる）。
 * p：水槽のローカル座標 [x, y, z, vx, vy, vz]。null で外す
 */
export function setIntruder(tank, p) {
  const ctx = lifeOf(tank)?.userData.ctx;
  if (!ctx?.agents) return;
  let a = ctx.intruder;
  if (!p) {
    if (a) ctx.agents.splice(ctx.agents.indexOf(a), 1), (ctx.intruder = null);
    return;
  }
  if (!a) {
    a = ctx.intruder = { c: { id: '__intruder' }, beh: { hunt: 1 }, L: BODY, visible: false, prey: false, hunt: null, pdt: 0.1, rx: p[0], ry: p[1], rz: p[2], px: p[0], py: p[1], pz: p[2], ryaw: 0 };
    ctx.agents.push(a);
  }
  const [x, y, z, vx = 0, vy = 0, vz = 0] = p;
  const sp = Math.hypot(vx, vy, vz);
  // 前の位置は「今の位置 − 速度 × 0.1秒」（逃げる側が進む向きと速さを知るため。間隔は pdt）
  Object.assign(a, { rx: x, ry: y, rz: z, px: x - vx * 0.1, py: y - vy * 0.1, pz: z - vz * 0.1 });
  if (sp > 1e-3) a.ryaw = Math.atan2(-vz, vx);
  a.hunt = sp > CHARGE ? { ph: 'go', t: 1 } : null;
  a.reach = sp > CHARGE ? 1.4 + sp * 1.1 : null;
}
