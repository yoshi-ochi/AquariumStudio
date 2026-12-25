import { V, Faces, hash3, mix, noise, TAU, D, pipe, grid, slab, bend, settle, done, clamp } from './kit82.js';

/**
 * 第82弾のナマコ2種（バイカナマコ・ユメナマコ）。参照なし型（写真をなぞらない）。体長が1、頭が +X、底が y=0。
 *
 * | 種 | 項目 | 値 | 出典・確かさ（◎ 自分でページを開いた／推 推定） |
 * |---|---|---|---|
 * | バイカナマコ | 大きさ | 70cm まで | ◎ en.wikipedia「Thelenota ananas」 |
 * | | いぼ | 星形で、数本ずつまとまる。体より少し濃い | ◎ 同（モデルは形が見えるように淡くし、先の丸い葉4〜5枚の束にした） |
 * | | 色・腹 | 赤みの橙。腹は平らで、大きい管足が多い | ◎ 同 |
 * | | 体の幅÷体長（0.26）・いぼの長さと列・触手の数（20） | — | 推 |
 * | ユメナマコ | 大きさ・形 | 11〜25cm。丸くふくらむ体に、前の大きい帆。前と後ろに水かき状の膜 | ◎ en.wikipedia「Enypniastes」 |
 * | | 触手 | 二またに分かれ、餌を口へ運ぶ | ◎ 同 |
 * | | 色 | 小さい個体は明るい桃色、大きい個体は赤褐色。半透明で腸が見える | ◎ 同 |
 * | | 帆の骨の数（12）・触手の数（16）・腸の道すじ | — | 推 |
 * 姿勢：行動の既定（底をゆっくりはう）に合わせて、ユメナマコは底に下りて触手で泥を食べる姿にした。
 */
