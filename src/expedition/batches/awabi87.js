import { V, Faces, hash3, mix, noise, peg, TAU, smooth, lerp, sheet, whisker, ball, crawl, settle, finish, stalk } from './kit87.js';

/** 第87弾：平たい貝（クロアワビ・ヒザラガイ）。参照なし型。値と出典は docs/model/batches/87.md */

const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/**
 * クロアワビ：耳の形の低い殻。頂（巻きの中心）は右後ろの、ふちに近い所。穴は頂から左のふちに沿って前へ並ぶ。
 * 殻の面は「頂から、ふちへ向けて広がる」面で、θ はふちの角度（0 が前、+ が右）、s は頂 0 → ふち 1。
 */
export function kuroawabi(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const brown = mix(body, 0x5c4630, 0.4);
  const green = mix(fin, 0x46503a, 0.6);
  const Y0 = 0.085; // 殻のふちの高さ
  const apex = V(-0.3, 0, 0.13);
  const margin = (t) => V(0.5 * Math.cos(t) * (1 + 0.02 * Math.cos(2 * t)), 0, 0.345 * Math.sin(t) * (1 + 0.05 * Math.cos(t - 0.6)));
  const height = (s, t) => { // 頂から少し進んだ所がいちばん高く、ふちへ下りる
    const dome = 0.17 * (1 - s ** 2.3) - 0.035 * Math.exp(-((s / 0.09) ** 2));
    const spiral = (((t + Math.PI * 1.1 + TAU) % TAU) / TAU); // 巻きの境：頂のまわりを回りながらふちへ向かう溝
    const line = 0.05 + 0.27 * spiral ** 2;
    return dome - 0.03 * Math.exp(-(((s - line) / 0.035) ** 2)) * smooth(1.05, 0.7, spiral + 0);
  };
  const top = (s, t, lift = 0) => { const m = margin(t); const n = 0.009 * (noise(m.x * 9 * s + 4, s * 14, m.z * 9 * s + 2) - 0.5) + 0.0045 * Math.sin(s * 46 + 2 * Math.sin(t * 2)); return V(lerp(apex.x, m.x, s), Y0 + height(s, t) + n * smooth(0, 0.3, s) + lift, lerp(apex.z, m.z, s)); };
  // 穴の列：左（-Z）のふちより少し内側を、頂から前へ
  const row = (k) => { const t = lerp(-2.52, -0.82, k); return [t, lerp(0.3, 0.8, k ** 0.8)]; };
  const NT = 44;
  const ss = [0, 0.07, 0.14, 0.22, 0.31, 0.41, 0.52, 0.63, 0.74, 0.85, 0.94, 1];
  const ts = steps(0, TAU, NT);
  const R = ss.map((s) => ts.map((t) => top(s, t)));
  const paint = (s, t) => {
    const m = margin(t);
    const n = noise(m.x * s * 7 + 3, s * 9, m.z * s * 7);
    const ring = 0.5 + 0.5 * Math.sin(s * 46 + 2 * Math.sin(t * 2));
    return mix(mix(mix(brown, green, smooth(0.35, 0.65, n)), 0x2c2620, 0.35 * ring), 0xa89c84, 0.5 * (1 - smooth(0.02, 0.24, s)) + (n > 0.78 ? 0.15 : 0));
  };
  sheet(f, R, (j, i) => paint((ss[j] + ss[j + 1]) / 2, (ts[i] + ts[i + 1]) / 2), () => V(0, 1, 0));
  for (let i = 0; i < NT; i++) { // ふちの厚みと、裏の真珠色
    const low = (p, k, y) => V(p.x * k, p.y - y, p.z * k);
    const [a, b] = [R[ss.length - 1][i], R[ss.length - 1][i + 1]];
    const o = a.clone().setY(0);
    f.tri(a, b, low(a, 0.99, 0.02), 0x3a322a, o); f.tri(b, low(b, 0.99, 0.02), low(a, 0.99, 0.02), 0x3a322a, o);
    const pearl = [0xcfe0d8, 0xe4d4e0, 0xd4e4ec][i % 3];
    f.tri(low(a, 0.99, 0.02), low(b, 0.99, 0.02), low(a, 0.8, -0.03), pearl, V(0, -1, 0)); f.tri(low(b, 0.99, 0.02), low(b, 0.8, -0.03), low(a, 0.8, -0.03), pearl, V(0, -1, 0));
  }
  for (let k = 0; k < 11; k++) { // 前の5つが開いた穴、うしろはふさがったこぶ
    const q = (k + 0.3) / 10.6;
    const [t, s] = row(q);
    const open = k > 5;
    const p = top(s, t);
    const r = 0.007 + 0.0125 * q;
    const n = V(0, 1, -0.55).normalize();
    peg(f, [p.clone().addScaledVector(n, -0.012), p.clone().addScaledVector(n, 0.012 + 0.008 * q)], [r * 1.75, r * (open ? 1.05 : 0.5)], (j) => (j === 0 ? mix(brown, 0xa8987c, 0.55) : open ? 0x080808 : mix(brown, 0x8a7a62, 0.5)), 8, k);
  }
  // 足：殻のふちから少し出る。黒い上足のひだと触手
  const skin = mix(belly, 0x24221e, 0.6);
  const foot = crawl({ x0: -0.47, x1: 0.5, w: 0.325, h: 0.13, skin, pale: 0x5a5444, under: 0xb8a888, k: 18, peak: 0.5, ruffle: 0.05, tail: 0.09, xs: 18 });
  // 殻と足のあいだをふさぐ、黒い上足の幕
  sheet(f, [[0.95, 0.072], [0.93, 0.045], [0.9, 0.014]].map(([k, y]) => steps(0, TAU, 40).map((t, i) => { const m = margin(t); return V(m.x * (k + (i % 2 ? 0.015 : 0)), y, m.z * (k + (i % 2 ? 0.015 : 0))); })), (j, i) => mix(skin, 0x5a5444, 0.5 * hash3(i % 40, j, 5)), (m) => m.setY(0));
  const N = 58;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * TAU;
    const m = margin(t);
    const o = V(Math.cos(t), 0, Math.sin(t) * 1.2).normalize();
    const L = 0.055 + 0.05 * hash3(i, 1, 2);
    const p = V(m.x * 0.93, 0.055 + 0.012 * (i % 2), m.z * 0.93);
    whisker(f, [p, p.clone().addScaledVector(o, L * 0.6).add(V(0, 0.012, 0)), p.clone().addScaledVector(o, L + 0.02).add(V(0.02 * (hash3(i, 3, 3) - 0.5), -0.008 + 0.03 * hash3(i, 2, 2), 0))], [0.0095, 0.007, 0], () => (i % 3 ? 0x1e1c1a : 0x4a463a), 4);
  }
  // 頭：長い触角と、短い柄の目
  const head = stalk([[0.36, 0.06, 0.02], [0.5, 0.06, 0.02], [0.555, 0.045, 0.02]], [[0.05, 0.08], [0.04, 0.065], [0.02, 0.035]], (j, i) => mix(skin, 0x6a604c, 0.4 * hash3(i, j, 1)), 8, 5);
  for (const s of [-1, 1]) {
    whisker(f, [[0.5, 0.07, 0.02 + s * 0.05], [0.59, 0.095, 0.02 + s * 0.09], [0.69, 0.09, 0.02 + s * 0.12]], [0.015, 0.011, 0.001], () => 0x26241f, 5, 6);
    whisker(f, [[0.48, 0.065, 0.02 + s * 0.07], [0.53, 0.082, 0.02 + s * 0.105]], [0.013, 0.012], () => 0x3a362c, 5);
    ball(f, V(0.535, 0.086, 0.02 + s * 0.11), 0.012, 0x08080a);
  }
  return finish(settle([foot.geo, head, f.build(true)], { k: 1 }), []);
}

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
