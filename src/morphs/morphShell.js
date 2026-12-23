import { ramp, when, patches, jag, isWhite } from './morphPaint.js';
import { t } from '../i18n/i18n.js';

/** エビ・カニと、ウミガメ・海獣・ペンギン・両生類の変色個体の追加分 */
const RED = 0xc8283a;
const PINK_IRIS = 0xf2c0b4;
const SHELL_WHITE = ramp(0xe4dcd2, 0xf4efe8, 0xfffdfa);
const MILK = ramp(0xe8e4de, 0xf5f3ef, 0xffffff);
const [LOBSTER, CRAB, SCAMPI] = [[0x17100e], [0x15110f], [0x14100f]]; // 眼の色（作り方のファイルの値）

export const SHELL_MORPHS = {
  iseebi: [
    { key: 'white', type: 'leucistic', name: t('白いイセエビ'), src: '日本甲殻類学会 Cancer 7（1998）', pupils: LOBSTER, paint: SHELL_WHITE },
    { key: 'blue', type: 'cyanistic', name: t('青いイセエビ'), src: '鳥羽水族館（2009）・串本海中公園（2015）', pupils: LOBSTER, paint: ramp(0x18306c, 0x3a68b4, 0xa8c8ea) },
    { key: 'orange', type: 'color', name: t('オレンジ色の個体'), src: '紀伊民報（2009、京都大学白浜水族館）', pupils: LOBSTER, paint: ramp(0xc4541c, 0xf0823a, 0xffcf9c) },
    { key: 'half', type: 'piebald', name: t('左右で紅白に分かれた個体'), src: '鳥羽水族館 飼育日記（2014）', pupils: LOBSTER, paint: when((s) => s.z > 0, SHELL_WHITE) },
  ],
  zuwai: [
    { key: 'white', type: 'leucistic', name: t('白いズワイガニ'), src: '鳥取県（2004、境港）', pupils: CRAB, paint: SHELL_WHITE },
    { key: 'piebald', type: 'piebald', name: t('まだら模様'), src: '神戸新聞（2025、城崎マリンワールド）', pupils: CRAB, paint: patches(0.5, 6, SHELL_WHITE), guess: 'まだらの位置' },
    { key: 'blue', type: 'cyanistic', name: t('青いズワイガニ'), src: 'うみたまご（2015）・アクアス（2011）', pupils: CRAB, paint: ramp(0x2c6494, 0x5ca0cc, 0xc4e2f0) },
  ],
  taraba: [
    { key: 'blue', type: 'cyanistic', name: t('青いタラバガニ'), src: 'KNOM・Anchorage Daily News（2014、ノーム沖）', pupils: CRAB, paint: ramp(0x34489c, 0x6c80cc, 0xcad2f0) },
    { key: 'white', type: 'leucistic', name: t('白いタラバガニ'), src: 'Anchorage Daily News（2014）・北海道新聞（2012）', pupils: CRAB, paint: when((s) => s.hex === 0x3a1a1c || (s.y > 0.12 && s.x < -0.08 && Math.hypot(s.x, s.z) < 0.19), null, SHELL_WHITE), guess: '甲羅に色が残る位置' },
  ],
  kegani: [{ key: 'pale', type: 'xanthic', name: t('薄い黄色のケガニ'), src: '北水試だより 73（2006、枝幸沖）', pupils: CRAB, paint: ramp(0xe0b44c, 0xf4dc98, 0xfdf6e0) }],
  akazaebi: [{ key: 'white', type: 'leucistic', name: t('白いアカザエビ'), src: '静岡県水産技術研究所研究報告 44（2009）', pupils: SCAMPI, paint: SHELL_WHITE }],
  akaumigame: [{ key: 'albino', type: 'albino', name: t('アルビノ'), src: 'Marine Turtle Newsletter 69（1995、ブラジル）', eye: RED, iris: PINK_IRIS, paint: ramp(0xf6d6c4, 0xfbe9de, 0xfffaf6), guess: '成体の姿（記録はおもにふ化した子ガメ）' }],
  aoumigame: [
    { key: 'leucistic', type: 'leucistic', name: t('白変'), src: 'Marine Turtle Newsletter（2019、コスタリカで産卵した成体）', paint: MILK },
    { key: 'black', type: 'color', name: t('クロウミガメ型'), src: '沖縄美ら海水族館（2017）', paint: ramp(0x15171a, 0x2b2f33, 0x585e60) },
  ],
  ishigame: [
    { key: 'pied', type: 'piebald', name: t('パイド'), src: '亀の楽園（飼育品種）', pupils: [0x100c08, 0x0a0806], paint: patches(0.45, 6, ramp(0xe8d08c, 0xf4e6b8, 0xfdf8e4), null, 4), guess: '白く抜ける位置' },
    { key: 'yellow', type: 'breed', name: t('ハイイエロー'), src: '亀の楽園（飼育品種）', pupils: [0x100c08, 0x0a0806], paint: ramp(0xa8781c, 0xdcb03c, 0xf6e08c) },
  ],
  oosanshouuo: [
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: '広島市安佐動物公園（2006、幼生）', pupils: [0x14110e], eye: RED, paint: ramp(0xf2d2bc, 0xf9e6d8, 0xfff8f2), guess: '成体の姿（記録は幼生）' },
    { key: 'yellow', type: 'xanthic', name: t('黄色い個体'), src: '京都水族館（2015、鴨川水系）', pupils: [0x14110e], paint: ramp(0xc08a24, 0xe4b84c, 0xf8e29c), guess: '交雑個体かどうかは不明' },
  ],
  kamairuka: [{ key: 'piebald', type: 'piebald', name: t('部分白化'), src: 'Aquatic Mammals 27（2001、噴火湾）', pupils: [0x241a14], paint: patches(0.62, 4, ramp(0xeadfdc, 0xf6f0ee, 0xffffff), null, 6), guess: '白い部分の位置' }],
  hanagondou: [{ key: 'pied', type: 'piebald', name: t('胴の白いパイド'), src: '太地町の飼育個体の記録', pupils: [0x14110f], paint: when((s) => s.x + jag(s, 0.05) < 0.26 && s.x + jag(s, 0.05) > -0.3 && s.y > -0.12 && !s.kind, MILK, ramp(0x3a3e44, 0x5a6068, 0x868c92)), guess: '白と灰色の境目' }],
  adelie: [{ key: 'white', type: 'leucistic', name: t('白い個体'), src: '山階鳥類学雑誌 48(2)（2017）', pupils: [0x2a1c16], paint: when((s) => isWhite(s) || s.kind === 7 || s.kind === 8, when((s) => s.kind, ramp(0xe8b0a4, 0xf4cabe)), when((s) => s.x > 0.23 && s.y > 0.85, ramp(0x7c4440, 0x9c5c54), MILK)) }],
  emperorpenguin: [{ key: 'cream', type: 'leucistic', name: t('淡いクリーム色（イノ）'), src: '若いオスの標本の記録', pupils: [0x3a2a1a], paint: ramp(0xe6d6bc, 0xf1e6d2, 0xfdf8ee) }],
};
