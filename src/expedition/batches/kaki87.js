import { Faces, V, hash3, mix, noise, peg, TAU, smooth, settle, finish } from './kit87.js';
import { bivalve, lay, FLAT, UP, tentacle, rock, ball, sheet } from './bivalve87.js';

/** 第87弾：岩に付く二枚貝（マガキ・ムラサキイガイ・ウコンハネガイ・ショウジョウガイ）。参照なし型。値と出典は docs/model/batches/87.md */
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const ROCK = [0x6a665c, 0x5a564e, 0x7a7466, 0x646a58];

export function magaki(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const gray = mix(body, 0xa09a88, 0.4);
  const plum = mix(fin, 0x4c3e50, 0.5);
  const white = mix(belly, 0xe8e4d4, 0.4);
  // ふち：細長い不規則な涙形。ちょうつがいの側がとがる
  const margin = (u) => { const t = (u * 2 - 1) * 2.75; const k = 1 + 0.07 * Math.sin(t * 5 + 1) + 0.045 * Math.sin(t * 9 + 2); const y = 0.53 + 0.47 * Math.cos(t) * k; return [(0.27 + 0.07 * Math.cos(t)) * Math.sin(t) * k + 0.05 * Math.sin(y * 3), Math.max(0, y)]; };
  const leaf = (s) => { const q = s * 6; return q - Math.floor(q); }; // 薄い板が重なる段（1段ごとに、ふちが少しめくれる）
  const M = bivalve({
    margin, beak: 0, theta: 0.5, side: { [-1]: { theta: 0.95 }, 1: { theta: 0.34 } }, gape: 0.13, thick: 0.02, round: 0.35, edge: 0.05,
    bump: (u, s, side) => { const n = Math.sin(u * 38 + 2 * noise(u * 5, s * 2, side)); return [0.02 * n * leaf(s) * s, (0.012 + 0.03 * leaf(s) ** 2 * (0.6 + 0.7 * noise(u * 14, Math.floor(s * 6), side + 4)) + 0.012 * n * s) * smooth(0, 0.15, s)]; },
    wave: (u) => 0.022 * Math.sin(u * 30 + 1),
  });
  const ss = [0]; // 段の終わりと、次の段の始まりを近づけて、板の重なりに見せる
  for (let k = 1; k <= 6; k++) ss.push((k - 0.55) / 6, (k - 0.02) / 6);
  ss[ss.length - 1] = 0.997;
  for (const side of [1, -1]) M.shell(f, side, {
    nu: 34, ss, inner: [1, 0.7, 0.2],
    hex: (u, s, sd) => { const e = leaf(s); const ray = Math.sin(u * 38 + 0.6) > 0.45; return mix(mix(mix(gray, 0x5c584c, 0.6 * noise(u * 12, s * 8, sd + 2)), plum, ray ? 0.55 : 0.08), white, e > 0.7 ? 0.36 : 0.12); },
    inHex: (u, s) => (s > 0.84 ? mix(plum, 0x2c2430, 0.4) : white),
  });
  // 外套膜のふち：黒いひだと、クリーム色の身
  const us = steps(0.14, 0.86, 40);
  for (const side of [1, -1]) {
    const e = (u, k) => M.point(u, 0.95 - 0.05 * k, side, 0.02).lerp(M.point(u, 0.9, -side, 0.02), 0.08 + 0.25 * k);
    sheet(f, [0, 1].map((k) => us.map((u) => e(u, k))), (k, i, q) => (q ? 0x2c2628 : 0x4a4042), (m) => m.sub(V(0, 0.5, 0)));
    for (let i = 0; i < us.length - 1; i++) {
      const [a, b] = [e(us[i], 0), e(us[i + 1], 0)];
      const o = a.clone().sub(V(0, 0.5, 0));
      const m = a.clone().lerp(b, 0.5);
      tentacle(f, m, o.clone().normalize(), 0.028 + 0.014 * hash3(i, side, 1), 0.007, i % 2 ? 0x1c181a : 0x6a5c58, { seg: 1 });
    }
  }
  sheet(f, [-1, 0, 1].map((w) => steps(0.06, 0.94, 22).map((u) => M.point(u, 0.5, -1, 0.03).lerp(M.point(u, 0.5, 1, 0.03), (w + 1) / 2))), (j, i) => (hash3(i, j, 2) > 0.5 ? 0x3a3034 : 0x4a3e40), (m) => m.sub(V(0, 0.5, 0))); // 奥をふさぐ、暗い外套膜
  sheet(f, [0.2, 0.4, 0.6, 0.76, 0.86].map((s) => steps(0.12, 0.88, 14).map((u, i) => M.point(u, s, -1, 0.05).add(V(0, 0, 0.03 * Math.sin((s - 0.2) * 4.7) + (i % 2 ? 0.008 : 0))))), (j, i) => (j > 2 ? 0xb8a890 : i % 3 ? 0xe8dcc4 : 0xd8c8a8), () => V(0, 0, 1)); // 下の殻に載る身
  const g = lay([f.build(true)], FLAT, [0, 0.2, 0], [0.06, 0, 0.13]);
  const r = new Faces();
  rock(r, [0.42, 0, 0], [0.52, 0.15, 0.36], ROCK, 3);
  rock(r, [0.02, 0, 0.06], [0.2, 0.13, 0.22], ROCK, 8);
  const r0 = r.build(true);
  return finish(settle([...g, r0], { span: g, len: 1, axis: 'x', ground: [r0] }), []);
}

