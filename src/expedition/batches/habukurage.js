import { mix, smooth } from '../creatureKit.js';
import { curve } from '../creatureHerpKit.js';
import { TAU, V, Faces, hash3, thread, hang } from '../creatureJellyKit.js';
import { finish } from '../creatureSoftNettle.js';

/**
 * ハブクラゲ（Chironex yamaguchii）。参照なし型（写真をなぞらない）。傘の幅を1、+Y が上。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | 傘の高さ・幅 | 最大で高さ 110mm・間放射の幅 95mm。正基準標本は 92 × 80mm（高さ÷幅 1.15） | 原記載 Lewis & Bentlage 2009（Zootaxa 2030: 59–65。要旨は自分で読み、寸法は検索の要旨）、en.wikipedia |
 * | 傘の形 | 箱形、成体の表面はなめらか | en.wikipedia「Chironex yamaguchii」 |
 * | 葉状体と触手 | 4つの葉状体は爪のある手のような形。1つに最大9本、ふつう7本 | 同上。モデルは7本（計28本） |
 * | 触手 | 平たい帯状。刺胞の帯は薄い藤色。伸びると 1.5m 以上 | 藤色は en.wikipedia、平たい帯と長さは △Gemini。モデルの長さは傘の幅の1.5〜2.0倍に縮めた |
 * | 口柄 | 十字形で、長さは傘の高さの約3/4、口唇は披針形 | en.wikipedia |
 * | 感覚器 | 4つの側面の中央、下から約1/3 の高さのくぼみ | 個数は en.wikipedia、高さは △Gemini |
 * | 胃嚢 | 胃の四隅から垂れる、とさか状・房状の塊 | △Gemini（原記載の引用） |
 * | 角の丸み・葉状体の大きさ・稜線の濃さ | — | 推定 |
 */
const YAW = 0.36; // 横から見たとき、広い面と狭い面のあいだに稜線が1本見える向き
const TOP = 0.56;
const RIM = -0.5;

