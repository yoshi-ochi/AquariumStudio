// 繁殖の定義（データと計算だけ）：雌雄比・繁殖のしかた・段階の時間・世話・生まれる数・アルビノの確率
import { getCreature, DESTINATIONS, JOINT_PROJECTS } from '../expedition/creatureData.js';
import { JOINT_ZONE } from '../expedition/husbandry.js';
import { researchBonus } from '../building/backyardData.js';
import { t } from '../i18n/i18n.js';

const H = 3600;

/**
 * メスの割合（0〜1）。書いていない種は 0.5（1:1）。
 * ハーレムを作る種は、オス1匹に多くのメスがいるため群れのメスの割合が高い。
 */
const FEMALE_RATIO = {
  kingyohana: 0.85, hanagoi: 0.85, napoleon: 0.8, kobudai: 0.75, budai: 0.7, kyusen: 0.6,
  akahata: 0.7, kijihata: 0.7, tamakai: 0.65, deba: 0.6, misuji: 0.6,
  kakure: 0.5, kumanomi: 0.5, tatsu: 0.5,
};

/**
 * 性転換する種。protogyny＝メスからオスへ（ハタ・ベラ・ハナダイなど）、protandry＝オスからメスへ（クマノミ）。
 * 2匹いれば大きい方が性を変えてペアになれる。
 */
const SEX_CHANGE = {
  kakure: 'protandry', kumanomi: 'protandry',
  kingyohana: 'protogyny', hanagoi: 'protogyny', napoleon: 'protogyny', kobudai: 'protogyny', budai: 'protogyny', kyusen: 'protogyny',
  akahata: 'protogyny', kijihata: 'protogyny', tamakai: 'protogyny', deba: 'protogyny', misuji: 'protogyny',
};

/**
 * 繁殖のしかた。egg＝卵を産む、live＝お腹で育てて産む（胎生・卵胎生）、
 * brood＝卵を抱えて守る（エビ・カニ）、polyp＝ポリプから増える（クラゲ）
 */
const MODE_BY_FORM = { shark: 'live', hammer: 'live', ray: 'live', whale: 'live', seahorse: 'live', beast: 'live', lobster: 'brood', crab: 'brood', horseshoe: 'egg', jelly: 'polyp' };
const MODE = { nekozame: 'egg', kasago: 'live', kurosoi: 'live', hanamino: 'egg', ogusoku: 'brood', torafuzame: 'egg', inuzame: 'egg', kamonohashi: 'egg' };
export function modeOf(id) {
  const c = getCreature(id);
  return MODE[id] ?? (c?.kind === 'penguin' ? 'egg' : MODE_BY_FORM[c?.form]) ?? 'egg'; // ペンギンは form が whale の種もある
}
/** 妊娠・出産の段階か（カプセルではなく、お腹の大きい親を見せる） */
export const expecting = (job) => job.stage < 2 && modeOf(job.id) === 'live';

/** 段階の名前（しかたごと） */
const STAGE_NAMES = {
  egg: [t('産卵'), t('ふ化'), t('保育')],
  live: [t('妊娠'), t('出産'), t('保育')],
  brood: [t('抱卵'), t('ふ化'), t('幼生の保育')],
  polyp: [t('ポリプ'), t('ストロビラ'), t('エフィラの保育')],
};
export const stageNames = (id) => STAGE_NAMES[modeOf(id)];
/** 親が卵を体に付けて守る、タツノオトシゴとその仲間 */
const POUCH = t('オスのお腹の袋で卵を育てます');
const TAIL = t('オスが尾の下に卵を付けて守ります');
const FINS = t('メスが腹びれの袋で卵を守ります');
const NOTE = { tatsu: POUCH, bigbelly: POUCH, weedysea: TAIL, leafysea: TAIL, kamisoriuo: FINS, nishikifuuraiuo: FINS };
export const stageNote = (id) => NOTE[id] ?? '';

/**
 * 段階の時間（時間）。合計は ★1 1日／★2 2日／★3 3日／★4 5日（最長）。0＝産卵（妊娠）だけ研究で短くなる。
 * 世話をしなくても時間どおりに終わる（世話の回数で、育つ数と報酬が変わる）
 */
const STAGE_HOURS = [{ 1: 6, 2: 12, 3: 24, 4: 48 }, { 1: 6, 2: 12, 3: 12, 4: 24 }, { 1: 12, 2: 24, 3: 36, 4: 48 }];
export function stageSeconds(stage, rarity, level = 0) {
  const h = STAGE_HOURS[stage][rarity] ?? STAGE_HOURS[stage][1];
  return Math.round(h * H * (stage === 0 ? 1 - researchBonus(level) : 1));
}