export function murasakiigai(c) {
  const { body, belly, fin } = c.colors;
  const navy = mix(body, 0x1e2038, 0.4);
  const violet = mix(belly, 0x5a4c88, 0.45);
  // くさび形：殻頂がとがり、腹はほぼまっすぐ、背は丸く張る。ここでの y は殻頂から後ろの端まで
  const margin = (u) => { const t = u * 2 - 1; const a = t * 2.62; const w = Math.sin(a); return [(w > 0 ? 0.29 : 0.17) * w * (1 - 0.1 * Math.cos(a)), 0.5 + 0.5 * Math.cos(a) - 0.066]; };
  const one = (gape, seed) => {
    const f = new Faces();
    const M = bivalve({ margin, beak: 0, theta: 0.6, gape, thick: 0.025, round: 0.55, edge: 0.09 });
    for (const side of [1, -1]) M.shell(f, side, {
      nu: 20, ss: [0, 0.1, 0.24, 0.4, 0.56, 0.72, 0.87, 1], inner: [1, 0.72, 0.3],
      hex: (u, s) => mix(mix(mix(navy, fin, 0.5 * hash3(Math.floor(s * 9), 1, seed)), violet, 0.55 * smooth(0.35, 0.75, 1 - s) * smooth(0.4, 0.75, u)), 0x9098c0, u > 0.69 && u < 0.76 && s > 0.2 && s < 0.85 ? 0.24 : 0), // 背の側の光の筋
      inHex: (u, s) => (s > 0.8 ? 0x3c3a60 : 0x5a587c),
    });
    // 開いたふちからのぞく、ひだのある外套膜
    const us = steps(0.3, 0.86, 18);
    for (const side of [1, -1]) sheet(f, [0, 1].map((k) => us.map((u, i) => M.point(u, 0.97, side, 0.02).lerp(M.point(u, 0.97, -side, 0.02), 0.06 + 0.2 * k).add(V(0, (k ? -0.02 : 0.026) + (i % 2 ? 0.012 : 0), 0)))), (k, i, q) => (q ? 0x4a3438 : i % 2 ? 0x8a6a50 : 0x6a4c42), () => V(0, 1, side * 0.3));
    return f.build(true);
  };
  // 3個のかたまり：とがった殻頂を下に、丸い端を上へ向けて立つ
  const set = [[0, 0.17, 0.02, 0.05, [0.1, 0.35, -0.72], 1], [-0.13, 0.14, -0.13, 0.04, [-0.42, -0.5, -0.1], 0.8], [0.02, 0.14, 0.2, 0.03, [0.5, 0.9, -0.42], 0.72]];
  const parts = set.map(([x, y, z, gape, rot, k], i) => { const g = one(gape, i); g.scale(k, k, k); return lay([g], UP, [x, y, z], rot)[0]; });
  const r = new Faces();
  rock(r, [0.02, 0, 0.02], [0.34, 0.135, 0.3], ROCK, 5);
  for (let i = 0; i < 26; i++) { // 足糸：殻の下から岩へ張る、細い褐色の糸
    const [x, y, z] = set[i % 3];
    const a = hash3(i, 1, 1) * TAU;
    const p = V(x + 0.05, y + 0.09, z);
    const q = V(x + Math.cos(a) * (0.12 + 0.1 * hash3(i, 2, 1)), 0.075, z + Math.sin(a) * (0.1 + 0.1 * hash3(i, 3, 1)));
    peg(r, [p, q], [0.004, 0.0035], () => (i % 2 ? 0xa8803c : 0x7a5828), 3);
    ball(r, q, 0.011, 0x8a6830, 0);
  }
  return finish(settle([...parts, r.build(true)], { len: 1, axis: 'x' }), []);
}

