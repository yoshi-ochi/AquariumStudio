import { mix, smooth } from '../creatureKit.js';
import { mammalSkin, ROLE } from '../creatureMammal.js';

/**
 * 第73弾の哺乳類（オオカワウソ・コビトカバ）の色付けの共通部分。creatureSoftAmphiMammal.js の paint を、陰の色とむらを選べる形に直したもの。
 *   skin(点, 頭の位置 [u, v, w] cm, 下向きの度合い 0〜1) → 皮の色。parts(役, 点) → 部品の色。shade 陰の色、grain 面ごとのむらの強さ
 */
const DEG = Math.PI / 180;
const SOLID = { [ROLE.BLACK]: 0x1d1816, [ROLE.EYE]: 0x140f0d, [ROLE.GLINT]: 0xf2f2f2, [ROLE.RIM]: 0x2a211b };

export function paint(data, skin, { parts = {}, shade = 0x1a120d, light = 0xd8b890, grain = 0.035 } = {}) {
  const [hx, hy, tilt, cm] = data.head;
  const [c, s] = [Math.cos(tilt * DEG), Math.sin(tilt * DEG)];
  const g = mammalSkin(data, (role, p) => {
    const part = parts[role] ?? SOLID[role];
    if (part != null) return part;
    const [a, b] = [(p.x - hx) / cm, (p.y - hy) / cm];
    const col = skin(p, [a * c + b * s, -a * s + b * c, Math.abs(p.z) / cm], 0.5 - p.n.y * 0.5);
    return mix(mix(col, shade, 0.45 * smooth(0.06, 0.55, p.hollow)), p.h < 0.5 ? shade : light, grain);
  });
  g.userData.photo = true; // 濃い色が、陰影で橙や緑に濁らないように
  return [g];
}
/** 頭の上の点 (u, v, w) cm からの距離 */
export const near = ([u, v, w], cu, cv, cw) => Math.hypot(u - cu, v - cv, w - cw);
