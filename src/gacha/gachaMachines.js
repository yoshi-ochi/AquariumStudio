import { lang } from '../i18n/i18n.js';

/**
 * 並べるガチャと期間。区分ごとのガチャと内装ガチャは常設で、管理者ツールの「ガチャ」タブで非表示・期間を決め、期間限定のガチャを足せる。
 * 設定は game_config（key = 'creatures'）の gacha に入り、起動時に creatureConfig.js の applyConfig が反映する：
 * {
 *   machines: { [区分か 'decor']: { hidden, from, until } },
 *   added: [{ id: 'lim_…', name, nameEn, text, textEn, scene, species: [id…], hidden, from, until }],
 * }
 * from・until は時刻（ミリ秒）。無ければ、始まり・終わりを決めない。有償ダイヤの回はサーバー（supabase/gacha.sql）も同じ設定を見る。
 */
export const DECOR = 'decor';
export const BASE_MACHINES = ['bird', 'reptile', 'amphibian', 'mammal', 'fish', DECOR];

let base = [];
let limited = [];

const period = (o) => ({ hidden: !!o?.hidden, from: +o?.from || null, until: +o?.until || null });
const inLang = (ja, en) => String((lang !== 'ja' && en) || ja || '');

/** 管理者の設定を反映する（空なら全部常設・期間限定なし） */
export function setGachaConfig(cfg) {
  base = BASE_MACHINES.map((id) => ({ id, scene: id, ...period(cfg?.machines?.[id]) }));
  const added = Array.isArray(cfg?.added) ? cfg.added : [];
  limited = added
    .filter((a) => a?.id && !BASE_MACHINES.includes(a.id))
    .map((a) => ({ id: a.id, limited: true, name: inLang(a.name, a.nameEn), text: inLang(a.text, a.textEn), scene: a.scene || 'bird', species: Array.isArray(a.species) ? [...a.species] : [], ...period(a) }));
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
/** 期間限定のガチャ（区分のガチャなら undefined） */
export const limitedOf = (id) => limited.find((m) => m.id === id);
