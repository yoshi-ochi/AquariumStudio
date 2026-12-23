import { t } from '../i18n/i18n.js';
import { REEF_STYLE } from './behaviorReef.js';
import { BATCH_STYLE } from './batches/life.js';
/**
 * 魚種ごとの泳ぎ方（ひれの動かし方・周期・向き）。泳ぎのシェーダー（creatureBuilder.js）に渡す。
 *
 * 分類は Breder・Lindsey の泳法（体と尾びれで進む BCF／ひれだけで進む MPF）に合わせる。
 *   sub  亜鯵型（タイ・ハタなど）… 体の後ろ半分をくねらせ、尾びれで進む。胸びれで微調整
 *   car  鯵型（アジ・イワシなど）… 体の後ろ1/3だけをすばやく振る
 *   thu  マグロ型（カツオ・マグロ・カジキ）… 体はほぼ動かさず、細い尾柄と三日月形の尾びれだけを振る
 *   ang  ウナギ型 … 体全体に1波長以上の波を流す
 *   shark サメ … 亜鯵型に近く、胸びれは翼のように固定。大型ほどゆっくり
 *   lab  ベラ型（チョウチョウウオ・クマノミ・ブダイなど）… 胸びれを羽ばたかせて進み、尾はあまり使わない
 *   bal  モンガラカワハギ型 … 背びれと尻びれに波を流して進み、体は動かさない
 *   ost  ハコフグ型 … 体は固く、胸びれ・背びれ・尻びれを小刻みに動かす（実物は毎秒19〜41回、見た目は抑える）
 *   amii アミア型（リュウグウノツカイ・タチウオ）… 長い背びれに細かい波を流し、体はまっすぐ
 *   mola マンボウ … 背びれと尻びれを同じ側へそろえて羽ばたく（約0.4〜0.5回/秒）
 *   coel シーラカンス … 胸びれ・腹びれを左右交互に、第2背びれと尻びれを同時に振る
 *   clown クマノミ型 … 丸く縦横比の小さい胸びれを前後に漕いで（抗力型）ゆっくり進む。尾は飛び出すときだけ使う
 *     （胸びれの縦横比が小さい魚ほど漕ぎ型で遅い：Fulton ら 2005・Wainwright ら 2002）
 *   clio クリオネ … 左右の翼足を同時に背側・腹側へ羽ばたかせる（ゆっくり泳ぐとき約1〜2回/秒）
 *   lion アシカ科 … 体はほぼ曲げず、翼のような前あしを左右そろえて羽ばたかせて進む。後ろあしはかじ
 *   poly ポリプテルス … 細長いがウナギのようには波打たない。ゆっくり進むときは胸びれを漕ぎ、速いときだけ体の後ろをくねらせる
 *     （ポリプテルスとアミアは低速では主に胸びれで進む：SICB 抄録「Bichirs, Bowfins, and Gars」）
 *   chim ギンザメ … 体軸はほとんど動かさず、大きな胸びれを上下に羽ばたかせる。波が前の縁から後ろの縁へ流れる
 *     （ギンザメ類の羽ばたき飛行：Kennedy ら 2026）
 *   ceph ダイオウイカ … 小さなひれをゆるく波打たせ、腕と触腕を後ろへなびかせる
 *   kril オキアミ … 体は曲げず、5対の腹肢を後ろの対から前へ順に漕ぐ。水より重いので止まっても漕ぎ続ける（回数は推定）
 *   magn ミズヒキイカ … とても大きなひれを羽ばたかせて浮き、長い糸をなびかせる
 *
 * gait：胸びれ泳ぎから体と尾びれの泳ぎに切り替わる速さ（体長/秒）。ブルーギルは約1.1（Gibb ら 1994）
 * pelv：腹びれの動き（胸びれの振れに対する割合）。腹びれは姿勢の安定・制動に使い、巡航ではほとんど動かさない（0.15）。
 *   シーラカンスは胸びれ・腹びれを四肢のように左右交互に大きく動かす（1）
 * idle：止まっているときもひれを動かし続ける割合（胸びれで定位する魚は0.4〜0.6）
 * 周期：体と尾で進む魚の尾びれの振動は、ストローハル数 0.25〜0.35 から「巡航で毎秒 体長×1〜2 進む」とき
 * 小さな魚ほど速い（およそ体長の-0.4乗）。マンタの胸びれは約0.3〜1回/秒、イルカの尾びれは0.5〜2.9回/秒。
 */
