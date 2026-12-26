import { mix, paint, smooth } from './paint85.js';
import armadilloSkin from './armadillo.skin.js';
import lesserpandaSkin from './lesserpanda.skin.js';
import meerkatSkin from './meerkat.skin.js';
import namakemonoSkin from './namakemono.skin.js';
import parmawallabySkin from './parmawallaby.skin.js';
import prairiedogSkin from './prairiedog.skin.js';
import waokitsunezaruSkin from './waokitsunezaru.skin.js';
import yamaarashiSkin from './yamaarashi.skin.js';

/**
 * 第85弾の哺乳類の色（1）。形は <id>.body.mjs（骨格 → 筋肉 → 1枚の皮）と <id>.skin.js（書き出し）、数値と出典は docs/model/batches/85.md。
 * 部品の番号は quad85.mjs の R、皮の区分（zone）は <id>.body.mjs の zones。
 */

/** レッサーパンダ：赤褐の背と、黒褐の腹・あし。顔と耳のふちは白く、目の下から赤い筋。尾は赤と淡黄の輪 */
export function lesserpanda(c) {
  const [body, black, pale] = [mix(c.colors.body, 0x8a3a1c, 0.35), c.colors.belly, c.colors.fin]; const white = 0xf6ead6;
  return paint(lesserpandaSkin, (p, q, down, zone) => {
    if (zone === 1) return mix(black, body, 0.12 * (1 - down));
    if (zone === 2) return white;
    if (zone === 3) return mix(body, 0x8a2e14, 0.45);
    return mix(mix(body, 0xd07038, 0.35 * smooth(0.45, 0.1, down)), 0x8a3416, 0.35 * smooth(0.5, 0.9, down));
  }, { 6: 0x5a2216, 7: white, 8: (p) => mix(body, 0x8a3416, 0.2 * p.h), 9: (p) => mix(pale, 0xd89a5c, 0.55), 10: 0x46221a }, { light: 0xe8b080 });
}

/** ミーアキャット：淡い黄褐色。顔は白く、目のまわり・耳・尾の先が黒い */
export function meerkat(c) {
  const [body, belly, dark] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(meerkatSkin, (p, q, down, zone) => {
    if (zone === 1) return dark;
    if (zone === 2) return mix(0xf0e8da, body, 0.35 * smooth(-0.5, -4, q[1]));
    let k = mix(mix(body, 0xa88a60, 0.3 * (1 - down)), belly, 0.7 * smooth(0.55, 0.95, down));
    k = mix(k, belly, 0.35 * (1 - smooth(0.02, 0.1, p.y)));
    if (q[0] > 1 && p.y > 0.2) k = mix(k, 0xb89a70, 0.5);
    return k;
  }, { 6: dark, 7: dark, 8: (p) => mix(body, 0xd8bc8c, 0.3 * p.h), 9: dark, 16: 0x8a6a48 });
}

/** フタユビナマケモノ：灰褐の長い毛。顔は淡く、目から鼻が暗い。手足の先は暗い褐色 */
export function namakemono(c) {
  const [body, belly, dark] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(namakemonoSkin, (p, q, down, zone) => {
    if (zone === 1) return mix(belly, 0xe0cca8, 0.4 * (1 - down));
    if (zone === 2) return mix(0x7a5a4a, dark, 0.3);
    const k = mix(mix(body, 0x8f8a5e, 0.22 * (1 - down) * (0.4 + p.h)), belly, 0.35 * smooth(0.5, 0.95, down));
    return mix(k, dark, 0.45 * (1 - smooth(0.02, 0.09, p.y)) * smooth(0.12, 0.2, Math.abs(p.z)));
  }, { 5: 0xd2c4a2, 12: (p) => mix(body, dark, 0.15 + 0.25 * p.h), 13: (p) => mix(body, belly, 0.3 + 0.3 * p.h), 20: 0x7e5a50 }, { grain: 0.08 });
}

