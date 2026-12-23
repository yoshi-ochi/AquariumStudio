import { FIN } from '../expedition/finTag.js';
import { ALBINO, ALBINO_YELLOW, PLATINUM, MELANISTIC, ramp, when, patches, jag, mix, isWarm, isBlack } from './morphPaint.js';
import { t } from '../i18n/i18n.js';

/** 淡水魚の変色個体・改良品種 */
const RED = 0xc8283a;
const PINK_IRIS = 0xf2c0b4;
const VEIL = { dorsal: 1.6, anal: 1.6, caudal: 2.1, pelvic: 1.7, paired: 0.9 };
/** エンゼルフィッシュは背・尻びれがもとから長いので、尾びれと腹びれを中心に伸ばす */
const ANGEL_VEIL = { dorsal: 0.45, anal: 0.45, caudal: 1.9, pelvic: 0.35 };
const TIGER_ALBINO = when(isWarm, (s) => mix(0xf06a28, 0xffa05c, s.q), ramp(0xfbe3cf, 0xfdf0e4, 0xffffff));

export const FRESH_MORPHS = {
  angelfish: [
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: 'animalwised ほか（観賞魚の品種解説）', eye: RED, iris: PINK_IRIS, paint: when((s) => !s.kind && s.x > 0.22, ramp(0xf8cf8a, 0xfde3b4), ramp(0xf8e2c8, 0xfdf3e6, 0xffffff)) },
    { key: 'gold', type: 'breed', name: t('ゴールデン'), src: 'All About・petkeen（品種解説）', iris: 0xe0a030, paint: when((s) => !s.kind && s.y > 0.02, ramp(0xf0b440, 0xf8cc64, 0xffe298), ramp(0xf4d48c, 0xfbe8bc, 0xfff8e6)) },
    { key: 'black', type: 'breed', name: t('ブラック'), src: 'All About・petkeen（品種解説）', paint: MELANISTIC },
    { key: 'marble', type: 'breed', name: t('マーブル'), src: 'petkeen・hepper（品種解説）', paint: patches(0.5, 10, ramp(0x17171a, 0x2a2a2e), when((s) => s.y > 0.06 && !s.kind, ramp(0xe8c070, 0xf4dca4), ramp(0xe6e6e2, 0xfafaf6)), 2) },
    { key: 'koi', type: 'breed', name: t('コイ（トリカラー）'), src: 'The Angelfish Society（表現型の一覧）', paint: patches(0.28, 11, ramp(0x17171a, 0x2a2a2e), when((s) => !s.kind && s.x + jag(s, 0.1) > 0.08 && s.y + jag(s, 0.08) > -0.01, ramp(0xe0622a, 0xf49a54), ramp(0xe9ebe8, 0xfcfcfa)), 5) },
    { key: 'platinum', type: 'breed', name: t('プラチナ'), src: 'エンゼルフィッシュ.jp・StudioScaped', paint: PLATINUM },
    { key: 'blue', type: 'cyanistic', name: t('フィリピンブルー'), src: 'The Angelfish Society（表現型の一覧）', paint: ramp(0x24364c, 0x5f8aae, 0xb4d3e4) },
    { key: 'longfin', type: 'longfin', name: t('ベールテール'), src: 'All About（品種解説）', fins: ANGEL_VEIL },
    { key: 'longfin_black', type: 'longfin', name: t('ブラックベールテール'), src: 'All About（品種解説）', fins: ANGEL_VEIL, paint: MELANISTIC },
  ],
  oscar: [
    { key: 'albino', type: 'albino', name: t('アルビノタイガー'), src: 'LiveAquaria・Aquariadise', eye: RED, iris: PINK_IRIS, paint: TIGER_ALBINO },
    { key: 'red', type: 'breed', name: t('レッド'), src: 'Seriously Fish', paint: when((s) => s.kind || s.x + jag(s, 0.09) > 0.34, null, ramp(0xa82c10, 0xd8481a, 0xf06a2c)) },
    { key: 'lemon', type: 'xanthic', name: t('レモン'), src: 'LiveAquaria', paint: when((s) => s.kind && isBlack(s), ramp(0xe0b030, 0xf0cc50), ramp(0xf0bc1c, 0xf8d23c, 0xffe880)) },
    { key: 'longfin', type: 'longfin', name: t('ロングフィン（ベールテール）'), src: 'Seriously Fish', fins: VEIL },
    { key: 'longfin_albino', type: 'longfin', name: t('ロングフィン（アルビノ）'), src: 'Seriously Fish・LiveAquaria', fins: VEIL, eye: RED, iris: PINK_IRIS, paint: TIGER_ALBINO },
  ],
  arowana: [
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: '観賞魚店の流通（ペットショップカネダイほか）', eye: RED, iris: PINK_IRIS, paint: ramp(0xf6cf9a, 0xfbe6c8, 0xfffaf0) },
    { key: 'platinum', type: 'breed', name: t('プラチナ'), src: 'Monster Fish Keepers（品種の一覧）', paint: ramp(0xe4e8ea, 0xf4f5f4, 0xffffff) },
  ],
  asianarowana: [
    { key: 'red', type: 'color', name: t('紅龍'), src: 'Wikipedia（Asian arowana の色彩型）', paint: ramp(0x7c1410, 0xb8281a, 0xe2523a) },
    { key: 'green', type: 'color', name: t('青龍'), src: 'Wikipedia（Asian arowana の色彩型）', paint: ramp(0x46594a, 0x82988a, 0xc4d0c4) },
    { key: 'platinum', type: 'breed', name: t('プラチナ'), src: '観賞魚の流通記録', paint: PLATINUM },
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: 'アジアアロワナ専門店ラフレシア・The Fish Collection', eye: RED, iris: PINK_IRIS, paint: ramp(0xf0cf8c, 0xf9e6bd, 0xfffaf0) },
  ],
  arapaima: [
    { key: 'platinum', type: 'breed', name: t('プラチナ'), src: 'Sims Tropical Fish・Swell UK（販売品）', paint: PLATINUM },
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: '大型魚専門店 BIGIN・Monster Fish Keepers', eye: RED, iris: PINK_IRIS, paint: ALBINO },
  ],
  piranha: [{ key: 'red', type: 'color', name: t('スーパーレッド'), src: 'ワールドリバース（産地による色の違い）', paint: when((s) => s.y < -0.02 || s.kind === FIN.ANAL, ramp(0x9c1a14, 0xc82a1e, 0xe85038)) }],
  redtail: [
    { key: 'platinum', type: 'leucistic', name: t('プラチナ（白変）'), src: 'Predatory Fins（黒い目の白い体）', paint: when((s) => s.kind === FIN.CAUDAL && isWarm(s), ramp(0xe88868, 0xf4b49c), ramp(0xe8e4dc, 0xf5f3ee, 0xffffff)) },
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: 'RedtailCatfish.com・トロピカルフィッシュ佐野', eye: RED, iris: PINK_IRIS, paint: when((s) => s.kind && isWarm(s), ramp(0xe8683c, 0xf69a6c), ramp(0xf2d9a4, 0xf9ebcb, 0xfffaf0)) },
    { key: 'black', type: 'melanistic', name: t('黒化（ピララーラ・ブラック）'), src: 'RedtailCatfish.com', paint: when((s) => s.kind && isWarm(s), null, MELANISTIC) },
  ],
  snakehead: [{ key: 'platinum', type: 'breed', name: t('プラチナ'), src: 'アクアリウムショップ ツーウェイ・アクアショップ魚力', paint: patches(0.2, 7, ramp(0xf0b48c, 0xf8d2b6), PLATINUM), guess: '赤みの残る位置' }],
  archerfish: [{ key: 'platinum', type: 'breed', name: t('プラチナ'), src: 'Predatory Fins', paint: when(isBlack, ramp(0xc4ccd0, 0xd8dee0), ramp(0xdfe6ea, 0xf0f4f5, 0xfdfefe)) }],
  longnosegar: [
    { key: 'black', type: 'melanistic', name: t('黒化'), src: 'Proc. Oklahoma Academy of Science 78（1998）', paint: MELANISTIC },
    { key: 'platinum', type: 'breed', name: t('プラチナ'), src: 'Predatory Fins', paint: ramp(0xdfe4e0, 0xf0f2ee, 0xfefefc) },
  ],
  bluegill: [{ key: 'gold', type: 'xanthic', name: t('黄金色の個体'), src: 'Outdoor Life（2022、ミネソタ州で釣られた個体）', paint: ramp(0xe09a1c, 0xf4bc30, 0xffe07c) }],
  polypterus: [
    { key: 'platinum', type: 'breed', name: t('プラチナ'), src: 'Predatory Fins・ペットショップカネダイ', paint: ramp(0xe6e2d8, 0xf2f0ea, 0xfdfcfa) },
    { key: 'gold', type: 'color', name: t('ギニア産ゴールド'), src: 'Aquarium Glaser（2012）', paint: ramp(0x5a4218, 0xc8962c, 0xf0cc6c) },
  ],
  alligatorgar: [
    { key: 'platinum', type: 'breed', name: t('プラチナ'), src: 'Animal Scene（養殖品種）', paint: ramp(0xdfe4e0, 0xf0f2ee, 0xfefefc) },
    { key: 'black', type: 'melanistic', name: t('黒化'), src: 'Fox News（テキサスで釣られた個体）', paint: MELANISTIC },
    { key: 'albino', type: 'albino', name: t('アルビノゴールデン'), src: 'Predatory Fins', eye: RED, iris: PINK_IRIS, paint: ALBINO_YELLOW },
  ],
  largemouth: [{ key: 'gold', type: 'xanthic', name: t('金色の個体'), src: 'バージニア州 野生生物資源局（2023）', paint: when((s) => s.q < 0.2, ramp(0xd08a14, 0xe0a020), ramp(0xe8ac20, 0xf6c838, 0xffe48c)) }],
  kamuruchi: [
    { key: 'albino', type: 'albino', name: t('黄色アルビノ'), src: 'Channa argus の遺伝研究（2023、四川省内江市）', eye: RED, iris: PINK_IRIS, paint: when((s) => s.kind === FIN.CAUDAL, ramp(0xf0b440, 0xf8cc6c), ALBINO_YELLOW) },
    { key: 'platinum', type: 'breed', name: t('プラチナ'), src: 'アクアランドまっかちん・ペットショップカネダイ', paint: PLATINUM },
  ],
};