/** 世話の内容（段階ごと。回ごとに変わる） */
export const CARE = [
  [t('ペアの様子と水温を確かめる')],
  [t('卵に酸素を送り、カビを取る'), t('水流と水温を整える')],
  [t('稚魚にエサ（ワムシ・アルテミア）をあげる'), t('水換えをする'), t('水温と水質を確かめる')],
];
/** 次の世話ができるまでの時間（秒）。朝と晩の1日2回で全部できる。期限はない */
export const CARE_GAP = 6 * H;
/** 満点に必要な世話の回数：かかる時間12時間ごとに1回（1日2回） */
export const careNeed = (sec) => Math.max(1, Math.round(sec / (12 * H)));
/** 世話を全然しなくても育つ割合。世話をした分だけ1に近づく */
const MIN_YIELD = 0.4;
/** 世話の割合（0〜1）から、育つ数。必ず1匹は育つ */
export const babiesOf = (brood, ratio) => Math.max(1, Math.round(brood * (MIN_YIELD + (1 - MIN_YIELD) * ratio)));
/** 保育成功（スタンプ）に必要な世話の割合。1日1回でも届く */
export const SUCCESS_RATIO = 0.5;

/** 生まれる数（全部うまく育ったとき） */
const BROOD = { egg: { 1: 6, 2: 4, 3: 3, 4: 2 }, brood: { 1: 6, 2: 4, 3: 3, 4: 2 }, polyp: { 1: 6, 2: 4, 3: 3, 4: 2 }, live: { 1: 4, 2: 3, 3: 2, 4: 1 } };
export const broodOf = (id) => BROOD[modeOf(id)][getCreature(id)?.rarity ?? 1] ?? 1;

/** 色違いの確率：0.5% から、繁殖技術の研究で最大 1.5% まで（どの種類になるかは variantKinds.js） */
export const morphChance = (level) => 0.005 + 0.01 * (Math.min(100, Math.max(0, level)) / 100);

/** 深海の種：繁殖水槽を深海繁殖装置に改造しないと繁殖できない */
export const DEEP_DEVICE_PRICE = 2000;
export function isDeepSea(id) {
  const c = getCreature(id);
  if (!c) return false;
  if (c.deep || ['barreleye', 'dumbo'].includes(c.form)) return true;
  if (c.home === 'deep' || JOINT_ZONE[id]) return true; // スタンプ限定になって採取地・合同調査から外れた種
  return (getCreature(id)?.range?.includes('deep') ?? !!DESTINATIONS.find((d) => d.id === 'deep')?.pool.includes(id)) || JOINT_PROJECTS.some((p) => p.pool.includes(id));
}

// ---- 雌雄 ------------------------------------------------------------------------

export const sexChangeOf = (id) => SEX_CHANGE[id] ?? null;
export const femaleRatio = (id) => FEMALE_RATIO[id] ?? 0.5;

/** 種 id と個体の番号から決まる 0〜1 の値（同じ在庫数なら毎回同じ雌雄になる） */
function hash01(id, k) {
  let h = 2166136261;
  for (const ch of `${id}#${k}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 2 ** 32;
}

/**
 * n 匹のときのオス・メスの数。個体ごとに雌雄比で決まり、在庫が増えても減っても同じ順で並ぶ。
 * 性転換する種は ♂♀の区別をせず、2匹いればペアになれる。
 */
export function sexCount(id, n) {
  const r = femaleRatio(id);
  let f = 0;
  for (let k = 0; k < n; k++) if (hash01(id, k) < r) f++;
  if (n >= 2) f = Math.min(n - 1, Math.max(1, f)); // 2匹いれば必ずオスとメスがそろう
  return { m: n - f, f };
}

/** ペアを作れるか（2匹いればよい） */
export const hasPair = (id, n) => n >= 2;

/** HTML 用。♂♀は文字の形（︎）で出し、記号と数を1かたまりにする（iPhone で絵文字になって切れないように） */
export function sexLabel(id, n) {
  const sc = sexChangeOf(id);
  if (sc) return t('性転換する種（{0}）・{1}匹', [sc === 'protandry' ? t('オス→メス') : t('メス→オス'), n]);
  const { m, f } = sexCount(id, n);
  return `<span class="sex"><i class="sex-m">♂︎</i>${m}</span> <span class="sex"><i class="sex-f">♀︎</i>${f}</span>`;
}
