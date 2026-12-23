import { mix, smooth } from '../creatureKit.js';
import { TAU, V, Faces, hash3, bellOf, skinBell, stripe, thread, polar } from '../creatureJellyKit.js';
import { finish } from '../creatureSoftNettle.js';

/**
 * ベニクラゲ（Turritopsis pacifica）。参照なし型（写真をなぞらない）。傘の直径を1、+Y が上。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | 傘 | 属の近い種で高さ 4〜11mm の鐘形、幅より高く、壁の厚さは一様 | Naturalis「Zooplankton of the South Atlantic Ocean」T. nutricula |
 * | 日本の大型の型 | 傘径 5.5〜7.7mm・触手 119〜216本・2〜3列。傘高 8mm で約90本の記録も | 久保田信の報告（京都大学リポジトリ。検索の要旨） |
 * | T. pacifica | 傘高 5〜6mm・傘径 5〜9mm、頂はやや平たい、触手 120〜150本でふつう2列 | △Gemini（Miglietta ら 2007） |
 * | 胃（口柄） | 大きく、断面は十字形。上に空胞のある細胞の塊が4つ | Naturalis。傘の内側の高さの1/3〜2/3 は △Gemini |
 * | 放射管 | 4本 | Naturalis |
 * | 眼点 | 触手の付け根の内側に赤い点 | △Gemini |
 * | 高さ÷直径 | 1.0（上の値の中ほど） | 推定 |
 * | 触手の数・長さ | 64本に減らした。長さは傘の直径の0.45〜0.85倍 | 推定 |
 */