export function baikanamako(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const orange = mix(body, 0xc85a2a, 0.4);
  const deep = mix(fin, 0x8a3018, 0.4);
  const tip = mix(belly, 0xf0b070, 0.4);
  const sway = (x) => 0.03 * Math.sin(x * 4.4 + 0.6);
  const rows = [[-0.5, 0.03, 0.02, 0.045], [-0.475, 0.06, 0.055, 0.085], [-0.4, 0.088, 0.07, 0.118], [-0.24, 0.108, 0.075, 0.137], [-0.05, 0.115, 0.077, 0.142], [0.15, 0.112, 0.077, 0.14], [0.32, 0.098, 0.072, 0.125], [0.42, 0.074, 0.06, 0.1], [0.47, 0.044, 0.046, 0.068]].map(([x, h, y, w]) => [x, y, h, y, w, sway(x)]);
  const at = slab(f, rows, [0, 30, 60, 88, 112, 180], ({ deg, g }) => (deg > 112 ? mix(belly, 0xe8a088, 0.5) : mix(orange, deep, 0.75 + 0.25 * noise(g.x * 14, g.y * 14, g.z * 14))), { flat: true });
  /** いぼの束：1つの根元から、先の丸い平たい葉が n 枚、寝て放射状に開く。中央の筋で軽く折れ、先ほど淡い */
  const bloom = (x, deg, side, len, n, k) => {
    const { p, n: N } = at(x, deg, side, -0.003);
    const a = V(1, 0.1, 0.2).addScaledVector(N, -V(1, 0.1, 0.2).dot(N)).normalize();
    const b = N.clone().cross(a);
    for (let i = 0; i < n; i++) {
      const w = ((i + 0.3 * (hash3(k, i, 7) - 0.5)) / n) * TAU + k * 1.7;
      const o = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w));
      const s = N.clone().cross(o);
      const l = len * (0.86 + 0.28 * hash3(k, i, 2));
      const pt = (u, h, v) => p.clone().addScaledVector(o, l * u).addScaledVector(N, l * h).addScaledVector(s, l * v);
      const floor = (q) => { q.y = Math.max(0.008, q.y); return q; };
      const rise = 0.9 + 0.35 * hash3(k, i, 5);
      const [q0, m, q1] = [pt(0.52, 0.26 * rise, 0.27), pt(0.55, 0.2 * rise, 0), pt(0.52, 0.26 * rise, -0.27)];
      const [r0, e, r1] = [pt(0.86, 0.31 * rise, 0.25), pt(1.06, 0.28 * rise, 0), pt(0.86, 0.31 * rise, -0.25)].map(floor);
      const h = mix(orange, deep, 0.1 + 0.25 * hash3(k, 1, 3));
      const [low, mid, top] = [mix(h, tip, 0.22), mix(h, tip, 0.5), mix(h, tip, 0.78)];
      t.tri(p, q0, m, low, N); t.tri(p, m, q1, low, N);
      t.tri(q0, r0, m, mid, N); t.tri(m, r1, q1, mid, N);
      t.tri(r0, e, m, top, N); t.tri(m, e, r1, top, N);
    }
  };
  let k = 0;
  for (const [deg, n, s] of [[21, 6, 1.12], [58, 6, 1.12], [90, 7, 0.9]]) for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
    k++;
    const x = -0.45 + (0.9 * (i + 0.5 + (side > 0 ? 0.25 : -0.25) * (deg > 50 && deg < 60 ? -1 : 1) + 0.16 * (hash3(k, 1, 1) - 0.5))) / n;
    const L = 0.066 * s * (0.85 + 0.3 * hash3(k, 2, 1)) * clamp(0.55 + (0.5 - Math.abs(x)) * 3, 0.55, 1);
    bloom(clamp(x, -0.455, 0.44), deg + 7 * (hash3(k, 3, 1) - 0.5), side, L, 4 + (k % 4 ? 1 : 0), k);
  }
  for (const [x, deg, side] of [[0.462, 12, 1], [0.452, 55, -1], [0.455, 70, 1], [0.445, 20, -1]]) bloom(x, deg, side, 0.05, 4, ++k);
  // 口は下向き。短い柄の先に盾形の円盤をつけた触手を、口のまわりの底に輪に並べる
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16 - 0.5) * 4.6;
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    const far = i % 2 ? 1 : 0.72;
    const p = V(0.43 + cx * 0.02, 0.036, sway(0.45) + cz * 0.036);
    const e = V(0.452 + cx * 0.052 * far, 0.0165, sway(0.45) + cz * 0.088 * far);
    pipe(t, [p, e], [0.0065, 0.0055], () => mix(orange, tip, 0.25), 3, { cap: false });
    const r = 0.0155 + 0.003 * hash3(i, 1, 1);
    const rim = Array.from({ length: 7 }, (_, q) => { const w = (q / 7) * TAU + i; return V(e.x + Math.cos(w) * r, 0.0065, e.z + Math.sin(w) * r); });
    const crown = V(e.x, 0.0195, e.z);
    for (let q = 0; q < 7; q++) t.tri(crown, rim[q], rim[(q + 1) % 7], mix(tip, orange, q % 2 ? 0.45 : 0.25), V(0, 1, 0));
  }
  return settle(done([f, t]), 'x', 1);
}

