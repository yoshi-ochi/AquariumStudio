import { mix } from './creatureKit.js';
import { curve } from './creatureHerpKit.js';
import { both, eye, line, oval } from './creatureZone.js';

/**
 * 採取地で出会うペンギン2種（第55弾）。姿勢・翼・足の組み立ては creatureSoftPenguin.js と共通。
 * 体の面 S(u, 角度, 側)：u は断面の番号（0 尾の先 → 20 くちばしの先）、角度は背の正中 0° → 腹・のどの正中 180°。
 *
 * アデリー（画像登録型。reference/fish/アデリーペンギン/main.jpg）：断面と白黒の境は、横向きの写真の背の線・腹の線・境の線を px で読んだ値。
 *   写真は斜面で約17°前へ傾いているので、足を軸に 12° 起こし、頭はそのぶん戻した。半幅は正面と後ろの写真（体の幅／高さ 0.39〜0.45）。
 *   尾は床に沿う角度へ曲げた。推定：尾の曲げ方、くちばしの幅
 * ガラパゴス（参照なし型）：寸法は Gemini の調べ（Cappello・Boersma 2018 10.3354/esr00879 など）。立った高さ 48〜50 cm は Wikipedia の本文を確認
 *   全長 53 cm・尾 2.5〜3 cm・くちばし 5.6 cm・くちばしの高さ 1.6〜1.9 cm・翼 12〜13 cm。フンボルト（65 cm）より細く、くちばしが体のわりに長い
 *   色：顔の白い線は目の後ろから耳羽とあごを回ってのどでつながる（Wikipedia）。属の中でいちばん細い。胸の黒い帯は2本で、下の1本が脇へ下る（Gemini の調べ）
 *   推定：体の太さ、首の形、腹の黒い点の位置
 */
const BLACK = 0x15171b;
const WHITE = 0xe4e4e0;
const step = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => +(a + i * d).toFixed(3));
const US = (extra) => [...new Set([...step(0, 7, 0.5), ...step(7.25, 14, 0.25), ...step(14.5, 17, 0.5), 17.5, 18, 18.6, 19.2, 19.6, 20, ...extra])].sort((a, b) => a - b);
const speck = (hex, k) => (u, deg, h) => (h > 0.8 ? mix(hex, 0xffffff, k) : h < 0.15 ? mix(hex, 0x000000, k * 1.6) : hex);

/**
 * 泳ぐ姿勢：断面 neck 番から先の首と、tail 番から後ろの尾の背骨を、体の軸（+Y）に沿ってまっすぐ伸ばす（くちばしは進む向き、尾は真後ろを向く）。
 * 断面は動かす前と同じ形のまま、間隔も保って並べ直すので、首の太い種でもうなじが折れない
 */
function straighten(secs, neck, tail) {
  const frame = (u) => {
    const i = Math.min(secs.length - 2, Math.floor(u));
    const [bx, by, vx, vy] = secs[i].map((v, k) => v + (secs[i + 1][k] - v) * (u - i));
    return { x: (bx + vx) / 2, y: (by + vy) / 2, a: Math.atan2(vx - bx, by - vy), l: Math.hypot(vx - bx, vy - by) };
  };
  const chain = (from, to) => {
    const n = Math.round(Math.abs(to - from) * 8);
    const A = Array.from({ length: n + 1 }, (_, i) => frame(from + ((to - from) * i) / n));
    const B = [A[0]];
    for (let i = 1; i <= n; i++) {
      const [p, q] = [A[i - 1], A[i]];
      const a = A[0].a + (Math.PI / 2 - A[0].a) * Math.min(1, i / Math.min(24, n));
      const turn = (B[i - 1].a + a - p.a - q.a) / 2;
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      B.push({ x: B[i - 1].x + dx * Math.cos(turn) - dy * Math.sin(turn), y: B[i - 1].y + dx * Math.sin(turn) + dy * Math.cos(turn), a });
    }
    return { A, B, way: Math.sign(to - from) };
  };
  const chains = [chain(neck, secs.length - 1), chain(tail, 0)];
  const past = (p, f) => (p.x - f.x) * Math.cos(f.a) + (p.y - f.y) * Math.sin(f.a);
  return (p) => {
    const c = chains.find(({ A, way }) => past(p, A[0]) * way > 0);
    if (!c) return; // 胴は動かさない
    let k = 0;
    let near = Infinity;
    c.A.forEach((f, i) => {
      const d = Math.abs(past(p, f)) * 10 + Math.max(0, Math.hypot(p.x - f.x, p.y - f.y) - f.l * 0.5);
      if (d < near) (near = d), (k = i);
    });
    const [f, g] = [c.A[k], c.B[k]];
    const [dx, dy, t] = [p.x - f.x, p.y - f.y, g.a - f.a];
    p.set(g.x + dx * Math.cos(t) - dy * Math.sin(t), g.y + dx * Math.sin(t) + dy * Math.cos(t), p.z);
  };
}

