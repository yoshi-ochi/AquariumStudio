/**
 * クジラ・イルカの、保護区での小群と水面での行動の値（lifePod.js・lifeSurface.js・blowFx.js）。水槽では使わない。
 * 1行：id: [小群の頭数, 横の間隔（体長の倍数）, 噴気の形, 噴気の高さ m, 1回の浮上での噴気の数, 潜るとき尾びれを上げる割合, ブリーチング]
 *   噴気の形 column 細い柱・bush 丸く広がる茂み・vee V字（噴気孔が2つ離れている）・slant 左前へ斜め（マッコウクジラ）・puff 低く薄い霧
 *   ブリーチング 1 なら、跳躍で体を長い軸のまわりにひねり、背中から落ちる
 * もとにした知見（調べたのは Gemini。高さ・形・尾びれは FAO Species Identification Guide: Marine Mammals of the World（1993）と NOAA Fisheries の種の解説の値）：
 *   ・噴気の高さ：シロナガス 6〜12m、ナガス 4〜6m、ザトウ・セミ 3〜5m、ミンク 2〜3m、ニタリ類 3〜4m、マッコウ 2〜4.5m（左前へ約45°）、シャチ 1〜2m、アカボウ 約1m、小型のイルカ 1m以下
 *   ・尾びれ：ザトウ・セミ・コク・マッコウはよく上げる。ナガス・ミンク・ニタリ類・アカボウクジラ類・シャチ・イルカは、ふつう上げない。シロナガスは海域で差が大きい
 *   ・続けてする噴気は 10〜30秒おきに 3〜9回。見ていて間延びしないよう、回数も間隔も縮めてある【未】
 *   ・ザトウのブリーチングは、体をひねって背中から落ちるものが約8割、腹から落ちるものが約2割
 *   ・密に並ぶイルカは隣と1体長以内で、ほぼ同時（数秒以内）に浮く。ヒゲクジラは1〜2頭が多く、並んで泳ぐときは1体長以内
 *   頭数はその範囲から、フィールドの広さ（50m四方）に合わせて決めた【未】
 */
const ROWS = {
  shironagasu: [2, 0.42, 'column', 9, 3, 0.35],
  nagasukujira: [2, 0.42, 'column', 5.5, 3, 0],
  katsuokujira: [2, 0.55, 'column', 3.5, 3, 0],
  minkukujira: [2, 0.6, 'bush', 2.4, 3, 0, 1],
  zatoukujira: [3, 0.62, 'bush', 4.2, 3, 0.9, 1],
  kokukujira: [3, 0.5, 'vee', 3.6, 3, 0.85, 1],
  semikujira: [2, 0.5, 'vee', 4.5, 3, 0.85, 1],
  hokkyokukujira: [2, 0.5, 'vee', 4.5, 3, 0.4, 1],
  makkoukujira: [4, 0.5, 'slant', 3.4, 4, 1, 1],
  komakkou: [2, 0.8, 'puff', 0.5, 2, 0],
  tsuchikujira: [5, 0.42, 'bush', 1.7, 3, 0.1],
  akabokujira: [3, 0.6, 'bush', 1.1, 3, 0.1],
  shachi: [4, 0.62, 'bush', 2, 3, 0],
  kobiregondou: [5, 0.6, 'bush', 1.3, 3, 0],
  okigondou: [5, 0.65, 'bush', 1.1, 2, 0],
  hanagondou: [5, 0.7, 'puff', 1, 2, 0],
  shiroiruka: [5, 0.7, 'puff', 0.9, 2, 0],
  ikkaku: [5, 0.65, 'puff', 0.9, 2, 0],
  bandou: [4, 0.65, 'puff', 0.9, 2, 0],
  hashinagairuka: [6, 0.75, 'puff', 0.7, 2, 0],
  kamairuka: [6, 0.75, 'puff', 0.7, 2, 0],
  semiiruka: [6, 0.75, 'puff', 0.7, 2, 0],
  maiiruka: [6, 0.75, 'puff', 0.7, 2, 0],
  sujiiruka: [6, 0.75, 'puff', 0.7, 2, 0],
  irowakeiruka: [4, 0.8, 'puff', 0.5, 2, 0],
  sunameri: [2, 0.9, 'puff', 0.4, 2, 0],
  amazondolphin: [2, 0.9, 'puff', 0.5, 2, 0],
};

export const WHALES = Object.fromEntries(Object.entries(ROWS).map(([id, [pod, gap, kind, high, blows, fluke, breach = 0]]) => [id, { pod, gap, kind, high, blows, fluke, breach }]));
/** 噴気を上げる種の値。海牛・ウミガメ・アシカの仲間には無い */
export const whaleOf = (c) => WHALES[c.id] ?? WHALES[c.base] ?? null;
