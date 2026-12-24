import { mix, smooth } from './creatureKit.js';
import { mammalSkin, ROLE } from './creatureMammal.js';
import capybara from './mammal/kapibara.js';
import beaver from './mammal/amerikabiibaa.js';
import platypus from './mammal/kamonohashi.js';
import otter from './mammal/kotsumekawauso.js';
import { swimTuck } from './mammalSwim.js';

/**
 * 水辺の小型の哺乳類：カピバラ・アメリカビーバー・カモノハシ・コツメカワウソ。参照なし型。
 * 形と、調べた数値・出典の表は tools/mammal/<id>.mjs（骨格 → 筋肉 → 1枚の皮。作り方は docs/model/mammal.md）。ここでは色だけを決める。
 * 面の役は tools/mammal/kit.mjs の R：5 水かきと指、6・7 尾（うろこは2色）、8 切歯、9・10・13 くちばし（上・下・ふち）、11 ひげ、12 けづめ。
 */
const DEG = Math.PI / 180;
const SOLID = { [ROLE.BLACK]: 0x231d1b, [ROLE.EYE]: 0x140f0d, [ROLE.GLINT]: 0xf2f2f2, [ROLE.RIM]: 0x33281f };

/** fur(点, 頭の位置 [u, v, w] cm, 下向きの度合い 0〜1) → 毛の色。parts(役, 点) → 部品の色 */
function paint(data, fur, parts = () => null) {
  const [hx, hy, tilt, cm] = data.head; const [c, s] = [Math.cos(tilt * DEG), Math.sin(tilt * DEG)];
  const g = mammalSkin(data, (role, p) => {
    const part = parts(role, p) ?? SOLID[role];
    if (part != null) return part;
    const [a, b] = [(p.x - hx) / cm, (p.y - hy) / cm];
    const col = fur(p, [a * c + b * s, -a * s + b * c, Math.abs(p.z) / cm], 0.5 - p.n.y * 0.5);
    // 筋肉の境・脇・内または陰にし、面ごとに少しむらを付けて毛並みに見せる
    return mix(mix(col, 0x1e140e, 0.45 * smooth(0.06, 0.55, p.hollow)), p.h < 0.5 ? 0x140d08 : 0xd8b890, p.y > 0 ? 0.035 : 0);
  });
  g.userData.photo = true;
  return [g];
}
/** 頭の上の点 (u, v, w) cm からの距離 */
const near = ([u, v, w], cu, cv, cw) => Math.hypot(u - cu, v - cv, w - cw);

/** カピバラ：背は赤褐色、腹は黄褐色。目と耳のまわり・鼻づらは暗い */
const capybaraSkin = () => paint(capybara, (p, q, down) => {
  const [u, v, w] = q;
  let k = mix(mix(0x9a6638, 0x8a5830, smooth(0.1, 0.4, down)), 0xb08a54, smooth(0.5, 0.92, down));
  k = mix(k, 0x6e4426, 0.6 * (1 - smooth(0.04, 0.2, p.y))); // 脚の先
  if (u > 0 && u < 34) {
    k = mix(k, 0x5c3d2a, 0.75 * smooth(20, 26.5, u)); // 鼻づら
    k = mix(k, 0x4e3220, 0.6 * (1 - smooth(1.5, 3.6, near(q, 15.3, 10.2, 7.4)))); // 目のまわり
    if (v > 11 && w > 3 && near(q, 3.6, 15.3, 5.6) < 4.2) k = mix(k, 0x3e2a1c, 0.7); // 耳
    if (u > 17 && u < 24 && v > 11.2 && w < 2.4) k = 0x42302a; // 鼻すじの臭腺（モリージョ）
  }
  return k;
}, (role) => ({ 5: 0x4a3426, 11: 0xc8b8a0 })[role] ?? null);

/** ビーバー：赤褐色〜黒褐色。尾は黒っぽいうろこ、足と耳は暗く、切歯は橙 */
const beaverSkin = () => paint(beaver, (p, q, down) => {
  const [u, , w] = q;
  let k = mix(mix(0x6a3e22, 0x7e4e2a, smooth(0.1, 0.45, down)), 0x93704c, smooth(0.55, 0.95, down));
  k = mix(k, 0x3a281e, 0.8 * (1 - smooth(0.015, 0.06, p.y))); // 足
  if (u > 0) {
    k = mix(k, 0x8a6440, 0.45 * smooth(9, 13, u) * smooth(0.3, 0.7, down)); // 鼻づらの下
    if (w > 2.5 && near(q, 3.4, 8.4, 4.6) < 2.4) k = 0x3c281e; // 耳
  }
  return k;
}, (role) => ({ 5: 0x3a2e2a, 6: 0x363230, 7: 0x46403c, 8: 0xd2761e, 11: 0xc2b29a })[role] ?? null);

/** カモノハシ：背は焦げ茶、腹は灰色がかったクリーム。目のそばに淡い斑。くちばしは青灰色 */
const platypusSkin = () => paint(platypus, (p, q, down) => {
  let k = mix(mix(0x50321f, 0x63422b, smooth(0.15, 0.45, down)), 0xb8a68a, smooth(0.55, 0.85, down));
  k = mix(k, 0x3c2a20, 0.6 * (1 - smooth(0.012, 0.045, p.y)));
  if (q[0] > 1) k = mix(k, 0xb09c7c, 0.8 * (1 - smooth(0.3, 0.95, near(q, 3.35, 1.3, 2.55)))); // 目の斑
  return k;
}, (role, p) => (role === 10 ? (p.h < 0.45 ? 0x8f7670 : 0x6e5c5a) : ({ 5: 0x4a3830, 6: 0x46301f, 7: 0x553c2a, 9: 0x57555e, 12: 0xd4c8aa, 13: 0x3e3b42 })[role] ?? null));

const tucked = (hip, parts) => (parts.forEach((g) => swimTuck(g, hip)), parts);

/** コツメカワウソ：濃い茶色。頬・あご・のど・胸は白っぽい。水中では脚をたたむ（mammalSwim.js） */
const otterSkin = () => tucked([0.165, 0.13, -0.09, 0.12], paint(otter, (p, q, down) => {
  const [u, v] = q;
  let k = mix(mix(0x684632, 0x74503a, smooth(0.1, 0.45, down)), 0x93775e, smooth(0.55, 0.95, down));
  k = mix(k, 0x4a362a, 0.7 * (1 - smooth(0.012, 0.045, p.y)));
  // 白っぽい所：頭では口の上の少し上より下、首から胸は下の面
  const face = u > 0 && u < 14 ? smooth(1.6, 0.2, v) * smooth(0, 3, u) : 0;
  const throat = smooth(0.22, 0.3, p.x) * smooth(0.42, 0.62, down) * smooth(0.09, 0.14, p.y);
  return mix(k, 0xd9ccb2, Math.max(face, throat) * 0.92);
}, (role) => ({ 5: 0x5a463a, 11: 0xe2d8c4 })[role] ?? null));

const SKINS = { capybara: capybaraSkin, beaver: beaverSkin, platypus: platypusSkin, smallotter: otterSkin };

export const amphiMammalKind = (c) => SKINS[c.kind]?.() ?? null;
