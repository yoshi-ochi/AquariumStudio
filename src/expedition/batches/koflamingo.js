import * as THREE from 'three';
import { blade, loft, lump, mix, rod, wound } from '../creatureKit.js';
import { skin, skinLoft, tubeSections } from '../creatureSkin.js';
import { LIMB, diffPose, reframe, setPose, tagLimb, turnXY } from '../creaturePose.js';

/**
 * コフラミンゴ Phoeniconaias minor。参照なし型。立った高さを 1、y=0 が足の裏、+X が顔。
 * 体の作り方と姿勢（A 首を下ろして頭を逆さにする・B 両脚で立つ）は creatureSoftWader.js のベニイロフラミンゴと同じ。違う所：
 *   くちばしは暗い赤で先が黒く、下が深い竜骨形／顔の裸の皮膚も暗い赤／目は金色に紫がかった輪／体は濃いめの桃色で、翼に深紅の斑／脚は赤い／首は細く、頭が小さい
 */
const BLACK = 0x141216;
const D = Math.PI / 180;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const M = (p) => new THREE.Matrix4().setPosition(p);
/** 胴 [背x, 背y, 腹x, 腹y, 半幅] */
const BODY = [[-0.29, 0.628, -0.29, 0.61, 0.012], [-0.246, 0.662, -0.254, 0.596, 0.042], [-0.204, 0.702, -0.21, 0.592, 0.066], [-0.15, 0.742, -0.15, 0.586, 0.087], [-0.08, 0.777, -0.08, 0.576, 0.1],
  [-0.022, 0.792, -0.008, 0.58, 0.102], [0.028, 0.794, 0.058, 0.592, 0.095], [0.064, 0.782, 0.104, 0.612, 0.08], [0.086, 0.742, 0.142, 0.624, 0.06]];
/** 首の芯：胸から前へ出て上がり、後ろへ流れてから頭の上で前へ折れる。くちばしはほぼ真下へ垂れる */
const NECK = [[0.172, 0.698], [0.174, 0.754], [0.136, 0.8], [0.092, 0.846], [0.085, 0.9], [0.118, 0.945], [0.168, 0.951], [0.205, 0.924], [0.214, 0.894], [0.215, 0.868], [0.222, 0.842], [0.228, 0.818], [0.219, 0.794], [0.204, 0.78]];
const RB = [0.038, 0.033, 0.028, 0.025, 0.0235, 0.023, 0.0245, 0.0285, 0.033, 0.029, 0.026, 0.024, 0.016, 0.004]; // 芯から背・腹まで
const RW = [0.038, 0.032, 0.027, 0.024, 0.0225, 0.022, 0.0225, 0.0265, 0.029, 0.024, 0.0195, 0.018, 0.013, 0.004]; // 半幅
const TILT = -26 * D; // 採食のときの体の傾き
const FEED = (() => {
  const deg = [38, -22, -58, -78, -88, -94, -100, -118, -150, -172, 178, 168, 156, 146];
  const out = [NECK[0]];
  for (let i = 1; i < NECK.length; i++) {
    const l = Math.hypot(NECK[i][0] - NECK[i - 1][0], NECK[i][1] - NECK[i - 1][1]) * (i <= 7 ? 1.42 : 1);
    const a = deg[i - 1] * D - TILT;
    out.push([out[i - 1][0] + Math.cos(a) * l, out[i - 1][1] + Math.sin(a) * l]);
  }
  return out;
})();

