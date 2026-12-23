import { FIN } from '../expedition/finTag.js';
import { ALBINO, PLATINUM, XANTHIC, MELANISTIC, ramp, when, patches, specks, shaded, finBody, blob, mix, isWhite, isBlack, isWarm, isBlue, isYellow } from './morphPaint.js';
import { t } from '../i18n/i18n.js';

/** サンゴ礁・沿岸の海水魚の変色個体と、クマノミ類の改良品種 */
const RED = 0xc8283a;
const ORANGE = 0xf0791c;
const JET = ramp(0x0d0d10, 0x17171b, 0x232328);
const PEARL = ramp(0xeef0ee, 0xf8f8f5, 0xffffff);
/** クマノミの体：白い帯はそのまま、橙と黒だけを塗り替える */
const bars = (body, rim = null) => when(isWhite, null, when(isBlack, rim, body));
/** 白帯をぎざぎざに広げる（帯の位置 xs と太さ w） */
const spread = (xs, w, yes, no) => (s) => {
  const n = blob(s.x * 22, s.y * 22, s.z * 9, 3);
  const near = xs.some((x) => Math.abs(s.x - x) < w * (0.45 + n * 1.1));
  const p = near ? yes : no;
  return typeof p === 'function' ? p(s) : p;
};
const VEIL = { dorsal: 1.5, anal: 1.6, caudal: 1.7, pelvic: 1.3, paired: 0.8 };
const OCELLARIS = [0.3, 0, -0.3];

