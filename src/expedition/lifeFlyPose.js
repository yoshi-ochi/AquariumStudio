import { clamp } from './lifeKit.js';
import { buildCreature } from './creatureBuilder.js';
import { flyForm } from './creatureBirdFly.js';

/** 飛んでいる間の描く位置・向き（social と zoneKeep の代わり） */
export function flyPlace(m) {
  Object.assign(m, { px: m.rx ?? m.x, py: m.ry ?? m.y, pz: m.rz ?? m.z, rx: m.x, ry: m.y, rz: m.z, ryaw: m.yaw, rpitch: m.pitch });
}

/** 立つ形と飛ぶ形を入れ替え、翼の姿勢をシェーダーへ渡す（stepMotion の終わり） */
export function dressWings(fish, m) {
  if (!m.wing) return;
  const on = !!m.fly;
  m.tint = fish.userData.variant ?? null; // アルビノなどの色
  if (on && !m.wingsOn) {
    m.wings ??= buildCreature(flyForm(m.c), m.tint);
    const u = m.wings.userData.uni;
    for (const k of Object.keys(u)) if (k.startsWith('uCau')) u[k] = fish.userData.uni[k]; // 水槽の水紋の値を共有する
    if (!m.wings.parent) fish.add(m.wings);
  }
  if (on !== !!m.wingsOn) {
    for (const o of fish.children) o.visible = (o === m.wings) === on;
    m.wingsOn = on;
  }
  if (!on) return;
  const f = m.fly;
  const s = Math.sin(f.ph);
  const lag = Math.sin(f.ph - 1.15);
  // 打ち下ろしは広げたまま、打ち上げは手首を曲げて少したたむ。大きな鳥ほど振れは小さい
  const swing = clamp(0.78 - 0.1 * m.wing.span, 0.42, 0.78);
  const lift = 1 - f.beat;
  const rising = Math.max(0, Math.cos(f.ph)) * f.beat;
  m.wings.userData.uni.uPose.value.set(
    f.beat * (swing * s + 0.08) + clamp(lift, 0, 1) * (f.hold ?? 0.06),
    f.beat * (0.42 * lag - 0.12) - clamp(lift, 0, 1) * (m.wing.style === 'soar' ? -0.05 : 0.1),
    clamp(f.fold + 0.22 * rising, 0, 1),
    0,
  );
}