export function yumenamako(c) {
  const { body, belly, fin } = c.colors;
  const [f, t, w] = [new Faces(), new Faces(), new Faces()];
  const red = mix(body, 0xc82840, 0.35);
  const rose = mix(belly, 0xf08a90, 0.4);
  const wine = mix(fin, 0x5c1020, 0.45);
  // 透ける皮：前がふくらむ卵形。前端は口へ向けて下がる
  const rows = [[-0.44, 0.13, 0.02, 0.02, 0.03], [-0.41, 0.14, 0.055, 0.06, 0.08], [-0.31, 0.16, 0.115, 0.11, 0.145], [-0.17, 0.19, 0.165, 0.145, 0.19], [0, 0.21, 0.185, 0.16, 0.205], [0.14, 0.2, 0.165, 0.155, 0.19], [0.24, 0.17, 0.12, 0.13, 0.15], [0.3, 0.135, 0.07, 0.085, 0.1], [0.33, 0.115, 0.03, 0.04, 0.05]];
  const degs = [0, 30, 60, 90, 120, 150, 180];
  const at = slab(w, rows, degs, ({ g, deg }) => mix(red, rose, 0.2 + 0.45 * noise(g.x * 8, g.y * 8, g.z * 8) + (deg < 40 ? 0.15 : 0)));
  slab(f, rows.filter((_, i) => i % 2 === 0).map(([x, y, a, b, z]) => [x * 0.95, y, a * 0.66, b * 0.72, z * 0.66]), [0, 45, 90, 135, 180], ({ g }) => mix(red, wine, 0.35 + 0.4 * noise(g.x * 7, g.y * 7, g.z * 7)));
  // 腸：体の中を折り返す、濃い管（皮ごしに見える）
  const on = (x, deg, s) => at(x, deg, s, -0.034).p;
  pipe(f, bend([on(0.24, 80, 1), on(0.1, 55, 1), on(-0.08, 60, 1), on(-0.26, 72, 1), on(-0.3, 30, 1), on(-0.18, 8, 1), on(0.02, 12, -1), on(0.05, 45, -1), on(-0.12, 62, -1), on(-0.3, 75, -1), on(-0.39, 70, -1)], 24), Array.from({ length: 25 }, (_, k) => 0.02 + 0.008 * Math.sin(k * 1.3)), (k) => mix(wine, 0x8a5a3c, k % 3 === 0 ? 0.5 : 0.2), 5);
  // 前の帆：12本の骨のあいだに張った膜。頭の上に扇のように立つ
  const R = 12;
  const root = (u) => { const a = lerpA(-100, 100, u); return at(0.17 - 0.1 * Math.cos(a * D), Math.abs(a), Math.sign(a) || 1, -0.004).p; };
  const ray = (u, k) => {
    const a = lerpA(-100, 100, u) * D;
    const L = 0.36 * (0.62 + 0.38 * Math.cos(a * 0.92));
    const p = root(u);
    const q = k * L;
    return p.add(V(0.2 * q + 0.95 * q * k * (0.55 + 0.2 * Math.cos(a)), Math.cos(a) * q * (1 - 0.18 * k), Math.sin(a) * q * 0.86));
  };
  const cols = R * 2;
  const sail = [0, 0.33, 0.66, 1].map((k) => Array.from({ length: cols + 1 }, (_, i) => ray(i / cols, i % 2 ? k * (1 - 0.13 * k) : k)));
  grid(w, sail, (j, i) => mix(rose, red, 0.35 + 0.12 * j + (i % 2 ? 0.1 : 0)), { ring: false, up: V(1, 0.3, 0) });
  for (let i = 0; i <= R; i++) pipe(t, [0, 0.35, 0.7, 1.06].map((k) => ray(i / R, k)), [0.012, 0.009, 0.0065, 0], () => mix(red, wine, 0.25), 3);
  // 後ろのふちの膜：つながった管足。体の後ろ半分を囲む
  const M = 26;
  const skirt = (u, k) => { const a = lerpA(-150, 150, u) * D; const x = -0.12 - 0.3 * Math.cos(a) ; const z = 0.185 * Math.sin(a); const o = V(-Math.cos(a), 0, Math.sin(a) * 1.1).normalize(); return V(x, 0.085, z).addScaledVector(o, 0.13 * k).add(V(0, -0.075 * k + 0.03 * Math.sin(k * 3.14), 0)); };
  grid(w, [0, 0.5, 1].map((k) => Array.from({ length: M + 1 }, (_, i) => skirt(i / M, i % 2 ? k * 0.8 : k))), (j, i) => mix(rose, red, i % 2 ? 0.5 : 0.25), { ring: false, up: V(0, 1, 0) });
  for (let i = 0; i <= M; i += 2) pipe(t, [skirt(i / M, 0), skirt(i / M, 0.55), skirt(i / M, 1.05)], [0.0125, 0.009, 0.004], () => mix(red, wine, 0.2), 3);
  // 口の触手：先が二またに分かれ、泥にふれる
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * TAU;
    const p = V(0.315, 0.095 + Math.sin(a) * 0.03, Math.cos(a) * 0.05);
    const m = p.clone().add(V(0.055, -0.02 + Math.sin(a) * 0.03, Math.cos(a) * 0.055));
    m.y = Math.max(0.02, m.y);
    pipe(t, [p, m], [0.011, 0.009], () => rose, 4);
    for (const s of [-1, 1]) { const e = m.clone().add(V(0.035, 0, Math.cos(a) * 0.02 + s * 0.017)); e.y = Math.max(0.004, m.y * 0.35 + 0.012 * s); pipe(t, [m, e], [0.0085, 0.0035], () => mix(rose, 0xffd8c8, 0.3), 3); }
  }
  const parts = done([f, t, w]);
  parts[2].userData.clear = true;
  parts[2].userData.opacity = 0.45;
  return settle(parts, 'x', 1);
}
const lerpA = (a, b, t) => a + (b - a) * t;
