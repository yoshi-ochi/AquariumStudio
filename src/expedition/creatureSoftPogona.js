import * as THREE from 'three';
import { body, mix, rod, smooth, spine } from './creatureKit.js';
import { curve, finish, gaitLeg, hash3 } from './creatureHerpKit.js';
import { Faces, V } from './creatureZone.js';
import { eyeRings } from './creatureCephKit.js';

/**
 * フトアゴヒゲトカゲ Pogona vitticeps（2026-12-22 に一から作り直した。参照なし型：写真をなぞらず、記載の数値と文から作る）
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 全長 | 約 60 cm まで。尾が全長の半分より長い（モデルは尾 0.55） | Wikipedia「Central bearded dragon」（本文を開いて確認） |
 * | 雌雄 | 雄は頭が大きく角ばり、あごひげ（のどの袋）が発達する | 同上 |
 * | 頭 | 上から見て幅広の三角形。扁平なくさび形 | Australian Museum「Central Bearded Dragon」・Animal Diversity Web（本文を開いて確認） |
 * | 姿勢 | あしが強く、体を地面から持ち上げて歩く。胸と首を起こして見張る | 同上・ユーザーの指示（角度の記載は見つからない） |
 * | とげ | のど（横列）・下あごの後ろ・鼓膜の後ろ〜後頭部・体側（腋から鼠径へ）にとげ状のうろこ。背は小さなキール付きに大きなうろこが混じる | Wikipedia（本文を確認）。列の数は写真（Wikimedia）を見て決めた。保存・計測はしていない |

 * | 頭胴長 | 雄の平均 207 mm・雌 185 mm。飼育の成体の平均 188 mm（範囲 151〜235 mm） | PLOS ONE 10.1371/journal.pone.0234736・10.1371/journal.pone.0221050（Gemini の調べ。要旨のみで未確認） |
 * 推定：頭の幅と高さ、胴の幅、あしの長さ、とげの数と長さ、背の斑の並び、色（黄褐色の個体）。
 *
 * 背骨の曲線（骨盤から前へ、向きの角度を積み上げる）に直角な断面を並べて、尾の先から吻まで1枚の面にする。
 * 位置は背骨に沿った長さ s（骨盤 0、吻の先 HEAD、尾の先 -TAIL）、断面の点は t（0 背の中央 → 11 腹の中央）で指す。
 */
const HEAD = 0.45;
const TAIL = 0.55;
const D = Math.PI / 180;

/* ---- 背骨 ---- */
const PITCH = curve([[0, 3], [0.09, 5], [0.17, 12], [0.235, 30], [0.285, 50], [0.32, 52], [0.35, 34], [0.375, 12], [0.4, 5], [0.45, 5]]); // 上向きの角度（度）
const TAIL_Y = curve([[-0.55, 0.003], [-0.4, 0.0095], [-0.22, 0.0165], [-0.1, 0.027], [-0.04, 0.038], [0, 0.0455]]); // 尾は地面に寝かせる
const TAIL_YAW = curve([[-0.55, -34], [-0.42, -26], [-0.3, 4], [-0.16, 16], [-0.05, 5], [0, 0]]); // 尾のゆるいS字（度）
const STEP = 0.0025;
const AXIS = (() => {
  const fore = [V(0, TAIL_Y(0), 0)];
  for (let s = 0; s < HEAD + 0.01; s += STEP) {
    const a = PITCH(s + STEP / 2) * D;
    fore.push(fore[fore.length - 1].clone().add(V(Math.cos(a) * STEP, Math.sin(a) * STEP, 0)));
  }
  const aft = [];
  let p = fore[0].clone();
  for (let s = 0; s > -TAIL - 0.01; s -= STEP) {
    const a = TAIL_YAW(s - STEP / 2) * D;
    p = V(p.x - Math.cos(a) * STEP, TAIL_Y(s - STEP), p.z - Math.sin(a) * STEP);
    aft.push(p);
  }
  return { zero: aft.length, pts: [...aft.reverse(), ...fore] };
})();
const axis = (s) => {
  const f = Math.min(AXIS.pts.length - 1.001, Math.max(0, s / STEP + AXIS.zero));
  const i = Math.floor(f);
  return AXIS.pts[i].clone().lerp(AXIS.pts[i + 1], f - i);
};
/** s での骨組み：中心 o、前向き t、上向き n、右（+Z）向き b */
const frame = (s) => {
  const t = axis(s + 0.006).sub(axis(s - 0.006)).normalize();
  const b = V(0, 0, 1).addScaledVector(t, -t.z).normalize();
  const n = b.clone().cross(t).normalize();
  return { o: axis(s), t, n, b };
};

