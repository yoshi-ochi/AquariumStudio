import { LEUCISTIC, XANTHIC, MELANISTIC, ramp, when, patches, shaded, blob, jag } from './morphPaint.js';
import { t } from '../i18n/i18n.js';

/** 日本の海の魚の変色個体・色彩型（ヒラメ・オニオコゼの追加分もここ） */
const RED = 0xc8283a;
const PINK_IRIS = 0xf2c0b4;
const WHITE = ramp(0xe6e2da, 0xf4f1ec, 0xfffefc);

export const JAPAN_MORPHS = {
  madai: [{ key: 'white', type: 'leucistic', name: t('白いマダイ'), src: '海響館（2020）', paint: ramp(0xecd8d0, 0xf6eae5, 0xfefaf8) }],
  hirame: [{ key: 'piebald', type: 'piebald', name: t('有眼側の白化'), src: '水産総合研究センター研究報告 37（2013）', paint: patches(0.6, 5, WHITE, null, 3), guess: '白い部分の位置' }],
  makogarei: [{ key: 'white', type: 'leucistic', name: t('両面が白い個体'), src: '秋田県 水産振興センター（2015）', paint: when((s) => s.x > 0.4 || (s.x > 0.27 && s.y > 0.0 && blob(s.x * 22, s.y * 22, s.z * 22) > 0.55), null, WHITE), guess: '目のまわりに残る色の広さ' }],
  kurodai: [{ key: 'gold', type: 'xanthic', name: t('黄金クロダイ'), src: '香川県（2024）', paint: when((s) => !s.kind && Math.hypot(s.x - 0.02, s.y * 1.6) + jag(s, 0.05) < 0.09, ramp(0x3c3a34, 0x6a5c38), XANTHIC), guess: '黒が残る位置' }],
  mejina: [{ key: 'gold', type: 'xanthic', name: t('黄金のメジナ'), src: '静岡県 伊豆分場だより 346', paint: ramp(0xb8862a, 0xdcae48, 0xf6dc94) }],
  kasago: [{ key: 'albino', type: 'albino', name: t('アルビノ'), src: '徳島水研だより（2002、鳴門市沖）', eye: RED, iris: PINK_IRIS, paint: ramp(0xf0c8bc, 0xf8e2da, 0xfff8f5), guess: '目の色' }],
  kijihata: [{ key: 'white', type: 'leucistic', name: t('白いキジハタ'), src: '鳥取県水産試験場（2015、境水道）', paint: LEUCISTIC }],
  akahata: [{ key: 'black', type: 'melanistic', name: t('黒いアカハタ'), src: '九十九島水族館 海きらら（2023）', paint: ramp(0x141316, 0x26242a, 0x46424a) }],
  sujiara: [
    { key: 'brown', type: 'color', name: t('褐色型'), src: 'FishBase・Frontiers in Marine Science', paint: when((s) => s.h > 0.48 && s.h < 0.72, null, ramp(0x3c2a1c, 0x6e5238, 0xa88a66)) },
    { key: 'black', type: 'color', name: t('黒色型'), src: 'FishBase・Frontiers in Marine Science', paint: when((s) => s.h > 0.48 && s.h < 0.72, null, ramp(0x141416, 0x2c2c2e, 0x55534f)) },
  ],
  utsubo: [{ key: 'white', type: 'leucistic', name: t('白いウツボ'), src: '熊本日日新聞（2021）', paint: WHITE }],
  ankou: [{ key: 'yellow', type: 'xanthic', name: t('黄〜桃色の個体'), src: '新潟県水産海洋研究所（2015・2020）', paint: when((s) => s.kind && s.finT > 0.78, 0x1c1a1a, patches(0.5, 5, ramp(0xe8a83c, 0xf6cc6c), ramp(0xf0c4b0, 0xfae2d6))), guess: '黄と桃色の分かれ方' }],
  maaji: [{ key: 'gold', type: 'xanthic', name: t('黄金色のマアジ'), src: '自然科学のとびら 14(1)（2008、二宮沖）', paint: shaded(ramp(0xf6d880, 0xfff2c4), ramp(0xe0a01c, 0xf4bc34, 0xffd868), -0.06, 0.02) }],
  kanpachi: [
    { key: 'white', type: 'leucistic', name: t('白いカンパチ'), src: '鳥羽水族館（2014）', paint: when((s) => s.kind && s.finT > 0.6 && blob(s.x * 9, s.y * 9, s.z * 9) > 0.5, ramp(0x1c1d20, 0x3a3b3e), LEUCISTIC), guess: 'ひれに黒が残る位置' },
    { key: 'gold', type: 'xanthic', name: t('黄金のカンパチ'), src: 'うみたまご（2007）', paint: XANTHIC },
  ],
  oniokoze: [{ key: 'white', type: 'leucistic', name: t('白い個体'), src: '鳥羽水族館年報（1992）', paint: WHITE }],
  fuusen: [
    { key: 'green', type: 'color', name: t('緑の個体'), src: '相模川ふれあい科学館（2020）', pupils: [0x07090b], paint: ramp(0x3c5424, 0x7c9a48, 0xc6d69a) },
    { key: 'red', type: 'color', name: t('赤い個体'), src: '相模川ふれあい科学館（2020）', pupils: [0x07090b], paint: ramp(0x7c1a18, 0xc43c34, 0xee9a8a) },
    { key: 'pink', type: 'color', name: t('ピンクの個体'), src: '相模川ふれあい科学館（2020）', pupils: [0x07090b], paint: ramp(0xb4506c, 0xe890a4, 0xfad4da) },
  ],
  dangouo: [
    { key: 'green', type: 'color', name: t('緑の個体'), src: '参考写真（reference/fish/ダンゴウオ の ref-top・ref-2）', pupils: [0x0b0d0e], irisHex: 0xd9602e, paint: ramp(0x2f4a22, 0x64873a, 0xc2cf88) },
  ],
  sakuradangouo: [
    { key: 'green', type: 'color', name: t('緑の個体'), src: 'Zootaxa 4282（2017）・新江ノ島水族館', pupils: [0x0b0d0e], irisHex: 0xd9602e, paint: ramp(0x2c4a20, 0x6c9444, 0xc4da9c) },
    { key: 'red', type: 'color', name: t('暗赤色の個体'), src: 'Zootaxa 4282（2017）・新江ノ島水族館', pupils: [0x0b0d0e], irisHex: 0xd9602e, paint: ramp(0x4c1014, 0x942c2c, 0xd88070) },
    { key: 'yellow', type: 'color', name: t('黄色の個体'), src: 'Zootaxa 4282（2017）・新江ノ島水族館', pupils: [0x0b0d0e], irisHex: 0xd9602e, paint: ramp(0xb07818, 0xe8b838, 0xfae69c) },
  ],
};
