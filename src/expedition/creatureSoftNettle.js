import { mix, smooth } from './creatureKit.js';
import { TAU, V, Faces, hash3, bellOf, skinBell, lappets, stripe, thread, frill, hang, polar } from './creatureJellyKit.js';

/**
 * ヤナギクラゲ属：アカクラゲ・パシフィックシーネットル（第48弾。参照なし型）。傘の直径を1、+Y が上。出典の表は docs/model/creature.md の第48弾。
 * 縁弁（lap）と触手（tent）は8等分した区画ごとの並び。口腕は4本で、ひだのある長い幕がらせんに垂れる。
 */
const SPEC = {
  // V 字の縞が16組（＝線は32本）。頂の淡い円のふちから縁へ開く
  akakurage: {
    bell: [[0, 0, 0.4], [0.14, 0.13, 0.388], [0.3, 0.262, 0.35], [0.46, 0.366, 0.288], [0.62, 0.442, 0.204], [0.78, 0.488, 0.108], [0.9, 0.5, 0.032], [1, 0.49, -0.02]],
    n: 32, ss: [0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.92, 1], clear: 0.6,
    lap: 48, tent: 5, tentLen: [1.4, 1.72], tentW: 0.0068, armLen: [1.5, 1.74, 1.32, 1.62], armW: 0.145,
  },
  // 傘は黄金色で縁ほど赤みが濃く、うすい星形の淡い筋がある。触手は24本でえび茶色、口腕は白っぽく長いらせん
  seanettle: {
    bell: [[0, 0, 0.33], [0.14, 0.14, 0.322], [0.3, 0.278, 0.292], [0.46, 0.384, 0.236], [0.62, 0.456, 0.16], [0.78, 0.494, 0.074], [0.9, 0.5, 0.008], [1, 0.486, -0.04]],
    n: 32, ss: [0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.92, 1], clear: 0.66,
    lap: 32, tent: 3, tentLen: [1.4, 1.7], tentW: 0.0085, armLen: [1.68, 1.4, 1.74, 1.55], armW: 0.17,
  },
};

