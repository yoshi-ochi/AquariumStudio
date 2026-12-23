import { mix, smooth } from './creatureKit.js';
import { TAU, V, Faces, hash3, bellOf, skinBell, lappets, stripe, thread, frill, hang, polar } from './creatureJellyKit.js';
import { finish } from './creatureSoftNettle.js';

/**
 * アマクサクラゲ（第48弾。参照なし型）。傘の直径を1、+Y が上。出典の表は docs/model/creature.md の第48弾。
 * 透きとおった平たい半球の傘に、刺胞のいぼが放射状の列で並ぶ。縁は傘の幅の約 1/6 の短い「すそ」、縁弁32枚、触手16本、
 * 傘ごしに指状の突起で縁どられた馬蹄形の生殖腺4つが花びらのように見える。口腕は4本でひだがある。
 */
const TOP = 0.36;
const BELL = [[0, 0, TOP], [0.16, 0.15, 0.35], [0.34, 0.302, 0.312], [0.52, 0.418, 0.242], [0.68, 0.482, 0.158], [0.82, 0.5, 0.076], [1, 0.488, -0.012]];

export function sanderia(c) {
  const { body, belly, fin } = c.colors;
  const { arm, mark, gonad } = c.jelly;
  const W = 0xffffff;
  const B = bellOf(BELL);
  const glass = new Faces();
  const f = new Faces();
  const In = bellOf([[0, 0, 0.2], [0.4, 0.28, 0.17], [0.75, 0.44, 0.085], [1, 0.482, -0.008]]);
  skinBell(glass, In, { n: 16, ss: [0.35, 0.68, 1], down: true, hex: (a, s, i, j) => mix(belly, W, 0.2 + 0.2 * hash3(i, j, 5)) });
  skinBell(glass, B, { n: 32, ss: [0.12, 0.28, 0.44, 0.58, 0.72, 0.86, 1], hex: (a, s, i, j) => mix(mix(body, W, 0.3 + 0.3 * hash3(i, j, 1)), fin, 0.22 * smooth(0.6, 1, s)) });
  lappets(glass, B, { n: 32, drop: 0.05, hex: (i, k) => mix(body, fin, 0.25 + 0.12 * k) });

  // 放射管32本（枝分かれしない）：内傘に沿う白っぽい細い筋
  for (let k = 0; k < 32; k++) stripe(f, In, { ss: [0.42, 0.7, 0.98], ang: () => ((k + 0.5) / 32) * TAU, half: () => 0.0022, lift: 0.002, hex: () => mix(belly, W, 0.45) });

  // 刺胞のいぼ：16列に並ぶ小さな突起。ところどころ赤みを帯びる
  for (let k = 0; k < 16; k++) for (let i = 0; i < 7; i++) {
    const s = 0.13 + i * 0.115 + (k % 2) * 0.05;
    const a = ((k + 0.5) / 16) * TAU + (hash3(k, i, 2) - 0.5) * 0.09;
    const r = 0.0075 + 0.003 * hash3(i, k, 6);
    const q = [0, 1, 2].map((m) => B(a + (Math.cos((m / 3) * TAU) * r) / Math.max(0.06, Math.hypot(B(a, s).x, B(a, s).z)), s + Math.sin((m / 3) * TAU) * r * 1.5, -0.001));
    const top = B(a, s, 0.009);
    q.forEach((p, m) => f.tri(p, q[(m + 1) % 3], top, mix(mark, body, 0.45 + 0.35 * hash3(k, i, 1)), p.clone().add(q[(m + 1) % 3]).multiplyScalar(0.5).sub(B(a, s)).add(V(0, 0.002, 0))));
  }

  // 生殖腺：間輻に4つ。馬蹄形の帯の内と外に、指状の突起が並ぶ
  const yG = 0.155;
  for (let k = 0; k < 4; k++) {
    const a0 = (k / 4) * TAU + TAU / 8;
    const O = polar(a0, 0.2, yG);
    const ang = (u) => a0 + (u - 0.5) * 4.3; // 口の側（中心）が開いた馬蹄
    const at = (u, r, dy = 0) => { const a = ang(u); return V(O.x + Math.cos(a) * r, yG + dy - 0.25 * (r - 0.09), O.z + Math.sin(a) * r); };
    const N = 20;
    for (let i = 0; i < N; i++) {
      const [u, v] = [i / N, (i + 1) / N];
      const h = hash3(i, k, 4);
      const [p, q, s, t] = [at(u, 0.084), at(v, 0.084), at(u, 0.099, 0.006), at(v, 0.099, 0.006)];
      f.tri(p, q, s, mix(gonad, W, 0.25 * h), V(0, 1, 0));
      f.tri(q, t, s, mix(gonad, W, 0.35 * h), V(0, 1, 0));
      const m = (g) => u + (v - u) * g; // 指状の突起：細く、長さをふぞろいに
      f.tri(at(m(0.22), 0.098, 0.006), at(m(0.78), 0.098, 0.006), at(m(0.3 + 0.5 * h), 0.114 + 0.018 * h, -0.012), mix(gonad, body, 0.45 + 0.35 * h), V(0, 1, 0));
      f.tri(at(m(0.15), 0.085), at(m(0.85), 0.085), at(m(0.7 - 0.5 * h), 0.068 - 0.014 * h, -0.012), mix(gonad, body, 0.5 + 0.3 * h), V(0, 1, 0));
    }
  }
  // 口柄：短い筒
  for (let i = 0; i < 8; i++) {
    const at = (u, r, y) => polar((u / 8) * TAU, r * (u % 2 ? 0.8 : 1.1), y);
    const [a, b, d, e] = [at(i, 0.085, 0.165), at(i + 1, 0.085, 0.165), at(i, 0.05, 0.0), at(i + 1, 0.05, 0.0)];
    f.tri(a, b, d, mix(arm, belly, 0.35), a.clone().setY(0));
    f.tri(b, e, d, mix(arm, belly, 0.55), a.clone().setY(0));
  }

  // 口腕4本：細めの幕。ふちに細かいひだ、赤い点が散る
  [1.12, 1.26, 1.02, 1.2].forEach((L, k) => {
    const a = (k / 4) * TAU + 0.2;
    const P = hang(polar(a, 0.045, 0.03), L, { lean: V(-0.09 - 0.05 * (k % 2), 0, 0.08 * (k - 1.5)), sway: 0.05, freq: 5.4, ph: k * 1.9, pull: -1.6 });
    const w = (t) => 0.098 * (0.6 + 0.4 * smooth(0, 0.15, t)) * (1 - 0.86 * smooth(0.2, 1, t));
    const hex = (t, m, i) => (m && hash3(i, k, 7) > 0.86 ? mix(mark, arm, 0.35) : mix(m ? mix(arm, W, 0.4) : arm, fin, 0.22 * hash3(i, k, m)));
    for (const [e, g] of [[0, 1], [2.6, 0.85]]) frill(f, P, { n: 30, dir: (t) => a + e + t * 5, w: (t) => w(t) * g, hex, ph: k + e, ease: 1.2 });
  });

  // 触手16本：感覚器と交互に、縁弁のあいだから1本ずつ。長い
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    const o = B(a, 0.99);
    const P = hang(o, 1.36 + 0.38 * hash3(i, 3, 3), { lean: V(-0.1 + 0.05 * hash3(i, 1, 1), 0, 0.03), sway: 0.035, freq: 7, ph: a * 2, pull: 0.12 });
    thread(f, P, { n: 16, w: (t) => 0.0078 * (1 - 0.72 * t), ph: a, twist: 5, hex: (t, k) => mix(fin, mark, 0.12 + 0.3 * hash3(i, k, 8)) });
  }
  return finish(glass, f, 0.42);
}
