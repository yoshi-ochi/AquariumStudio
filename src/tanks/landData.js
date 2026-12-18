import { t } from '../i18n/i18n.js';

/**
 * 水槽に陸を作る置き物（カタログの「陸・流氷」）。半陸生の生き物（expedition/lifeShore.js）が上がって歩き、休む。
 *   block 箱形の陸。並べると広い陸に、積むと段になる   ramp 片側へ下る坂。生き物が水から上がりやすい
 *   floe  流氷。水面に浮かび、水位を変えると一緒に動く   chunk 氷のかたまり（氷の上や底に置く飾り。上には乗れない）
 * block・ramp の高さは、ふつう「水面から少し出る高さ」に自動で合わせる（landItem.js）。パネルで決め直せる。
 * finish（仕上げ）：rock 岩場、stage 塗装したステージ（色は STAGE_COLORS から選ぶ）、ice 氷
 */

/** ステージの塗装の色（保存は番号。並べ替えない・足すのは後ろへ） */
export const STAGE_COLORS = [
  { hex: 0x3fa9e0, label: t('水色') },
  { hex: 0x1c74c8, label: t('青') },
  { hex: 0x123f86, label: t('紺') },
  { hex: 0x2fb9bd, label: t('青緑') },
  { hex: 0xeef3f5, label: t('白') },
  { hex: 0xb4bbbe, label: t('コンクリート') },
];

const SIZES = [
  { cm: 30, w: 0.3, price: 1500, appeal: 0.4 },
  { cm: 60, w: 0.6, price: 4000, appeal: 1 },
  { cm: 100, w: 1, price: 10000, appeal: 2.2 },
  { cm: 200, w: 2, price: 30000, appeal: 5 },
];
const label = (cm) => (cm >= 100 ? `${cm / 100}m` : `${cm}cm`);

const FINISHES = [
  { id: 'rock', block: t('岩場の陸'), ramp: t('岩場のスロープ'), text: t('平らな岩場。ペンギンやアザラシが上がって休む') },
  { id: 'stage', block: t('青いステージ'), ramp: t('青いステージのスロープ'), text: t('水族館のプールサイドのような塗装の陸。色は置いてから選べる') },
  { id: 'ice', block: t('氷の陸'), ramp: t('氷のスロープ'), text: t('雪をかぶった厚い氷。南極や流氷の海の展示に') },
];

const name = (base, cm) => t('{0}{1}', [base, ` ${label(cm)}`]);

export const LAND_DEFS = [
  ...FINISHES.flatMap((f) => [
    ...SIZES.map((s) => ({ id: `land_${f.id}${s.cm}`, name: name(f.block, s.cm), text: f.text, land: 'block', finish: f.id, size: { w: s.w, h: Math.max(0.1, s.w * 0.3), d: s.w }, price: s.price, appeal: s.appeal })),
    ...SIZES.slice(1, 3).map((s) => ({ id: `ramp_${f.id}${s.cm}`, name: name(f.ramp, s.cm), text: f.text, land: 'ramp', finish: f.id, size: { w: s.w, h: s.w * 0.4, d: s.w }, price: s.price, appeal: s.appeal })),
  ]),
  ...SIZES.map((s) => ({ id: `floe${s.cm}`, name: name(t('流氷'), s.cm), text: t('水面に浮かぶ氷の板。水位を変えても水面に浮かぶ'), land: 'floe', finish: 'ice', size: { w: s.w, h: 0.03 + s.w * 0.15, d: s.w * 0.86 }, price: s.price, appeal: s.appeal * 1.2 })),
  ...[SIZES[0], SIZES[2]].map((s) => ({ id: `icechunk${s.cm}`, name: name(t('氷のかたまり'), s.cm), text: t('割れて積み重なった青白い氷。流氷の上や氷の陸の飾りに'), land: 'chunk', finish: 'ice', size: { w: s.w, h: s.w * 0.55, d: s.w * 0.8 }, price: s.price, appeal: s.appeal })),
].map((d) => ({ ...d, shape: 'land', group: 'land', landRev: 1 })); // landRev：形の作り方の版（landShape.js）。変えるとカタログのサムネイルを撮り直す

/** 流氷が水面から出る割合（高さに対して。実物は1〜2割だが、上の生き物が見えるよう少し多め） */
export const FLOE_FREE = 0.32;

/** 海獣水槽にもとからある陸の仕上げ（水槽の見た目 look.land = { finish, c }） */
export const POOL_FINISHES = [
  { id: 'rock', label: t('岩場') },
  { id: 'stage', label: t('ステージ') },
  { id: 'ice', label: t('氷') },
];
export const normalizeLand = (v) => ({ finish: POOL_FINISHES.some((f) => f.id === v?.finish) ? v.finish : 'rock', c: STAGE_COLORS[v?.c] ? v.c : 0 });
