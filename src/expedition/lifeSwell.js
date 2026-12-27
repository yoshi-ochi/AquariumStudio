import { ease } from './lifeKit.js';

/**
 * 保護区の海で、水面に浮かぶ生き物（ラッコ・休むペンギン・浮いている鳥）を波に乗せる。
 * 動きの計算は平らな水面のまま行い、描く直前に、体の前後2点の波の高さで上下と前後の傾きだけを足す。
 * ctx.waterAt(x, z, time)：波の高さ（保護区のフィールドだけが持つ。水槽では何もしない）
 */
const afloat = (m) => (m.mode === 'raft' ? m.st === 'float' || m.st === 'eat' : m.mode === 'diver' ? m.st === 'float' && m.p > 0 : m.mode === 'wade' && !!m.bird && !!m.sunk);

export function rideSwell(fish, m, ctx, dt, time) {
  const on = afloat(m);
  if (!on && !m.swell) return;
  m.swell = ease(m.swell ?? 0, +on, 2.5, dt);
  if (!on && m.swell < 0.01) return void (m.swell = 0);
  const half = m.L * 0.35;
  const [dx, dz] = [Math.cos(m.ryaw) * half, -Math.sin(m.ryaw) * half];
  const fore = ctx.waterAt(m.rx + dx, m.rz + dz, time);
  const aft = ctx.waterAt(m.rx - dx, m.rz - dz, time);
  fish.position.y += ((fore + aft) / 2 - ctx.box.surf) * m.swell;
  fish.rotation.z += Math.atan2(fore - aft, half * 2) * m.swell;
}