/* ---- 断面（単位は全長の 1/1000。点は [横, 縦]） ---- */
const ANG = [0, 16, 33, 50, 66, 82, 96, 108, 122, 140, 160, 180];
const spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
/** 胴・尾：背 top、腹 bot、半幅 w。腹側は pb で平たくする */
const trunk = (top, bot, w, pb = 1) => ANG.map((a) => {
  const [c, k] = [Math.cos(a * D), Math.sin(a * D)];
  return c > 0 ? [w * k, top * c] : [w * spow(k, pb), bot * spow(c, pb)];
});
/** 頭：頭頂 top、眉の稜 [横, 高さ]、頬 [横, 高さ]、口の合わせ目 [横, 高さ]、下あごの縁 [横, 高さ]、のど bot */
const skull = (top, [rw, ry], [cw, cy], [lw, ly], [jw, jy], bot) => [
  [0, top], [rw * 0.4, top - (top - ry) * 0.1], [rw * 0.76, top - (top - ry) * 0.42], [rw, ry],
  [rw + (cw - rw) * 0.4, ry + (cy - ry) * 0.45], [cw, cy], [lw, ly + 1.4], [lw - 0.4, ly - 1.4],
  [jw, jy], [jw * 0.8, jy + (bot - jy) * 0.62], [jw * 0.44, jy + (bot - jy) * 0.93], [0, bot],
];
const KEYS = [
  [-0.55, trunk(1.6, 1.6, 1.6)], [-0.47, trunk(5, 5, 5.5)], [-0.35, trunk(10.5, 9.5, 11.5)], [-0.2, trunk(18, 15, 20)], [-0.09, trunk(27, 23, 31, 0.9)],
  [-0.03, trunk(35, 32, 41, 0.85)], [0.01, trunk(43, 39, 53, 0.8)], [0.05, trunk(51, 43, 74, 0.75)], [0.1, trunk(58, 46, 93, 0.74)], [0.155, trunk(60, 48, 97, 0.78)],
  [0.205, trunk(56, 50, 88, 0.85)], [0.245, trunk(48, 50, 74, 0.95)], [0.28, trunk(38, 46, 59)], [0.31, trunk(30, 43, 50)],
  // 首 → あごひげ（のどの袋）→ 頭
  [0.332, skull(23, [34, 11], [48, -5], [51, -13], [51, -24], -47)],
  [0.35, skull(28, [40, 18], [54, -1], [57, -11], [57, -25], -51)],
  [0.369, skull(35, [41, 26], [54, 3], [56, -9], [55, -25], -54)],
  [0.387, skull(38, [40, 32], [50, 5], [51, -8], [50, -23], -49)],
  [0.403, skull(37.5, [38, 32], [44, 6], [44.5, -8], [42, -20], -39)],
  [0.417, skull(33, [32, 27], [37.5, 5], [38, -8], [35, -17.5], -30)],
  [0.429, skull(27.5, [26, 21.5], [31, 4], [31.5, -8], [28.5, -16], -23.5)],
  [0.439, skull(21.5, [19.5, 16], [24, 3], [24.5, -7.6], [21.5, -14], -18.5)],
  [0.446, skull(15, [13, 11], [16.5, 1.5], [17, -7.2], [14.5, -12], -15)],
  [0.45, skull(8, [6.5, 5.5], [8.5, 0], [9, -6.8], [7.5, -9.5], -11.5)],
];
const N = ANG.length;
const PT = Array.from({ length: N }, (_, i) => [0, 1].map((k) => curve(KEYS.map(([s, pts]) => [s, pts[i][k] / 1000]))));

