import { mix, smooth } from './creatureKit.js';
import { TAU, V, Faces, hash3, bellOf, skinBell, lappets, thread, frill, hang, polar } from './creatureJellyKit.js';
import { finish } from './creatureSoftNettle.js';

/**
 * エチゼンクラゲ（第48弾。参照なし型）。傘の直径を1、+Y が上。出典の表は docs/model/creature.md の第48弾。
 * 傘は厚い半球で、高さは幅の約半分。いぼは中央ほど大きい。口腕の付け根のまとまった所に肩板16、その下で8本の口腕に分かれ、
 * どの腕も翼が3枚（2枚は外向き、1枚は内向き）。糸状の付属器は肩板では太く短く、口腕の先ほど長い（Omori & Kitamura 2004）。
 */
const BELL = [[0, 0, 0.47], [0.13, 0.15, 0.458], [0.28, 0.295, 0.415], [0.43, 0.405, 0.34], [0.58, 0.474, 0.238], [0.74, 0.5, 0.125], [0.88, 0.49, 0.03], [1, 0.462, -0.035]];

export function nemopilema(c) {
  const { body, belly, fin: red } = c.colors;
  const { arm, mark } = c.jelly;
  const W = 0xffffff;
  const B = bellOf(BELL);
  const glass = new Faces();
  const f = new Faces();
  const In = bellOf([[0, 0, 0.17], [0.4, 0.27, 0.15], [0.75, 0.41, 0.07], [1, 0.452, -0.03]]);
  skinBell(glass, In, { n: 16, ss: [0.5, 0.75, 1], down: true, hex: (a, s, i, j) => mix(belly, mark, 0.15 + 0.2 * hash3(i, j, 5)) });
  skinBell(glass, B, { n: 32, ss: [0.12, 0.28, 0.43, 0.58, 0.73, 0.87, 1], hex: (a, s, i, j) => mix(mix(body, W, 0.3 * hash3(i, j, 1)), mark, 0.1 * hash3(j, i, 2) + 0.3 * smooth(0.6, 1, s)) });
  lappets(glass, B, { n: 64, drop: 0.045, tuck: 0.03, hex: (i, k) => mix(mix(body, mark, i % 2 ? 0.34 : 0.55), W, 0.08 * k) });
  // ざらざらした表面：低い粒を散らす
  for (let i = 0; i < 40; i++) {
    const s = 0.06 + 0.8 * Math.sqrt((i + 0.5) / 40);
    const a = i * 2.39996;
    const r = 0.018 - 0.009 * s;
    const o = B(a, s);
    const q = [0, 1, 2].map((m) => B(a + (Math.cos((m / 3) * TAU + i) * r) / Math.max(0.05, Math.hypot(o.x, o.z)), Math.max(0.01, s + Math.sin((m / 3) * TAU + i) * r * 1.4), -0.001));
    const top = B(a, s, 0.011 - 0.006 * s);
    q.forEach((p, m) => glass.tri(p, q[(m + 1) % 3], top, mix(mark, body, 0.35 + 0.3 * hash3(i, m, 3)), p.clone().add(q[(m + 1) % 3]).multiplyScalar(0.5).sub(o).add(V(0, 0.002, 0))));
  }

  // ---- 口柄：傘の下の太い柱。8つの稜がある ----
  const COL = [[0.135, 0.235], [0.05, 0.2], [-0.06, 0.175], [-0.17, 0.165]];
  const col = (i, j) => polar((i / 16) * TAU, COL[j][1] * (i % 2 ? 0.86 : 1.06), COL[j][0]);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 16; i++) {
    const [a, b, d, e] = [col(i, j), col(i + 1, j), col(i, j + 1), col(i + 1, j + 1)];
    f.tri(a, b, d, mix(mix(belly, arm, 0.3 + 0.12 * j), W, 0.2 * hash3(i, j, 1)), a.clone().setY(0));
    f.tri(b, e, d, mix(mix(belly, arm, 0.36 + 0.12 * j), W, 0.2 * hash3(i, j, 2)), a.clone().setY(0));
  }

  const lace = (k) => (t, m, i) => { const h = hash3(i, k, m); return m ? mix(mix(arm, red, 0.12 + 0.42 * h), W, h > 0.8 ? 0.2 : 0.04) : mix(arm, belly, 0.4 * h); };
  // frill の向きは、下へ垂れる芯では水平な角度の逆の符号（芯の座標系は e1 = +X、e2 = 接線 × e1）
  // ---- 肩板16：口柄の上から外へ張り出し、ふちにひだと口が並ぶ ----
  for (let k = 0; k < 16; k++) {
    const a = ((k + 0.5) / 16) * TAU;
    const P = (t) => polar(a + 0.05 * Math.sin(t * 5 + k), 0.18 + 0.13 * Math.sin(t * 2.2), 0.09 - 0.21 * t);
    for (const e of [-0.62, 0.62]) frill(f, P, { n: 5, dir: () => -(a + e), w: (t) => 0.075 * Math.sin(Math.PI * (0.18 + 0.72 * t)), wave: 0.6, hex: lace(k), ph: k + e });
  }
  // ---- 口腕8本：3枚の翼（外向き2枚、内向き1枚）。中ほどで太く、先は細くなる ----
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * TAU;
    const L = 0.56 + 0.08 * hash3(k, 2, 2);
    const P = (t) => polar(a + 0.09 * Math.sin(t * 4 + k * 2), 0.13 + 0.1 * Math.sin(t * 2.3) - 0.02 * t, -0.13 - L * t).add(V(-0.05 * t * t, 0, 0.015 * t));
    for (const [e, g] of [[0.72, 1], [-0.72, 1], [Math.PI, 0.8]]) frill(f, P, { n: 11, dir: (t) => -(a + e) + 0.35 * Math.sin(t * 6 + k), w: (t) => 0.135 * g * (0.5 + 0.5 * smooth(0, 0.3, t)) * (1 - 0.72 * smooth(0.45, 1, t)), wave: 0.6, hex: lace(k + 20), ph: k + e });
  }
  // ---- 糸状の付属器：肩板からは太く短く、口腕の下のほうほど長い ----
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996;
    const up = i % 4 === 0;
    const h = hash3(i, 5, 5);
    const o = polar(a, up ? 0.29 : 0.1 + 0.13 * h, up ? -0.05 : -0.3 - 0.34 * h);
    const P = hang(o, up ? 0.16 + 0.1 * h : 0.35 + 0.65 * h, { lean: V(-0.13, 0, 0.03), sway: 0.022, freq: 5, ph: i, pull: -0.12 });
    thread(f, P, { n: up ? 2 : 6, w: (t) => (up ? 0.009 : 0.0062) * (1 - 0.6 * t), ph: a, twist: 3, hex: (t, k) => mix(red, arm, 0.2 + 0.4 * hash3(i, k, 1)) });
  }
  return finish(glass, f, 0.86);
}
