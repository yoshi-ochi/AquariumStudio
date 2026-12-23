import { mix, smooth } from '../creatureKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { shell } from '../creatureReliefKit.js';
import { Faces, line, zoned } from '../creatureZone.js';
import { FIN } from '../finTag.js';
import { V, bead, crest, pack, rays } from './gape70.js';
import { byHeight, thread } from './deep71.js';

/**
 * ナガヅエエソ（Bathypterois guentheri）。参照なし型（2026-12-23、第71弾）。数値の表と出典は docs/model/batches/71.md。
 * +X が頭、体の中心が y=0。腹びれ2本と尾びれの下の1本の条の先が y=-FOOT にそろい、3点で立つ（life71.js の ground と同じ値にする）。
 */
const FOOT = 0.34;
const B = shell({
  top: [[0, 0.007], [0.006, 0.014], [0.025, 0.022], [0.06, 0.031], [0.11, 0.041], [0.18, 0.05], [0.27, 0.055], [0.37, 0.055], [0.48, 0.05], [0.6, 0.041], [0.71, 0.031], [0.79, 0.0265], [0.86, 0.0275]],
  bot: [[0, -0.013], [0.006, -0.02], [0.025, -0.028], [0.06, -0.036], [0.11, -0.046], [0.18, -0.055], [0.27, -0.059], [0.37, -0.056], [0.48, -0.049], [0.6, -0.037], [0.71, -0.026], [0.79, -0.0215], [0.86, -0.0225]],
  wid: [[0, 0.014], [0.006, 0.024], [0.025, 0.035], [0.06, 0.041], [0.11, 0.045], [0.18, 0.047], [0.27, 0.046], [0.37, 0.043], [0.48, 0.037], [0.6, 0.029], [0.71, 0.019], [0.79, 0.0125], [0.86, 0.004]],
});
const { S } = B;
const Y = byHeight(B);
const X = (s) => 0.5 - s;
const BANDS = [[0.345, 0.45], [0.735, 0.805]]; // 白い帯：腹びれの付け根の上と、尾柄
const pale = (s) => Math.max(...BANDS.map(([a, b]) => smooth(a - 0.004, a + 0.004, s) * smooth(b + 0.004, b - 0.004, s)));