const STYLES = {
  //      freq(Hz) 基準体長  体の波の始まり 体の振れ 波の数  尾  正中びれ 振り方 波  胸   胸の動き 胸の周期倍
  sub: { f: 2.0, ref: 0.25, start: 0.25, body: 0.06, waves: 0.9, caudal: 0.05, median: 0.02, mMode: 0, mWaves: 1.5, pect: 0.05, pMode: 0, pMul: 1 },
  car: { f: 3.0, ref: 0.25, start: -0.1, body: 0.06, waves: 0.8, caudal: 0.06, median: 0.01, mMode: 0, mWaves: 1.2, pect: 0.02, pMode: 0, pMul: 1 },
  thu: { f: 2.2, ref: 0.5, start: -0.3, body: 0.05, waves: 0.7, caudal: 0.08, median: 0, mMode: 0, mWaves: 1, pect: 0, pMode: 0, pMul: 1 },
  ang: { f: 1.2, ref: 0.5, start: 0.6, body: 0.06, waves: 1.6, caudal: 0.02, median: 0.02, mMode: 0, mWaves: 2, pect: 0.03, pMode: 0, pMul: 1 },
  shark: { f: 1.0, ref: 1, start: 0.1, body: 0.07, waves: 0.8, caudal: 0.06, median: 0, mMode: 0, mWaves: 1, pect: 0, pMode: 0, pMul: 1 },
  lab: { f: 2.5, ref: 0.15, start: -0.2, body: 0.015, waves: 0.8, caudal: 0.02, median: 0.02, mMode: 0, mWaves: 1.5, pect: 0.12, pMode: 1, pMul: 1, gait: 1.1, idle: 0.4 },
  clown: { f: 2.8, ref: 0.1, start: -0.2, body: 0.012, waves: 0.8, caudal: 0.025, median: 0.02, mMode: 0, mWaves: 1.5, pect: 0.14, pMode: 0, pMul: 1, gait: 1.2, idle: 0.6 },
  bal: { f: 2.0, ref: 0.3, start: -0.4, body: 0.005, waves: 0.5, caudal: 0.01, median: 0.09, mMode: 0, mWaves: 1.5, pect: 0.03, pMode: 0, pMul: 1, idle: 0.4 },
  ost: { f: 4.0, ref: 0.15, start: -0.45, body: 0, waves: 0.5, caudal: 0.02, median: 0.05, mMode: 1, mWaves: 1, pect: 0.08, pMode: 0, pMul: 1.5, idle: 0.5 },
  amii: { f: 1.5, ref: 1, start: -0.5, body: 0.005, waves: 0.5, caudal: 0.01, median: 0.08, mMode: 0, mWaves: 4, pect: 0.03, pMode: 0, pMul: 1 },
  mola: { f: 0.45, ref: 1.8, start: -0.5, body: 0, waves: 0.5, caudal: 0.02, median: 0.18, mMode: 1, mWaves: 1, pect: 0.04, pMode: 0, pMul: 1 },
  coel: { f: 0.5, ref: 1.8, start: -0.2, body: 0.01, waves: 0.6, caudal: 0.02, median: 0.07, mMode: 1, mWaves: 1, pect: 0.08, pMode: 2, pMul: 1, pelv: 1 },
  clio: { f: 1.6, ref: 0.03, start: -0.5, body: 0, waves: 0.5, caudal: 0, median: 0.16, mMode: 1, mWaves: 1, pect: 0, pMode: 0, pMul: 1 },
  lion: { f: 0.5, ref: 2.5, start: -0.15, body: 0.02, waves: 0.6, caudal: 0, median: 0, mMode: 0, mWaves: 1, pect: 0.11, pMode: 1, pMul: 1, idle: 0.5 },
  poly: { f: 1.6, ref: 0.3, start: 0.1, body: 0.015, waves: 0.9, caudal: 0.025, median: 0.015, mMode: 0, mWaves: 2, pect: 0.12, pMode: 0, pMul: 1.5, gait: 1.0, idle: 0.5 },
  chim: { f: 0.8, ref: 1, start: -0.1, body: 0.02, waves: 0.8, caudal: 0.015, median: 0.01, mMode: 0, mWaves: 2.5, pect: 0.1, pMode: 3, pMul: 1, pelv: 0.1, idle: 0.6 },
  ceph: { f: 0.45, ref: 5, start: 0.3, body: 0.025, waves: 0.7, caudal: 0, median: 0, mMode: 0, mWaves: 8, pect: 0.014, pMode: 3, pMul: 1.6, idle: 0.6 },
  kril: { f: 3, ref: 0.06, start: -0.4, body: 0, waves: 0.5, caudal: 0, median: 0, mMode: 0, mWaves: 2.4, pect: 0.045, pMode: 4, pMul: 1, idle: 0.6 },
  magn: { f: 0.3, ref: 2, start: 0.35, body: 0.035, waves: 0.8, caudal: 0, median: 0, mMode: 0, mWaves: 3, pect: 0.032, pMode: 3, pMul: 1.5, idle: 0.7 },
};