/** 面の上の点。t は 0（背）〜11（腹）、side は左右 */
const S = (s, t, side = 1) => {
  const f = frame(s);
  const i = Math.min(N - 2, Math.floor(t));
  const w = t - i;
  const [z, y] = [0, 1].map((k) => PT[i][k](s) * (1 - w) + PT[i + 1][k](s) * w);
  return f.o.addScaledVector(f.n, y).addScaledVector(f.b, side * z);
};
/** 面の上の点 p・外向き n・前向き f */
const on = (s, t, side = 1, lift = 0) => {
  const e = 0.004;
  const du = S(Math.min(HEAD, s + e), t, side).sub(S(s - e, t, side));
  const dt = S(s, Math.min(11, t + 0.35), side).sub(S(s, Math.max(0, t - 0.35), side));
  const n = du.clone().cross(dt).normalize();
  const p = S(s, t, side);
  if (n.dot(p.clone().sub(S(s, 0).add(S(s, 11)).multiplyScalar(0.5))) < 0) n.negate();
  return { p: p.addScaledVector(n, lift), n, f: du.normalize() };
};

/* ---- 色 ---- */
const TAN = 0xc6a269;
const BROWN = 0x8a6840;
const PALE = 0xe8d6a8;
const OCHRE = 0xcf9c48;
const BELLY = 0xe4d8ba;
const jitter = (hex, h) => mix(hex, h > 0.5 ? 0xf2e2ba : 0x6e5232, Math.abs(h - 0.5) * 0.26);
const wave = (x) => x - Math.floor(x);
const TRUNK0 = -0.003;
const RING = 0.021;

function skinColor(s, t, h) {
  if (s > 0.335) { // 頭
    if (t > 7.8) return jitter(mix(0xd6bc88, 0x9c7f56, smooth(0.425, 0.36, s)), h); // あごひげ
    if (t > 6.6) return jitter(PALE, h); // 下あご
    if (s < 0.392 && t > 3.3 && t < 5) return jitter(mix(BROWN, TAN, 0.15), h); // 目から耳への暗い帯
    if (t > 5) return jitter(0xdcc48e, h); // 上唇と頬
    return jitter(s > 0.385 && t > 2 ? mix(TAN, OCHRE, 0.55) : TAN, h);
  }
  if (t > 8.2) return jitter(BELLY, h);
  if (t > 7) return jitter(mix(PALE, TAN, 0.4), h);
  if (s < -0.03) { // 尾の帯
    const b = wave(s * 17 + 0.2);
    return jitter(b < 0.42 ? mix(BROWN, TAN, 0.36 + smooth(-0.35, -0.55, s) * 0.3) : TAN, h);
  }
  // 背：正中の両わきに、暗い横帯で区切られた淡い斑が1列ずつ並ぶ（輪切り3つで1組）
  const k = ((Math.round((s - TRUNK0) / RING - 0.5) % 3) + 3) % 3;
  if (k === 0 && t > 0.6 && t < 5) return jitter(mix(BROWN, TAN, 0.25 + 0.14 * t), h);
  if (k && t > 1 && t < 3) return jitter(mix(PALE, TAN, 0.38), h);
  if (k && t > 3 && t < 4) return jitter(mix(PALE, TAN, 0.72), h);
  return jitter(TAN, h);
}

const RINGS = [ // 胴は TRUNK0 から RING ごと（背の斑の並びとそろえる）
  -0.55, -0.52, -0.485, -0.45, -0.415, -0.38, -0.345, -0.31, -0.275, -0.24, -0.205, -0.17, -0.14, -0.11, -0.08, -0.055, -0.029, TRUNK0,
  ...Array.from({ length: 15 }, (_, i) => TRUNK0 + RING * (i + 1)),
  0.328, 0.34, 0.352, 0.363, 0.374, 0.384, 0.394, 0.403, 0.412, 0.421, 0.43, 0.437, 0.443, 0.4475, 0.45,
];