export function benikurage(c) {
  const { body, belly, fin: red } = c.colors;
  const white = 0xffffff;
  const deep = mix(red, 0x7a0810, 0.55);
  const vivid = mix(red, 0xe01018, 0.6); // 傘ごしに白く薄まるぶん、濃くする
  const B = bellOf([[0, 0, 0.55], [0.12, 0.15, 0.538], [0.26, 0.3, 0.485], [0.42, 0.412, 0.365], [0.6, 0.472, 0.17], [0.8, 0.496, -0.1], [0.93, 0.496, -0.3], [1, 0.478, -0.42]]);
  const In = bellOf([[0, 0, 0.42], [0.2, 0.18, 0.4], [0.42, 0.345, 0.29], [0.65, 0.43, 0.06], [0.85, 0.458, -0.2], [1, 0.47, -0.415]]);
  const glass = new Faces();
  const f = new Faces();

  // ---- 傘（透ける）：内傘を先に、外傘を後に並べる ----
  const cool = mix(belly, 0xcfe4f2, 0.6);
  skinBell(glass, In, { n: 20, ss: [0.2, 0.42, 0.65, 0.85, 1], down: true, hex: (a, s, i, j) => mix(cool, 0xa8c8e0, 0.3 * hash3(i, j, 5)) });
  // 縁膜：縁から内へ張る薄い膜
  for (let i = 0; i < 32; i++) {
    const [a0, a1] = [(i / 32) * TAU, ((i + 1) / 32) * TAU];
    const [a, b, p, d] = [polar(a0, 0.47, -0.42), polar(a1, 0.47, -0.42), polar(a0, 0.33, -0.385), polar(a1, 0.33, -0.385)];
    glass.tri(a, p, b, mix(cool, body, 0.3));
    glass.tri(b, p, d, mix(cool, body, 0.3));
  }
  skinBell(glass, B, { n: 28, ss: [0.1, 0.2, 0.32, 0.45, 0.6, 0.76, 0.9, 1], hex: (a, s, i, j) => mix(mix(cool, 0xa8cce4, 0.35), white, 0.45 * hash3(i, j, 1) * (1 - 0.4 * s)) });

  // ---- 放射管4本と、縁をめぐる環状管 ----
  for (let k = 0; k < 4; k++) stripe(f, In, { ss: [0.2, 0.42, 0.65, 0.85, 1], ang: () => (k / 4) * TAU + TAU / 8, half: () => 0.007, lift: 0.004, hex: (s, i) => mix(body, white, 0.5 + 0.2 * hash3(k, i, 1)) });
  const rim = (i) => { const a = (i / 64) * TAU; return [polar(a, 0.483, -0.402), polar(a, 0.48, -0.425)]; };
  for (let i = 0; i < 64; i++) { const [[a, b], [p, d]] = [rim(i), rim(i + 1)]; f.tri(a, p, b, mix(red, body, 0.45)); f.tri(b, p, d, mix(red, body, 0.45)); }

  // ---- 胃：4つに張り出した赤い塊。上に空胞の細胞の淡い塊、下に4枚の口唇 ----
  const N = 16;
  const lobe = (i) => 0.5 + 0.5 * Math.cos((i / N) * TAU * 4 - Math.PI); // 放射管の向き（45°）で 1
  const G = [[0.06, 0.405, 0], [0.135, 0.37, 0], [0.165, 0.29, 1], [0.12, 0.225, 1], [0.2, 0.16, 2], [0.235, 0.06, 2], [0.225, -0.05, 2], [0.17, -0.13, 2], [0.1, -0.18, 3], [0.125, -0.225, 3]];
  const ringAt = ([r, y, kind]) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; const l = lobe(i); const w = r * (kind === 3 ? 0.7 + 0.45 * l : 0.74 + 0.36 * l); return polar(a, w, y - (kind === 3 ? 0.02 * l : 0)); });
  const rows = G.map(ringAt);
  const tone = (j, i) => {
    const h = hash3(i, j, 3);
    const k = G[Math.min(G.length - 1, j + 1)][2];
    if (k <= 1) return mix(mix(belly, red, 0.12 + 0.12 * k), white, 0.35 * h); // 空胞の細胞の塊
    if (k === 3) return mix(vivid, 0xffa088, 0.25 + 0.25 * h);
    return mix(mix(vivid, deep, 0.8 * (1 - lobe(i + 0.5))), 0xff6a40, 0.22 * h);
  };
  const top = V(0, 0.415, 0);
  for (let i = 0; i < N; i++) {
    const e = (i + 1) % N;
    f.tri(top, rows[0][e], rows[0][i], tone(0, i));
    for (let j = 0; j < rows.length - 1; j++) {
      const [a, b, p, d] = [rows[j][i], rows[j][e], rows[j + 1][i], rows[j + 1][e]];
      f.tri(a, b, p, tone(j, i));
      f.tri(b, d, p, tone(j, i + 20));
    }
    f.tri(rows.at(-1)[i], rows.at(-1)[e], V(0, -0.19, 0), deep);
  }

  // ---- 触手：2列。付け根にふくらみと赤い眼点。外の列は反って広がり、内の列は垂れる ----
  const NT = 64;
  for (let i = 0; i < NT; i++) {
    const a = ((i + 0.5) / NT) * TAU;
    const out = i % 2 === 0;
    const o = polar(a, 0.481, -0.413 - (out ? 0 : 0.012));
    const len = (out ? 0.5 : 0.6) + 0.26 * hash3(i, 2, 2);
    const flare = out ? 0.28 + 0.16 * hash3(i, 3, 3) : 0.1 + 0.12 * hash3(i, 4, 4);
    const ph = hash3(i, 5, 5) * TAU;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const P = (t) => {
      const r = flare * len * Math.sin(t * 1.9) * 1.1;
      const w = Math.sin(t * 5 + ph) * 0.03 * t;
      return V(o.x + dx * r - dz * w, o.y - len * (out ? t - 0.32 * t * t * t : t) + 0.012 * Math.cos(t * 6 + ph) * t, o.z + dz * r + dx * w);
    };
    thread(f, P, { n: 8, w: (t) => 0.0078 * (1 - 0.45 * t), ph: a, twist: 3, hex: (t, k) => mix(mix(body, white, 0.65), 0xf2c8c0, 0.35 * hash3(i, k, 6) + (t > 0.85 ? 0.3 : 0)) });
    // 付け根のふくらみ（橙）と赤い点
    const at = (u, y, l) => V(o.x - dz * u + dx * l, o.y + y, o.z + dx * u + dz * l);
    const [q0, q1, q2, q3, q4] = [at(-0.016, 0, 0), at(0.016, 0, 0), at(0, 0.022, 0.004), at(0, -0.034, 0.004), at(0, -0.002, 0.017)];
    for (const [x, y] of [[q2, q0], [q0, q3], [q3, q1], [q1, q2]]) f.tri(q4, y, x, mix(red, 0xff8a50, x === q2 || y === q2 ? 0.45 : 0.1));
  }
  return finish(glass, f, 0.2);
}
