import { mix, smooth } from '../creatureKit.js';
import { mammalSkin } from '../creatureMammal.js';

/**
 * 第85弾の哺乳類の色付けの共通部分（skin73.js の paint を、塗り分けの区分と部品ごとの色を選べる形に直したもの）。
 *   skin(点, 頭の位置 [u, v, w] cm, 下向きの度合い 0〜1, 区分) → 皮の色。区分は <id>.body.mjs の zones の id（無ければ 0）
 *   parts … 部品の役（quad85.mjs の R）→ 色、または (点, 頭の位置) → 色
 */
const DEG = Math.PI / 180;
/** 部品の既定の色：1 鼻・くちびる、2 目、3 光、4 目のふち、5 爪、15 蹄、19 ひげ */
const SOLID = { 1: 0x1e1918, 2: 0x120e0d, 3: 0xf4f4f4, 4: 0x2a211c, 5: 0x3a322c, 15: 0x2a2624, 19: 0xe6e2da };

export function paint(data, skin, parts = {}, { shade = 0x1a120d, light = 0xe0c8a0, grain = 0.04, deep = 0.42 } = {}) {
  const [hx, hy, tilt, cm] = data.head;
  const [c, s] = [Math.cos(tilt * DEG), Math.sin(tilt * DEG)];
  const g = mammalSkin(data, (role, p) => {
    const [a, b] = [(p.x - hx) / cm, (p.y - hy) / cm];
    const q = [a * c + b * s, -a * s + b * c, Math.abs(p.z) / cm];
    const part = parts[role] ?? (role === 14 ? null : SOLID[role]); // 14 すねの管は皮と同じ色
    if (part != null) return typeof part === 'function' ? mix(part(p, q), p.h < 0.5 ? shade : light, grain) : part;
    const col = skin(p, q, 0.5 - p.n.y * 0.5, role >= 30 ? role - 30 : 0);
    return mix(mix(col, shade, deep * smooth(0.06, 0.55, p.hollow)), p.h < 0.5 ? shade : light, grain);
  });
  g.userData.photo = true; // 濃い色が、陰影で橙や緑に濁らないように
  return [g];
}
/** 頭の上の点 (u, v, w) cm からの距離 */
export const near = ([u, v, w], cu, cv, cw) => Math.hypot(u - cu, v - cv, w - cw);
export { mix, smooth };