/** アデリーの断面 [背x, 背y, 腹x, 腹y, 半幅]。尾が長く、頭からのどへの線がなだらか */
const ADELIE_S = [[-0.41, 0.022, -0.405, 0.012, 0.012], [-0.315, 0.085, -0.26, 0.043, 0.05], [-0.227, 0.15, -0.06, 0.072, 0.11], [-0.227, 0.21, 0.06, 0.14, 0.165], [-0.237, 0.297, 0.094, 0.27, 0.195],
  [-0.247, 0.376, 0.112, 0.38, 0.2], [-0.246, 0.458, 0.127, 0.483, 0.195], [-0.235, 0.542, 0.135, 0.575, 0.183], [-0.216, 0.612, 0.137, 0.657, 0.166], [-0.193, 0.682, 0.134, 0.735, 0.144],
  [-0.165, 0.757, 0.131, 0.797, 0.121], [-0.127, 0.822, 0.132, 0.833, 0.102], [-0.076, 0.878, 0.143, 0.852, 0.09], [-0.021, 0.927, 0.163, 0.868, 0.083], [0.031, 0.964, 0.184, 0.883, 0.08],
  [0.085, 0.988, 0.203, 0.894, 0.075], [0.141, 0.986, 0.221, 0.906, 0.061], [0.194, 0.971, 0.236, 0.915, 0.042], [0.235, 0.961, 0.25, 0.921, 0.027], [0.268, 0.953, 0.271, 0.926, 0.018], [0.289, 0.937, 0.286, 0.931, 0.005]];

export const ADELIE = {
  sections: ADELIE_S,
  us: US([11.55, 11.8, 12.15, 12.35, 12.6]),
  zones: (back) => {
    // 背と腹の境：腿の横 → 翼の下 → 翼の前で前へ張り出し → 首の脇 → 耳の後ろの丸い切れ込み
    const z1 = curve([[0, 112], [1.6, 108], [2.5, 76], [4, 60], [6, 56], [7, 57], [8, 76], [9, 86], [10, 95], [11, 99], [12, 104], [12.6, 112], [20, 112]]);
    // あごの黒：のどの正中から切れ込みの上まで
    const z2 = curve([[0, 180], [11.55, 180], [11.8, 158], [12.15, 138], [12.35, 126], [12.6, 112], [20, 112]]);
    const coat = mix(back, 0x20262f, 0.5);
    const bill = (u, h) => (u > 19.3 ? 0x1c1614 : mix(0x6a3a2c, 0x4a2620, h));
    const dark = (u, deg, h) => (u > 18.1 ? bill(u, h) : speck(u > 11.5 ? BLACK : coat, u > 11.5 ? 0.03 : 0.07)(u, deg, h));
    return [{ n: 5, to: z1, hex: dark }, { n: 5, to: z2, hex: speck(WHITE, 0.03) }, { n: 3, hex: dark }];
  },
  deco: (S, solid) => both((s) => [
    oval(S, { u: 14.4, deg: 88, ru: 0.27, rd: 11.5, hex: 0xe8e8e6, side: s, n: 12, hole: 0.62, lift: 0.002, eps: 0.05 }), // 白い目の輪
    ...eye(solid, S, 14.4, 88, 0.0105, { hex: 0x2a1c16, side: s, sink: 0.45, eps: 0.05 }),
    line(S, [[17.8, 104], [18.4, 108], [19, 110], [19.6, 108]], 0.003, { hex: 0x24120e, side: s, lift: 0.0014, eps: 0.05 }), // くちばしの合わせ目
  ]),
  flipper: { u: 8.7, span: 4.5, wide: 0.046, under: 0xcfd1cf, n: 9, front: BLACK },
  feet: { hex: 0xd2a096, claw: BLACK, size: 0.115, x: 0.02 },
  stretch: straighten(ADELIE_S, 9, 4),
};

