import { mix, smooth } from './creatureKit.js';
import { mammalSkin, ROLE } from './creatureMammal.js';
import { bendHead, setPose } from './creaturePose.js';
import skin from './mammal/hokkyokuguma.js';

/**
 * ホッキョクグマ Ursus maritimus（おとなのオス）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 形は骨格 → 筋肉 → 1枚の皮の順に作る（tools/mammal/hokkyokuguma.mjs。作り方は docs/model/mammal.md）。ここでは色と首の動きだけを決める。
 * 全長（鼻先〜尾の先）を約 1、y=0 が足の裏、+X が頭。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 大きさ | オスの体長 200〜250 cm、肩の高さ 130〜160 cm | 肩の高さ 0.59（体長の比の中ほど） | Wikipedia 英語版（Polar bear） |
 * | 体つき | ヒグマより細身で首が長い。肩のこぶは低い（Wikipedia）か、無い（Animal Diversity Web） | こぶは付けない | 左の2つ |
 * | 四肢 | 短めで骨が太い。ネコ科より真っすぐ。肩甲骨と骨盤が大きい | ひじ・ひざの曲がりは浅く、付け根の筋肉を厚く | Wikipedia 英語版（Bear） |
 * | 歩き方 | 足の裏をつける（蹠行性）。歩くとき前足の先が内側へ傾く | かかとまで地面に着く。前足を 9° 内へ | Animal Diversity Web・Wikipedia（Polar bear） |
 * | 顔 | 頭骨は細く平たい。鼻すじはゆるく凸（ローマンノーズ）。目は頭の上寄り、耳は小さく丸い。鼻・皮膚は黒 | 額の段差を浅く | Wikipedia（Polar bear・Bear） |
 * | 足 | 前足が後ろ足より幅広い。爪は5本、短く鋭いかぎ形 | 前足の幅 0.12（29 cm）・後ろ足 0.106 | 同上 |
 * | 尾 | 76〜126 mm | 約 0.05 | Wikipedia（Polar bear） |
 * | 色 | 毛は白〜黄み | 背は白、腹の側はクリーム色 | 同上 |
 *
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
  const g = mammalSkin(skin, (role, { x, y, z, n, h, hollow }) => {
    if (role !== ROLE.FUR) return SOLID[role];
    const down = 0.5 - n.y * 0.5; // 上向きの面 0 → 下向きの面 1
    const k = mix(mix(light, fur, smooth(0.1, 0.55, down)), cream, 0.55 * smooth(0.5, 0.95, down) + 0.3 * (1 - smooth(0.02, 0.3, y)));
    const muzzle = 0.22 * smooth(0.45, 0.51, x); // 鼻づらは毛が短く、下の黒い皮膚がすける
    const inner = Math.abs(z) > 0.045 && y > 0.5 && x > 0.325 && n.x > 0.35 ? 0.35 : 0; // 耳の中
    return mix(mix(k, 0x8d857a, muzzle + inner), 0x8f8468, (x > 0.27 ? 0.35 : 0.75) * smooth(0.04, 0.5, hollow) + (h < 0.18 ? 0.05 : 0)); // 筋肉の境・脇・内またを陰にする
  });
  // 首を下ろす姿勢（地面や水のにおいをかぐ）：肩の前から曲げる
  setPose(g, 'aPoseA', bendHead(0.17, 0.43, -40 * DEG, (p) => smooth(0.12, 0.32, p.x) * smooth(0.2, 0.34, p.y)));
  g.userData.photo = true;
  return [g];
}

export const bearKind = (c) => (c.kind === 'bear' ? bear(c) : null);
