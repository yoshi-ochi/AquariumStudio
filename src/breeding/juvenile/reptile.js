import { Mesh, both, lerp, lerp3, mix } from './kit.js';
import { skin, eyesOn, mouthOn, leg, flipZ } from './skin.js';
import { FIN } from '../../expedition/finTag.js';
import { LIMB } from '../../expedition/creaturePose.js';

const gait = (s, front) => ((s > 0) === front ? LIMB.LEG : LIMB.LEG_R);

/** オタマジャクシ。c [背, 体側, 腹] / fin 尾びれの色・finSpot / fat 体の太さ / tail 尾の長さ・th 尾びれの高さ / legs 後ろ脚の色（あれば） / eye 半径・ex 目の位置（v） */
export function tadpole(c, S) {
  const m = new Mesh();
  const f = S.fat ?? 0.15;
  const tl = S.tail ?? 0.56;
  const bx = 0.5 - (1 - tl);
  const sk = skin(m, [[-0.5, 0, 0.004, 0.004, 0.004], [bx - tl * 0.45, 0, f * 0.2, f * 0.2, f * 0.14], [bx - 0.02, 0, f * 0.42, f * 0.45, f * 0.36], [bx + 0.09, 0, f * 0.86, f * 0.95, f * 0.95], [bx + 0.22, 0, f * 0.95, f, f * 1.12], [0.42, 0, f * 0.72, f * 0.72, f * 0.9], [0.5, 0, f * 0.28, f * 0.26, f * 0.4]], S);
  const th = S.th ?? 0.12;
  const xs = [0.03, -0.1, -0.24, -0.38, -0.5].map((x) => x + (bx + 0.06));
  const X = xs.map((x, i) => (i === 4 ? -0.5 : Math.max(-0.49, x)));
  const k = [0.1, 0.9, 1, 0.66, 0.05];
  for (const [s, kind, w] of [[1, FIN.DORSAL, 1], [-1, FIN.ANAL, 0.85]]) m.strip(X.map((x) => [x, s * 0.012, 0]), X.map((x, i) => [x - 0.02, s * (0.02 + th * k[i] * w), 0]), S.fin, kind);
  if (S.finSpot) for (let i = 0; i < 7; i++) both((s) => { const x = lerp(X[1], X[3], i / 6); const y = (i % 2 ? 1 : -1) * th * 0.55; m.ball([x, y, s * 0.003], [0.016, 0.016, 0.002], S.finSpot, { n: 5, m: 2 }); });
  eyesOn(m, sk, [S.et ?? 0.88, S.ex ?? 0.3, S.eye ?? 0.03], { iris: S.iris ?? 0xc8a050 });
  mouthOn(m, sk, 0.965, 0.6, mix(sk.hexAt(0.95, 0.6), 0x201008, 0.6), 0.05);
  if (S.legs) both((s) => leg(m, flipZ([[bx + 0.03, -f * 0.3, f * 0.4], [bx - 0.03, -f * 0.6, f * 1.25], [bx - 0.12, -f * 0.75, f * 0.9]], s), [0.026, 0.02, 0.012], S.legs, { toes: 3, toe: 0.045, dir: [-1, 0, s * 0.4], n: 4 }));
  return { parts: [m.build()], mode: 0, opacity: S.op ?? 1 };
}

/**
 * 有尾類の幼生・幼体。gill 外鰓の色（あれば3対）・gillL 長さ / fin 尾びれの色・finH / slim 胴の太さ / legs 脚の色・legL 長さ・hind 後ろ脚の有無 / toes
 * 泳ぐ姿勢（mode 0）。stand なら足が y=0
 */
