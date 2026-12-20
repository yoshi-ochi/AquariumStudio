import { mix, smooth } from './creatureKit.js';
import { mammalSkin, ROLE } from './creatureMammal.js';
import { bendHead, setPose } from './creaturePose.js';
import skin from './mammal/hokkyokuguma.js';

/**
 * ホッキョクグマ Ursus maritimus（おとなのオス）。画像登録型：ユーザーの写真2枚（正面・横。reference/fish/ホッキョクグマ/）で比を測り、記載の数値で補う。
 * 形は骨格 → 筋肉 → 1枚の皮の順に作る（tools/mammal/hokkyokuguma.mjs。作り方は docs/model/mammal.md）。ここでは色と首の動きだけを決める。
 * 全長（鼻先〜尾の先）を約 1、y=0 が足の裏、+X が頭。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 大きさ | オスの体長 200〜250 cm、肩の高さ 130〜160 cm | 肩の高さ 0.59（体長の比の中ほど） | Wikipedia 英語版（Polar bear） |
 * | 体つき | 背中の中ほどがいちばん高く（全長の 0.60）、尾へなだらかに下がる。肩の後ろが少しくぼむ。腹の線は 0.21 | 同じ | 写真（横） |
 * | 正面の頭 | 目と耳の高さがいちばん広い逆三角形。耳の外側どうしを 1 として、ほお 0.69・目の間隔 0.37・鼻づら 0.29・鼻 0.20。耳は頭頂より低い | 同じ並びと比（ほお 0.78） | 写真（正面） |
 * | 口 | 黒い線は目の手前で終わる。下あごは上くちびるの内側に収まり、先は鼻先より後ろ | 線の角は鼻先から 10 cm、下あごの先は 4 cm 後ろ | 写真（横・正面） |
 * | 四肢 | 短めで骨が太い。ネコ科より真っすぐ。肩甲骨と骨盤が大きい | ひじ・ひざの曲がりは浅く、付け根の筋肉を厚く | Wikipedia 英語版（Bear） |
 * | 歩き方 | 足の裏をつける（蹠行性）。歩くとき前足の先が内側へ傾く | かかとまで地面に着く。前足を 9° 内へ | Animal Diversity Web・Wikipedia（Polar bear） |
 * | 顔 | 頭骨は細く平たい。鼻すじはゆるく凸（ローマンノーズ）。目は頭の上寄り、耳は小さく丸い。鼻・皮膚は黒 | 額の段差を浅く | Wikipedia（Polar bear・Bear） |
 * | 頭骨 | オスの成獣の平均：長さ（CBL）358・369 mm、後頭部〜目の後ろの突起 212・219 mm、下あごの長さ 243・246 mm、高さ 104・103 mm（東グリーンランド・スバールバル） | 頭の長さ（後頭部〜鼻先）41 cm、目は鼻先から約 16 cm の所に置き、断面を並べて作る | Bechshøft ほか 2008（doi.org/10.1594/PANGAEA.807250） |
 * | 足 | 前足が後ろ足より幅広い。爪は5本、短く鋭いかぎ形 | 前足の幅 0.12（29 cm）・後ろ足 0.106 | 同上 |
 * | 尾 | 76〜126 mm | 約 0.05 | Wikipedia（Polar bear） |
 * | 色 | 毛は白〜黄み | 背は白、腹の側はクリーム色 | 同上 |
 *
 * 頭の倍率は 1.62：写真では目〜鼻先が全長の 0.116 倍で、頭骨の実寸 ÷ 体長 240 cm より大きい。顔の高さは写真（頭を下げて歩く姿）より高くし、頭頂を背の高さにそろえた（ユーザーの指示）。
 * 推定（数値の出典が見つからない）：関節の高さ、骨の長さの比、筋肉の太さと、毛の上から見えるふくらみの大きさ。
 * Gemini の調べで出典は未確認：腰が肩より高い、頭骨の長さ ÷ 幅 ≒ 1.63、前足の幅 約 30 cm。
 */
const DEG = Math.PI / 180;

function bear(c) {
  // 毛は白く見えるが、明るすぎると白飛びして黄ばむので、いちばん明るい所でも 226 を超えない
  const light = mix(c.colors.body, 0xd0ccc0, 0.5);
  const fur = mix(c.colors.body, 0xc6bb9e, 0.42);
  const cream = mix(fur, 0xbfa878, 0.35);
  const SOLID = { [ROLE.BLACK]: 0x1b1919, [ROLE.EYE]: 0x15110f, [ROLE.GLINT]: 0xf2f2f2, [ROLE.RIM]: 0x3b3531 };
  const [hx, hy, tilt, cm] = skin.head; const [tc, ts] = [Math.cos(tilt * DEG), Math.sin(tilt * DEG)];
  const g = mammalSkin(skin, (role, { x, y, z, n, h, hollow }) => {
    if (role !== ROLE.FUR) return SOLID[role];
    const down = 0.5 - n.y * 0.5; // 上向きの面 0 → 下向きの面 1
    const k = mix(mix(light, fur, smooth(0.1, 0.55, down)), cream, 0.55 * smooth(0.5, 0.95, down) + 0.3 * (1 - smooth(0.02, 0.3, y)));
    // 頭の実寸（cm）での位置：u 後頭部から前、v 口の線から上、w 外
    const [a, b] = [(x - hx) / cm, (y - hy) / cm]; const [u, v, w] = [a * tc + b * ts, -a * ts + b * tc, Math.abs(z) / cm];
    const muzzle = 0.42 * smooth(27, 37, u); // 鼻づらは毛が短く、下の黒い皮膚がすける
    const cheek = u > 10 ? 0.6 * smooth(5, 9.5, w) * smooth(6.5, 0, v) : 0.5 * smooth(-12, 4, u) * smooth(0.25, 0.7, n.x) * smooth(4, 9, w) * smooth(9, 0, v); // 目の下・あごの脇・その後ろの首の陰（正面が逆三角形に見える）
    const ear = w > 11.6 && v > 6.5 && u > 5 && u < 13 && n.x > 0.15;
    if (ear && Math.hypot(u - 10, v - 11.2, w - 13.8) < 2.7) return 0x4a423b; // 耳の穴
    const shade = mix(mix(k, 0x9c8f74, cheek), 0x77726b, ear ? 0.32 : muzzle);
    return mix(shade, 0x8f8468, (u > 2 ? 0.35 : 0.75) * smooth(0.04, 0.5, hollow) + (h < 0.18 ? 0.05 : 0)); // 筋肉の境・脇・内またを陰にする
  });
  // 首を下ろす姿勢（地面や水のにおいをかぐ）：肩の前から曲げる
  setPose(g, 'aPoseA', bendHead(0.17, 0.46, -40 * DEG, (p) => smooth(0.12, 0.32, p.x) * smooth(0.2, 0.34, p.y)));
  g.userData.photo = true;
  return [g];
}

export const bearKind = (c) => (c.kind === 'bear' ? bear(c) : null);