export function nagazueeso() {
  const parts = [];
  const fins = [];
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    let c = mix(mix(0x6b645c, 0x49443f, smooth(15, 90, deg)), 0x33302f, smooth(100, 165, deg));
    c = mix(c, 0xd9d3c6, 0.88 * pale(s));
    if (s < 0.215) c = mix(mix(0x8b8378, 0x20242f, smooth(40, 96, deg)), c, smooth(0.17, 0.215, s)); // 頭：上は淡く、横と下は青黒い
    return mix(c, h > 0.5 ? 0xffffff : 0x000000, 0.16 * Math.abs(h - 0.5));
  };
  parts.push(zoned(S, [0, 0.004, 0.014, 0.032, 0.06, 0.095, 0.135, 0.175, 0.21, 0.25, 0.3, 0.341, 0.349, 0.4, 0.446, 0.454, 0.51, 0.57, 0.63, 0.69, 0.731, 0.739, 0.77, 0.801, 0.809, 0.86].map(X), [{ n: 9, to: () => 180, hex: skin }]));

  const f = new Faces();
  const black = (k, i) => mix(0x1d1b1d, 0x4a454a, 0.2 + 0.5 * (i % 2) + 0.2 * k);
  for (const side of [1, -1]) {
    // 大きな口：平たい吻の先から、目のずっと後ろまで切れこむ。下あごが少し前へ出る
    const mouth = [[0.003, -0.005], [0.02, -0.0065], [0.05, -0.0095], [0.085, -0.014], [0.118, -0.0205]];
    parts.push(line(S, mouth.map(([s, y]) => Y.uv(s, y)), [0.004, 0.0046, 0.0044, 0.004, 0.0015], { hex: 0x0c0b0d, side, lift: 0.0016 }));
    parts.push(line(S, mouth.map(([s, y]) => Y.uv(s + 0.002, y + 0.0052)), [0.002, 0.003, 0.003, 0.0026, 0.001], { hex: 0x6f6a68, side, lift: 0.0014 }));
    // とても小さい目
    const e = Y.on(0.058, 0.0145, side, 0.0004);
    parts.push(eyeRings(e.p, e.n, [[0.0078, -0.001, 0x4a4540], [0.006, 0.0016, 0x9aa3a2], [0.0036, 0.0022, 0x08080a]], { k: 8, glint: 0.0011 }));
    parts.push(line(S, [[0.172, 0.034], [0.19, 0.012], [0.195, -0.014], [0.186, -0.036]].map(([s, y]) => Y.uv(s, y)), [0.0012, 0.0042, 0.0046, 0.0018], { hex: 0x0b0b0e, side, lift: 0.0014 })); // えらぶたの縁
    // うろこの黒い縁：後ろへ丸い三日月を、1枚おきにずらして並べる
    [0.6, 0.22, -0.16, -0.54].forEach((v, r) => {
      for (let i = 0; i < 17; i++) {
        const s = 0.226 + (i + (r % 2) / 2) * 0.0365;
        const [m, h] = [(B.back(s) + B.belly(s)) / 2, (B.back(s) - B.belly(s)) / 2];
        const at = (ds, dy) => Y.on(s + ds, m + h * (v + dy), side, 0.0013);
        const [a, b, c, d] = [at(0, 0.17), at(0.0135, 0), at(0, -0.17), at(0.0085, 0)];
        const hex = pale(s) > 0.5 ? 0x8d877c : 0x1b191a;
        f.tri(a.p, b.p, d.p, hex, b.n);
        f.tri(d.p, b.p, c.p, hex, b.n);
      }
    });

    // 胸びれ：上の8本は離れた糸になって前上方へ広がる（いちばん上の2本が最長）。下の5本は短い
    const root = (k) => Y.on(0.207 + 0.004 * k, 0.026 - 0.03 * k, side, -0.003).p;
    for (let i = 0; i < 8; i++) {
      const p = root(i / 11);
      const a = 0.62 + i * 0.2; // 前（0）から上へ測った向き
      const l = i < 2 ? 0.37 - i * 0.02 : 0.325 - (i - 2) * 0.024;
      const at = (k, up, out) => [p.x + Math.cos(a) * l * k, p.y + Math.sin(a) * l * k * up, p.z + side * l * out];
      const g = thread([p.toArray(), at(0.3, 1.25, 0.2), at(0.68, 1.12, 0.36), at(1, 0.9, 0.44 + 0.03 * (i % 2))], [0.0036, 0.003, 0.0025, 0.0015], 8, (k, j) => mix(black(0, j), 0x8d878a, smooth(0.45, 1, k)), 3);
      fins.push([g, FIN.PAIRED, [p.toArray()]]);
    }
    const lb = [0.74, 0.86, 1].map((k) => root(k).toArray());
    const lt = [[0.078, 0.004, 0.066], [0.092, -0.022, 0.06], [0.082, -0.044, 0.048]].map(([x, y, z], i) => [lb[i][0] - x, lb[i][1] + y, lb[i][2] + side * z]);
    fins.push([rays(lb, lt, 5, (i) => (i % 2 ? 0x1f1d1f : 0x524c51), { notch: 0.7 }), FIN.PAIRED, lb]);

    // 腹びれ：外側の条が太くかたい脚になる。先は足のようにふくらむ。残りの条は短い
    const h = Y.on(0.392, -0.046, side, -0.004).p;
    const toe = V(h.x + 0.085, -FOOT + 0.006, side * 0.205);
    parts.push(thread([h.toArray(), [h.x + 0.004, -0.13, side * 0.082], [h.x + 0.034, -0.235, side * 0.143], toe.toArray()], [0.0066, 0.0052, 0.0042, 0.0036], 11, (k, i) => mix(black(0, i), 0x7d7678, smooth(0.6, 1, k)), 5));
    bead(f, toe, 0.006, 0x8f8886, 2);
    const pb = [[0.398, -0.05], [0.406, -0.053], [0.414, -0.055]].map(([s, y]) => Y.on(s, y, side, -0.002).p.toArray());
    const pt = [[0.03, -0.092, 0.05], [0.05, -0.088, 0.036], [0.058, -0.07, 0.022]].map(([x, y, z], i) => [pb[i][0] - x, pb[i][1] + y, pb[i][2] + side * z]);
    fins.push([rays(pb, pt, 7, (i) => (i % 2 ? 0x1f1d1f : 0x524c51), { notch: 0.88 }), FIN.PELVIC, pb]);
  }

  const ray = (i) => (i % 2 ? 0x201e20 : 0x5a5458);
  const Q = (s, deg) => S(X(s), deg, 1);
  const [db, dt] = crest(Q, 0, [[0.462, 0.062, 0.016], [0.482, 0.092, 0.04], [0.52, 0.074, 0.05], [0.568, 0.04, 0.044]]);
  fins.push([rays(db, dt, 13, ray, { notch: 0.86 }), FIN.DORSAL, db]);
  const [ab, at] = crest(Q, 180, [[0.565, 0.05, 0.016], [0.584, 0.07, 0.034], [0.612, 0.056, 0.04], [0.648, 0.032, 0.034]]);
  fins.push([rays(ab, at, 11, ray, { notch: 0.86 }), FIN.ANAL, ab]);

  // 尾びれ：付け根は黒く、先は白い（色の境で2段に分け、同じ付け根からの距離で揺らす）
  const cb = [[X(0.853), 0.026, 0], [X(0.86), 0.0025, 0], [X(0.853), -0.021, 0]];
  const ct = [[-0.5, 0.098, 0], [-0.486, 0.07, 0], [-0.446, 0.03, 0], [-0.434, 0.002, 0], [-0.446, -0.026, 0], [-0.482, -0.064, 0], [-0.492, -0.088, 0]];
  const pick = (L, u) => { const q = u * (L.length - 1); const i = Math.min(L.length - 2, Math.floor(q)); return V(...L[i]).lerp(V(...L[i + 1]), q - i); };
  const tail = new Faces();
  const col = Array.from({ length: 37 }, (_, i) => { const [a, b] = [pick(cb, i / 36), pick(ct, i / 36)]; const e = a.clone().lerp(b, i % 2 ? 0.93 : 1); return [a, a.clone().lerp(b, 0.5), e]; });
  for (let i = 0; i < 36; i++) for (const k of [0, 1]) {
    const hex = k ? (i % 2 ? 0xb9b3a8 : 0xe4dfd4) : ray(i);
    tail.tri(col[i][k], col[i + 1][k], col[i][k + 1], hex, V(0, 0, 1));
    tail.tri(col[i + 1][k], col[i + 1][k + 1], col[i][k + 1], hex, V(0, 0, 1));
  }
  fins.push([tail.build(true), FIN.CAUDAL, cb]);
  // 尾びれのいちばん下の条：3本目の脚
  const heel = V(-0.56, -FOOT + 0.006, 0);
  parts.push(thread([[X(0.85), -0.0165, 0], [-0.41, -0.078, 0], [-0.49, -0.205, 0], heel.toArray()], [0.0062, 0.0054, 0.0044, 0.0036], 11, (k, i) => mix(black(0, i), 0x8d8683, smooth(0.6, 1, k)), 5));
  bead(f, heel, 0.006, 0x8f8886, 2);
  parts.push(f.build(true));
  return { parts: pack(parts, fins), mode: 0 };
}