/** ガラパゴス：フンボルトの仲間でいちばん小さく細い。くちばしは体のわりに細長い */
const GALA_S = [[-0.19, 0.02, -0.19, 0.012, 0.008], [-0.135, 0.075, -0.125, 0.02, 0.048], [-0.143, 0.14, -0.025, 0.035, 0.098], [-0.152, 0.22, 0.075, 0.09, 0.142], [-0.154, 0.31, 0.133, 0.2, 0.166],
  [-0.15, 0.4, 0.156, 0.33, 0.171], [-0.142, 0.5, 0.154, 0.46, 0.161], [-0.13, 0.59, 0.137, 0.57, 0.145], [-0.114, 0.67, 0.113, 0.655, 0.126], [-0.098, 0.74, 0.093, 0.73, 0.106],
  [-0.086, 0.8, 0.081, 0.79, 0.091], [-0.08, 0.85, 0.081, 0.825, 0.085], [-0.074, 0.895, 0.088, 0.848, 0.081], [-0.051, 0.94, 0.096, 0.862, 0.079], [-0.01, 0.972, 0.103, 0.869, 0.077],
  [0.036, 0.978, 0.111, 0.873, 0.07], [0.073, 0.956, 0.122, 0.874, 0.055], [0.102, 0.932, 0.133, 0.874, 0.034], [0.155, 0.92, 0.163, 0.876, 0.0225], [0.203, 0.901, 0.203, 0.872, 0.016], [0.236, 0.874, 0.233, 0.866, 0.005]];

export const GALAPAGOS = {
  sections: GALA_S,
  us: US([8.4, 8.58, 8.64, 9.08, 9.2, 10.1, 11.1]),
  zones: (back) => {
    // 白い線は細く、目の後ろから首の脇を回ってのどへ。首の黒と脇へ下る帯の、2本の黒い帯
    const z1 = curve([[0, 100], [1.4, 104], [2.6, 80], [5, 74], [8, 70], [9.4, 76], [9.8, 100], [10, 180], [11.1, 180], [11.4, 100], [11.9, 78], [13, 62], [14.5, 60], [16, 66], [17.1, 74], [20, 74]]);
    const z2 = curve([[0, 100], [1.4, 104], [2.6, 90], [5, 84], [7.5, 82], [8.4, 91], [8.8, 110], [9.08, 137], [9.2, 157], [9.25, 180], [11.5, 180], [11.8, 140], [12.2, 104], [13, 76], [14.5, 67], [16, 70], [17.1, 76], [20, 76]]);
    const z3 = curve([[0, 100], [1.4, 104], [2.6, 98], [3.2, 101], [5, 101], [7, 104], [7.7, 113], [8.15, 129], [8.4, 147], [8.58, 166], [8.64, 180], [20, 180]]);
    const coat = mix(back, 0x2c2a2a, 0.4);
    const bill = (hex) => (u, deg, h) => (u > 17.2 ? (deg > 108 && u < 19.3 ? 0xc79a94 : 0x232125) : speck(hex, 0.04)(u, deg, h));
    return [{ n: 4, to: z1, hex: bill(coat) }, { n: 2, to: z2, hex: bill(WHITE) }, { n: 3, to: z3, hex: (u, deg, h) => bill(u > 13.6 && deg > 150 ? 0xb9b4ae : BLACK)(u, deg, h) }, { n: 4, hex: bill(WHITE) }];
  },
  deco: (S, solid) => [
    ...both((s) => [
      ...eye(solid, S, 15, 84, 0.0105, { hex: 0x3a2018, side: s, sink: 0.35, eps: 0.05 }),
      oval(S, { u: 16.5, deg: 84, ru: 0.45, rd: 7, hex: 0xcf9a98, side: s, n: 8, lift: 0.0022, eps: 0.05 }),
    ]),
    ...[[7.3, 154, 1], [6.5, 140, -1], [5.7, 163, 1], [4.9, 148, -1], [6.9, 169, -1]].map(([u, deg, side]) => oval(S, { u, deg, ru: 0.085, rd: 3.2, hex: BLACK, side, n: 5, wob: 0.25, seed: u * 7, lift: 0.002, eps: 0.05 })),
  ],
  flipper: { u: 8.6, span: 4.4, wide: 0.047, under: 0xb4b2ae, n: 9 },
  feet: { hex: 0x2c292b, claw: BLACK, size: 0.105, x: 0.04 },
  stretch: straighten(GALA_S, 9.5, 2.5),
};
