import { WHITE, TAU, V, Faces, hash3, rng, mix, smooth, steps, thread, polar, sheet, rail, pipe, blob, bead, hoop, pack } from './kit92.js';
import { dome } from './hydro92.js';

/** ヒドロクラゲ2：カラカサクラゲ・ギヤマンクラゲ・カギノテクラゲ（参照なし型）。数値と出典は docs/model/batches/92.md */

/** カラカサクラゲ：半球の傘の中央から長い胃柄が垂れ、先に口。4本の長い触手と4枚の葉形の生殖腺。傘の直径1 */
export function karakasakurage(c) {
  const { body, belly, fin } = c.colors;
  const [glass, f] = [new Faces(), new Faces()];
  const cool = mix(body, 0xa0d0dc, 0.45);
  const jade = mix(fin, 0x7ac0a4, 0.5);
  const rose = 0xe8a8a0;
  // 胃柄：傘と同じ透明な寒天質。根元は太い円すいで、下へ細くのびる
  const stemY = (t) => 0.16 - 1.12 * t;
  const bend = (t) => V(-0.1 * t * t + 0.025 * Math.sin(t * 4), stemY(t), 0.05 * t * t);
  const stemR = (t) => 0.03 + 0.13 * (1 - smooth(0, 0.32, t)) + 0.012 * (1 - t);
  pipe(glass, bend, stemR, { n: 12, m: 10, hex: (t, i, k, e) => mix(cool, WHITE, 0.3 + 0.4 * hash3(i, k, e)) });
  const { In } = dome(glass, {
    out: [[0, 0, 0.44], [0.14, 0.15, 0.425], [0.3, 0.3, 0.365], [0.48, 0.42, 0.245], [0.68, 0.488, 0.09], [0.86, 0.5, -0.04], [1, 0.478, -0.12]],
    inn: [[0, 0, 0.16], [0.25, 0.17, 0.15], [0.5, 0.33, 0.1], [0.75, 0.43, 0.01], [1, 0.468, -0.115]],
    n: 32, ss: [0.1, 0.21, 0.33, 0.46, 0.6, 0.74, 0.88, 1], si: [0.25, 0.5, 0.75, 1], ni: 20, velum: [0.31, -0.09],
  }, (a, s, i, j) => mix(cool, WHITE, 0.2 + 0.45 * hash3(i, j, 1)), (a, s, i, j) => mix(cool, 0x9ccadc, 0.3 * hash3(i, j, 5)));
  const AX = (k) => (k / 4) * TAU + 0.45;
  for (let k = 0; k < 4; k++) {
    const a = AX(k);
    // 放射管：口から柄を上り、傘の裏を縁へ
    thread(f, (t) => { const p = bend(1 - t); const r = stemR(1 - t) * 0.8; return V(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r); }, { n: 9, w: () => 0.0045, ph: a + 1.6, twist: 0, hex: () => mix(jade, WHITE, 0.45) });
    rail(f, In, (t) => [a, 0.24 + 0.75 * t], { n: 6, w: 0.005, hex: () => mix(jade, WHITE, 0.4) });
    // 生殖腺：平たい葉（心臓形）。管が中脈になる
    const leaf = (u, v) => { const s = 0.36 + 0.55 * v; const w = 0.145 * Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.03) ** 0.72) ** 0.85; const p = In(a, s); const q = (u * w) / Math.max(0.08, Math.hypot(p.x, p.z)); return In(a + q, s - 0.028 * Math.abs(u) * (1 - v)).add(V(0, -0.012 - 0.01 * (1 - u * u), 0)); };
    sheet(f, leaf, [-1, -0.55, 0, 0.55, 1], steps(8), (u, v, i, j, e) => mix(mix(jade, WHITE, 0.3 + 0.35 * hash3(i, j, e)), rose, 0.3 * Math.abs(u)));
    sheet(f, (u, v) => leaf(u * 0.05, v).add(V(0, 0.022, 0)), [-1, 1], steps(6), () => mix(jade, 0x3a8070, 0.35));
    // 求心管：縁から上へ向かう短い管（区画に3本）
    for (const q of [0.27, 0.5, 0.73]) rail(f, In, (t) => [a + (q * TAU) / 4, 0.99 - (q === 0.5 ? 0.3 : 0.18) * t], { n: 2, w: (t) => 0.0035 * (1 - 0.6 * t), hex: () => mix(jade, WHITE, 0.6) });
    // 長い触手：中空で、刺胞の輪が数珠のように並ぶ
    const o = polar(a, 0.476, -0.115);
    blob(f, o, 0.022, mix(jade, 0x5a9a88, 0.3), [1, 0.8, 1]);
    const L = [1.75, 1.35, 1.6, 1.9][k];
    const P = (t) => V(o.x + Math.cos(a) * 0.3 * Math.sin(t * 2.0) * (1 - 0.35 * t) - 0.16 * t ** 1.7 + 0.05 * Math.sin(t * 6 + k * 2) * t, o.y - L * (t - 0.12 * Math.sin(t * Math.PI)), o.z + Math.sin(a) * 0.3 * Math.sin(t * 2.0) * (1 - 0.35 * t) + 0.05 * Math.cos(t * 5 + k) * t);
    const N = 42;
    pipe(f, P, (t) => 0.0115 * (1 - 0.45 * t), { n: N, m: 3, wob: (t, u, j) => (j % 2 ? 1.35 : 0.72), hex: (t, i, j) => (j % 2 ? mix(rose, WHITE, 0.25) : mix(jade, WHITE, 0.6)) });
    // 短い触手：間の放射に1本ずつ、上へ反る
    const b = a + TAU / 8;
    const q = polar(b, 0.482, -0.1);
    thread(f, (t) => V(q.x + Math.cos(b) * 0.1 * t, q.y + 0.09 * t - 0.03 * Math.sin(t * 6), q.z + Math.sin(b) * 0.1 * t), { n: 4, w: (t) => 0.007 * (1 - 0.4 * t), twist: 1, hex: (t, j) => mix(rose, WHITE, 0.4 * (j % 2)) });
  }
  hoop(f, (a) => [polar(a, 0.472, -0.1), polar(a, 0.476, -0.122)], 56, (i) => mix(jade, WHITE, 0.35 + 0.35 * hash3(i, 2, 2)));
  // 胃と口：柄の先の釣鐘。4枚の口唇が開く
  const tip = bend(1);
  const mouth = (u, v) => { const l = Math.cos(4 * (u - 0.45)); const r = [0.034, 0.05, 0.047, 0.045, 0.062, 0.088][Math.round(v * 5)] * (1 + (0.12 + 0.34 * smooth(0.6, 1, v)) * l); return V(tip.x + Math.cos(u) * r, tip.y + 0.02 - 0.2 * v - 0.03 * smooth(0.7, 1, v) * l, tip.z + Math.sin(u) * r); };
  sheet(f, mouth, steps(16, 0, TAU), steps(5), (u, v, i, j, e) => mix(mix(jade, rose, 0.35 + 0.4 * v), WHITE, 0.4 * hash3(i, j, e)), { loop: true });
  return pack(glass, f, { opacity: 0.26, y: 0 });
}

