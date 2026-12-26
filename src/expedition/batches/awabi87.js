import { V, Faces, hash3, mix, peg, TAU, smooth, lerp, settle, finish } from './kit87.js';

/** 第87弾：平たい貝（ヒザラガイ）。参照なし型。値と出典は docs/model/batches/87.md */

/** ヒザラガイ：8枚の殻板と、とげの生えた肉帯 */
export function hizaragai(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const dark = mix(fin, 0x2e2a22, 0.4);
  const pale = mix(belly, 0xd8ccb0, 0.35);
  const HALF = (x) => 0.3 * Math.sqrt(Math.max(0, 1 - Math.abs(x / 0.5) ** 2.5)); // 体の外の半幅
  const belt = 0.095; // 肉帯の幅
  const inner = (x) => Math.max(0, HALF(x * 1.0) - belt * (0.9 + 0.1 * Math.cos(x * 3)));
  const H = (x) => 0.215 * Math.sqrt(Math.max(0, 1 - Math.abs(x / 0.46) ** 2.6)) + 0.035;
  // 肉帯：ふちへ丸く下りる帯。白っぽい帯と黒い帯が交互
  const N = 64;
  const band = (t) => Math.sin(t * 15 + 1.2 * Math.sin(t * 3)) > 0.1;
  const rim = (t, k) => { // k 0 内のふち → 1 外のふち（底）
    const [cx, sx] = [Math.cos(t), Math.sin(t)];
    const e = (q) => Math.sign(q) * Math.abs(q) ** 0.8;
    const out = V(0.5 * e(cx), 0, 0.3 * e(sx));
    const q = 1 - (1 - k) * 0.36;
    return V(out.x * (1 - (1 - q) * 0.75), [0.092, 0.095, 0.07, 0.03, 0][Math.round(k * 4)], out.z * q);
  };
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) {
    const [t0, t1] = [(i / N) * TAU, ((i + 1) / N) * TAU];
    const [a, b, d, e] = [rim(t0, k / 4), rim(t1, k / 4), rim(t0, (k + 1) / 4), rim(t1, (k + 1) / 4)];
    const o = a.clone().setY(0).normalize().multiplyScalar(0.3 + k * 0.4).add(V(0, 1 - k * 0.2, 0));
    const h = (q) => mix(band((t0 + t1) / 2) ? pale : dark, 0x7a7058, 0.35 * hash3(i, k, q));
    f.tri(a, b, d, h(1), o); f.tri(b, e, d, h(2), o);
  }
  for (let i = 0; i < N; i++) f.tri(rim((i / N) * TAU, 1), rim(((i + 1) / N) * TAU, 1), V(0, 0, 0), 0xc89a6a, V(0, -1, 0)); // 足の裏
  for (let i = 0; i < 230; i++) { // 石灰質のとげ
    const t = hash3(i, 1, 2) * TAU;
    const row = i % 4;
    const k = [0.12, 0.4, 0.66, 0.92][row];
    const j = Math.min(3, Math.floor(k * 4));
    const p = rim(t, j / 4).lerp(rim(t, (j + 1) / 4), k * 4 - j);
    const o = p.clone().setY(0).normalize().multiplyScalar(0.35 + 0.8 * k).add(V(0, 1.1 - k, 0)).normalize();
    const L = 0.024 + 0.02 * hash3(i, 2, 5) + 0.012 * k;
    peg(f, [p.clone().addScaledVector(o, -0.006), p.clone().addScaledVector(o, L)], [0.0095, 0.0035], () => mix(band(t) ? 0xeae0c8 : 0x4a4436, 0x8a8068, 0.35 * hash3(i, 4, 1)), 3, i);
  }
  // 殻板：8枚。後ろの板ほど下にもぐるよう、前の板のうしろのふちを、次の板の上へ重ねる
  const cuts = [0.395, 0.285, 0.18, 0.075, -0.03, -0.135, -0.235, -0.325, -0.405];
  for (let v = 0; v < 8; v++) {
    const [x1, x0] = [cuts[v] + (v ? -0.004 : 0), cuts[v + 1] - (v < 7 ? 0.03 : 0)];
    const M = 6;
    const L = 4;
    const P = Array.from({ length: L + 1 }, (_, j) => Array.from({ length: M * 2 + 1 }, (_, i) => {
      const w = (i - M) / M;
      const g = j / L; // 0 前 → 1 後ろ
      const beak = 0.022 * (1 - Math.abs(w)) * g; // 後ろのふちは中央がとがる
      const x = x1 + (x0 - x1) * g - beak + (v === 0 ? 0 : 0.014 * w * w * (1 - g));
      const mid = (x1 + x0) / 2;
      const hw = Math.max(0.03, inner(v === 0 ? lerp(x, mid, 0.35) : v === 7 ? lerp(x, mid, 0.45) : x)) * 1.03;
      const end = v === 0 ? smooth(-0.35, 0.8, g) : v === 7 ? smooth(-0.35, 0.8, 1 - g) : 1; // 両端の板は、肉帯まで丸く下りる
      const y = 0.078 + (H(x) - 0.075) * (1 - Math.abs(w) ** 1.7) * end + 0.036 * g - 0.018;
      return V(x, y, w * hw);
    }));
    const tone = (w, g, q) => { // 中央はすり減って淡く、両わきは暗い。成長の筋
      const a = Math.abs(w);
      const worn = Math.max(0, 1 - a / 0.42) * (0.55 + 0.45 * hash3(v, 1, 1));
      const col = mix(mix(body, 0x3a3428, 0.3 + 0.2 * hash3(v, 2, q)), 0xa89470, g > 0.7 ? 0.5 : 0.08 + 0.1 * g); // 後ろのふちは淡い
      return mix(mix(col, 0x1c1812, g < 0.25 && v ? 0.6 : 0), 0xc0ae8c, worn * (g < 0.25 ? 0.35 : 0.8));
    };
    for (let j = 0; j < L; j++) for (let i = 0; i < M * 2; i++) {
      const [a, b, d, e] = [P[j][i], P[j][i + 1], P[j + 1][i], P[j + 1][i + 1]];
      const w = (i + 0.5 - M) / M;
      const o = V(0, 1, w);
      f.tri(a, b, d, tone(w, (j + 0.3) / L, 0), o); f.tri(b, e, d, tone(w, (j + 0.6) / L, 1), o);
    }
    const drop = (p, x) => V(p.x + x, p.y - 0.03, p.z);
    for (let i = 0; i < M * 2; i++) for (const [j, x, o] of [[L, 0.012, V(-1, 0.2, 0)], ...(v === 0 ? [[0, -0.01, V(1, 0.2, 0)]] : [])]) { const [a, b] = [P[j][i], P[j][i + 1]]; f.tri(a, b, drop(a, x), 0x2a261e, o); f.tri(b, drop(b, x), drop(a, x), 0x2a261e, o); }
  }
  return finish(settle([f.build(true)], { len: 1, axis: 'x' }), []);
}