export const REEF_MORPHS = {
  kakure: [
    { key: 'black', type: 'color', name: t('ブラックオセラリス'), src: 'ORA・Sea & Reef（豪州ダーウィンの野生色彩型）', paint: bars(JET, 0x0b0b0e) },
    { key: 'platinum', type: 'breed', name: t('プラチナ（ワイオミングホワイト）'), src: 'Sea & Reef Aquaculture', paint: when((s) => !s.kind && s.x > 0.41, ORANGE, when((s) => s.kind && isBlack(s), 0x1a1a1e, PEARL)) },
    { key: 'snowflake', type: 'breed', name: t('スノーフレーク'), src: 'Sea & Reef Aquaculture', paint: spread(OCELLARIS, 0.085, when((s) => s.kind && s.finT > 0.6, null, 0xfdfdfa), null) },
    { key: 'blackice', type: 'breed', name: t('ブラックアイス'), src: 'Sea & Reef Aquaculture', paint: spread(OCELLARIS, 0.085, when((s) => s.kind && s.finT > 0.6, 0x15151a, 0xfdfdfa), when((s) => !s.kind && s.x > 0.38, 0xc8641e, JET)) },
    { key: 'blackstorm', type: 'breed', name: t('ブラックストーム'), src: 'Reef Builders', paint: when((s) => !s.kind && s.x > 0.24, PEARL, patches(0.52, 7, PEARL, JET, 5)) },
    { key: 'naked', type: 'breed', name: t('ネイキッド（帯なし）'), src: 'ORA・Sea & Reef', paint: when(isWhite, (s) => mix(0xf07a1e, 0xf8963a, s.seed)) },
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: 'Reef Builders（2009）', eye: RED, iris: 0xf6b890, paint: when(isWhite, null, when(isBlack, 0xfdf3e2, ramp(0xf8c878, 0xfcd796, 0xfee6b8))) },
    { key: 'longfin', type: 'longfin', name: t('ロングフィン'), src: 'CORAL Magazine・Reef Builders', fins: VEIL },
    { key: 'longfin_black', type: 'longfin', name: t('ロングフィン（ブラック）'), src: 'Sea & Reef Aquaculture', fins: VEIL, paint: bars(JET, 0x0b0b0e) },
  ],
  perculaclown: [
    { key: 'onyx', type: 'color', name: t('オニキス'), src: 'ORA（ソロモン諸島・ニューギニアの色彩型）', paint: when((s) => !s.kind && s.x < 0.2, bars(JET)) },
    { key: 'platinum', type: 'breed', name: t('プラチナ'), src: 'Reef Builders', paint: when((s) => !s.kind && s.x > 0.3, null, when((s) => s.kind && isBlack(s), null, PEARL)) },
    { key: 'picasso', type: 'breed', name: t('ピカソ'), src: 'ORA・Sea & Reef', paint: (s) => (!s.kind && (Math.abs(s.x - 0.02 - s.y * 0.5) < 0.09 + blob(s.x * 14, s.y * 14, 1, 4) * 0.1 || (Math.abs(s.y - 0.03) < 0.045 && s.x > -0.02 && s.x < 0.24)) ? 0xfdfdfa : null) },
    { key: 'longfin', type: 'longfin', name: t('ロングフィン'), src: 'Sea & Reef Aquaculture', fins: VEIL },
  ],
  kumanomi: [
    { key: 'black', type: 'color', name: t('黒色型'), src: 'ORA（ソロモン諸島の系統）', paint: when((s) => !s.kind && s.x < 0.33, when(isWhite, null, JET)) },
    { key: 'yellow', type: 'xanthic', name: t('黄色型'), src: 'Animal Diversity Web（バヌアツ・フィジー）', paint: when(isWhite, null, when((s) => s.kind === FIN.CAUDAL, null, ramp(0xf0a818, 0xf8bc30, 0xffd25c))) },
  ],
  touakakumanomi: [
    { key: 'black', type: 'color', name: t('黒色型'), src: 'Reef Builders ほか', paint: when((s) => isWarm(s) && !(s.x > 0.43), 0x1b1512) },
    { key: 'white', type: 'breed', name: t('ホワイトホース'), src: 'Reef Builders（2012）', paint: PEARL, guess: 'ひれの縁の色' },
  ],
  nanyouhagi: [{ key: 'yellowbelly', type: 'color', name: t('イエローベリー'), src: 'インド洋西部の色彩型（Reef Builders ほか）', paint: when((s) => isBlue(s) && s.l > 0.25 && !s.kind, shaded(0xf0d23a, null, -0.11, -0.02)) }],
  kiirohagi: [
    { key: 'white', type: 'leucistic', name: t('白変'), src: 'Reef Builders（ハワイの個体）', paint: finBody(ramp(0xf6efc8, 0xfbf6de, 0xfffdf0), PEARL) },
    { key: 'koi', type: 'piebald', name: t('錦鯉柄'), src: 'Reef Builders（ハワイの個体）', paint: patches(0.52, 6, PEARL) },
    { key: 'blackbelt', type: 'melanistic', name: t('ブラックベルト'), src: 'Reef Builders（野生採集の1個体）', paint: (s) => { const d = Math.abs(s.x + 0.02 + s.y * 0.12); return !s.kind && d < 0.13 && s.seed > d * 6 - 0.05 ? mix(0x1c1a14, 0x4a4116, s.seed) : null; }, guess: '帯の幅' },
  ],
  nishikiteguri: [{ key: 'red', type: 'color', name: t('レッドマンダリン'), src: 'ORA ほか', paint: when((s) => isBlue(s) && s.l < 0.5, ramp(0xb01c1c, 0xd4301f, 0xe85a2c), when(isWarm, ramp(0x1c8f92, 0x2fb7ac))) }],
  hanamino: [{ key: 'black', type: 'melanistic', name: t('黒化'), src: '米国の沿岸・河口の記録（Dark morph）', iris: 0x5c4a40, paint: when((s) => s.q > 0.75, ramp(0x2c2320, 0x3c302b), ramp(0x100d0d, 0x1c1615)) }],
  queenangel: [
    { key: 'blue', type: 'cyanistic', name: t('ブルークイーン'), src: '観賞魚の採集記録', paint: when(isBlue, null, ramp(0x142a8c, 0x2350c4, 0x4f8ae8)), guess: 'ひれの色' },
    { key: 'koi', type: 'piebald', name: t('錦鯉柄'), src: '観賞魚の採集記録（フロリダ）', paint: patches(0.36, 6, PEARL, patches(0.4, 7, ramp(0xf0a020, 0xffc83c), ramp(0x1c3aa6, 0x3f74d8), 7)), guess: '柄の位置' },
  ],
  flameangel: [
    { key: 'bandless', type: 'color', name: t('帯なし（マルケサス型）'), src: 'Reef Builders ほか', paint: when((s) => !s.kind && s.l < 0.3, (s) => mix(0xf0400c, 0xf8620f, s.seed)) },
    { key: 'eclipse', type: 'melanistic', name: t('黒化（エクリプス）'), src: 'Reef2Reef（クリスマス島の採集個体）', paint: when((s) => !s.kind, patches(0.55, 5, ramp(0x160d0c, 0x3a120c)), null), guess: '黒い部分の位置' },
  ],
  heraldkogane: [
    { key: 'woodheadi', type: 'color', name: t('背びれが黒い型'), src: 'Centropyge heraldi "woodheadi"', paint: when((s) => s.kind === FIN.DORSAL && s.x < -0.12, ramp(0x15130f, 0x2a2418)) },
    { key: 'panda', type: 'melanistic', name: t('パンダ'), src: 'Reef Builders', paint: when((s) => (!s.kind && s.x > 0.24) || (s.kind && s.finT > 0.5), patches(0.72, 9, ramp(0x2a2114, 0x4a3a1a))), guess: '黒い部分の位置' },
  ],
  ruriyakko: [
    { key: 'gold', type: 'xanthic', name: t('黄金個体'), src: 'Reef Builders（Golden Boy）', paint: ramp(0xee8a12, 0xf7a524, 0xffc452) },
    { key: 'blue', type: 'cyanistic', name: t('青変'), src: 'Reef Builders（Blue Monster）', paint: when(isWarm, ramp(0x1c2590, 0x2836b4, 0x3a50d0)) },
    { key: 'koi', type: 'piebald', name: t('錦鯉柄'), src: 'Reef Builders', paint: patches(0.5, 6, ramp(0xe06a1c, 0xf49038), ramp(0x231c78, 0x3230a8)), guess: '柄の位置' },
  ],
  herayagara: [{ key: 'yellow', type: 'xanthic', name: t('黄色型'), src: 'FishBase ほか（野生の色彩型）', paint: when((s) => s.kind === FIN.CAUDAL && isBlack(s), null, ramp(0xe8b80c, 0xf6d01e, 0xffe250)) }],
  kokutenfugu: [
    { key: 'gold', type: 'xanthic', name: t('ゴールデン'), src: '野生の色彩型（図鑑・流通）', paint: when((s) => s.l < 0.2, null, ramp(0xeeb818, 0xf8cc2c, 0xffe064)) },
    { key: 'panda', type: 'piebald', name: t('パンダ'), src: '観賞魚の採集記録', paint: when((s) => !s.kind && s.x > 0.27 && s.x < 0.42 && s.y > -0.06, 0x1d1d20, patches(0.6, 6, PEARL, ramp(0x202024, 0x3a3a40))), guess: '柄の位置' },
    { key: 'black', type: 'melanistic', name: t('黒化'), src: '観賞魚の採集記録', paint: MELANISTIC },
  ],
  harisenbon: [{ key: 'gold', type: 'xanthic', name: t('金色の個体'), src: '城崎マリンワールド（2009）・海遊館', paint: when((s) => s.q < 0.35, ramp(0xd98a08, 0xe89c10), ramp(0xf0b41c, 0xf8cc3c, 0xffe888)) }],
  irokaeruankou: [
    { key: 'black', type: 'color', name: t('黒色型'), src: '野生の色彩型（図鑑）', paint: when((s) => s.kind === FIN.PAIRED && s.finT > 0.8, 0xe8e6df, ramp(0x0e0e10, 0x1a1a1d, 0x2b2b2f)) },
    { key: 'yellow', type: 'color', name: t('黄色型'), src: '野生の色彩型（図鑑）', paint: ramp(0xd9980c, 0xf2bd1e, 0xffd84c) },
    { key: 'white', type: 'color', name: t('白色型'), src: '野生の色彩型（図鑑）', paint: ramp(0xd8cdbc, 0xf1ece2, 0xfcfaf5) },
  ],
  kumadorikaeruankou: [
    { key: 'yellow', type: 'color', name: t('黄色型'), src: '野生の色彩型（図鑑）', paint: when(isWhite, ramp(0xf4c824, 0xffdc4a)) },
    { key: 'pink', type: 'color', name: t('ピンク型'), src: '野生の色彩型（図鑑）', paint: when(isWhite, ramp(0xf0909c, 0xf8b4ba), when((s) => s.l < 0.5, ramp(0xa82848, 0xc84060))) },
    { key: 'black', type: 'color', name: t('黒色型'), src: '野生の色彩型（図鑑）', paint: when((s) => isWarm(s) && s.l > 0.45, null, when(isWhite, ramp(0x18181a, 0x28282b), ramp(0x3a1410, 0x521c14))) },
  ],
  onidarumaokoze: [
    { key: 'red', type: 'color', name: t('赤色型'), src: 'Fishes of Australia', paint: ramp(0x7a2018, 0xb4402c, 0xd87858) },
    { key: 'yellow', type: 'color', name: t('黄色型'), src: 'Fishes of Australia', paint: ramp(0x9a6a10, 0xd8a01c, 0xf0c84c) },
  ],
  kamisoriuo: [
    { key: 'brown', type: 'color', name: t('褐色型'), src: '野生の色彩型（図鑑）', paint: ramp(0x3a2416, 0x6a4428, 0x9a7048) },
    { key: 'red', type: 'color', name: t('赤色型'), src: '野生の色彩型（図鑑）', paint: ramp(0x7a141c, 0xb02a30, 0xd86460) },
  ],
  nishikifuuraiuo: [
    { key: 'yellow', type: 'color', name: t('黒と黄色の型'), src: '野生の色彩型（図鑑）', paint: when((s) => s.q > 0.35, ramp(0xe8a810, 0xf8cc30), 0x141214) },
    { key: 'white', type: 'color', name: t('白と赤の型'), src: '野生の色彩型（図鑑）', paint: when((s) => s.q > 0.42, ramp(0xc02c28, 0xd84a3c), ramp(0xf4efe8, 0xfaf7f2)) },
  ],
};
