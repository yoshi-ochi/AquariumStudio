import { loft, mix, smooth } from '../creatureKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { Faces, foil, line, onSurf, strip, zoned } from '../creatureZone.js';
import { eyeRings } from '../creatureCephKit.js';
import { shell } from '../creatureReliefKit.js';
import { FIN } from '../finTag.js';
import { V, mesh, pack } from './gape70.js';

/**
 * ダルマザメ（Isistius brasiliensis）。参照なし型（2026-12-23、第70弾）。数値の表と出典は docs/model/batches/70.md。
 * 全長1、+X が頭。s は吻の先からの距離、角度は背の正中 0°〜腹の正中 180°。
 */
const X = (s) => 0.5 - s;
const B = shell({
  top: [[0, 0.014], [0.004, 0.026], [0.014, 0.038], [0.035, 0.047], [0.07, 0.053], [0.13, 0.057], [0.25, 0.06], [0.36, 0.0585], [0.48, 0.053], [0.58, 0.045], [0.68, 0.034], [0.76, 0.0225], [0.81, 0.0155], [0.872, 0.012]],
  bot: [[0, -0.014], [0.004, -0.026], [0.014, -0.038], [0.035, -0.0475], [0.07, -0.0535], [0.13, -0.058], [0.25, -0.0625], [0.36, -0.061], [0.48, -0.054], [0.58, -0.0445], [0.68, -0.032], [0.76, -0.02], [0.81, -0.0125], [0.872, -0.0075]],
  wid: [[0, 0.015], [0.004, 0.028], [0.014, 0.041], [0.035, 0.05], [0.07, 0.054], [0.13, 0.056], [0.25, 0.058], [0.36, 0.056], [0.48, 0.049], [0.58, 0.04], [0.68, 0.029], [0.76, 0.0175], [0.81, 0.0105], [0.872, 0.0035]],
});
const { S } = B;
const COLLAR = [0.128, 0.212];