function skin() {
  const f = new Faces();
  for (const side of [1, -1]) {
    const P = RINGS.map((s) => ANG.map((_, t) => S(s, t, side)));
    const face = (a, b, c, s, t, out) => {
      const m = a.clone().add(b).add(c).divideScalar(3);
      f.tri(a, b, c, skinColor(s, t, hash3(m.x, m.y, m.z)), m.sub(out));
    };
    for (let j = 0; j < RINGS.length - 1; j++) {
      const s = (RINGS[j] + RINGS[j + 1]) / 2;
      const mid = S(s, 0).add(S(s, 11)).multiplyScalar(0.5);
      for (let i = 0; i < N - 1; i++) {
        const [a, b, c, d] = [P[j][i], P[j + 1][i], P[j][i + 1], P[j + 1][i + 1]];
        if ((i + j) % 2) face(a, b, c, s, i + 0.33, mid), face(c, b, d, s, i + 0.67, mid);
        else face(a, b, d, s, i + 0.33, mid), face(a, d, c, s, i + 0.67, mid);
      }
    }
    for (const j of [0, RINGS.length - 1]) { // 両端のふた
      const s = RINGS[j];
      const c = S(s, 0).add(S(s, 11)).multiplyScalar(0.5);
      const out = frame(s).t.multiplyScalar(j ? 1 : -1);
      for (let i = 0; i < N - 1; i++) f.tri(c, P[j][i], P[j][i + 1], skinColor(s, i + 0.5, 0.5), out);
    }
  }
  return f.build(true);
}

/** とげ状のうろこ：根元が三角の細い錐。dir へ長さ len、根元の半幅 w */
function thorns(list) {
  const f = new Faces();
  for (const { p, n, dir, len, w, hex } of list) {
    const d = dir.clone().normalize();
    const side = d.clone().cross(n).normalize();
    const tip = p.clone().addScaledVector(d, len);
    const base = [p.clone().addScaledVector(side, w), p.clone().addScaledVector(side, -w), p.clone().addScaledVector(n, w * 0.9).addScaledVector(d, -w * 0.3)];
    const c = p.clone().addScaledVector(d, len * 0.25).addScaledVector(n, w * 0.25);
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) f.tri(base[a], base[b], tip, hex, base[a].clone().add(base[b]).add(tip).divideScalar(3).sub(c));
  }
  return f.build(true);
}

function scales() {
  const list = [];
  // up：面から起きる割合、back：後ろへ寝る割合
  const put = (s, t, side, len, w, hex, up = 0.5, back = 1, down = 0) => {
    const { p, n, f } = on(s, t, side, -0.0012);
    list.push({ p, n, dir: n.clone().multiplyScalar(up).addScaledVector(f, -back).add(V(0, -down, 0)), len, w, hex });
  };
  const tone = (a, b, i) => mix(a, b, hash3(i, 2, 7));
  for (const q of [1, -1]) {
    // あごひげ：のどを横切る列。後ろの列ほど長い
    [[0.4, 0.0045, 5], [0.389, 0.0062, 6], [0.378, 0.0082, 7], [0.367, 0.0105, 8], [0.356, 0.0125, 8], [0.344, 0.0135, 7]].forEach(([s, len, n], r) => {
      for (let i = 0; i < n; i++) put(s + (i / n) * 0.004, 7.8 + ((i + (r % 2) * 0.5) / n) * 3.2, q, len, 0.0025 + len * 0.11, tone(PALE, 0xbf9f6c, i + r * 9), 0.62, 0.85);
    });
    // 後頭部を横切る列と、耳の後ろ〜首の房
    for (let i = 0; i < 5; i++) put(0.353 - i * 0.0012, 0.55 + i * 0.75, q, 0.0085 + i * 0.0008, 0.0032, PALE, 0.75, 0.85);
    [[0.348, 4.6, 0.013], [0.35, 5.5, 0.0145], [0.35, 6.4, 0.0155], [0.35, 7.2, 0.0155], [0.334, 5, 0.0105], [0.334, 6, 0.0115], [0.322, 2.4, 0.007], [0.32, 3.8, 0.008]].forEach(([s, t, l], i) => put(s, t, q, l, 0.0036, tone(PALE, 0xd4ba84, i), 0.7, 0.9));
    // 体側のとげの帯：前あしの後ろから後ろあしの前まで、2列
    for (let i = 0; i < 15; i++) put(0.232 - i * 0.0132, 5.55, q, 0.0155, 0.004, tone(PALE, 0xf2e6c4, i), 0.95, 0.7);
    for (let i = 0; i < 13; i++) put(0.224 - i * 0.0136, 4.85, q, 0.0085, 0.003, tone(PALE, TAN, i), 0.8, 0.85);
    // 背：とがったうろこを横の列に並べる
    for (let r = 0; r < 13; r++) for (let i = 0; i < 3; i++) {
      const s = 0.285 - r * 0.0235 - (i % 2) * 0.008;
      put(s, 0.75 + i * 1.25 + hash3(r, i, 3) * 0.35, q, 0.0062, 0.0026, i === 1 ? PALE : tone(BROWN, TAN, r * 3 + i), 0.7, 1);
    }
    for (let r = 0; r < 9; r++) put(-0.02 - r * 0.026, 3.6 + (r % 2) * 1.1, q, 0.0062, 0.0024, tone(PALE, TAN, r), 0.6, 1); // 尾の付け根
    // 眉の稜のうろこ
    for (let i = 0; i < 4; i++) put(0.411 - i * 0.0085, 2.95, q, 0.0048, 0.003, tone(OCHRE, PALE, i), 0.45, 1);
  }
  return thorns(list);
}

