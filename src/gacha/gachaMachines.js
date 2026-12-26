import { pickText } from '../i18n/i18n.js';
import { DECOR_IDS } from '../decor/decorThemes.js';

/**
 * 並べるガチャと期間。区分ごとのガチャと内装ガチャ（テーマごと。src/decor/decorThemes.js）は常設で、管理者ツールの「ガチャ」タブで非表示・期間を決め、期間限定のガチャを足せる。
 * 設定は game_config（key = 'creatures'）の gacha に入り、起動時に creatureConfig.js の applyConfig が反映する：
 * {
 *   rates: { 1, 2, 3, 4 }（レア度ごとの確率%。全ガチャ共通。gachaRates.js）,
 *   machines: { [区分か内装の台]: { hidden, from, until, rates } },
 *   added: [{ id: 'lim_…', name, nameEn, nameZh, nameKo, nameEs, nameTh, text, textEn, textZh, textKo, textEs, textTh, scene, species: [id…], hidden, from, until, rates }],
 * }
 * from・until は時刻（ミリ秒）。無ければ、始まり・終わりを決めない。有償ダイヤの回はサーバー（supabase/gacha.sql）も同じ設定を見る。
 */
export const BASE_MACHINES = ['bird', 'reptile', 'amphibian', 'land', 'mammal', 'fish', ...DECOR_IDS];

let base = [];
let limited = [];
let common = null;

const period = (o) => ({ hidden: !!o?.hidden, from: +o?.from || null, until: +o?.until || null, rates: cleanRates(o?.rates) });
/** 確率の設定を数にそろえる（0より大きい値が1つも無ければ null＝決めていない） */
function cleanRates(o) {
  const out = Object.fromEntries([1, 2, 3, 4].map((r) => [r, Math.max(0, +o?.[r] || 0)]));
  return Object.values(out).some((v) => v > 0) ? out : null;
}
const inLang = (ja, en, zh, ko, es, th) => String(pickText(ja, { en, zh, ko, es, th }) || '');

/** 管理者の設定を反映する（空なら全部常設・期間限定なし） */
export function setGachaConfig(cfg) {
  common = cleanRates(cfg?.rates);
  base = BASE_MACHINES.map((id) => ({ id, scene: id, ...period(cfg?.machines?.[id]) }));
  const added = Array.isArray(cfg?.added) ? cfg.added : [];
  limited = added
    .filter((a) => a?.id && !BASE_MACHINES.includes(a.id))
    .map((a) => ({ id: a.id, limited: true, name: inLang(a.name, a.nameEn, a.nameZh, a.nameKo, a.nameEs, a.nameTh), text: inLang(a.text, a.textEn, a.textZh, a.textKo, a.textEs, a.textTh), scene: a.scene || 'bird', species: Array.isArray(a.species) ? [...a.species] : [], ...period(a) }));
}
setGachaConfig({});

/** いまの状態：'on'（引ける）・'hidden'・'before'（始まる前）・'after'（終わった） */
export function stateOf(m, now = Date.now()) {
  if (m.hidden) return 'hidden';
  if (m.from && now < m.from) return 'before';
  return m.until && now >= m.until ? 'after' : 'on';
}

/** 全部のガチャ（期間限定が先） */
export const allMachines = () => [...limited, ...base];
/** いま並んでいるガチャ */
export const machinesAt = (now = Date.now()) => allMachines().filter((m) => stateOf(m, now) === 'on');
/** 1つのガチャ（非表示・期間外も含む） */
export const machineOf = (id) => limited.find((m) => m.id === id) ?? base.find((m) => m.id === id);
/** 全ガチャ共通の確率（決めていなければ null） */
export const commonRates = () => common;
/** 期間限定のガチャ（区分のガチャなら undefined） */
export const limitedOf = (id) => limited.find((m) => m.id === id);
