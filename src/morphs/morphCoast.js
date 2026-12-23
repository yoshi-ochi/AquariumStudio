import { FIN } from '../expedition/finTag.js';
import { ALBINO, LEUCISTIC, ramp, when, patches, specks, shaded, mix, isWarm, isWhite, isBlack } from './morphPaint.js';
import { t } from '../i18n/i18n.js';

/** 日本の沿岸の魚・無脊椎動物・ウミガメ・海獣・ペンギンの変色個体 */
const RED = 0xc8283a;
const PINK_IRIS = 0xf2c0b4;
const CREAM = ramp(0xe9dcc4, 0xf4ecdc, 0xfefbf4);

export const COAST_MORPHS = {
  hirame: [
    { key: 'gold', type: 'xanthic', name: t('黄金色の個体'), src: '新潟県水産海洋研究所（2016）・アクアワールド大洗（2024）', paint: ramp(0xdc960e, 0xf0b428, 0xffd86c) },
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: '新潟県水産海洋研究所', eye: RED, iris: PINK_IRIS, paint: ramp(0xf6dc94, 0xfae8b4, 0xfef6da) },
  ],
  oniokoze: [
    { key: 'gold', type: 'xanthic', name: t('金色の個体'), src: '魚津水族館（神戸新聞、2026）', paint: ramp(0xc88a10, 0xe8b024, 0xffd45c) },
    { key: 'red', type: 'color', name: t('赤い個体'), src: '神戸新聞（2026）', paint: ramp(0x8a2418, 0xb8402c, 0xdc7458) },
  ],
  madako: [{ key: 'white', type: 'leucistic', name: t('白いマダコ'), src: '海響館「希少な白いマダコの記録」', paint: ramp(0xe4ddd6, 0xf2eeea, 0xfdfcfa) }],
  akaumigame: [{ key: 'leucistic', type: 'leucistic', name: t('白変'), src: '米国ハッテラス岬・キアワ島のふ化個体', paint: CREAM, guess: '成体の姿（記録はふ化した子ガメ）' }],
  aoumigame: [{ key: 'albino', type: 'albino', name: t('アルビノ'), src: 'IUCN（モザンビーク）・J. Wildlife Diseases 58(1)（フロリダ）', eye: RED, iris: PINK_IRIS, paint: ramp(0xf4dcc0, 0xfaeddc, 0xfffaf4), guess: '成体の姿（記録はふ化した子ガメ）' }],
  hanagondou: [{ key: 'albino', type: 'albino', name: t('アルビノ'), src: 'phys.org（2014、太地）／Ciencias Marinas（2023、白変）', pupils: [0x14110f], eye: RED, paint: ramp(0xf0d8d0, 0xf8eae6, 0xfffaf8) }],
  otaria: [{ key: 'leucistic', type: 'leucistic', name: t('白変'), src: 'Acevedo & Aguayo（チリ南部、オタリアの白変の初記録）', pupils: [0x140e0a, 0x141111], paint: ramp(0xe8dcc6, 0xf3ebdc, 0xfdf9f0) }],
  minamiottosei: [{ key: 'piebald', type: 'piebald', name: t('まだら白化'), src: 'ウルグアイの記録（まだら白化の論文）', pupils: [0x120e0c, 0x141111], paint: patches(0.45, 7, CREAM), guess: '白い部分の位置' }],
  galapenguin: [{ key: 'leucistic', type: 'leucistic', name: t('白変'), src: 'ガラパゴス国立公園（2020年11月、イサベラ島）', pupils: [0x3a2018], paint: when((s) => (isWarm(s) && s.l > 0.35 && s.l < 0.8) || (s.x > 0.11 && s.y > 0.86), null, ramp(0xe6e2dc, 0xf4f2ee, 0xffffff)) }],
  emperorpenguin: [{ key: 'black', type: 'melanistic', name: t('黒化'), src: 'BBC Dynasties（2019 公開の映像）', pupils: [0x3a2a1a], paint: when((s) => isWarm(s) && s.s > 0.6 && s.l > 0.45, null, when((s) => s.kind === 6, specks(0.05, 0xd8d6d0, 0x141519), ramp(0x101114, 0x17181c, 0x24262b))) }],
  adelie: [{ key: 'isabelline', type: 'leucistic', name: t('淡褐色（イザベリン）'), src: 'National Geographic（2023、クロージャー岬）', pupils: [0x2a1c16], paint: when((s) => s.l < 0.35 && !isWarm(s), ramp(0xc4a884, 0xd6bf9e, 0xe4d2b6)) }],
};
