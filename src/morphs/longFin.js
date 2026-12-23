import { FIN } from '../expedition/finTag.js';

/**
 * ロングフィン（ひれ長）：背・尻・尾・腹・胸びれの頂点を、付け根から離れるほど外と後ろへ伸ばす。
 * 面は増やさない。ずらす量は位置だけで決まるので、同じ点を共有する膜・縁取りもずれずに付いてくる。
 * k … 伸ばす割合。{ dorsal, anal, caudal, pelvic, paired }（書かない部位は伸ばさない）
 */
const NAME = { [FIN.DORSAL]: 'dorsal', [FIN.ANAL]: 'anal', [FIN.CAUDAL]: 'caudal', [FIN.PELVIC]: 'pelvic', [FIN.PAIRED]: 'paired' };

export function stretchFins(parts, k) {
  const groups = new Map(); // 部位（対のひれは左右も分ける）→ 部品
  for (const g of parts) {
    const kind = g.attributes.aFin?.getX(0) ?? 0;
    if (!kind || !(k[NAME[kind]] > 0)) continue;
    const paired = kind === FIN.PAIRED || kind === FIN.PELVIC;
    g.computeBoundingBox();
    const side = paired ? Math.sign(g.boundingBox.min.z + g.boundingBox.max.z) : 0;
    const key = `${kind}:${side}`;
    if (!groups.has(key)) groups.set(key, { kind, amount: k[NAME[kind]], list: [] });
    groups.get(key).list.push(g);
  }
  for (const { kind, amount, list } of groups.values()) {
    const roots = [];
    for (const g of list) for (let i = 0; i < g.attributes.position.count; i++) {
      if (g.attributes.aFinT.getX(i) < 0.02) roots.push([g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)]);
    }
    if (!roots.length) continue;
    const dist = (x, y, z) => roots.reduce((m, r) => Math.min(m, Math.hypot(x - r[0], y - r[1], z - r[2])), Infinity);
    const cy = roots.reduce((s, r) => s + r[1], 0) / roots.length;
    let far = 1e-6;
    let half = 1e-6;
    for (const g of list) for (let i = 0; i < g.attributes.position.count; i++) {
      const p = g.attributes.position;
      far = Math.max(far, dist(p.getX(i), p.getY(i), p.getZ(i)));
      half = Math.max(half, Math.abs(p.getY(i) - cy));
    }
    for (const g of list) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
        const d = dist(x, y, z);
        const u = d / far;
        const wave = 1 + 0.16 * Math.sin((x * 1.7 + y) * 38); // 先をそろえず、ベールのように波打たせる
        const e = d * amount * wave;
        if (kind === FIN.CAUDAL) p.setXYZ(i, x - e * (0.75 + (0.55 * Math.abs(y - cy)) / half), y + (y - cy) * amount * 0.35 * u - e * 0.12 * u, z);
        else if (kind === FIN.DORSAL) p.setXYZ(i, x - e * (0.35 + 0.6 * u), y + e * 0.75, z);
        else if (kind === FIN.ANAL) p.setXYZ(i, x - e * (0.35 + 0.6 * u), y - e * 0.75, z);
        else if (kind === FIN.PELVIC) p.setXYZ(i, x - e * 0.5 * u, y - e * 0.9, z);
        else p.setXYZ(i, x - e * 0.7, y - e * 0.35, z);
      }
      p.needsUpdate = true;
    }
  }
}