/* ---- 目・耳・鼻・口 ---- */
function face(parts) {
  for (const q of [1, -1]) {
    const e = on(0.3965, 4.05, q, -0.0022);
    parts.push(eyeRings(e.p, e.n, [[0.0118, 0, mix(OCHRE, PALE, 0.45)], [0.0088, 0.003, 0x6a4a24], [0.0075, 0.004, 0xb9812e], [0.0044, 0.0053, 0x0b0a08]], { k: 12, glint: 0.0015 }));
    const ear = on(0.3625, 4.95, q, 0.0002);
    parts.push(eyeRings(ear.p, ear.n, [[0.0092, 0, mix(TAN, PALE, 0.4)], [0.0072, 0.0014, 0x6e5334], [0.0052, 0.0004, 0x4a3622]], { k: 10, stretch: 0.68 }));
    const nose = on(0.4385, 3.35, q, 0.0002);
    parts.push(eyeRings(nose.p, nose.n, [[0.0032, 0, 0xa98650], [0.0019, 0.0008, 0x2a1d12]], { k: 7 }));
  }
  // 口の合わせ目：吻の先を回って左右をつなぎ、目の後ろで少し上がる
  const line = [[0.4495, 6.5], [0.446, 6.5], [0.441, 6.5], [0.434, 6.5], [0.425, 6.5], [0.415, 6.5], [0.405, 6.5], [0.395, 6.5], [0.385, 6.48], [0.376, 6.35]];
  const [L, R] = [-1, 1].map((q) => line.map(([s, t]) => on(s, t, q, 0.0007)));
  const T = frame(HEAD).t;
  const tip = [0.25, 0.5, 0.75].map((k) => ({ p: L[0].p.clone().lerp(R[0].p, k).addScaledVector(T, 0.0013), n: T }));
  const P = [...L.reverse(), ...tip, ...R];
  const f = new Faces();
  const edge = P.map(({ p, n }, i) => {
    const d = P[Math.min(P.length - 1, i + 1)].p.clone().sub(P[Math.max(0, i - 1)].p).normalize();
    const b = d.cross(n).normalize().multiplyScalar(i === 0 || i === P.length - 1 ? 0.0003 : 0.001);
    return [p.clone().add(b), p.clone().sub(b), n];
  });
  for (let i = 0; i < edge.length - 1; i++) {
    const [[a, b, n], [c, d]] = [edge[i], edge[i + 1]];
    f.tri(a, c, b, 0x6b4a2c, n);
    f.tri(b, c, d, 0x6b4a2c, n);
  }
  parts.push(f.build(true));
}

