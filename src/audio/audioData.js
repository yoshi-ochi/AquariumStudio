/**
 * 音のデータ（#353）。曲は tools/audio/genBgm.mjs で作った自作の曲、水槽の音と鳴き声は端末で合成する（音源ファイルなし）。
 */

/** 館内 BGM。file は public/ からの道のり。loop は曲の長さ（秒）。ファイルはその後ろに余韻が付いていて、次の回と重ねて鳴らす */
export const BGM = { file: 'audio/bgm-hikari.mp3', loop: 120 };

/** 聞こえない大きさの雑音（4秒）。iPhone の消音モードでも本体から鳴らすために流し続ける（speakerKey.js） */
export const QUIET_FILE = 'audio/quiet.mp3';

/** 音量［小］［中］［大］の倍率 */
export const VOLUMES = [0.35, 0.6, 1];

/** 水槽の音が鳴っている間、BGM を下げる倍率 */
export const BGM_DUCK = 0.55;

/**
 * 鳴く生き物（種の id → 声）。kind は voices.js の声の種類、p は声の高さの倍率（小さい種ほど高い）、
 * gap は次に鳴くまでの秒（最小・最大。この間でランダム。同じ声の種が多いほど詰まる）
 */
const v = (kind, p = 1, gap = [8, 22]) => ({ kind, p, gap });
const DOLPHIN = [4, 12];
export const VOICES = {
  // ペンギンは鳴かせない（合成の声が不自然なため外した。#388）
  // 海鳥・水辺の鳥
  umiu: v('gull', 0.55),
  umineko: v('gull', 1),
  puffin: v('gull', 0.75),
  albatross: v('gull', 0.7),
  flamingo: v('honk', 1, [6, 16]),
  shoebill: v('clatter', 1, [14, 30]),
  yurikamome: v('gull', 1.15),
  ajisashi: v('gull', 1.35),
  oohakucho: v('honk', 0.9, [10, 24]),
  kokucho: v('honk', 1.1, [10, 24]),
  magan: v('honk', 1.15, [8, 20]),
  kounotori: v('clatter', 1.1, [16, 34]), // 鳴かずに、くちばしを打ち鳴らす
  // イルカ・クジラ
  bandou: v('dolphin', 1, DOLPHIN),
  kamairuka: v('dolphin', 1.15, DOLPHIN),
  hanagondou: v('dolphin', 0.85, DOLPHIN),
  amazondolphin: v('dolphin', 0.8, DOLPHIN),
  ishiiruka: v('clicks', 1, DOLPHIN),
  sunameri: v('clicks', 1.1, DOLPHIN),
  irowakeiruka: v('clicks', 1.2, DOLPHIN),
  shachi: v('orca', 1, [6, 16]),
  kobiregondou: v('dolphin', 0.7, DOLPHIN),
  shiroiruka: v('beluga', 1, [4, 11]),
  // アシカ・アザラシ
  galasealion: v('bark', 1.1),
  ottosei: v('bark', 1.2),
  todo: v('bark', 0.7),
  gomafuazarashi: v('moan', 1, [12, 28]),
  zenigata: v('moan', 1, [12, 28]),
  baikalazarashi: v('moan', 1.1, [12, 28]),
  wamonazarashi: v('moan', 1.05, [12, 28]),
  seiuchi: v('rumble', 1.1, [12, 28]),
  leopardseal: v('moan', 0.8, [12, 28]),
  elephantseal: v('rumble', 1, [12, 28]),
  // ジュゴン・マナティー・ラッコ
  manatee: v('chirp', 1, [10, 24]),
  amazonmanatee: v('chirp', 1.1, [10, 24]),
  jugon: v('chirp', 0.9, [10, 24]),
  rakko: v('squeal', 1, [10, 24]),
  // カエル
  bellhorn: v('croak', 1, [6, 16]),
  dartfrog: v('trill', 1, [6, 16]),
  xenopus: v('tick', 1, [8, 20]),
};
