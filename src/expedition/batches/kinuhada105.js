import { V, mix, rnd, loft, feeler, ceras, finish } from '../creatureSlugLoft.js';
import { decals, ridged } from '../creatureSlugMantleParts.js';
import { gem } from '../creatureSlug.js';
import { grid } from '../creatureSlugMantleVerconia.js';

/**
 * 第105弾：キヌハダモドキ（Gymnodoris citrina）。外套の張り出しが無く、背の丸い、やや頑丈な体。
 * 透ける黄色の皮（半透明）の中に、黄橙の内臓が見える。黄土色の粒は皮の上に不透明で置く。
 * えらは低い10葉が大きな弧に並び、後ろが広く切れて、そこに肛門の突起がある。尾は全長の約1/3。目は触角の間。
 */
export function kinuhadamodoki() {
  const [out, skin] = [[], []];
  const [Y, G] = [0xf8e25c, 0xd68f1c];
  const B = loft(skin, {
    w: [[0, 0.078], [0.04, 0.1], [0.15, 0.11], [0.4, 0.136], [0.62, 0.118], [0.8, 0.062], [1, 0.005]],
    h: [[0, 0.055], [0.05, 0.1], [0.18, 0.148], [0.42, 0.188], [0.62, 0.16], [0.8, 0.076], [1, 0.008]],
    n: 17, foot: 1.12, sole: 0xf6e890, sec: [[0, 1], [0.36, 0.955], [0.7, 0.8], [0.97, 0.5], [0.97, 0.2]], paint: (q) => (q.last ? 0xfdf6b4 : mix(Y, 0xf4d644, q.r)),
  });
  // 内臓：前は淡く、後ろ寄りが濃い
  loft(out, {
    x0: 0.4, x1: -0.34, n: 9, w: [[0, 0.03], [0.2, 0.066], [0.55, 0.1], [0.82, 0.06], [1, 0.005]], h: [[0, 0.06], [0.2, 0.115], [0.55, 0.158], [0.82, 0.105], [1, 0.02]],
    sec: [[0, 1], [0.6, 0.86], [1, 0.45]], sole: 0xe8b83c, paint: (q) => mix(0xf4d858, 0xe09a2c, Math.min(1, Math.max(0, q.t * 1.1 - 0.15) + 0.25 * q.r)),
  });
  const { blob } = decals(out, B.P);
  const gt = 0.6;
  for (const [t, v, r] of grid(13, 4, rnd, 0.85)) {
    if (t < 0.04 || t > 0.95 || Math.hypot((t - gt - 0.02) * 9, v * 1.5) < 0.62 || Math.hypot((t - 0.13) * 1, (Math.abs(v) - 0.32) * 0.12) < 0.026) continue;
    blob(t, v * 0.9, (0.0062 + 0.0034 * r) * (t > 0.75 ? 0.75 : 1), r > 0.4 ? G : 0xe4a838, { sides: 5, jag: 0.15, raise: 0.0035, seed: t * 40 + v, lift: 0.002 });
  }
  for (const s of [-1, 1]) {
    gem(out, B.P(0.15, s * 0.1).add(V(0, -0.012, 0)), 0.0055, 0.0055, 0.0055, 0x1a1210); // 目
    ridged(out, B.P(0.13, s * 0.32).add(V(0, -0.006, 0)), V(0.2, 1, s * 0.3).normalize(), 0.1, 0.0195, [0xfaee94, 0xecb42c, 0xfae670, 0xe8a820], { n: 7, sides: 5, stem: 0.16, taper: 0.6 });
    feeler(out, [V(0.485, 0.036, s * 0.062), V(0.505, 0.03, s * 0.086), V(0.502, 0.022, s * 0.108)], 0.013, 0.007, [[0, 0xfaec80]], { sides: 4 }); // 口触手
  }
  // えら：低い10葉
  const c = B.P(gt, 0).add(V(0, -0.01, 0));
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10 - 0.5) * (Math.PI * 2 - 1.5);
    const o = V(Math.cos(a), 0, Math.sin(a));
    const p = c.clone().addScaledVector(o, 0.044).add(V(0, -0.004 - 0.008 * Math.abs(Math.sin(a)), 0));
    const d = V(o.x * 0.75, 1, o.z * 0.85);
    ceras(out, p, d, 0.072, 0.0135, [[0, 0.7, 0xf4d040], [0.45, 1, i % 2 ? 0xfdf4b0 : 0xf8e680], [0.8, 0.6, 0xfdf4b0], [1, 0, 0xf0c838]], { sides: 4, bend: V(o.x * 0.35, 0, o.z * 0.35) });
    const q = p.clone().addScaledVector(d.normalize(), 0.036).addScaledVector(o, 0.0165);
    out.push([q.clone().add(V(-o.z * 0.0045, 0, o.x * 0.0045)), q.clone().add(V(o.z * 0.0045, 0, -o.x * 0.0045)), q.clone().add(V(0, 0.009, 0)), G]); // えらの上の粒
  }
  ceras(out, c.clone().add(V(-0.03, 0, 0)), V(-0.3, 1, 0), 0.03, 0.009, [[0, 1, 0xf4d040], [0.6, 0.9, 0xf8e26a], [1, 0, 0xe8b830]], { sides: 5 }); // 肛門の突起
  return finish(out, skin, 0.7);
}
