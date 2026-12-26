import { mix, paint, smooth } from './paint85.js';
import hokkyokugitsuneSkin from './hokkyokugitsune.skin.js';
import malaybakuSkin from './malaybaku.skin.js';
import maraSkin from './mara.skin.js';
import sitatungaSkin from './sitatunga.skin.js';
import sunadorinekoSkin from './sunadorineko.skin.js';
import tenguzaruSkin from './tenguzaru.skin.js';
import tonakaiSkin from './tonakai.skin.js';

/** 第85弾の哺乳類の色（2）。書き方は color85a.js の先頭 */

/** マーラ：灰褐の背、橙のほお、白い腹。腰は黒く、その下に白い帯 */
export function mara(c) {
  const [body, belly, dark] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(maraSkin, (p, q, down, zone) => {
    if (zone === 1 || zone === 2) return mix(belly, 0xf8f4ea, zone === 2 ? 0.7 : 0.2);
    if (zone === 3) return dark;
    if (zone === 4) return mix(0xb8885a, belly, 0.45 * smooth(-1.5, -4.5, q[1]));
    const k = mix(mix(body, 0x746858, 0.35 * (1 - down) * (0.5 + p.h * 0.5)), 0xb08a62, 0.5 * smooth(0.45, 0.8, down));
    return mix(k, 0xa88c6c, 0.6 * (1 - smooth(0.1, 0.24, p.y)));
  }, { 6: mix(body, dark, 0.2), 7: 0xc4a48c, 20: 0x9a7a6a });
}

/** ホッキョクギツネ（冬毛）：全身が白い。鼻・目・爪だけ黒い */
export function hokkyokugitsune(c) {
  const [body, belly] = [c.colors.body, c.colors.belly];
  const snow = (p, down = 0) => mix(mix(mix(body, belly, 0.5), 0xc4ced8, 0.34), 0xa9b6c4, 0.2 * p.h + 0.3 * smooth(0.4, 1, down)) /* 真っ白にすると面の陰影が飛ぶ */;
  return paint(hokkyokugitsuneSkin, (p, q, down) => snow(p, down), { 4: 0x3a3230, 5: 0x5a5856, 6: (p) => mix(body, 0xd8dade, 0.4 * p.h), 7: 0xcfc4bf, 8: (p) => snow(p, 0.3) }, { shade: 0x8d9aa8, light: 0xffffff, deep: 0.5 });
}

/** トナカイ：灰褐の体。首とのどの長い毛、尻、鼻先が白い。枝角は褐色で先が淡い */
export function tonakai(c) {
  const [body, belly, dark] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(tonakaiSkin, (p, q, down, zone) => {
    if (zone) return mix(belly, 0xf4efe6, 0.55 * (1 - down) + 0.2 * p.h);
    let k = mix(mix(body, 0x8d7a68, 0.35 * (1 - down)), belly, 0.4 * smooth(0.65, 0.98, down));
    k = mix(k, dark, 0.45 * (1 - smooth(0.1, 0.3, p.y)));
    return q[0] > 10 ? mix(k, dark, 0.35) : k;
  }, { 6: mix(body, dark, 0.3), 7: 0xc9bbaa, 10: (p) => mix(0x8a6a4a, 0x6e5238, p.h), 11: 0xd8c6a4, 14: (p) => mix(dark, body, 0.25 * p.h) });
}

/** スナドリネコ：オリーブ灰の体に黒褐の斑の列。額から首へ筋、尾に輪 */
export function sunadorineko(c) {
  const [body, belly, dark] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(sunadorinekoSkin, (p, q, down, zone) => {
    if (zone) return mix(belly, 0xf4eee0, zone === 2 ? 0.6 : 0.1);
    return mix(mix(body, 0x746e52, 0.35 * smooth(0.45, 0.05, down)), belly, 0.35 * smooth(0.6, 0.95, down));
  }, { 6: dark, 7: 0xcdbfae, 8: body, 9: dark, 16: dark, 18: 0xb8a850 }, { shade: 0x1e1c12, light: 0xd8d0ac });
}

/** マレーバク：前と後ろあしは黒、胴の後ろ半分は灰白。耳の先が白い */
export function malaybaku(c) {
  const [body, belly, dark] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(malaybakuSkin, (p, q, down, zone) => {
    if (zone === 1) return mix(belly, 0xb8b8b4, 0.4 * smooth(0.5, 0.95, down));
    return mix(mix(body, 0x3a383c, 0.5 * (1 - down)), dark, 0.4 * p.h);
  }, { 4: 0x5c5456, 6: dark, 7: 0x6a6062, 15: 0x4a4644, 17: 0xf0f0ea }, { shade: 0x0c0b0d, light: 0x8a888c });
}

/** テングザル（オス）：橙褐の背、赤褐の頭と肩、灰の四肢と尾、淡い腹、はだ色の顔と大きな鼻 */
export function tenguzaru(c) {
  const [body, belly, grey] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(tenguzaruSkin, (p, q, down, zone) => {
    if (zone === 1 || (!zone && p.y < 0.15)) return mix(grey, 0xa49c92, 0.4 * (1 - down));
    if (zone === 2) return mix(belly, 0xd8b48a, 0.25 * p.h);
    if (zone === 3) return mix(body, 0x8a3c1e, 0.68);
    if (zone === 4) return mix(0xd29478, 0xb87460, 0.55 * smooth(0.45, 0.95, down) + 0.25 * smooth(13.5, 16.5, q[0]));
    if (zone === 5) return mix(belly, 0xe8e4da, 0.6);
    return mix(mix(body, 0xc8844e, 0.35 * (1 - down)), belly, 0.3 * smooth(0.6, 0.95, down));
  }, { 4: 0x6a4436, 8: (p) => mix(0xb4aca2, grey, 0.4 * p.h), 20: 0xc08a70, 21: 0x6e655e });
}

/** シタツンガ（オス）：暗い褐色。体に白い横すじと斑、のどと胸に白い斑、らせんの角 */
export function sitatunga(c) {
  const [body, belly, dark] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(sitatungaSkin, (p, q, down, zone) => {
    if (zone) return mix(belly, 0xf0e6d8, 0.4);
    let k = mix(mix(body, 0x8a6244, 0.35 * (1 - down)), dark, 0.35 * smooth(0.55, 0.95, down));
    k = mix(k, dark, 0.5 * (1 - smooth(0.12, 0.34, p.y)));
    return q[0] > 14 ? mix(k, dark, 0.4) : k;
  }, { 6: mix(body, dark, 0.3), 7: 0xc8ac94, 8: body, 9: dark, 10: (p) => mix(0x5a4636, 0x3e3026, p.h), 11: 0xd8c49c, 14: (p) => mix(dark, 0x6a4a34, 0.3 * p.h), 17: 0xf0e8da });
}
