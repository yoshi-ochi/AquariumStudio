import { clamp } from './lifeKit.js';

/**
 * 行動の選び方（ホッキョクグマ lifeBear.js・アザラシ lifeSeal.js・ラッコ lifeRaft.js・周回する海獣 lifeWill.js・ペンギン lifeDiver.js。体の動かし方とは分けてある）。
 *   1段目 必ず先に見ること … 足場が無い・仲間に挟まれて進めない・場所をゆずる。各動きの側で判定し、すぐに行動を変える
 *   2段目 欲求の強さ … 下の need（0〜1）が時間と行動で増え減りし、行動の候補に点を付けて、いちばん高いものを選ぶ
 * クマの need：tired 疲れ（動くと増え、休むと減る）・stay 同じ陸に居続けた退屈と暑さ（狭い陸ほど早く増え、泳ぐと消える）・
 *       wet 水に居続けた（陸へ上がりたい）・curious 好奇心（においをかぐ・見回すと減る）
 */
export const initMind = (m) => (m.need = { tired: m.r() * 0.6, stay: m.r() * 0.5, wet: m.r() * 0.3, curious: m.r() });

/** doing：'rest' 休む・'idle' 立つ・'walk' 歩く・'swim' 泳ぐ・'float' 水面で漂う。roomy は今いる陸の広さ（0〜1） */
export function feel(m, dt, doing, roomy = 1) {
  const R = m.S.need;
  const n = m.need;
  const up = (k, v) => (n[k] = clamp(n[k] + v * dt, 0, 1));
  up('tired', R.tired[doing]);
  const water = doing === 'swim' || doing === 'float';
  up('stay', water ? -1 / R.cool : 1 / (R.stay[0] + (R.stay[1] - R.stay[0]) * roomy));
  up('wet', water ? 1 / R.wet : -0.1);
  up('curious', 1 / R.curious);
}

/** 欲求を、増減の表 R の項目ぶん作る（クマ以外の生き物。R = { 欲求: { 行動: 秒 } }） */
export function initUrge(m, R) {
  m.need = Object.fromEntries(Object.keys(R).map((k) => [k, m.r() * 0.6]));
  m.pace = 0.8 + m.r() * 0.4; // 個体差：満ちる速さ
}

/** いましていること doing で欲求を進める。秒は 0→1 に満ちるまで（負は 1→0 に消えるまで）。表に無い行動は else */
export function urge(m, R, doing, dt) {
  const n = m.need;
  for (const k in R) {
    const s = R[k][doing] ?? R[k].else;
    if (s) n[k] = clamp(n[k] + (dt * (s > 0 ? m.pace : 1)) / s, 0, 1);
  }
}

/**
 * 候補 [{ st, score, why }] から1つ選ぶ。点に少しゆらぎを付け、直前と同じ行動は選びにくくする（同じ順の繰り返しに見えないように）
 */
export function choose(m, list) {
  let best = null;
  for (const o of list) {
    if (!o || o.score <= 0) continue;
    const s = o.score * (0.7 + 0.6 * m.r()) * (o.st === m.did ? 0.45 : 1);
    if (!best || s > best.s) best = { ...o, s };
  }
  m.did = best?.st;
  m.why = best?.why ?? best?.st;
  return best;
}
