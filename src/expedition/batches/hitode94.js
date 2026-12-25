import { curve } from '../creatureHerpKit.js';
import { V, Faces, hash3, mix, noise, peg, star, TAU } from './kit79.js';

/** 第94弾：ヒトデ2種（ヒッパステリア・ヒメヒトデ）。参照なし型。値と出典は docs/model/batches/94.md */

/**
 * ヒッパステリア・フリギアナ：厚い盤と短い5本の腕。縁板が1周し、背は白い顆粒の輪を持つ円すいのとげで覆う。
 * 後ろ（−X）の2本の腕の付け根を丸くふくらませる（深海の映像で話題になった「おしり」の姿）
 */
export function hippasteria(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const cream = mix(belly, 0xfff4e4, 0.6);
  const w = curve([[0, 0.178], [0.12, 0.15], [0.3, 0.118], [0.5, 0.089], [0.7, 0.064], [0.86, 0.045], [0.95, 0.029], [1, 0.004]]);
  const h = curve([[0, 0.118], [0.2, 0.094], [0.45, 0.066], [0.7, 0.046], [0.88, 0.034], [0.96, 0.022], [1, 0.004]]);
  const arms = [{ R: 0.545, lift: 0.012 }, { R: 0.53, bend: 0.12 }, { R: 0.54, bend: -0.1 }, { R: 0.54, bend: 0.1 }, { R: 0.53, bend: -0.12, lift: 0.02 }];
  const S0 = 0.245;
  const { at, s0 } = star(f, {
    n: 5, arms, inner: 4, top: 8, bot: 4, ts: [0.1, 0.22, 0.36, 0.52, 0.68, 0.82, 0.93, 1],
    W: (s, t) => w(t), C: (s, t) => 0.05 - 0.018 * t, K: (t) => (t > 0.9 ? 1 - ((t - 0.9) / 0.1) ** 2 : 1),
    T: (s, t) => (t > 0 ? h(t) : 0.118 + 0.034 * (1 - Math.min(1, s / S0) ** 2)),
    hex: ({ u, up, m, h: r }) => {
      if (!up) return Math.abs(u) < 0.22 ? mix(belly, 0xfff0d0, 0.5) : mix(belly, body, 0.2 + 0.2 * r);
      return mix(mix(body, fin, 0.25 + 0.6 * noise(m.x * 11, m.y * 9, m.z * 11)), belly, 0.12 * r + 0.14 * noise(m.x * 5 + 3, 1, m.z * 5));
    },
  });
  /** 顆粒の輪（低く淡い台）の上に立つ円すいのとげ */
  const spine = (p, n, r, l, hex, k) => peg(f, [p.clone().addScaledVector(n, -0.004), p.clone().addScaledVector(n, r * 0.42), p.clone().addScaledVector(n, l)], [r * 1.45, r, r * 0.3], (j) => (j === 0 ? cream : j === 1 ? hex : cream), 4, k);
  for (let i = 0; i < 5; i++) {
    const R = arms[i].R;
    // 背のとげ：盤から腕の先へ、横に3〜4本ずつ
    [[0.075, [-0.5, 0.5]], [0.15, [-0.62, 0, 0.62]], [0.225, [-0.78, -0.26, 0.26, 0.78]], [0.295, [-0.5, 0, 0.5]], [0.36, [-0.32, 0.32]], [0.42, [0]], [0.475, [0]]].forEach(([s, us], j) => us.forEach((u, q) => {
      const e = hash3(i + 1, j, q);
      const { p, n } = at(i, s + 0.018 * (e - 0.5), u + 0.12 * (hash3(j, q, i + 4) - 0.5));
      spine(p, n, 0.0125 * (1 - 0.3 * (s / R)) * (0.85 + 0.35 * e), 0.032 - 0.014 * (s / R), mix(fin, body, 0.6 * e), q + j);
    }));
    // 縁板：腕の両脇に並ぶ低い板と、その上の太く短いとげ
    for (const side of [-1, 1]) for (let k = 0; k < 7; k++) {
      const t = 0.015 + 0.135 * k;
      const { p, n } = at(i, s0 + (R - s0) * t, side * 0.965);
      const r = 0.026 * (1 - 0.42 * t);
      peg(f, [p.clone().addScaledVector(n, -0.01), p.clone().addScaledVector(n, 0.009), p.clone().addScaledVector(n, 0.03 - 0.008 * t)], [r, r * 0.55, r * 0.16], (j) => (j === 0 ? mix(belly, body, 0.3 + 0.2 * (k % 2)) : cream), 4, 0.78);
    }
  }
  { const { p, n } = at(1, 0.09, 0.95); peg(f, [p.clone().addScaledVector(n, -0.003), p.clone().addScaledVector(n, 0.006)], [0.017, 0.012], () => cream, 7); } // 穿孔板
  // 「おしり」：後ろの2本の腕の付け根がふくらみ、あいだに割れ目が残る
  const lobe = (x, z) => [1, -1].reduce((s, q) => s + Math.exp(-(((x + 0.2) / 0.125) ** 2) - ((z - q * 0.12) / 0.078) ** 2), 0);
  for (let i = 0; i < f.pos.length; i += 3) {
    const [x, y, z] = f.pos.slice(i, i + 3);
    const k = lobe(x, z);
    f.pos[i] = x - 0.022 * k;
    f.pos[i + 1] = y * (1 + 0.55 * k);
    f.pos[i + 2] = z * (1 + 0.06 * k);
  }
  const g = f.build(true);
  g.userData.photo = true;
  return [g];
}

