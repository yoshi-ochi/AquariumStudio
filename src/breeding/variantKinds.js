import { MORPHS, MORPH_REV, morphOf } from '../morphs/morphData.js';
import { t } from '../i18n/i18n.js';

/**
 * 色違いの種類。実在の記録がある種（src/morphs/）は、その変色個体・品種（'real:<key>'）だけが繁殖で生まれる。
 * 記録の無い種は、全種共通のアルビノ（albino）と黄変（morph）が生まれる。
 * 数の持ち方は { 種類: 匹数 }（0の種類は書かない）。在庫は expeditions.variants、水槽は tank.userData.variants、繁殖の記録は breed.records。
 */
const COMMON = { albino: t('アルビノ'), morph: t('変色個体（黄変）') };
const REAL = 'real:';
const real = Object.fromEntries(Object.entries(MORPHS).map(([id, list]) => [id, list.map((m) => REAL + m.key)]));

/** その種で繁殖から生まれる種類 */
export const kindsOf = (id) => real[id] ?? Object.keys(COMMON);

/** 描ける種類か（廃止した品種や、書き間違いを弾く） */
export const isKind = (id, kind) => kind in COMMON || Boolean(morphOf(id, kind));

export const kindName = (id, kind) => COMMON[kind] ?? morphOf(id, kind)?.name ?? kind;

/** 生まれる種類を決める（r は 0〜1）。実在の種類は同じ確率、共通はアルビノ7割・黄変3割 */
export const pickKind = (id, r) => (real[id] ? real[id][Math.min(real[id].length - 1, Math.floor(r * real[id].length))] : r < 0.7 ? 'albino' : 'morph');

export const totalOf = (v) => Object.values(v ?? {}).reduce((s, n) => s + n, 0);

/** 数の記録から色違いだけを取り出してそろえる。実在のアルビノができた種の、前の版のアルビノは実在のものに置き換える */
export function tidyKinds(id, v) {
  const out = {};
  for (const [k, n] of Object.entries(v ?? {})) {
    if (!(n > 0) || !isKind(id, k)) continue;
    const kind = k === 'albino' && real[id]?.includes(`${REAL}albino`) ? `${REAL}albino` : k;
    out[kind] = (out[kind] ?? 0) + n;
  }
  return out;
}

/** 数の記録 v から n 匹ぶん減らす（アルビノは最後まで残す）。減った分 { 種類: 匹数 } を返す */
export function dropKinds(v, n) {
  const gone = {};
  const last = (k) => k.endsWith('albino');
  for (const k of Object.keys(v).sort((a, b) => last(a) - last(b))) {
    const d = Math.min(Math.max(0, n), v[k]);
    if (!d) continue;
    v[k] -= d;
    if (!v[k]) delete v[k];
    gone[k] = d;
    n -= d;
  }
  return gone;
}

/** 「アルビノ 2」のような表示の一覧 */
export const kindTexts = (id, v) => Object.entries(v).map(([k, n]) => `${kindName(id, k)} ${n}`);

/** 画像の保存に使う版（塗り方を変えたら MORPH_REV を上げる） */
export const kindRev = (kind) => (kind.startsWith(REAL) ? `:${MORPH_REV}` : '');