export function koflamingo(c, { solid }) {
  const { body: pink, belly: pale, fin: crimson } = c.colors;
  const rose = mix(pink, 0xee6f8c, 0.55);
  const leg = 0xd8405a;
  const joint = 0xb02c46;
  const upper = (neck) => {
    const sk = skin([...BODY, ...tubeSections(neck, RB, RW)], { sub: 2 });
    const N = BODY.length;
    const parts = [skinLoft(sk, (u, k, j, i) => {
      if (u >= N + 11.4) return BLACK;
      if (u >= N + 9) return k <= 3 ? mix(crimson, 0x4a0c18, 0.35 + 0.3 * ((j + i) % 2)) : mix(crimson, 0x5a1020, 0.15); // 暗い赤のくちばし
      if (u >= N + 8.3 && k >= 2) return mix(crimson, 0x3a0a14, 0.4); // 目の前の裸の皮膚
      if (u > 6.4) return mix(rose, pale, (j + i) % 2 ? 0.18 : 0.32);
      if (u < 1) return mix(rose, 0xd83a5a, 0.35);
      if (k >= 6) return mix(rose, pale, 0.45);
      return (j * 3 + i) % 4 === 0 ? mix(rose, pale, 0.45) : mix(rose, pale, 0.15);
    })];
    for (const s of [-1, 1]) {
      // 翼の雨覆：深紅の斑が並ぶ
      for (let q = 0; q < 9; q++) {
        const [r, k] = [Math.floor(q / 3), q % 3];
        const u = 6 - k * 1.35 - 0.5 * r;
        const a = s * (58 + r * 19) * D;
        const p0 = sk.at(u, a, 0.006).p;
        const p1 = sk.at(u - 0.8, a, 0.009).p;
        const p2 = sk.at(u - 1.6, a, 0.006).p;
        parts.push(blade([p0, p1, p2].map((p) => p.toArray()), [0.012, 0.019, 0.004], 0.0022, [0, 1, 0], () => (q % 2 ? mix(crimson, 0xe03a58, 0.7) : mix(rose, 0xd83a5a, 0.4))));
      }
      // 肩羽：背から後ろへ流れ、尾を越えて垂れる
      for (let q = 0; q < 4; q++) {
        const a = (20 + q * 15) * D;
        const p0 = sk.at(5.6 - q * 0.7, s * a, 0.004).p;
        const end = V(p0.x - 0.34 + q * 0.03, 0.648 - q * 0.02, s * (0.035 + q * 0.012));
        const mid = p0.clone().lerp(end, 0.55).add(V(0, 0.035, s * 0.02));
        parts.push(blade([p0.toArray(), mid.toArray(), end.toArray()], [0.018, 0.03, 0.006], [0.006, 0.005, 0.003], [0, -Math.sin(a) * 0.5, s], () => (q % 2 ? mix(pale, rose, 0.85) : mix(pale, rose, 0.6))));
      }
      parts.push(blade([[-0.19, 0.636, s * 0.092], [-0.29, 0.622, s * 0.068], [-0.375, 0.61, s * 0.03]], [0.022, 0.02, 0.007], [0.005, 0.004, 0.003], [0, 1, 0], () => BLACK)); // 黒い風切羽
      parts.push(blade([[-0.27, 0.64, s * 0.02], [-0.36, 0.612, s * 0.03], [-0.42, 0.578, s * 0.035]], [0.02, 0.018, 0.005], [0.004, 0.004, 0.002], [0, 0.3, s], () => mix(rose, 0xd83a5a, 0.3)));
      // 目：金色に、紫がかった暗い輪
      const e = sk.at(N + 7.9, s * 66 * D, 0);
      const ball = (r, hex, out) => lump(solid, r, hex, M(e.p.clone().addScaledVector(e.n, out)));
      parts.push(ball(0.0098, 0x5a1a38, -0.003), ball(0.0078, 0xf0b428, 0.0015), ball(0.0038, BLACK, 0.0074));
    }
    return parts;
  };
  const parts = upper(NECK);
  diffPose(parts, upper(FEED), 'aPoseA', (p) => turnXY(p, -0.04, 0.6, TILT));
  const legs = parts.length;
  // 立つ脚：すね → かかと → ふしょ → 水かきのある足
  const HIP = [-0.04, 0.6, 0.02];
  const heel = [-0.06, 0.322, 0.012];
  const foot = [-0.04, 0.014, 0.012];
  const knob = (p) => solid(new THREE.SphereGeometry(1, 6, 4).scale(0.0145, 0.019, 0.0135), joint, M(V(...p)));
  parts.push(rod(solid, 0.012, 0.009, HIP, heel, leg, 6), rod(solid, 0.009, 0.008, heel, foot, leg, 6), knob(heel));
  const wide = (dx, w, y) => [[foot[0] + dx, y, foot[2] - w], [foot[0] + dx, y, foot[2] + w], [foot[0] + dx, 0.001, foot[2] + w], [foot[0] + dx, 0.001, foot[2] - w]];
  parts.push(loft([wide(-0.012, 0.008, 0.012), wide(0.04, 0.026, 0.008), wide(0.08, 0.044, 0.004)], () => joint));
  for (const dz of [-0.04, 0, 0.04]) parts.push(rod(solid, 0.0055, 0.004, [foot[0], 0.01, foot[2] + dz * 0.1], [foot[0] + (dz ? 0.082 : 0.09), 0.005, foot[2] + dz], leg, 4));
  parts.push(rod(solid, 0.0045, 0.003, foot, [foot[0] - 0.028, 0.004, foot[2]], leg, 4));
  // たたんだ脚：かかとを後ろへ引き、閉じた足先を垂らす
  const K1 = [-0.06, 0.61, -0.035];
  const h2 = [-0.172, 0.588, -0.035];
  const a2 = [-0.075, 0.532, -0.035];
  const folded = parts.length;
  parts.push(rod(solid, 0.012, 0.0095, K1, h2, leg, 6), rod(solid, 0.009, 0.008, h2, a2, leg, 6), knob(h2));
  parts.push(blade([a2, [-0.07, 0.494, -0.035], [-0.068, 0.455, -0.035]], [0.012, 0.016, 0.006], [0.008, 0.007, 0.004], [1, 0, 0], () => joint));
  const z1 = -0.022;
  const [T, H, F] = [[-0.04, 0.6, -0.02], [-0.06, 0.322, z1], [-0.04, 0.014, z1]];
  const sub = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = (a, b) => Math.hypot(...sub(a, b));
  const down = [
    reframe(K1, sub(K1, h2), [0, 0, 1], T, sub(T, H), [0, 0, 1], len(T, H) / len(K1, h2)),
    reframe(h2, sub(h2, a2), [0, 0, 1], H, sub(H, F), [0, 0, 1], len(H, F) / len(h2, a2)),
    reframe(h2, [1, 0, 0], [0, 0, 1], H, [1, 0, 0], [0, 0, 1]),
    reframe(a2, [0, -1, 0], [1, 0, 0], [F[0] - 0.005, 0.006, z1], [1, 0, 0], [0, 0, 1], 1),
  ];
  const weight = (p) => Math.min(1, Math.max(0, (0.6 - p.y) / 0.59));
  parts.forEach((g, i) => {
    if (i < legs) return;
    if (i < folded) return void tagLimb(g, LIMB.LEG, weight);
    const to = down[i - folded];
    setPose(g, 'aPoseB', to);
    tagLimb(g, LIMB.LEG_R, (p) => (to(p), weight(p)));
  });
  wound(parts);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}