export function ukonhanegai(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const cream = mix(body, 0xf0dcc4, 0.4);
  const red = mix(belly, 0xc01c10, 0.65);
  const orange = mix(fin, 0xf0703a, 0.4);
  const A = 2.35;
  const RIB = 20;
  const margin = (u) => { const t = (u * 2 - 1) * A; return [0.4 * Math.sin(t) * (1 + 0.04 * Math.sin(t)), 0.36 + 0.4 * Math.cos(t)]; };
  const M = bivalve({ margin, beak: 0, theta: 0.72, gape: 0.62, thick: 0.02, round: 0.12, edge: 0.07, bump: (u, s) => [0, 0.006 * Math.cos(u * RIB * TAU) * smooth(0.1, 0.5, s)] });
  for (const side of [1, -1]) M.shell(f, side, { nu: RIB * 2, ss: [0, 0.2, 0.42, 0.62, 0.82, 1], inner: [1, 0.7, 0.3], hex: (u, s) => mix(mix(cream, 0xd89a70, Math.cos(u * RIB * TAU) > 0 ? 0.08 : 0.42), orange, 0.3 * smooth(0.6, 1, s)), inHex: () => 0xc85038 });
  const seat = new Faces(); // 殻だけの写し：底の高さを決めるのに使う
  for (const side of [1, -1]) M.shell(seat, side, { nu: 12, ss: [0, 0.5, 1], hex: () => 0, inHex: () => 0 });
  // 外套膜：左右の殻の内側から立つ赤い幕。口の中央に細いすき間
  const us = steps(0.08, 0.92, 34);
  const glow = new Faces();
  for (const side of [1, -1]) {
    const veil = (u, k) => { const p = M.point(u, 0.96, side, 0.025).lerp(M.point(u, 0.9 - 0.12 * k, -side, 0.025), 0.04 + 0.34 * k); return p.add(V(0, k * 0.012 * Math.sin(u * 60 + side), 0)); };
    sheet(f, [0, 1, 2, 3].map((k) => us.map((u) => veil(u, k / 3))), (k, i, q) => mix(red, k === 2 ? 0x8a1410 : orange, (0.25 + 0.3 * hash3(i, k, side)) * (q ? 1 : 0.6)), (m) => m.sub(V(0, 0.2, 0)));
    for (let i = 0; i < us.length - 1; i++) {
      if (us[i] > 0.17 && us[i + 1] < 0.83) { // 白く光る線：外套膜のふちに沿う細い帯（稲妻のように、ところどころ細くなる）
        const lift = (p, y) => p.clone().add(p.clone().sub(V(0, 0.2, 0)).normalize().multiplyScalar(0.007 + y));
        const w = (u) => 0.13 + 0.12 * noise(u * 40, side, 3);
        const row = (y) => [0, 1].map((k) => [us[i], us[i + 1]].map((u) => lift(veil(u, 0.24 + k * w(u)), y)));
        const o = () => veil(us[i], 0.2).sub(V(0, 0.2, 0));
        sheet(f, row(0), () => 0xe4f0f8, o);
        sheet(glow, row(0.003), () => 0x5a90b0, o);
      }
    }
    // 触手の房：外の列は長く外へ、内の列は短い
    for (let i = 0; i < 46; i++) {
      const u = 0.07 + (0.86 * (i + 0.6 * hash3(i, side, 1))) / 46;
      const p = veil(u, 0.02);
      const m = margin(u);
      const d = V(m[0] * 1.1, m[1] - 0.3, side * (0.24 + 0.4 * hash3(i, 2, side))).normalize();
      const L = 0.17 + 0.2 * hash3(i, 3, side);
      tentacle(f, p, d, L, 0.0135, (t) => mix(mix(red, orange, 0.5 * hash3(i, 4, side)), 0xf49060, t * 0.4), { bend: V(0.5 * (hash3(i, 5, side) - 0.5), -0.28 + 0.35 * hash3(i, 6, side), 0.25 * side), n: 3, seg: 4 });
    }
  }
  for (let i = 0; i < 26; i++) { // 内の列：短く、口の上へ立つ
    const side = i % 2 ? 1 : -1;
    const u = 0.16 + (0.68 * i) / 25;
    const p = M.point(u, 0.93, side, 0.05).lerp(M.point(u, 0.9, -side, 0.03), 0.2);
    const m = margin(u);
    tentacle(f, p, V(m[0] * 0.9, m[1] - 0.25, -side * 0.12).normalize(), 0.09 + 0.1 * hash3(i, 1, 6), 0.012, (t) => mix(red, 0xf08050, t * 0.5), { bend: V(0.4 * (hash3(i, 2, 6) - 0.5), 0, 0), n: 3, seg: 2 });
  }
  for (const [y, z, w] of [[0.36, 0, 0.13]]) peg(f, [V(0, y, -w), V(0, y, w)], [0.12, 0.12], () => 0xb83a24, 9); // 奥の身
  const [g, gl, base] = lay([f.build(true), glow.build(true), seat.build(true)], UP, [0, 0.03, 0], [0.24, 0, -0.32]);
  gl.userData.glow = true;
  const parts = settle([g, gl], { len: 1.25, axis: 'x', ground: [base] });
  base.dispose();
  parts.forEach((p) => { p.userData.photo = true; });
  return parts;
}