export function newt(c, S) {
  const m = new Mesh();
  const f = S.slim ?? 0.062;
  const hw = S.headW ?? f * 1.45;
  const y = S.stand ? f + 0.055 : 0;
  const long = S.trunk ?? 1; // 胴の長さ（ホライモリは長い）
  const h0 = lerp(0.3, 0.36, long - 1);
  const sk = skin(m, [[-0.5, y - (S.stand ? 0.05 : 0), 0.003, 0.003, 0.003], [-0.3, y - (S.stand ? 0.03 : 0), f * 0.42, f * 0.42, f * 0.3], [-0.12, y - 0.004, f * 0.75, f * 0.75, f * 0.7], [0.04, y, f, f, f * 1.05], [0.18, y, f * 0.95, f * 0.95, f], [h0 - 0.05, y, f * 0.85, f * 0.8, f * 0.85], [h0 + 0.05, y + 0.004, f * 1.02, f * 0.85, hw], [0.44, y, f * 0.72, f * 0.62, hw * 0.88], [0.5, y - 0.006, f * 0.3, f * 0.28, hw * 0.42]], S);
  if (S.fin != null) {
    const H = S.finH ?? 0.055;
    const top = [[S.finTo ?? 0.2, 0.05], [0, 0.55], [-0.2, 0.95], [-0.38, 0.8], [-0.51, 0.06]];
    m.strip(top.map(([x]) => [x, y + (x > -0.1 ? f * 0.8 : f * 0.3), 0]), top.map(([x, k]) => [x - 0.01, y + (x > -0.1 ? f * 0.85 : f * 0.35) + H * k, 0]), S.fin, FIN.DORSAL);
    const low = [[-0.12, 0.05], [-0.24, 0.8], [-0.38, 0.75], [-0.51, 0.06]];
    if (!S.stand) m.strip(low.map(([x]) => [x, y - f * 0.35, 0]), low.map(([x, k]) => [x - 0.01, y - f * 0.4 - H * k * 0.8, 0]), S.fin, FIN.ANAL);
  }
  if (S.gill) for (let i = 0; i < 3; i++) both((s) => {
    const L = (S.gillL ?? 0.12) * (1 - i * 0.12);
    const o = [h0 + 0.005 - i * 0.014, y + f * (0.55 - i * 0.35), s * hw * 0.8];
    const d = [-0.62 - i * 0.06, 0.62 - i * 0.42, s * (0.62 + i * 0.12)];
    const p = [0, 0.5, 1].map((u) => [o[0] + d[0] * L * u, o[1] + d[1] * L * u + (S.stand ? 0 : 0.01 * u), o[2] + d[2] * L * u]);
    m.tube(p, [0.011, 0.009, 0.003], S.stem ?? S.gill, { n: 3 });
    for (let q = 1; q < 6; q++) { const b = lerp3(p[0], p[2], q / 6); for (const e of [1, -1]) m.sheet([b[0] + 0.008, b[1], b[2]], [b[0] - 0.008, b[1], b[2]], [b[0] - 0.02, b[1] - L * 0.2 * (1 - q * 0.1), b[2] + e * L * 0.12], S.gill); }
  });
  const lh = S.legs ?? [S.c].flat()[0];
  const L = S.legL ?? 0.1;
  for (const [x, front] of [[h0 - 0.075, true], [-0.09, false]]) if (front || S.hind !== false) both((s) => {
    const foot = S.stand ? 0 : y - f - L * 0.42;
    leg(m, flipZ([[x, y - f * 0.35, f * 0.75], [x + (front ? -0.012 : 0.012), y - f * 0.4, f + L * 0.62], [x + (front ? 0.035 : -0.03), foot + 0.008, f + L * 0.85]], s), [0.017, 0.013, 0.0085].map((r) => r * (S.legR ?? 1)), lh, { toes: S.toes ?? 4, toe: 0.034, spread: 0.75, dir: [front ? 0.8 : -0.1, 0, s], k: S.stand ? gait(s, front) : 0 });
  });
  if (S.eye) eyesOn(m, sk, [S.et ?? 0.915, S.ex ?? 0.27, S.eye], { iris: S.iris ?? 0xc8a860, k: S.pk ?? 0.7, pupil: S.pupil });
  mouthOn(m, sk, 0.93, 0.56, mix(sk.hexAt(0.95, 0.4), 0x301418, 0.55), 0.045);
  return { parts: [m.build()], mode: S.stand ? 3 : 0, opacity: S.op ?? 1 };
}

/** 子ガエル（直接発生・上陸したての子）。c [背, 体側, 腹] / legs 脚の色 / flat 平たい（コモリガエル） / pad 吸盤の色 */
export function froglet(c, S) {
  const m = new Mesh();
  const F = S.flat ?? 1;
  const y = 0.15 / F;
  const sk = skin(m, [[-0.4, y * 0.7, 0.02, 0.02, 0.03], [-0.26, y * 0.95, 0.11 / F, 0.09 / F, 0.15], [-0.02, y * 1.25, 0.14 / F, 0.13 / F, 0.2], [0.2, y * 1.5, 0.12 / F, 0.12 / F, 0.2], [0.4, y * 1.5, 0.08 / F, 0.08 / F, 0.14 * (F > 1 ? 0.75 : 1)], [0.5, y * 1.42, 0.025, 0.025, 0.04]], S);
  const lh = S.legs;
  both((s) => {
    leg(m, flipZ([[0.16, y * 1.1, 0.16], [0.13, y * 0.75, 0.3], [0.24, 0.018, 0.29]], s), [0.045, 0.034, 0.024], lh, { toes: S.star ? 4 : 4, toe: 0.085, spread: 0.8, dir: [0.9, 0, s * 0.6], pad: S.pad ? 0.02 : 0, toeHex: S.pad ?? lh, k: gait(s, true) });
    m.tube(flipZ([[-0.25, y * 0.85, 0.1], [-0.08, y * 0.95, 0.27], [0.02, y * 0.7, 0.33]], s), [0.075, 0.066, 0.036], lh, { n: 5, k: gait(s, false) });
    m.tube(flipZ([[0.02, y * 0.75, 0.33], [-0.14, y * 0.42, 0.36], [-0.27, 0.035, 0.3]], s), [0.04, 0.042, 0.026], lh, { n: 4, k: gait(s, false) });
    leg(m, flipZ([[-0.27, 0.035, 0.3], [-0.16, 0.02, 0.38], [-0.08, 0.016, 0.44]], s), [0.026, 0.024, 0.02], lh, { toes: 4, toe: 0.13, spread: 0.55, dir: [0.7, 0, s * 0.8], web: S.web ?? lh, pad: S.pad ? 0.018 : 0, toeHex: S.pad ?? lh, k: gait(s, false) });
  });
  eyesOn(m, sk, [S.et ?? 0.77, S.ex ?? 0.2, S.eye ?? 0.055], { iris: S.iris ?? 0xd8b050 });
  mouthOn(m, sk, 0.82, 0.55, mix(sk.hexAt(0.9, 0.4), 0x201008, 0.5), 0.05);
  return { parts: [m.build()], mode: 3 };
}