/** ギヤマンクラゲ：半球より高い傘、円すいの胃柄の先に縮れた4枚の口唇、折れた帯の生殖腺、縁の黒い輪。傘の直径1 */
export function giyamankurage(c) {
  const { body, belly, fin: black } = c.colors;
  const [glass, f] = [new Faces(), new Faces()];
  const cool = mix(body, 0xa8cce0, 0.4);
  const milk = mix(belly, 0xf0e6da, 0.3);
  const TIP = -0.13;
  // 内傘から胃柄までを一続きの面にする：縁から上り、内側で折り返して、円すいの柄を下りる
  const prof = [[0.488, -0.1], [0.468, 0.03], [0.41, 0.15], [0.325, 0.225], [0.25, 0.2], [0.19, 0.1], [0.135, -0.01], [0.09, -0.09], [0.066, TIP]];
  const at = (a, t) => { const k = Math.min(prof.length - 1.0001, t * (prof.length - 1)); const i = Math.floor(k); const w = k - i; return polar(a, prof[i][0] + (prof[i + 1][0] - prof[i][0]) * w, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * w); };
  sheet(glass, at, steps(28, 0, TAU), steps(8), (a, t, i, j, e) => mix(cool, WHITE, 0.2 + 0.4 * hash3(i, j, e)), { loop: true });
  dome(glass, {
    out: [[0, 0, 0.5], [0.14, 0.16, 0.482], [0.3, 0.315, 0.415], [0.48, 0.43, 0.29], [0.68, 0.49, 0.12], [0.86, 0.502, -0.01], [1, 0.49, -0.1]],
    inn: [[0, 0, 0.36], [1, 0.02, 0.355]], si: [1], ni: 5,
    n: 36, ss: [0.09, 0.19, 0.31, 0.44, 0.58, 0.72, 0.87, 1],
  }, (a, s, i, j) => mix(cool, WHITE, 0.2 + 0.5 * hash3(i, j, 1)), () => cool);
  // 生殖腺：放射管に沿って、柄の先から縁まで続く折れた帯。管の側の縁は黒い
  const AX = (k) => (k / 4) * TAU + 0.5;
  for (let k = 0; k < 4; k++) {
    const a = AX(k);
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const N = 46;
    const fold = (t) => { const amp = 0.036 * Math.sin(Math.PI * (0.1 + 0.8 * t)) ** 0.5; return Math.sin(t * N * 0.785 * 2) * amp; };
    const base = (t) => { const p = at(a, 0.985 - 0.95 * t); const deep = 0.985 - 0.95 * t > 0.42; return { p, n: deep ? V(dx * 0.9, -0.3, dz * 0.9) : V(-dx * 0.5, -0.85, -dz * 0.5) }; };
    sheet(f, (u, t) => { const { p, n } = base(t); const z = fold(t) * (0.35 + 0.65 * u); return V(p.x - dz * z + n.x * (0.004 + 0.05 * u), p.y + n.y * (0.004 + 0.05 * u), p.z + dx * z + n.z * (0.004 + 0.05 * u)); }, [0, 0.22, 1], steps(N), (u, t, i, j, e) => (i === 0 ? mix(black, 0x5a5250, 0.35 * hash3(j, e, k)) : mix(milk, WHITE, 0.15 + 0.5 * hash3(i, j, e))));
  }
  // 口柄と口唇：柄の先に、縁の縮れた幕が4枚
  pipe(f, (t) => V(0, TIP + 0.012 - 0.065 * t, 0), (t) => 0.064 - 0.012 * t, { n: 2, m: 8, wob: (t, a) => 0.8 + 0.3 * Math.cos(2 * (a - 0.5)) ** 2, hex: (t, i, k, e) => mix(milk, WHITE, 0.4 * hash3(i, k, e)) });
  for (let k = 0; k < 4; k++) {
    const a = AX(k);
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    sheet(f, (u, t) => {
      const r = 0.03 + 0.13 * Math.sin(t * 1.7);
      const w = u * (0.05 + 0.055 * smooth(0, 0.5, t) - 0.03 * smooth(0.75, 1, t));
      const n = (0.01 + 0.02 * t) * Math.sin(t * 17 + u * 1.8 + k) * Math.abs(u) + 0.03 * u * u; // 縁ほど大きく波打つ
      return V(dx * (r + n) - dz * w - 0.02 * t, TIP - 0.03 - 0.27 * t + 0.02 * u * u + 0.006 * Math.sin(t * 17 + u * 4) * u, dz * (r + n) + dx * w);
    }, [-1, -0.62, -0.2, 0.2, 0.62, 1], steps(15), (u, t, i, j, e) => mix(milk, mix(WHITE, cool, 0.3), 0.15 + 0.5 * hash3(i, j, e + k)));
  }
  // 縁の黒い輪（外へ濃い）と、触手48本
  const rim = (r0, y0, r1, y1) => (a) => [polar(a, r0, y0), polar(a, r1, y1)];
  hoop(f, rim(0.494, -0.072, 0.4965, -0.092), 72, (i) => mix(black, cool, 0.25 + 0.25 * hash3(i, 1, 1)));
  hoop(f, rim(0.4965, -0.092, 0.49, -0.112), 72, (i) => mix(black, 0x101014, 0.4 + 0.4 * hash3(i, 2, 2)));
  const R = rng(9208);
  for (let i = 0; i < 48; i++) {
    const a = ((i + 0.5 + 0.35 * (R() - 0.5)) / 48) * TAU;
    const o = polar(a, 0.488, -0.108);
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const L = 0.65 + 0.75 * R();
    const [ph, out] = [R() * TAU, 0.05 + 0.13 * R()];
    const P = (t) => { const w = 0.035 * Math.sin(t * 6 + ph) * t; const r = out * Math.sin(t * 2.4); return V(o.x + dx * r - dz * w - 0.13 * L * t ** 1.7, o.y - L * t, o.z + dz * r + dx * w + 0.03 * L * t * t); };
    // 付け根は太い瘤。黒い色素が少しかかる
    pipe(f, (t) => V(o.x - dx * 0.006 * t, o.y + 0.008 - 0.062 * t, o.z - dz * 0.006 * t), (t) => 0.0125 * (1 - 0.7 * t), { ts: [0, 0.35, 1], m: 4, n: 2, hex: (t, j, k) => (k === 0 ? mix(black, milk, 0.35) : mix(milk, 0xd8c0a0, 0.3)) });
    thread(f, P, { n: 9, w: (t) => 0.0052 * (1 - 0.5 * t), ph: a, twist: 3, hex: (t, k) => mix(milk, WHITE, 0.2 + 0.6 * hash3(i, k, 3)) });
  }
  return pack(glass, f, { opacity: 0.22, y: -0.02 });
}

