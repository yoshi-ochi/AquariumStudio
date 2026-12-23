import { ALBINO, XANTHIC, ramp, when, shaded, finBody } from './morphPaint.js';
import { t } from '../i18n/i18n.js';

/** 日本の川と湖の魚の変色個体・養殖品種 */
const RED = 0xc8283a;
const PINK_IRIS = 0xf2c0b4;
/** 無斑型：体の斑点とパーマークを消し、背から腹への色の移り変わりだけを残す（ひれは元のまま） */
const markless = (belly, side, back) => finBody(null, (s) => (s.y > 0 ? shaded(side, back, 0, 0.085)(s) : shaded(belly, side, -0.09, 0)(s)));

export const RIVER_MORPHS = {
  ayu: [
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: '海遊館日記（2018、養魚場の個体）', eye: RED, iris: PINK_IRIS, paint: ALBINO },
    { key: 'blue', type: 'cyanistic', name: t('コバルトアユ'), src: '足摺海洋館 SATOUMI・番匠おさかな館', paint: shaded(ramp(0xb4d2e4, 0xdcecf4), ramp(0x2f6fb0, 0x5b9bd0, 0x9cc8e6), -0.07, 0.05) },
  ],
  amago: [
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: '「養殖アマゴに出現したアルビノ個体について」（山梨県、CiNii）', paint: when((s) => s.h < 0.06 && s.s > 0.45 && s.l > 0.25, 0xf08050, ramp(0xf4d9a0, 0xf9e8c4, 0xfef8ea)), guess: '赤い点が残ること、地色の濃さ' },
    { key: 'markless', type: 'color', name: t('無斑型（イワメ）'), src: 'Zoological Science（イワメとアマゴの交配の研究）', paint: markless(0xf4f1e6, 0xd9cfae, 0x6b6a48) },
  ],
  yamame: [
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: '標津サーモン科学館（サクラマスの稚魚）', eye: RED, iris: PINK_IRIS, paint: ramp(0xf4cfc0, 0xfae6dc, 0xfffaf6) },
    { key: 'gold', type: 'breed', name: t('黄金ヤマメ'), src: '足柄養魚場（黄金金時ヤマメ）', eye: RED, iris: PINK_IRIS, paint: ramp(0xe8b04c, 0xf6cd74, 0xffeec0) },
    { key: 'markless', type: 'color', name: t('無斑型'), src: '茨城県版レッドデータブックほか', paint: markless(0xf2f3f0, 0xc9d0cc, 0x4f6660) },
  ],
  iwana: [{ key: 'markless', type: 'color', name: t('無斑型（白山無斑イワナ）'), src: 'のとじま水族館・白峰漁業協同組合', paint: markless(0xf7f7f3, 0xe2e4e0, 0xa9b0ac) }],
  itou: [{ key: 'albino', type: 'albino', name: t('アルビノ（白いイトウ）'), src: '北海道大学水産学部研究彙報（1993）', eye: RED, iris: PINK_IRIS, paint: ramp(0xf5dfc4, 0xfaeedd, 0xfffcf6) }],
  sake: [{ key: 'gold', type: 'xanthic', name: t('黄金色の個体'), src: '北海道新聞（2013、標津町沖）', iris: 0xe8b83c, paint: XANTHIC }],
  benizake: [{ key: 'albino', type: 'albino', name: t('アルビノ（ヒメマス）'), src: '山梨県水産技術センター 事業報告書 36（2009）', eye: RED, iris: PINK_IRIS, paint: ramp(0xf6dfae, 0xfbeed0, 0xfffcf2) }],
  biwakoonamazu: [{ key: 'gold', type: 'xanthic', name: t('黄金色（弁天ナマズ）'), src: '琵琶湖博物館の展示の報道（2006）', paint: ramp(0xdc9a24, 0xf2bc48, 0xffe294) }],
  kawamutsu: [{ key: 'gold', type: 'xanthic', name: t('黄変'), src: 'つり具のブンブン（京都府由良川）', paint: when((s) => !s.kind && s.x < 0.3 && s.x > -0.42 && Math.abs(s.y - 0.005) < 0.02, ramp(0x221c22, 0x3a3038), XANTHIC) }],
  tairikubaratanago: [
    { key: 'albino', type: 'albino', name: t('アルビノ'), src: 'Biology of Reproduction（2019）・FUJI養殖場', eye: RED, iris: PINK_IRIS, paint: ramp(0xf6c8bc, 0xfbe2da, 0xfff8f5) },
    { key: 'yellow', type: 'xanthic', name: t('イエロー'), src: 'FUJI養殖場・タナゴ屋 禅', paint: ramp(0xe0aa30, 0xf6d058, 0xffefae) },
    { key: 'blue', type: 'cyanistic', name: t('プラチナブルー'), src: 'たなごGo!（品種解説）', paint: ramp(0x7f9fc0, 0xb8d2e6, 0xf0f7fb) },
  ],
};
