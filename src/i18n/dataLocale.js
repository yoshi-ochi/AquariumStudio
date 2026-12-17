import { DATA } from './i18n.js';
import { CREATURES, DESTINATIONS, HIDDEN_PLACES, RETIRED_PLACES, JOINT_PROJECTS } from '../expedition/creatureData.js';
import { NOTES } from '../expedition/creatureNotes.js';

/**
 * 生き物・採取地・合同調査の名前と説明を、画面の言語に置き換える（日本語では何もしない）。
 * 訳は日本語の文ではなく id で引く（管理者が日本語の名前を直しても訳が外れない）。訳が無い種は日本語のまま。
 * 日本語の名前は nameJa に残す（和名で引く処理：speciesCategories.js の categoryOf）。別名（aka）は和名なので外す。
 * applyConfig（creatureConfig.js）の最後と、共有の閲覧ページ（share/viewer.js）で呼ぶ。何度呼んでも同じ結果になる。
 */
export function localizeData() {
  if (!DATA) return;
  for (const c of CREATURES) {
    c.nameJa ??= c.name;
    delete c.aka;
    const e = DATA.species[c.id];
    if (!e) continue;
    c.name = e[0];
    if (e[1]) NOTES[c.id] = e[1];
  }
  for (const d of [...DESTINATIONS, ...HIDDEN_PLACES, ...RETIRED_PLACES]) put(d, DATA.places[d.id]);
  for (const p of JOINT_PROJECTS) put(p, DATA.joint[p.id]);
}

const put = (o, e) => {
  if (!e) return;
  o.nameJa ??= o.name;
  [o.name, o.text] = e;
};

/** まだ図鑑に無い種（予定種）の名前。訳があれば訳、無ければ日本語 */
export const speciesName = (id, ja) => DATA?.species[id]?.[0] ?? ja;