export function nettle(c) {
  const Q = SPEC[c.id];
  const { body, belly, fin: red } = c.colors;
  const arm = c.jelly.arm;
  const mark = c.jelly.mark;
  const aka = c.id === 'akakurage';
  const B = bellOf(Q.bell);
  const glass = new Faces();
  const f = new Faces();

  // ---- 傘（透ける） ----
  const tone = (a, s, i, j) => {
    const h = hash3(i, j, 1);
    if (aka) return mix(mix(body, 0xffffff, 0.35 * h), belly, 0.35 * smooth(0.5, 1, s));
    return mix(mix(belly, body, smooth(0.05, 0.6, s)), mark, 0.12 + 0.42 * smooth(0.62, 1, s) + 0.14 * h);
  };
  // 内傘：中央が厚い寒天質なので、くぼみは浅い。透ける部品は奥行きを書かないので、外傘より先に並べる（後に並べると外傘の上に線が出る）
  const In = bellOf([[0, 0, Q.bell[0][2] * 0.62], [0.35, 0.25, Q.bell[0][2] * 0.53], [0.7, 0.42, Q.bell[0][2] * 0.26], [1, 0.482, -0.015]]);
  skinBell(glass, In, { n: 16, ss: [0.3, 0.62, 1], down: true, hex: (a, s, i, j) => mix(aka ? body : belly, aka ? 0xffffff : mark, aka ? 0.3 : 0.15 + 0.1 * hash3(i, j, 5)) });
  skinBell(glass, B, { n: Q.n, ss: Q.ss, hex: tone });
  lappets(glass, B, { n: Q.lap, drop: 0.042, hex: (i, k) => mix(aka ? mix(body, mark, i % 3 === 1 ? 0.55 : 0.12) : mark, body, 0.12 * k) });

  // ---- 縞：アカクラゲは縁へ開く V 字が16組。シーネットルは、うすい星形の淡い筋が16本 ----
  for (let k = 0; k < 16; k++) {
    const a0 = ((k + 0.5) / 16) * TAU;
    if (!aka) {
      stripe(glass, B, { ss: [0.2, 0.38, 0.52, 0.66, 0.8, 0.94], ang: () => a0, half: (s) => 0.003 + 0.026 * Math.sin(Math.PI * Math.min(1, (s - 0.12) / 0.86)) ** 1.3, hex: (s, i) => mix(mix(belly, body, smooth(0.05, 0.6, s)), belly, 0.38 + 0.25 * hash3(k, i, 2)) });
      continue;
    }
    for (const e of [-1, 1]) {
      const h = hash3(k, e, 7);
      stripe(f, B, {
        ss: [0.3 - 0.03 * h, 0.44, 0.58, 0.72, 0.86, 1], ang: (s) => a0 + e * (0.018 + 0.108 * smooth(0.24, 1, s) ** 1.1),
        half: (s) => 0.004 + 0.0135 * smooth(0.26, 0.9, s),
        hex: (s, i) => mix(mark, body, 0.26 * (1 - s) + 0.16 * hash3(k, i, e)),
      });
    }
  }
  // 頂の円のふち：アカクラゲだけ、うすい輪
  if (aka) for (let k = 0; k < 24; k++) { const s = 0.235; const q = [k, k + 1].flatMap((i) => [B((i / 24) * TAU, s - 0.014, 0.004), B((i / 24) * TAU, s + 0.012, 0.004)]); for (const t of [[0, 1, 2], [1, 3, 2]]) f.tri(...t.map((i) => q[i]), mix(mark, body, 0.5 + 0.25 * hash3(k, 1, 1)), V(0, 1, 0)); }

  // ---- 胃と生殖腺：傘ごしに淡く見える4つの折れた塊と、口柄 ----
  const yS = Q.bell[0][2] * 0.5;
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) {
    const at = (u, v) => { const a = (k / 4) * TAU + TAU / 8 + (u / 6 - 0.5) * 1.25; const r = 0.1 + v * (0.085 + 0.03 * Math.sin((u / 6) * Math.PI)); return polar(a, r, yS - 0.012 - 0.03 * v + (u % 2 ? 0.014 : -0.01)); };
    const [a, b, d, e] = [at(i, 0), at(i + 1, 0), at(i, 1), at(i + 1, 1)];
    f.tri(a, b, d, mix(arm, belly, 0.25), V(0, 1, 0));
    f.tri(b, e, d, mix(arm, belly, 0.45), V(0, 1, 0));
  }
  for (let i = 0; i < 8; i++) {
    const at = (u, r, y) => polar((u / 8) * TAU, r * (u % 2 ? 0.86 : 1.08), y);
    const [a, b, d, e] = [at(i, 0.11, yS - 0.03), at(i + 1, 0.11, yS - 0.03), at(i, 0.062, -0.02), at(i + 1, 0.062, -0.02)];
    f.tri(a, b, d, mix(arm, belly, 0.3), a.clone().setY(0));
    f.tri(b, e, d, mix(arm, belly, 0.5), a.clone().setY(0));
  }

  // ---- 口腕4本：上は幅広い幕がひだを重ね、下へ細くなりながららせんに垂れる ----
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.35;
    const P = hang(polar(a, 0.055, 0.02), Q.armLen[k], { lean: V(-0.1 - 0.05 * (k % 2), 0, 0.075 * (k - 1.5)), sway: 0.06, freq: 6.2, ph: k * 1.7, pull: -1.3 });
    const w = (t) => Q.armW * (0.55 + 0.45 * smooth(0, 0.12, t)) * (1 - 0.88 * smooth(0.12, 1, t) ** 0.8);
    const hex = (t, m, i) => mix(m ? mix(arm, 0xffffff, 0.25) : mix(arm, mark, 0.16), arm, 0.25 + 0.5 * hash3(i, k, m));
    frill(f, P, { n: 34, dir: (t) => a + t * 7, w, hex, ph: k, ease: 1.25 });
    frill(f, P, { n: 34, dir: (t) => a + t * 7 + 2.7, w: (t) => w(t) * 0.85, hex, ph: k + 9, ease: 1.25 });
  }

  // ---- 触手：8つの区画ごとに tent 本 ----
  for (let q = 0; q < 8; q++) for (let j = 0; j < Q.tent; j++) {
    const i = q * Q.tent + j;
    const a = ((q + (j + 0.5) / Q.tent) / 8) * TAU;
    const o = B(a, 0.985);
    const len = Q.tentLen[0] + (Q.tentLen[1] - Q.tentLen[0]) * hash3(i, 4, 2) * (j === (Q.tent - 1) / 2 ? 1 : 0.85);
    const P = hang(V(o.x * 0.985, o.y, o.z * 0.985), len, { lean: V(-0.1 + 0.05 * hash3(i, 1, 1), 0, 0.03), sway: 0.026, freq: 6 + 2 * hash3(i, 2, 2), ph: a * 2, pull: 0.16 });
    thread(f, P, { n: aka ? 9 : 12, w: (t) => Q.tentW * (1 - 0.72 * t), ph: a, twist: 4, hex: (t, k) => mix(red, aka ? belly : mark, (aka ? 0.1 + 0.4 * t : 0.25 * t) + 0.14 * hash3(i, k, 8)) });
  }
  return finish(glass, f, Q.clear);
}

export function finish(glass, f, opacity) {
  const g = glass.build(true);
  g.userData.clear = true;
  g.userData.opacity = opacity;
  const o = f.build(true);
  for (const p of [g, o]) p.userData.photo = true;
  return { parts: [o, g], mode: 2 };
}