/** カギノテクラゲ：低い傘に、折れた帯の生殖腺が十字に並ぶ。約60本の触手は、先の近くの吸盤でかぎのように折れる。傘の直径1 */
export function kaginotekurage(c) {
  const { body, belly, fin } = c.colors;
  const [glass, f] = [new Faces(), new Faces()];
  const cool = mix(body, 0xb4d0c4, 0.35);
  const rust = mix(fin, 0xa84a1c, 0.45);
  const { In } = dome(glass, {
    out: [[0, 0, 0.31], [0.14, 0.15, 0.3], [0.3, 0.3, 0.258], [0.48, 0.42, 0.17], [0.68, 0.49, 0.05], [0.86, 0.5, -0.05], [1, 0.482, -0.11]],
    inn: [[0, 0, 0.17], [0.25, 0.18, 0.16], [0.5, 0.34, 0.1], [0.75, 0.44, 0.0], [1, 0.472, -0.105]],
    n: 32, ss: [0.1, 0.21, 0.33, 0.46, 0.6, 0.74, 0.88, 1], si: [0.25, 0.5, 0.75, 1], ni: 20, velum: [0.28, -0.085],
  }, (a, s, i, j) => mix(cool, WHITE, 0.2 + 0.4 * hash3(i, j, 1)), (a, s, i, j) => mix(cool, 0xa8cabc, 0.3 * hash3(i, j, 5)));
  // 生殖腺：放射管の左右へ折れ重なる、褐色〜橙色の幕が十字をつくる
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.4;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    rail(f, In, (t) => [a, 0.1 + 0.89 * t], { n: 8, w: 0.0065, hex: () => mix(fin, belly, 0.45) });
    sheet(f, (u, v) => {
      const p = In(a, 0.13 + 0.77 * v);
      const env = Math.sin(Math.PI * (0.12 + 0.82 * v)) ** 0.55;
      const z = (0.045 * Math.sin(v * 13 * Math.PI) * (0.25 + 0.75 * Math.abs(u)) + u * 0.028) * env;
      const drop = 0.006 + 0.062 * (1 - (u * 0.92) ** 2) * env;
      return V(p.x - dz * z, p.y - drop, p.z + dx * z);
    }, [-1, -0.35, 0.35, 1], steps(26), (u, v, i, j, e) => mix(j % 2 ? rust : mix(fin, 0xf0a860, 0.35), 0xf2c890, 0.3 * hash3(i, j, e)));
  }
  // 口柄：短く褐色。縁の縮れた4枚の口唇
  const stem = (u, v) => { const l = Math.cos(4 * (u - 0.4)); const r = [0.075, 0.062, 0.052, 0.05, 0.075][Math.round(v * 4)] * (1 + (0.18 + 0.32 * smooth(0.7, 1, v)) * l); return V(Math.cos(u) * r, 0.155 - 0.2 * v - 0.02 * v * l, Math.sin(u) * r); };
  sheet(f, stem, steps(16, 0, TAU), steps(4), (u, v, i, j, e) => mix(mix(rust, 0x8a5a34, 0.35), 0xe8b078, 0.35 * hash3(i, j, e) + 0.25 * smooth(0.6, 1, v)), { loop: true });
  // 縁の輪と、触手62本：刺胞の輪が並び、先の近くの吸盤で鋭く折れる
  hoop(f, (a) => [polar(a, 0.474, -0.09), polar(a, 0.48, -0.116)], 62, (i) => mix(mix(fin, 0xc8b858, 0.5), belly, 0.25 + 0.35 * hash3(i, 1, 4)));
  const R = rng(9209);
  const N = 62;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.3 * (R() - 0.5)) / N) * TAU;
    const o = polar(a, 0.48, -0.108);
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const L = 0.42 + 0.5 * R();
    const up = i % 3 === 0 ? 0.55 : i % 3 === 1 ? 0.15 : -0.35; // 列ごとに、上向き・水平・下向きに開く
    const tilt = up + 0.35 * (R() - 0.5);
    const sw = (R() - 0.5) * 0.5;
    const knee = 0.72 + 0.12 * R();
    const bent = 0.5 + 0.45 * R();
    const arm = (t) => { const r = 0.235 * Math.sin(Math.min(1, t * 1.15) * 1.45); return V(o.x + dx * r - dz * sw * 0.2 * t, o.y + tilt * 0.2 * Math.sin(t * 2.4) - L * t ** 1.7, o.z + dz * r + dx * sw * 0.2 * t); };
    const K = arm(knee);
    const side = i % 2 ? 1 : -1;
    const P = (t) => (t <= knee ? arm(t) : V(K.x + (t - knee) * L * (dx * 0.35 - dz * side * bent), K.y - (t - knee) * L * (0.55 - 1.9 * (t - knee)), K.z + (t - knee) * L * (dz * 0.35 + dx * side * bent)));
    thread(f, P, { n: 10, w: (t) => 0.0076 * (1 - 0.45 * t), ph: a, twist: 1.6, hex: (t, k) => (Math.floor(k) % 2 ? mix(belly, WHITE, 0.4) : mix(fin, belly, 0.55)) });
    bead(f, K, 0.0135, mix(fin, 0xe8c070, 0.4), a); // 吸盤
    bead(f, V(o.x * 1.016, o.y + 0.012, o.z * 1.016), 0.016, i % 2 ? mix(0x8ab858, belly, 0.3) : rust, a); // 縁の瘤
  }
  return pack(glass, f, { opacity: 0.28 });
}