/* ---- あし ---- */
/**
 * 付け根（体の中）→ ひじ・ひざ → 手首・足首。R は [位置 0〜1, 太さ] の表で、二の腕・もも・すねのふくらみを作る。
 * 指は2節で、まん中を浮かせて先を地面につける。toes：[向き（度。0 が前、+ が外）, 長さ]
 */
function limb(solid, q, pts, R, toes, tr) {
  const n = 12;
  const r = curve(R);
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => V(x, y, q * z)), false, 'centripetal');
  const P = Array.from({ length: n }, (_, i) => c.getPoint(i / (n - 1)).toArray());
  const parts = [body(spine(P, P.map((_, i) => r(i / (n - 1))), n), (j, i) => {
    const h = hash3(j, i, q);
    return jitter(j % 3 === 1 && i % 8 < 5 ? mix(BROWN, TAN, 0.55) : mix(TAN, PALE, 0.15), h);
  }, 8)];
  const foot = V(...P[n - 1]);
  for (const [deg, len] of toes) {
    const d = V(Math.cos(deg * D), 0, q * Math.sin(deg * D));
    const knuckle = foot.clone().addScaledVector(d, len * 0.5).setY(tr * 2.1);
    const tip = foot.clone().addScaledVector(d, len).setY(tr * 0.75);
    parts.push(rod(solid, tr * 1.3, tr, foot.clone().addScaledVector(d, 0.002).toArray(), knuckle.toArray(), TAN, 4));
    parts.push(rod(solid, tr, tr * 0.7, knuckle.toArray(), tip.toArray(), mix(TAN, PALE, 0.35), 4));
    parts.push(rod(solid, tr * 0.6, tr * 0.08, tip.toArray(), tip.clone().addScaledVector(d, tr * 3).setY(0.0008).toArray(), 0x4e3c28, 3));
  }
  return gaitLeg(parts, P[0], P[n - 1]);
}

export function pogona({ solid }) {
  const parts = [skin(), scales()];
  face(parts);
  const sh = axis(0.246);
  const hip = axis(0.012);
  for (const q of [1, -1]) {
    // 前あし：ひじを外へ張り、前腕を立てて胸を支える。最後の点は手のひら
    parts.push(...limb(solid, q, [[sh.x + 0.004, sh.y - 0.006, 0.04], [sh.x - 0.012, sh.y - 0.02, 0.088], [sh.x - 0.02, sh.y - 0.036, 0.117], [sh.x - 0.002, 0.046, 0.126], [sh.x + 0.012, 0.014, 0.13], [sh.x + 0.026, 0.0085, 0.133]],
      [[0, 0.029], [0.2, 0.0265], [0.4, 0.0205], [0.58, 0.0185], [0.78, 0.0115], [0.9, 0.0108], [1, 0.0065]], [[-46, 0.022], [-14, 0.032], [14, 0.037], [42, 0.034], [78, 0.024]], 0.0036));
    // 後ろあし：ひざを前の外へ出し、かかとを後ろに置いて足を前の外へ向ける。第4趾がいちばん長い
    parts.push(...limb(solid, q, [[hip.x - 0.006, hip.y - 0.002, 0.028], [hip.x + 0.02, hip.y + 0.008, 0.08], [hip.x + 0.042, hip.y + 0.004, 0.122], [hip.x + 0.02, 0.031, 0.137], [hip.x - 0.008, 0.0135, 0.143], [hip.x + 0.016, 0.0085, 0.156]],
      [[0, 0.036], [0.2, 0.033], [0.4, 0.0235], [0.58, 0.018], [0.78, 0.0105], [0.9, 0.01], [1, 0.0065]], [[-20, 0.024], [2, 0.036], [22, 0.048], [40, 0.056], [80, 0.03]], 0.0039));
  }
  // 吻から尾の先までを長さ1にし、前後の中央を原点へ
  const box = new THREE.Box3();
  parts.forEach((g) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const k = 1 / (box.max.x - box.min.x);
  const m = new THREE.Matrix4().makeTranslation(-(box.max.x + box.min.x) * 0.5 * k, 0, 0).scale(V(k, k, k));
  parts.forEach((g) => g.applyMatrix4(m));
  finish(parts);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}