export function shoujougai(c) {
  const f = new Faces();
  const { body, belly, fin } = c.colors;
  const red = mix(body, 0xc83420, 0.4);
  const rose = mix(fin, 0xe0584a, 0.4);
  const white = mix(belly, 0xf0dcc8, 0.4);
  const A = 2.45;
  const margin = (u) => { const t = (u * 2 - 1) * A; return [0.345 * Math.sin(t), 0.33 + 0.36 * Math.cos(t)]; };
  const RIB = 24;
  const MAIN = 6; // 太い肋（長いとげの列）
  const M = bivalve({ margin, beak: 0, theta: 1.0, gape: 0.34, thick: 0.03, round: 0.18, edge: 0.07, bump: (u, s) => [0, 0.008 * Math.cos(u * RIB * TAU) * smooth(0.05, 0.4, s)] });
  for (const side of [1, -1]) M.shell(f, side, { nu: RIB * 2, ss: [0, 0.14, 0.3, 0.46, 0.62, 0.78, 0.9, 1], inner: [1, 0.72, 0.3], hex: (u, s) => mix(mix(red, 0x8a1c14, Math.cos(u * RIB * TAU) > 0 ? 0.08 : 0.45), white, 0.5 * (1 - smooth(0.04, 0.22, s)) + (Math.round(s * 8) % 3 === 0 ? 0.1 : 0)), inHex: (u, s) => (s > 0.86 ? 0xd86a58 : 0x9a5a48) });
  // とげ：太い肋に長いへら状のとげ、あいだの肋に短いとげ
  const spine = (u, s, side, L, w, k) => {
    const { p, n } = M.at(u, s, side, -0.008);
    const m = margin(u);
    const g = V(m[0], (m[1] - 0.1) * 0.8, 0).normalize(); // 殻頂からふちへ向かう向き
    const d = n.clone().multiplyScalar(0.8).addScaledVector(g, 0.55 + 0.5 * s).normalize();
    const side2 = d.clone().cross(n).normalize();
    const bend = g.clone().multiplyScalar(0.22 * L).addScaledVector(side2, L * 0.16 * (hash3(k, 1, 4) - 0.5));
    const c0 = [0, 0.35, 0.72, 1].map((t) => p.clone().addScaledVector(d, L * t).addScaledVector(bend, t * t));
    const W = [w, w * 0.8, w * 0.95, w * 0.35]; // 先の手前が少し広いへら形
    const T = [w * 0.6, w * 0.42, w * 0.25, w * 0.1];
    const ring = c0.map((q, j) => [q.clone().addScaledVector(side2, W[j]), q.clone().addScaledVector(n, T[j]), q.clone().addScaledVector(side2, -W[j]), q.clone().addScaledVector(n, -T[j])]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const [a, b, e, h] = [ring[j][i], ring[j][(i + 1) % 4], ring[j + 1][i], ring[j + 1][(i + 1) % 4]]; const o = a.clone().add(b).multiplyScalar(0.5).sub(c0[j]); const x = mix(mix(red, rose, 0.3 + 0.5 * hash3(k, j, 2)), 0xf8c8a8, j === 2 ? 0.5 : j * 0.14); f.tri(a, b, e, x, o); f.tri(b, h, e, x, o); }
    f.tri(ring[3][0], ring[3][1], ring[3][2], 0xf4c4a4, d); f.tri(ring[3][0], ring[3][2], ring[3][3], 0xf4c4a4, d);
  };
  let k = 0;
  for (const side of [1, -1]) {
    for (let r = 0; r < MAIN; r++) { const u = 0.13 + (0.74 * r) / (MAIN - 1); [0.4, 0.6, 0.79, 0.96].forEach((s, j) => (side > 0 || s > 0.75) && spine(u + 0.012 * (hash3(++k, 3, 3) - 0.5), s, side, (0.12 + 0.24 * s) * (0.82 + 0.36 * hash3(k, 2, 7)), 0.021, k + j)); }
    for (let r = 0; r < MAIN - 1; r++) for (const q of [0.33, 0.67]) { const u = 0.13 + (0.74 * (r + q)) / (MAIN - 1); (side > 0 ? [0.72, 0.93] : [0.93]).forEach((s) => spine(u, s, side, 0.06 + 0.05 * hash3(++k, 5, 5), 0.011, k)); }
  }
  // 外套膜のふち：橙と青緑のまだら、短い触手、並ぶ目
  const us = steps(0.1, 0.9, 32);
  for (const side of [1, -1]) {
    const veil = (u, q) => M.point(u, 0.95, side, 0.03).lerp(M.point(u, 0.92 - 0.1 * q, -side, 0.03), 0.04 + 0.32 * q);
    const tone = (i) => [0xe8842c, 0x3a6a78, 0xf0b048, 0x7a3a5a][Math.floor(hash3(Math.floor(i / 2), side, 6) * 4)];
    sheet(f, [0, 1, 2].map((q) => us.map((u) => veil(u, q / 2))), (q, i, k) => (q ? (k ? 0x5a2c30 : 0x7a3c34) : k ? tone(i) : mix(tone(i), 0xf4d8a0, 0.35)), (m) => m.sub(V(0, 0.2, 0)));
    for (let i = 0; i < us.length - 1; i++) {
      const p = veil(us[i], 0.1);
      const d = p.clone().sub(V(0, 0.25, 0)).normalize().add(V(0, 0, side * 0.1)).normalize();
      tentacle(f, p, d, 0.04 + 0.03 * hash3(i, 1, side), 0.0075, i % 2 ? 0xf0a050 : 0xf4e0c0, { seg: 1 });
      if (i % 2) ball(f, veil(us[i], 0.42).addScaledVector(d, 0.006), 0.011, (o) => (o.dot(d) > 0.55 ? 0x0c1420 : 0x4a7a98), 0);
    }
  }
  const g = lay([f.build(true)], FLAT, [0, 0.3, 0], [0.12, 0.25, 0.36]);
  const r = new Faces();
  rock(r, [0.22, 0, -0.04], [0.42, 0.2, 0.4], ROCK, 7);
  const r0 = r.build(true);
  return finish(settle([...g, r0], { len: 1.18, axis: 'x', ground: [r0] }), []);
}