/** ミツオビアルマジロ：黄褐〜暗褐の甲。板の1枚ずつに濃淡をつけ、帯の境を暗く落とす */
export function armadillo(c) {
  const [body, belly, dark] = [c.colors.body, c.colors.belly, c.colors.fin];
  const plate = (k) => (p) => mix(mix(body, 0xb09670, k * smooth(0.12, 0.38, p.y)), dark, 0.25 * p.h);
  return paint(armadilloSkin, (p, q, down, zone) => {
    if (zone === 1) return mix(body, dark, 0.2);
    return mix(mix(0xa08a74, belly, 0.4 * smooth(0.45, 0.9, down)), dark, q[0] > -0.5 ? 0 : 0.12);
  }, { 5: 0xd8c8a4, 6: 0x9a7a66, 7: 0xc09a86, 8: (p) => mix(body, dark, 0.2 + 0.2 * p.h), 12: plate(0.7), 13: plate(0.15), 15: 0x8a7a62, 16: mix(dark, 0x2a2018, 0.45), 20: 0xa88074 });
}

/** ワオキツネザル：灰の体、白い腹と顔、黒い目のまわりと鼻づら。尾は白と黒の輪 */
export function waokitsunezaru(c) {
  const [body, belly, black] = [c.colors.body, c.colors.belly, c.colors.fin];
  const limb = (p, down) => mix(mix(body, 0xb4ada2, 0.5 * (1 - down)), belly, 0.55 * (1 - smooth(0.03, 0.13, p.y)));
  return paint(waokitsunezaruSkin, (p, q, down, zone) => {
    if (zone === 1) return black;
    if (zone === 2 || zone === 5) return belly;
    if (zone === 3) return mix(body, 0x3c3836, 0.72);
    if (zone === 4) return 0x4a4644;
    if (p.y < 0.15) return limb(p, down);
    return mix(mix(body, 0x8a7f72, 0.35 * smooth(0.5, 0.1, down)), belly, 0.4 * smooth(0.6, 0.95, down));
  }, { 6: belly, 7: 0xc8b0a4, 8: belly, 9: black, 18: 0xe08a1e, 21: (p) => mix(belly, body, 0.35 + 0.2 * p.h) }, { light: 0xe8e4dc });
}

/** パルマワラビー：赤みのある褐色。のど・胸は白く、ほおに白い筋、背の前半に暗い筋 */
export function parmawallaby(c) {
  const [body, belly, dark] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(parmawallabySkin, (p, q, down, zone) => {
    if (zone === 1) return mix(belly, 0xb8a898, 0.35 * smooth(0.28, 0.1, p.y));
    if (zone === 2) return mix(dark, 0x3a281e, 0.55);
    let k = mix(mix(body, 0x8f6a50, 0.35 * (1 - down)), 0x9a8472, 0.35 * smooth(0.55, 0.95, down));
    k = mix(k, 0x4e3a2e, 0.55 * (1 - smooth(0.03, 0.12, p.y)));
    if (q[0] > 8) k = mix(k, 0x4a362a, 0.35);
    return k;
  }, { 6: mix(body, dark, 0.4), 7: 0xc09a86, 8: (p) => mix(dark, 0x3c2c24, 0.35 + 0.2 * p.h), 9: 0xe8e0d4, 17: 0xf2ebe0, 21: 0x4a372c });
}

/** オグロプレーリードッグ：黄褐の体、淡い腹。目のまわりと口元が淡く、尾の先が黒い */
export function prairiedog(c) {
  const [body, belly, dark] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(prairiedogSkin, (p, q, down, zone) => {
    if (zone) return mix(belly, 0xf2ece2, zone === 1 ? 0.75 : 0.3 + 0.15 * p.h);
    return mix(mix(body, 0x9c7448, 0.4 * smooth(0.5, 0.05, down) * (0.5 + p.h * 0.5)), belly, 0.35 * smooth(0.6, 0.95, down));
  }, { 6: mix(body, 0x8a6440, 0.5), 7: 0xa88460, 8: body, 9: dark });
}

/** オマキヤマアラシ：暗い褐色の毛に、根元が暗く先の白いとげ。大きな桃色の鼻、灰色の腹、とげの無い尾 */
export function yamaarashi(c) {
  const [body, belly, pale] = [c.colors.body, c.colors.belly, c.colors.fin];
  return paint(yamaarashiSkin, (p, q, down, zone) => {
    if (zone === 1) return mix(0xd49a8e, 0xb87a70, 0.6 * down);
    if (zone === 2) return mix(belly, body, 0.35 * p.h);
    return mix(body, belly, 0.22 * smooth(0.5, 0.95, down));
  }, { 8: (p) => mix(body, 0x6a5c50, 0.3 + 0.3 * p.h), 9: 0x86766a, 12: (p) => mix(body, 0x2c2420, 0.5 * p.h), 13: (p) => mix(pale, 0xfaf4e6, p.h), 20: 0xb88a80 });
}
