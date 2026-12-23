import { mix, smooth } from './creatureKit.js';
import { hash, limb, leaf, spike, finish, legTag } from './creatureArthro.js';
import { backbone, segBody, walker, whip } from './creatureLobsterKit.js';

/**
 * オオグソクムシ（第46弾。参照なし型。Bathynomus doederleini）。体長を 1 とし、+X が頭、海底が y = 0。
 * 体長は体幅の約3倍 [Wikipedia]。頭・胸節7・腹節5・腹尾節。腹尾節の中央は盛り上がり、後ろのふちに7本のとげ。
 * 眼は頭の脇から下へ回る大きな三角の複眼。短い第1触角と長い第2触角。あしは7対。淡い紫〜灰色。各節の長さの比と触角の長さは推定
 */
const HEAD = 0.5;
const W = (s) => 0.168 * (1 - 0.42 * smooth(0.22, 0.52, s) ** 1.5) * (1 - 0.34 * smooth(-0.12, -0.42, s));
const H = (s) => 0.112 * (1 - 0.42 * smooth(0.26, 0.52, s)) * (1 - 0.5 * smooth(-0.12, -0.44, s));

export function ogusoku(c, { solid }) {
  const gray = 0xa79aa0; const lilac = 0xb9a8b4; const dark = 0x756a74; const pale = 0xddd2d2; const low = 0xe6dcd6;
  const B = backbone(HEAD, -0.5, 0.075, (s) => 7 * smooth(-0.1, -0.45, s) - 8 * smooth(0.2, 0.5, s));
  // 節の境：頭 | 胸節7 | 腹節5
  const edge = [0.5, 0.405, 0.322, 0.245, 0.166, 0.086, 0.008, -0.066, -0.132, -0.166, -0.198, -0.23, -0.262, -0.292];
  const st = [[0.5, W(0.5) * 0.62, H(0.5) * 0.45, 0.022, 'head'], [0.482, W(0.48) * 0.84, H(0.48) * 0.8, 0.03, 'head']];
  edge.slice(1).forEach((b, q) => {
    const a = q ? edge[q] : 0.46;
    const m = (a + b) / 2;
    const tag = q === 0 ? 'head' : q < 8 ? `t${q}` : `p${q}`;
    if (q) st.push([a, W(a) * 0.95, H(a) * 0.94, 0.034, tag]);
    if (q < 8) st.push([m, W(m), H(m), 0.036, tag]);
    st.push([b + 0.002, W(b) * 1.02, H(b) * 1.035, 0.034, 'rim']);
  });
  st.push([-0.294, W(-0.3) * 0.95, H(-0.3) * 0.96, 0.03, 'tel'], [-0.35, W(-0.34) * 0.92, H(-0.34), 0.026, 'tel'], [-0.42, W(-0.42) * 0.84, H(-0.42) * 0.8, 0.018, 'tel'], [-0.462, W(-0.45) * 0.62, H(-0.45) * 0.5, 0.012, 'tel'], [-0.474, W(-0.45) * 0.5, 0.01, 0.007, 'tel']);
  const N = 14;
  const parts = [segBody(B, st, (k, i, s, tag, j) => {
    if (k >= 5) return mix(low, lilac, 0.25);
    if (tag === 'rim') return mix(dark, gray, 0.35); // 節と節のかさなりの影
    if (k === 4) return mix(pale, lilac, 0.4);
    const col = mix(mix(gray, lilac, hash(j, 3)), dark, 0.32 * hash(i, j) + (k === 0 ? 0.1 : 0));
    return tag === 'tel' ? mix(col, pale, 0.12) : mix(col, pale, k === 3 ? 0.3 : 0.05);
  }, { N, pow: 0.7 })];
  // 腹尾節の中央の稜と、後ろのふちの7本のとげ
  parts.push(limb([B.place(-0.3, H(-0.3) * 0.9, 0), B.place(-0.38, H(-0.38) * 1.0, 0), B.place(-0.462, H(-0.45) * 0.5, 0)], [0.012, 0.011, 0.005], () => mix(lilac, pale, 0.4), { n: 4 }));
  for (let q = -3; q <= 3; q++) {
    const z = q * 0.0215;
    parts.push(spike(solid, B.place(-0.468 + 0.008 * Math.abs(q) ** 1.5 * 0.6, 0.002, z), B.vec(-0.46, -1, 0.12, q * 0.12), 0.0088, q ? 0.036 : 0.046, mix(pale, dark, 0.15), 4));
  }
  const tags = [];
  for (const z of [-1, 1]) {
    // 胸節の底節板：各節の脇から後ろ下へ張り出す
    for (let q = 2; q <= 8; q++) { const s = (edge[q - 1] + edge[q]) / 2 - 0.008; const w = W(s) * 0.97; parts.push(leaf(B.place(s + 0.028, -0.002, z * w), B.place(s - 0.03 - q * 0.0022, -0.036, z * (w + 0.013)), [[0.018, 0.018], [0.024, 0.024], [0.02, 0.02], [0.006, 0.006]], B.vec(s, 0.6, -0.8, 0), 0.005, (j) => mix(lilac, pale, 0.25 + 0.15 * j))); }
    for (let q = 9; q <= 12; q++) { const s = (edge[q - 1] + edge[q]) / 2; parts.push(spike(solid, B.place(s, -0.006, z * W(s) * 0.93), B.vec(s, -1, -0.25, z * 0.4), 0.0125, 0.046, mix(lilac, pale, 0.3), 4)); }
    // 複眼：頭の脇から下へ回る大きな三角。暗い縁の内側が、光を返して少し明るい
    const e = B.place(0.452, 0.022, z * W(0.452) * 0.9);
    const n = [0.55, 0.22, z * 0.8];
    parts.push(spike(solid, go3(e, n, -0.004), n, 0.036, 0.014, 0x3a3236, 3), spike(solid, go3(e, n, 0.0035), n, 0.021, 0.009, 0x77716a, 3));
    // 第1触角（短い）と第2触角（長い）
    const S = B.place(0.488, 0.006, z * 0.03);
    parts.push(limb([S, [S[0] + 0.03, S[1] + 0.004, S[2] + z * 0.02], [S[0] + 0.05, S[1] - 0.004, S[2] + z * 0.055]], [0.0095, 0.0065, 0.002], () => mix(lilac, pale, 0.4), { n: 4, steps: 4 }));
    const T = B.place(0.476, -0.014, z * 0.046);
    const K = [T[0] + 0.048, T[1] + 0.004, z * 0.105];
    parts.push(limb([T, K], [0.0135, 0.0095], (j) => (j % 2 ? pale : lilac), { n: 5, steps: 4 }));
    parts.push(whip([K, [K[0] + 0.03, K[1] + 0.012, z * 0.175], [K[0] - 0.03, K[1] + 0.012, z * 0.25], [K[0] - 0.16, K[1] - 0.004, z * 0.29]], 0.0075, 0.0018, (t, j) => mix(lilac, dark, j % 2 ? 0.35 : 0.05), { n: 4, steps: 10 }));
    // あし7対：前の3対は短く前へ、後ろの4対は歩くために長い
    [[0.365, 52, 0.72], [0.285, 64, 0.76], [0.206, 78, 0.8], [0.126, 96, 0.96], [0.047, 112, 1.06], [-0.029, 128, 1.14], [-0.1, 142, 1.16]].forEach(([s, yaw, k], q) => {
      const hip = B.place(s, -0.03, z * W(s) * 0.62);
      const { parts: g } = walker(hip, [[yaw, 2, 0.07 * k], [yaw, -6, 0.055 * k], [yaw + 4, 0, 0.055 * k], [yaw + 4, 0, 0.028 * k]], [0.0135, 0.0115, 0.0095, 0.0072, 0.0012], z, (m, t) => (m === 3 ? dark : mix(low, lilac, 0.25 + 0.4 * t)), { n: 4, dactyl: -8, steps: 2 });
      parts.push(...g);
      for (const p of g) tags.push(legTag(p, q + (z > 0 ? 0 : 1), hip, 0.19 * k));
    });
    // 尾肢：腹尾節の両脇に広がる2枚。腹尾節の先から大きくは出ない
    for (const [deg, l, w, q] of [[14, 0.135, 0.028, 0], [30, 0.13, 0.021, 1]]) {
      const a = B.place(-0.335, -0.012 - q * 0.004, z * (0.07 + q * 0.012));
      const r = (deg * Math.PI) / 180;
      const b = [a[0] - Math.cos(r) * l, a[1] - 0.012, a[2] + z * Math.sin(r) * l];
      parts.push(leaf(a, b, [[w * 0.5, w * 0.5], [w * 0.95, w * 0.9], [w * 1.05, w], [w * 0.5, w * 0.5]], [-Math.sin(r), 0, -z * Math.cos(r)], 0.006, (j) => mix(lilac, pale, 0.2 + 0.2 * j)));
    }
    // 腹の下の腹肢（えら）
    parts.push(leaf(B.place(-0.15, -0.032, z * 0.045), B.place(-0.34, -0.026, z * 0.04), [[0.035, 0.035], [0.042, 0.042], [0.038, 0.038], [0.02, 0.02]], [0, 0, 1], 0.008, (j) => mix(low, lilac, 0.2 * j)));
  }
  return finish(parts, tags);
}
const go3 = (p, d, l) => p.map((v, i) => v + d[i] * l);
