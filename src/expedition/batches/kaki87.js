import { Faces, V, hash3, mix, noise, peg, TAU, smooth, settle, finish } from './kit87.js';
import { bivalve, lay, FLAT, UP, tentacle, rock, ball, sheet } from './bivalve87.js';

/** 第87弾：岩に付く二枚貝（マガキ・ムラサキイガイ）。参照なし型。値と出典は docs/model/batches/87.md */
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