export function darumazame() {
  const parts = [];
  const fins = [];
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    let k = mix(mix(0x4b392d, 0x66503f, smooth(5, 85, deg)), 0x957e68, smooth(92, 150, deg));
    if (s > COLLAR[0] && s < COLLAR[1]) k = mix(k, 0x2c1f18, 0.35 + 0.6 * smooth(35, 90, deg)); // のどの暗い首輪
    if (s > 0.8) k = mix(k, 0x3d2e25, smooth(0.8, 0.87, s));
    return mix(k, h > 0.5 ? 0xffffff : 0x000000, 0.09 * Math.abs(h - 0.5));
  };
  parts.push(zoned(S, [0, 0.003, 0.009, 0.02, 0.036, 0.056, 0.078, 0.102, COLLAR[0], 0.156, 0.184, COLLAR[1], 0.25, 0.3, 0.355, 0.41, 0.465, 0.52, 0.575, 0.63, 0.685, 0.735, 0.78, 0.825, 0.872].map(X), [{ n: 10, to: () => 180, hex: skin }]));

  // ---- 口：腹側の短い横向きの口。厚いくちびるの輪と、下あごの大きな三角の歯 ----
  const ring = (a, k = 1) => { // a：0 右の口角 → 90 前 → 180 左 → 270 後ろ
    const [c, n] = [Math.cos(a), Math.sin(a)];
    return [X(0.0655 - (n > 0 ? 0.021 : 0.017) * n * k), 180 - 62 * Math.abs(c) * k, c < 0 ? -1 : 1];
  };
  const M = 22;
  const loopAt = (k, lift) => Array.from({ length: M }, (_, i) => onSurf(S, ...ring(((i + 0.5) / M) * Math.PI * 2, k), lift));
  const lips = Array.from({ length: M }, (_, i) => {
    const o = onSurf(S, ...ring(((i + 0.5) / M) * Math.PI * 2), 0.002);
    const c = onSurf(S, X(0.0655), 180, 1).p;
    const out = o.p.clone().sub(c).addScaledVector(o.n, -o.p.clone().sub(c).dot(o.n)).normalize();
    return Array.from({ length: 6 }, (_, j) => { const t = (j / 6) * Math.PI * 2; return o.p.clone().addScaledVector(out, Math.cos(t) * 0.0062).addScaledVector(o.n, Math.sin(t) * 0.0068).toArray(); });
  });
  parts.push(loft([...lips, lips[0]], (j, i) => mix(0x6b5444, 0x8d7462, 0.7 * hash3(j % M, i, 1) + (i === 1 || i === 2 ? 0.3 : 0)), { capStart: false, capEnd: false }));
  const f = new Faces();
  const [R1, R2] = [loopAt(0.95, 0.0028), loopAt(0.5, 0.0022)];
  const mid = onSurf(S, X(0.0655), 180, 1, 0.0022);
  const shut = (R) => [...R, R[0]].map(({ p }) => p);
  mesh(f, [shut(R1), shut(R2), shut(R2).map(() => mid.p)], (j) => (j ? 0x2a1414 : 0x4a2a28), () => mid.n);
  const T = 15; // 下あごの歯（実物は25〜31本の列）。底どうしが接する三角の板
  const row = Array.from({ length: T + 1 }, (_, i) => onSurf(S, ...ring(Math.PI * (1.03 + (0.94 * i) / T), 0.86), 0.0036));
  for (let i = 0; i < T; i++) {
    const [a, b] = [row[i], row[i + 1]];
    const c = a.p.clone().lerp(b.p, 0.5);
    const n = a.n.clone().add(b.n).normalize();
    const l = 0.023 * (0.62 + 0.38 * Math.sin((Math.PI * (i + 0.5)) / T));
    const tip = c.clone().add(V(l * 0.9, 0, 0)).addScaledVector(n, l * 0.36);
    f.tri(a.p, b.p, tip, i % 2 ? 0xe9e6dc : 0xd5d1c4, n);
    f.tri(a.p.clone().addScaledVector(n, -0.002), b.p.clone().addScaledVector(n, -0.002), tip, 0xaaa598, n.clone().negate());
  }
  const U = Array.from({ length: 12 }, (_, i) => onSurf(S, ...ring(Math.PI * (0.08 + (0.84 * i) / 11), 0.86), 0.0034)); // 上あごの小さな歯
  for (const { p, n } of U) f.tri(p.clone().add(V(0, 0, 0.0012)), p.clone().add(V(0, 0, -0.0012)), p.clone().add(V(-0.0055, 0, 0)).addScaledVector(n, 0.002), 0xd8d4c8, n);
  parts.push(f.build(true));

  const light = new Faces();
  for (const side of [1, -1]) {
    // 目：頭の前寄りの、大きな楕円の緑の目
    const e = onSurf(S, X(0.054), 66, side, -0.0008);
    parts.push(eyeRings(e.p, e.n, [[0.0168, -0.0026, 0x241a15], [0.0152, 0.0026, 0x35684c], [0.0116, 0.0046, (i) => (i % 2 ? 0x6fae84 : 0x5c9d74)], [0.0078, 0.0056, 0x07120c]], { k: 14, stretch: 1.24, glint: 0.0024 }));
    parts.push(line(S, [[X(0.092), 40], [X(0.098), 44], [X(0.102), 50]], [0.003, 0.0075, 0.003], { hex: 0x17100c, side, lift: 0.0014 })); // 噴水孔
    parts.push(line(S, [[X(0.0105), 92], [X(0.014), 98], [X(0.019), 102]], [0.002, 0.0055, 0.002], { hex: 0x17100c, side, lift: 0.0014, eps: 0.002 })); // 鼻孔
    for (const s of [0.152, 0.164, 0.176, 0.188, 0.2]) { // えら穴：小さい5対
      const pts = [92, 99, 106, 113].map((d, i) => [X(s + 0.002 * Math.sin((i / 3) * Math.PI)), d]);
      parts.push(line(S, pts, [0.0012, 0.0034, 0.0034, 0.0012], { hex: 0x0d0806, side, lift: 0.0013 }));
      parts.push(line(S, pts.map(([x, d]) => [x - 0.0034, d]), 0.0016, { hex: 0x5c4637, side, lift: 0.0013 }));
    }
    // 腹の発光：首輪を除く腹に、淡い緑を重ねる
    for (const ss of [[0.095, 0.11, 0.126], [0.214, 0.27, 0.33, 0.39, 0.45, 0.51, 0.57, 0.63, 0.69, 0.75]]) {
      const g = strip(S, ss.map((s) => [X(s), 128]), ss.map((s) => [X(s), 180]), { hex: 0x04160c, side, lift: 0.0016, k: 3 });
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i += 3) { const v = [0, 1, 2].map((k) => V(p.getX(i + k), p.getY(i + k), p.getZ(i + k))); light.tri(...v, 0x04160c); }
    }
    // 胸びれ：短い台形。腹びれ：背びれより大きい
    const pale = (j, i) => (i === 3 || i === 4 ? 0xa08d7c : mix(0x54402f, 0x6b5442, i % 2));
    const r = (s, deg, k = 0.94) => { const q = S(X(s), deg, side); return [q.x, q.y * k, q.z * k]; };
    const wing = (a, b, dir, len, sweep, tipK, t, kind) => {
      const at = (k) => { const [p, q] = [V(...a), V(...b)]; const m = p.clone().lerp(q, 0.5); const w = (1 - (1 - tipK) * k) * (k === 1 ? 0.6 : 1); const o = V(-sweep * k, dir[1] * len * k, side * dir[2] * len * k); return { a: m.clone().add(p.clone().sub(m).multiplyScalar(w)).add(o).toArray(), b: m.clone().add(q.clone().sub(m).multiplyScalar(w)).add(o).toArray(), t: t * (1 - 0.7 * k) }; };
      const g = foil([at(0), at(0.5), at(0.86), at(1)], pale);
      fins.push([g, kind, [a, b]]);
    };
    wing(r(0.214, 106), r(0.264, 113), [0, -0.36, 0.93], 0.068, 0.026, 0.9, 0.009, FIN.PAIRED);
    wing(r(0.62, 144), r(0.675, 150), [0, -0.68, 0.73], 0.04, 0.026, 0.72, 0.006, FIN.PELVIC);
  }
  const glow = light.build(true);
  glow.userData.glow = true;
  parts.push(glow);

  // ---- 背びれ2つ（第2がわずかに大きい）。後ろの先は小さくとがる ----
  const dorsal = (s0, base, h) => {
    const y = (s) => B.back(s) - 0.003;
    const secs = [[0, -0.08, 1, 0.008], [0.5, 0.12, 1.08, 0.0062], [0.86, 0.34, 1.08, 0.004], [1, 0.58, 0.94, 0.002]].map(([k, a, b, t]) => ({ a: [X(s0 + base * a), y(s0 + base * a * (1 - k)) + h * k, 0], b: [X(s0 + base * b), y(s0 + base) + h * k * 0.92, 0], t }));
    fins.push([foil(secs, (j, i) => (j > 1 || i === 3 || i === 4 ? 0x9a8674 : mix(0x4b392d, 0x5f4a3a, i % 2))), FIN.DORSAL, [secs[0].a, secs[0].b]]);
  };
  dorsal(0.578, 0.036, 0.024);
  dorsal(0.69, 0.041, 0.0275);

  // ---- 尾びれ：下葉が上葉とほぼ同じ大きさ。上葉の後ろの縁に切れ込み。縁は暗い ----
  const P = (L) => L.map(([s, y]) => [X(s), y, 0]);
  const base = P([[0.795, 0.0155], [0.835, 0.0125], [0.87, 0.011], [0.871, 0.006], [0.871, 0.001], [0.87, -0.005], [0.835, -0.0085], [0.8, -0.0125]]);
  const rim = P([[0.812, 0.03], [0.842, 0.056], [0.882, 0.085], [0.93, 0.107], [0.97, 0.118], [0.998, 0.119], [1, 0.106], [0.98, 0.09], [0.965, 0.075], [0.972, 0.06], [0.95, 0.034], [0.934, 0.01], [0.938, -0.016], [0.952, -0.045], [0.96, -0.071], [0.95, -0.088], [0.922, -0.084], [0.884, -0.064], [0.848, -0.04], [0.806, -0.0205]]);
  const g = new Faces();
  const pick = (Q, u) => { const k = u * (Q.length - 1); const i = Math.min(Q.length - 2, Math.floor(k)); return V(...Q[i]).lerp(V(...Q[i + 1]), k - i); };
  const N = 38;
  const col = Array.from({ length: N + 1 }, (_, i) => { const [a, b] = [pick(base, i / N), pick(rim, i / N)]; return [a, a.clone().lerp(b, 0.82), b]; });
  for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) {
    const h = k ? 0x2a1e18 : mix(0x59463a, 0x745f50, i % 2 ? 0.2 : 0.8);
    g.tri(col[i][k], col[i + 1][k], col[i][k + 1], h, V(0, 0, 1));
    g.tri(col[i + 1][k], col[i + 1][k + 1], col[i][k + 1], h, V(0, 0, 1));
  }
  fins.push([g.build(true), FIN.CAUDAL, base]);
  return { parts: pack(parts, fins), mode: 0 };
}
