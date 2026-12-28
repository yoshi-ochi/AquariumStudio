import { specFields } from '../tanks/customTanks.js';
import { t } from '../i18n/i18n.js';

/** 形ごとの説明 */
export const SHAPE_NOTE = {
  tunnel: t('奥行の方向に通路が抜け、来館者がくぐれます。通路の半径と長さは、置いたあとも「改修工事」で変えられます。'),
  cross: t('2本の通路が中央で交わり、来館者が4方向へ通り抜けられます。交わる所をドーム状にくり抜けます。'),
  disc: t('正面から見ると円形に見える水槽です。底が丸いので砂は敷けません。'),
  up: t('底がガラスで、下の階の天井から見上げられます。真下に部屋のある 2F 以上に設置できます。'),
};

/**
 * 水槽の寸法のスライダー（建造・改修の画面で共通）。
 * 通路の半径のように、範囲がほかの寸法で変わるものがあるので、動かすたびに全部の範囲と値を合わせ直す。
 */
const text = (f) => (f.off !== undefined && f.value <= f.off ? t('なし') : `${f.value}cm`);

/** name(k)：input に付ける属性（例 data-rv="w"）、cls：label のクラス */
export const specSliders = (spec, cls, name) =>
  specFields(spec).map((f) => `<label class="${cls}"><span>${f.label}</span><input type="range" ${name(f.k)} min="${f.min}" max="${f.max}" step="${f.step}" value="${f.value}"><output>${text(f)}</output></label>`).join('');

/** スライダーの値を仕様に渡す値へ（「なし」は 0） */
export function fieldValue(spec, k, v) {
  const f = specFields(spec).find((x) => x.k === k);
  return f?.off !== undefined && Number(v) <= f.off ? 0 : Number(v);
}

/** 仕様に合わせて、並んでいるスライダーの範囲・値・表示を直す。並びの数が変わったら false（作り直しが要る） */
export function syncSpecSliders(root, spec, attr, key) {
  const fields = specFields(spec);
  const inputs = [...root.querySelectorAll(`input[${attr}]`)];
  if (inputs.length !== fields.length) return false;
  for (const f of fields) {
    const el = inputs.find((i) => i.getAttribute(attr) === key(f.k));
    if (!el) return false;
    el.min = f.min;
    el.max = f.max;
    if (Number(el.value) !== f.value) el.value = f.value;
    el.parentElement.querySelector('output').textContent = text(f);
  }
  return true;
}