/** ヒメヒトデ：小さい盤と、先へ細る円筒の5本の腕。背は短い小棘の群れでざらつく */
export function himehitode(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const w = curve([[0, 0.073], [0.1, 0.063], [0.3, 0.053], [0.55, 0.043], [0.78, 0.033], [0.92, 0.024], [0.98, 0.014], [1, 0.0015]]);
  const h = curve([[0, 0.066], [0.1, 0.061], [0.3, 0.052], [0.55, 0.042], [0.78, 0.031], [0.92, 0.022], [0.98, 0.012], [1, 0.001]]);
  const arms = [{ R: 0.52, bend: 0.35, wave: -0.5 }, { R: 0.51, bend: -0.6, wave: 0.5 }, { R: 0.53, bend: 0.55, wave: 0.1 }, { R: 0.5, bend: -0.3, wave: -0.35 }, { R: 0.52, bend: 0.75, wave: -0.2, lift: 0.07 }];
  const orange = mix(body, 0xf07a30, 0.55);
  const tone = (m) => noise(m.x * 15 + 2, m.y * 12, m.z * 15);
  const { at, s0 } = star(f, {
    n: 5, arms, inner: 3, top: 8, bot: 4, ts: [0.06, 0.14, 0.23, 0.33, 0.43, 0.53, 0.63, 0.73, 0.82, 0.9, 0.96, 1],
    W: (s, t) => w(t), T: (s, t) => h(t), C: (s, t) => 0.036 - 0.014 * t, K: (t) => Math.sqrt(1 - Math.min(0.999, Math.max(0, (t - 0.86) / 0.14)) ** 2),
    hex: ({ u, up, m, h: r }) => (up ? mix(mix(body, fin, 0.2 + 0.3 * r), orange, 0.75 * tone(m)) : Math.abs(u) < 0.32 ? mix(belly, 0xffe8c0, 0.5) : mix(belly, orange, 0.45 + 0.2 * r)),
  });
  // 小棘の群れ：骨板の網目にそって、背と脇を覆う小さな突起
  for (let i = 0; i < 5; i++) for (let k = 0; k < 54; k++) {
    const t = (k + 0.4 * hash3(k, i, 1)) / 54;
    const s = 0.022 + (arms[i].R * 0.975 - 0.022) * t;
    const wide = s < s0 ? 0.95 : 0.9;
    const { p, n } = at(i, s, wide * Math.sin(((k * 0.618) % 1 - 0.5) * 3));
    const r = (0.0082 + 0.0035 * hash3(k, i, 2)) * (1 - 0.4 * t);
    peg(f, [p.clone().addScaledVector(n, -0.003), p.clone().addScaledVector(n, r * 1.25)], [r, r * 0.42], (j) => mix(mix(orange, body, 0.4 * hash3(i, k, 3)), 0xffd8a8, j ? 0.55 : 0.18), 3, k);
  }
  { const { p, n } = at(3, s0 * 0.62, 0.92); peg(f, [p.clone().addScaledVector(n, -0.003), p.clone().addScaledVector(n, 0.005)], [0.013, 0.009], () => mix(belly, 0xffe8d0, 0.6), 6); } // 穿孔板
  // 管足：持ち上げた腕の先と、歩帯溝のふち
  for (let i = 0; i < 5; i++) for (let k = 0; k < 8; k++) for (const side of [-1, 1]) {
    const { p } = at(i, s0 + (arms[i].R * 0.95 - s0) * ((k + 0.5) / 8), side * 0.36, 0, false);
    if (p.y > 0.006) peg(f, [p.clone().setY(p.y + 0.006), V(p.x, Math.max(0, p.y - 0.018), p.z)], [0.0032, 0.004], () => 0xf4d8a0, 4, TAU / 8);
  }
  const g = f.build(true);
  g.userData.photo = true;
  return [g];
}