/** 管理者ツールの表示名 */
export const STYLE_NAMES = {
  sub: t('亜鯵型（タイ・ハタ）'), car: t('鯵型（アジ・イワシ）'), thu: t('マグロ型（カツオ・カジキ）'), ang: t('ウナギ型'), shark: t('サメ'),
  lab: t('ベラ型（胸びれで漕ぐ）'), bal: t('モンガラ型（背・尻びれの波）'), ost: t('ハコフグ型'), amii: t('アミア型（長い背びれの波）'),
  lion: t('アシカ科（前あしで羽ばたく）'), mola: t('マンボウ'), coel: t('シーラカンス'), clown: t('クマノミ型（丸い胸びれで漕ぐ）'), clio: t('クリオネ（翼足で羽ばたく）'), poly: t('ポリプテルス（胸びれで漕ぎ、速いときだけくねる）'),
  chim: t('ギンザメ（胸びれで羽ばたく）'), ceph: t('ダイオウイカ（ひれを波打たせる）'), magn: t('ミズヒキイカ（大きなひれで浮く）'), kril: t('オキアミ（腹肢を順に漕ぐ）'),
};
/** 管理者が魚種ごとに上書きできる値（c.swim）。hz は実際の振動数（回/秒）で、空なら体長から求める */
export const SWIM_KEYS = ['hz', 'start', 'body', 'waves', 'caudal', 'median', 'mMode', 'mWaves', 'pect', 'pMode', 'pMul', 'pelv', 'gait', 'idle'];

const FORM_STYLE = {
  perch: 'sub', grouper: 'sub', cod: 'sub', lump: 'sub', clown: 'lab', tang: 'lab', disc: 'lab', moorish: 'lab', bat: 'lab',
  hump: 'lab', barreleye: 'lab', box: 'ost', tuna: 'car', needle: 'car', dolphin: 'car', lancet: 'ang', eel: 'ang',
  ribbon: 'amii', mola: 'mola', shark: 'shark', hammer: 'shark', coelacanth: 'coel',
};

/** 体形だけでは決まらない種 */
const ID_STYLE = {
  ...REEF_STYLE,
  ...BATCH_STYLE, // 第70〜80弾（batches/lifeNN.js）
  // マグロ型（高速の外洋魚）
  katsuo: 'thu', kuromaguro: 'thu', bashou: 'thu', shiira: 'thu',
  atlbluefin: 'thu', rouninaji: 'thu',
  // 背びれ・尻びれで進む（ヘラヤガラ）、胸びれで漕ぐ（ニシキテグリ・スズメダイの仲間）
  herayagara: 'bal', nishikiteguri: 'lab', garibaldi: 'lab', hanagoi: 'lab',
  // デンキウナギは体をまっすぐ保ち、長い尻びれの波で前後に進む
  denkiunagi: 'amii',
  // モンガラカワハギ型（背びれと尻びれで進む）
  kawahagi: 'bal', umazura: 'bal', mongara: 'bal', murasame: 'bal', gomamongara: 'bal',
  // ハコフグ・フグ型
  hakofugu: 'ost', harisenbon: 'ost', torafugu: 'ost',
  // ウナギ型
  ookamiuo: 'ang', utsubo: 'ang', hanahige: 'ang',
  clione: 'clio',
  polypterus: 'poly',
  todo: 'lion',
  minamiottosei: 'lion',
  otaria: 'lion',
  // ライギョの仲間は胸びれで漕いで浮かび、速いときだけ体をくねらせる
  kamuruchi: 'poly', snakehead: 'poly',
  // 大きな胸びれで羽ばたく軟骨魚と、体の作り方が違う深海のイカ
  ginzame: 'chim', daiou: 'ceph', mizuhikiika: 'magn', krill: 'kril',
  // クマノミ類（スズメダイ科でも、デバスズメダイなど縦横比の大きい胸びれで羽ばたく種は lab のまま）
  kakure: 'clown', kumanomi: 'clown',
};

const fin = (v) => typeof v === 'number' && Number.isFinite(v);

/** 組み込みの泳法（id → 体形 → 亜鯵型） */
export const baseStyleOf = (c) => ID_STYLE[c.id] ?? ID_STYLE[c.base] ?? FORM_STYLE[c.form] ?? 'sub';
export const styleOf = (c) => (STYLES[c.swim?.style] ? c.swim.style : baseStyleOf(c));

/** 体長から求める振動数。小さな魚ほど速く振る（体長の-0.4乗）。見た目のちらつきを避けて 0.25〜6 回/秒に収める */
const autoHz = (s, len) => Math.min(6, Math.max(0.25, s.f * (s.ref / Math.max(0.02, len)) ** 0.4));

/** 泳ぎの値（組み込みの泳法に管理者の上書き c.swim を重ねる）。{ hz, start, body, ... } */
export function swimParams(c, { base = false } = {}) {
  const s = STYLES[base ? baseStyleOf(c) : styleOf(c)];
  const out = { pelv: 0.15, ...s, hz: autoHz(s, c.len) };
  if (!base) for (const k of SWIM_KEYS) if (fin(c.swim?.[k])) out[k] = c.swim[k];
  out.hz = Math.min(12, Math.max(0.05, out.hz));
  out.pelv = Math.min(2, Math.max(0, out.pelv));
  if (out.idle != null) out.idle = Math.min(1, Math.max(0, out.idle));
  if (out.gait != null) out.gait = Math.min(20, Math.max(0, out.gait));
  return out;
}

/** 魚種の泳ぎ方。シェーダーの uniform（4成分×3）にそのまま渡す値 */
export function swimOf(c) {
  const s = swimParams(c);
  return {
    a: [s.hz, s.start, s.body, s.waves],
    b: [s.caudal, s.median, s.mMode, s.mWaves],
    c: [s.pect, s.pMode, s.pMul, s.pelv],
  };
}