export function habukurage(c) {
  const { body, belly, fin } = c.colors;
  const lav = mix(fin, 0x8a62c0, 0.45); // 刺胞の帯の藤色
  const pale = mix(body, 0x8cc0e4, 0.45); // 淡い青白さ
  const white = 0xffffff;
  const glass = new Faces();
  const f = new Faces();

  // ---- 傘の面：角を丸めた四角の断面。q は一周（0〜4、整数が角）、s は頂 0 → 縁 1 ----
  const half = curve([[0, 0], [0.12, 0.19], [0.26, 0.33], [0.4, 0.385], [0.6, 0.41], [0.85, 0.425], [1, 0.42]]); // 側面の中央までの距離
  const high = curve([[0, TOP], [0.12, TOP - 0.012], [0.26, TOP - 0.065], [0.4, TOP - 0.23], [0.6, -0.02], [0.85, -0.33], [1, RIM]]);
  const P4 = 6; // 断面の角ばり
  const ringR = (a, box) => { const k = 2 + (P4 - 2) * box; return 1 / (Math.abs(Math.cos(a)) ** k + Math.abs(Math.sin(a)) ** k) ** (1 / k); };
  const B = (q, s, inset = 0) => {
    const a = (q / 4) * TAU + TAU / 8;
    const box = smooth(0.05, 0.36, s);
    const r = Math.max(0, half(s) - inset) * ringR(a, box);
    return V(Math.cos(a + YAW) * r, high(s), Math.sin(a + YAW) * r);
  };
  // 一周の点：角に寄せて並べ、角の面取りを細い面にする
  const Q = [0, 1, 2, 3].flatMap((k) => [-0.13, -0.045, 0.045, 0.13, 0.32, 0.5, 0.68].map((d) => k + d));
  const SS = [0.12, 0.2, 0.28, 0.38, 0.52, 0.68, 0.84, 1];
  const shell = (S, ss, hex, out) => {
    const n = Q.length;
    const at = (i, j) => S(Q[i % n] + (i >= n ? 4 : 0), ss[j]);
    const tri = (a, b, d, h) => (out ? f0(a, b, d, h) : f0(a, d, b, h));
    const f0 = (a, b, d, h) => glass.tri(a, b, d, h);
    const top = S(0, 0);
    for (let i = 0; i < n; i++) {
      tri(top, at(i + 1, 0), at(i, 0), hex(i, 0, 0));
      for (let j = 0; j < ss.length - 1; j++) {
        const [a, b, p, d] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
        if ((i + j) % 2) { tri(a, b, p, hex(i, j + 1, 0)); tri(b, d, p, hex(i, j + 1, 1)); } else { tri(a, b, d, hex(i, j + 1, 0)); tri(a, d, p, hex(i, j + 1, 1)); }
      }
    }
  };
  // 内傘（先に並べる）→ 外傘。角の面は淡く、側面は青みを帯びる
  const inner = (q, s) => { const p = B(q, 0.1 + 0.9 * s, 0.055 * (1 - s) + 0.012); return p.setY(p.y - 0.06 * (1 - s)); };
  shell(inner, [0.2, 0.42, 0.7, 1], (i, j, e) => mix(pale, lav, 0.2 + 0.2 * hash3(i, j, e)), false);
  shell(B, SS, (i, j, e) => mix(i % 7 < 3 ? mix(pale, white, 0.55) : mix(pale, 0x6aa8d8, 0.35), white, 0.22 * hash3(i, j, e)), true);

  // ---- 稜線：4つの角に沿う淡い筋（傘の内側の隔壁）と、縁の輪・縁膜 ----
  const strip = (pts, hex) => { for (let k = 0; k < pts.length - 1; k++) { const [[a, b], [p, d]] = [pts[k], pts[k + 1]]; f.tri(a, b, p, hex(k)); f.tri(b, d, p, hex(k)); } };
  for (let k = 0; k < 4; k++) strip([0.2, 0.3, 0.42, 0.56, 0.7, 0.85, 1].map((s) => { const w = 0.012 + 0.012 * s; return [B(k - w, s, -0.004), B(k + w, s, -0.004)]; }), (j) => mix(pale, white, 0.35 + 0.3 * hash3(k, j, 1)));
  const loop = (S, hex) => strip([...Q, 4 + Q[0]].map((q) => S(q)).reverse(), hex);
  loop((q) => [B(q, 0.965, -0.005), B(q, 1, -0.003)], (k) => mix(pale, white, 0.2 + 0.3 * hash3(k, 2, 2)));
  const ring = [...Q, 4 + Q[0]].map((q) => { const p = B(q, 1); return [p, B(q, 1, 0.13).setY(RIM + 0.035)]; });
  for (let k = 0; k < ring.length - 1; k++) { const [[a, b], [p, d]] = [ring[k], ring[k + 1]]; glass.tri(a, p, b, mix(belly, white, 0.4)); glass.tri(b, p, d, mix(belly, lav, 0.2)); }

  // ---- 感覚器：側面の中央のくぼみに、黒い眼のある小さな粒 ----
  for (let k = 0; k < 4; k++) {
    const q = k + 0.5;
    const s = 0.8;
    const o = B(q, s, -0.003);
    const side = B(q + 0.05, s, -0.003).sub(o);
    const n = V(o.x, 0, o.z);
    const at = (x, y) => o.clone().addScaledVector(side, x).add(V(0, y, 0));
    f.tri(at(-1.1, -0.03), at(1.1, -0.03), at(0, 0.07), mix(belly, white, 0.6), n);
    n.normalize();
    const eye = (x, y, r, hex) => { const m = at(x, y).addScaledVector(n, 0.008); const t = side.clone().normalize().multiplyScalar(r); const h = V(0, r, 0); f.tri(m.clone().sub(t), m.clone().add(t), m.clone().add(h), hex, n); f.tri(m.clone().sub(t), m.clone().add(t), m.clone().sub(h), hex, n); };
    eye(0, 0, 0.015, 0x241c20);
  }

  // ---- 胃と口柄：十字形の柄が傘の高さの3/4まで下がり、4枚の細長い口唇で終わる ----
  const yT = TOP - 0.15;
  const cross = (r0, y) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU + YAW; const r = r0 * (i % 2 ? 0.42 : 1); return V(Math.cos(a) * r, y, Math.sin(a) * r); });
  const stem = [[0.235, yT], [0.16, yT - 0.05], [0.075, yT - 0.13], [0.052, yT - 0.32], [0.062, yT - 0.46]].map(([r, y]) => cross(r, y));
  const cream = mix(belly, 0xe6d2c0, 0.7);
  for (let j = 0; j < stem.length - 1; j++) for (let i = 0; i < 8; i++) {
    const [a, b, p, d] = [stem[j][i], stem[j][(i + 1) % 8], stem[j + 1][i], stem[j + 1][(i + 1) % 8]];
    f.tri(a, b, p, mix(cream, lav, 0.3 * hash3(i, j, 1)));
    f.tri(b, d, p, mix(cream, lav, 0.3 * hash3(i, j, 2)));
  }
  for (let k = 0; k < 4; k++) {
    const [a, b, d] = [stem[4][(k * 2 + 7) % 8], stem[4][k * 2], stem[4][k * 2 + 1]];
    const tip = b.clone().multiplyScalar(1.7).setY(yT - 0.75);
    f.tri(a, b, tip, mix(cream, white, 0.4));
    f.tri(b, d, tip, mix(cream, lav, 0.25));
  }
  // 胃嚢：角ごとに2つずつ垂れる、房状の塊
  for (let k = 0; k < 8; k++) {
    const q = Math.floor(k / 2) + (k % 2 ? 0.17 : -0.17);
    const top = B(q, 0.36, 0.13);
    const rows = [[0.028, 0], [0.058, 0.07], [0.05, 0.16], [0.03, 0.24]].map(([r, dy], j) => Array.from({ length: 5 }, (_, i) => { const a = -(i / 5) * TAU + k + j * 0.5; const rr = r * (0.85 + 0.35 * hash3(i, j, k)); return V(top.x + Math.cos(a) * rr, top.y - dy, top.z + Math.sin(a) * rr); }));
    const tip = V(top.x, top.y - 0.29, top.z);
    const cap = V(top.x, top.y + 0.02, top.z);
    const tone = (i, j) => mix(mix(cream, white, 0.35), lav, 0.4 * hash3(i, j, k));
    for (let i = 0; i < 5; i++) {
      const e = (i + 1) % 5;
      f.tri(cap, rows[0][i], rows[0][e], tone(i, 9));
      for (let j = 0; j < 3; j++) { f.tri(rows[j][i], rows[j + 1][i], rows[j][e], tone(i, j)); f.tri(rows[j][e], rows[j + 1][i], rows[j + 1][e], tone(i, j + 5)); }
      f.tri(rows[3][i], tip, rows[3][e], tone(i, 8));
    }
  }

  // ---- 葉状体：角の縁から外へ張り出す、平たい手のひら。下の縁から指が並び、1本ずつ触手が出る ----
  const FING = 7;
  for (let k = 0; k < 4; k++) {
    const o = B(k, 0.985, 0.01);
    const r = V(o.x, 0, o.z).normalize();
    const t = V(-r.z, 0, r.x);
    const at = (x, y, z = 0) => o.clone().addScaledVector(r, x * 1.3).addScaledVector(t, z).add(V(0, y * 1.25, 0));
    // 手のひらの輪郭（r と y の面。上の縁 → 下の縁）
    const up = [[-0.035, 0.03], [0.035, 0.0], [0.095, -0.055], [0.135, -0.13], [0.142, -0.21]];
    const lo = [[-0.045, -0.035], [-0.03, -0.105], [0.005, -0.165], [0.05, -0.215], [0.1, -0.245]];
    const th = [0.032, 0.036, 0.034, 0.028, 0.018];
    const pal = (i, j) => mix(pale, white, 0.1 + 0.4 * hash3(i, j, k));
    const rings = up.map((u, i) => { const m = [(u[0] + lo[i][0]) / 2, (u[1] + lo[i][1]) / 2]; return [at(...u), at(...m, th[i]), at(...lo[i]), at(...m, -th[i])]; });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const [a, b, p, d] = [rings[i][j], rings[i][(j + 1) % 4], rings[i + 1][j], rings[i + 1][(j + 1) % 4]];
      f.tri(a, b, p, pal(i, j));
      f.tri(b, d, p, pal(i, j + 4));
    }
    f.tri(rings[4][0], rings[4][1], rings[4][3], pal(5, 1));
    f.tri(rings[4][1], rings[4][2], rings[4][3], pal(5, 2));
    // 指と触手：手のひらの下の縁に沿って並ぶ
    for (let j = 0; j < FING; j++) {
      const u = (j / (FING - 1)) * 4;
      const i0 = Math.min(3, Math.floor(u));
      const w = u - i0;
      const [x, y] = [0, 1].map((m) => lo[i0][m] + (lo[i0 + 1][m] - lo[i0][m]) * w);
      const z = (j % 2 ? 1 : -1) * 0.02;
      const root = at(x, y + 0.02, z);
      const len = 1.45 + 0.55 * hash3(j, k, 5);
      const fan = (j / (FING - 1) - 0.4) * 0.06; // 指ごとに少しずつ開く
      const lean = V(-0.04 + r.x * (0.05 + fan) + t.x * z * 3, 0, r.z * (0.05 + fan) + t.z * z * 3);
      const go = hang(root, len, { lean, sway: 0.03 + 0.02 * hash3(j, k, 6), freq: 4.5 + 2 * hash3(j, k, 7), ph: k * 1.6 + j * 0.5, pull: -0.02 });
      const n = 16;
      // 平たい帯。付け根の指は淡く、その先は刺胞の帯が藤色に並ぶ
      thread(f, go, { n, w: (s) => 0.0165 * (0.75 + 0.35 * smooth(0, 0.1, s)) * (1 - 0.55 * s), ph: k + j * 0.6, twist: 2.6, hex: (s, m) => (s < 0.06 ? mix(pale, white, 0.3) : mix(mix(pale, white, 0.35), lav, Math.floor(m) % 2 ? 0.9 : 0.25)) });
    }
  }
  // 拍動（mode 2）は y が高いほど大きくすぼむ。傘を下げて置き、縮んだときも箱の形が台形にくずれないようにする
  const made = finish(glass, f, 0.3);
  for (const g of made.parts) g.translate(0, -0.42, 0);
  return made;
}
