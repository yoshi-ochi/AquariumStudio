import { mix, smooth } from './creatureKit.js';
import { curve, finish, hash3 } from './creatureHerpKit.js';
import { Faces, V, line, onSurf } from './creatureZone.js';
import { eyeRings } from './creatureCephKit.js';
import { FIN, tagFin } from './finTag.js';

/**
 * メガマウスザメ（Megachasma pelagios）。2026-12-21、参照なし型：画像を使わず、文献の計測表と記載から作った。
 * 全長を1、+X が頭。s は吻端からの距離、角度は背の正中 0°〜口のふち（体側の中線）90°〜腹の正中 180°。
 * 体は上下2枚の殻。口角より前では殻のふちが離れて上あごと下あごになり、その間に口の中の面を張る（中は本当に空洞）。
 *
 * | 項目（全長の %） | 値（ホロタイプ 4460mm／西オーストラリア産 5150mm） | モデル | 出典 |
 * |---|---|---|---|
 * | 口の前・眼の前・鰓孔の前 | 1.5／1.2・5.4／6.8・19.1／21.2 | 1.0・6.9・20 | Berra & Hutchins 1990 表1 |
 * | 頭長・胸びれの前・腹びれの前 | 26.5／25.6・24.9／27.0・50.9／48.7 | 26・26・50 | 同上 |
 * | 第1・第2背びれの前 | 34.5／32.4・56.7／52.8 | 33.4・54.7 | 同上 |
 * | 尾びれの前・上の縁・下葉の前縁 | 69.3／66.6・32.3／33.6・14.0 | 68・33・14 | 同上 |
 * | 口の長さ・幅 | 6.1／8.7・18.5／11.3 | 9・13 | 同上 |
 * | 胸びれの前縁・尾柄の高さ | 18.8／19.2・5.3／5.4 | 19・5.3 | 同上 |
 * | 口 | 巨大で端に開き、口角は眼の後ろ。上あごは前へ突き出せる。小さな鉤状の歯が多数 | 同じ | FAO Species Catalogue vol. 2 |
 * | 色 | 背は灰〜灰黒、腹は白。口の中は黒ずむ。下あごに暗い斑。上あごに白い帯。胸びれの縁は明るい | 同じ | 同上 |
 * | 腹の明るさ | 白くせず、背より少し明るい灰色 | — | ユーザーの指示（2026-12-21） |
 *
 * 推定：口の開き具合、上下のくちびるの厚み、口の中の奥行き、頭の輪郭の途中の値、歯の数（実物より少ない）。
 */
const CORNER = 0.106; // 口角
const TAIL = 0.975;
const FRONT = [0, 0.003, 0.009, 0.02, 0.036, 0.052, 0.068, 0.084, 0.096, CORNER]; // あごの範囲の輪切り（体とくちびるで同じ点を使い、すき間を作らない）
const X = (s) => 0.5 - s;
const TOP = curve([[0, 0.027], [0.003, 0.036], [0.009, 0.0445], [0.02, 0.0525], [0.04, 0.06], [0.067, 0.066], [0.11, 0.07], [0.16, 0.07], [0.22, 0.067], [0.334, 0.064], [0.43, 0.058], [0.5, 0.05], [0.547, 0.045], [0.6, 0.037], [0.65, 0.03], [0.69, 0.028], [0.75, 0.041], [0.83, 0.064], [0.91, 0.088], [TAIL, 0.108]]);
const BOT = curve([[0, -0.05], [0.003, -0.056], [0.009, -0.061], [0.02, -0.066], [0.04, -0.07], [0.07, -0.071], [0.11, -0.069], [0.16, -0.067], [0.22, -0.065], [0.334, -0.062], [0.43, -0.056], [0.5, -0.047], [0.547, -0.042], [0.6, -0.034], [0.65, -0.027], [0.69, -0.023], [0.75, 0.008], [0.83, 0.042], [0.91, 0.074], [TAIL, 0.103]]);
const WID = curve([[0, 0.02], [0.003, 0.032], [0.009, 0.0435], [0.02, 0.0545], [0.036, 0.063], [0.056, 0.0685], [0.08, 0.0715], [0.11, 0.072], [0.16, 0.068], [0.22, 0.062], [0.334, 0.058], [0.43, 0.051], [0.5, 0.042], [0.547, 0.035], [0.6, 0.027], [0.65, 0.019], [0.69, 0.013], [0.75, 0.0085], [0.83, 0.005], [0.91, 0.003], [TAIL, 0.0015]]);
const MID = curve([[CORNER, -0.026], [0.15, -0.018], [0.22, -0.008], [0.334, 0.001], [0.5, 0.0015], [0.69, 0.0025], [0.75, 0.0245], [0.83, 0.053], [0.91, 0.081], [TAIL, 0.1055]]);
const SNOUT = curve([[0, 0.014], [0.02, 0.0115], [0.045, 0.005], [0.07, -0.0055], [0.09, -0.0165], [CORNER, -0.026]]); // 吻のふち
const JAW = curve([[0, -0.0385], [0.03, -0.0385], [0.06, -0.036], [0.085, -0.0315], [CORNER, -0.026]]); // 下あごのふち
const D = Math.PI / 180;
const spow = (v, p) => Math.abs(v) ** p;
/** 下あごは吻より少し後ろから始まる（口の前 約1%） */
const back = (s) => 0.008 * smooth(CORNER, 0, s);
function S(x, deg, side = 1) {
  const s = Math.min(TAIL, Math.max(0, 0.5 - x));
  const c = Math.cos(deg * D);
  const w = side * WID(s) * spow(Math.sin(deg * D), 0.92);
  if (deg <= 90) { const e = s < CORNER ? SNOUT(s) : MID(s); return V(x, e + (TOP(s) - e) * spow(c, 0.92), w); }
  const e = s < CORNER ? JAW(s) : MID(s);
  return V(x - back(s), e + (BOT(s) - e) * spow(c, 0.92), w * (1 - 0.03 * smooth(CORNER, 0, s)));
}

export function megamouth() {
  const parts = [];
  const fins = [];
  const GREY = 0x474b50;
  const BELLY = 0x686d72; // 腹は白くせず、背より少し明るいくらい（ユーザーの指示）
  // ---- 体：上の殻と下の殻 ----
  const US = [...FRONT, 0.135, 0.165, 0.198, 0.235, 0.275, 0.32, 0.37, 0.42, 0.47, 0.52, 0.57, 0.62, 0.665, 0.705, 0.75, 0.8, 0.85, 0.9, 0.94, TAIL];
  const UP = [0, 20, 40, 58, 75, 90];
  const DOWN = [90, 103, 118, 136, 158, 180];
  const f = new Faces();
  const skin = (s, deg, h) => {
    const edge = 96 - 18 * smooth(0.135, 0.09, s) * (deg > 90 ? 1 : 0) + 5 * Math.sin(s * 32) + 3 * Math.sin(s * 77 + 1);
    let k = mix(mix(0x34373b, 0x565b60, smooth(15, 90, deg)), BELLY, smooth(edge - 6, edge + 14, deg));
    if (s < CORNER + 0.02 && deg > 92 && h > 0.72) k = mix(k, 0x484c51, 0.5); // 下あごの暗い斑
    k = mix(k, 0x3c3f44, 0.8 * smooth(0.69, 0.78, s));
    return mix(k, h > 0.5 ? 0xffffff : 0x000000, 0.06 * Math.abs(h - 0.5) * 2);
  };
  for (const side of [-1, 1]) for (const A of [UP, DOWN]) {
    const P = US.map((s) => A.map((d) => S(X(s), A === DOWN && d === 90 ? 90.0001 : d, side)));
    for (let j = 0; j < US.length - 1; j++) for (let i = 0; i < A.length - 1; i++) {
      const [a, b, c, d] = [P[j][i], P[j + 1][i], P[j][i + 1], P[j + 1][i + 1]];
      const s = (US[j] + US[j + 1]) / 2;
      const mid = V(X(s), s < CORNER ? (A === UP ? SNOUT(s) : JAW(s)) : MID(s), 0);
      const face = (p, q, r) => {
        const m = p.clone().add(q).add(r).divideScalar(3);
        const dg = (A[i] + A[i + 1]) / 2;
        f.tri(p, q, r, skin(s, dg, hash3(m.x, m.y, m.z)), m.clone().sub(mid));
      };
      if ((i + j) % 2) face(a, b, c), face(c, b, d);
      else face(a, b, d), face(a, d, c);
    }
    // 先端のふた
    const o = V(P[0][0].x, A === UP ? SNOUT(0) : JAW(0), 0);
    for (let i = 0; i < A.length - 1; i++) f.tri(o, P[0][i], P[0][i + 1], mix(skin(0.002, (A[i] + A[i + 1]) / 2, 0.5), 0x5c6064, A === UP ? 0 : 0.35), V(1, 0, 0));
  }
  parts.push(f.build(true));

  // ---- 口：ふちを右の口角 → 先 → 左の口角とたどり、断面を送って、あごの厚みと口の中を作る ----
  const RS = [...FRONT].reverse();
  const stations = [...RS.map((s) => [s, 1]), ...[...RS].reverse().map((s) => [s, -1])];
  const rim = (deg) => stations.map(([s, side]) => S(X(s), deg, side));
  const open = stations.map(([s]) => Math.sqrt(Math.max(0, 1 - (s / CORNER) ** 2.4))); // 口角で 0、先で 1
  const inward = (P) => P.map((p, i) => { // ふちの内向き（水平）
    const t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]);
    const n = V(t.z, 0, -t.x).normalize();
    return n.dot(V(X(0.075) - p.x, 0, -p.z)) < 0 ? n.negate() : n;
  });
  const m = new Faces();
  /** prof：[内へ, 上へ] の列。段ごとに hex(i) で塗る。toward：面の向き（外・下・上） */
  const lathe = (deg, prof, hexes, dirs) => {
    const R = rim(deg);
    const N = inward(R);
    const row = ([a, y]) => R.map((p, i) => p.clone().addScaledVector(N[i], a * open[i]).add(V(0, y * open[i], 0)));
    const rows = prof.map(row);
    rows.slice(0, -1).forEach((A, j) => A.slice(0, -1).forEach((_, i) => {
      const B = rows[j + 1];
      const out = N[i].clone().multiplyScalar(dirs[j][0]).add(V(0, dirs[j][1], 0));
      const hex = typeof hexes[j] === 'function' ? hexes[j](i) : hexes[j];
      m.tri(A[i], A[i + 1], B[i], hex, out);
      m.tri(A[i + 1], B[i + 1], B[i], hex, out);
    }));
    return rows[rows.length - 1];
  };
  const v = (a, b) => (i) => mix(a, b, hash3(i, a & 63, 2));
  // 上あご：吻のふちの下に一段引っこみ、そこから白い帯のあごが下がって、丸いくちびるで終わる
  const inU = lathe(90, [[0, 0], [0.0014, -0.0038], [0.0062, -0.0042], [0.0056, -0.0112], [0.0046, -0.0156], [0.0068, -0.02], [0.013, -0.0195]],
    [0x55595e, 0x2e3134, 0xb6bbbc, v(0x85868a, 0x787a7e), 0x5c5658, 0x4a4245], [[-1, -0.6], [0, -1], [-1, 0], [-1, 0], [-1, -0.7], [0, -1]]);
  // 下あご：厚く丸いくちびるが、ふちから少し盛り上がる
  const inL = lathe(90.0001, [[0, 0], [-0.0012, 0.0055], [0.0028, 0.0095], [0.0085, 0.0085], [0.0135, 0.0035]],
    [v(0x767b80, 0x6e7378), v(0x686c70, 0x5f6367), 0x6a6668, 0x4e464a], [[-1, 0], [-1, 0.5], [0.2, 1], [1, 0.6]]);
  // 口の中：ふちから奥（のど）へすぼまる、天井と床
  const throat = (up) => stations.map((_, i) => { const a = (i / (stations.length - 1)) * Math.PI; return V(X(0.17), -0.026 + (up ? 1 : -1) * 0.012 * Math.sin(a), Math.cos(a) * 0.03); });
  const cave = (from, up) => {
    const T = throat(up);
    const steps = [0, 0.22, 0.5, 0.78, 1];
    const rows = steps.map((k) => from.map((p, i) => p.clone().lerp(T[i], k).add(V(0, (up ? 0.024 : -0.019) * Math.sin(Math.PI * Math.min(1, k * 1.15)) * open[i], 0))));
    rows.slice(0, -1).forEach((A, j) => A.slice(0, -1).forEach((_, i) => {
      const B = rows[j + 1];
      const hex = mix(mix(up ? 0x51444a : 0x63545a, 0x1c1619, smooth(0, 0.75, steps[j] + 0.08)), 0x0e0a0c, 0.35 * hash3(i, j, up ? 1 : 2));
      m.tri(A[i], A[i + 1], B[i], hex, V(0, up ? -1 : 1, 0));
      m.tri(A[i + 1], B[i + 1], B[i], hex, V(0, up ? -1 : 1, 0));
    }));
    T.slice(0, -1).forEach((p, i) => m.tri(p, T[i + 1], V(X(0.17), -0.026, 0), 0x0e0a0c, V(1, 0, 0))); // のどの奥
  };
  cave(inU, true);
  cave(inL, false);
  // 歯：くちびるの内側に並ぶ、小さな鉤状の歯
  for (const [row, up] of [[inU, -1], [inL, 1]]) {
    const len = row.map((_, i) => (i ? row[i].distanceTo(row[i - 1]) : 0));
    const total = len.reduce((a, b) => a + b, 0);
    for (let k = 2; k < 38; k++) {
      let d = ((k + 0.5) / 40) * total;
      let i = 1;
      while (i < row.length - 1 && d > len[i]) d -= len[i++];
      const p = row[i - 1].clone().lerp(row[i], d / len[i]);
      const t = row[i].clone().sub(row[i - 1]).normalize().multiplyScalar(0.001);
      m.tri(p.clone().add(t), p.clone().sub(t), p.clone().add(V(-0.001, up * 0.003, -Math.sign(p.z) * 0.0008)), 0xbdb8aa, V(1, 0, 0));
    }
  }
  parts.push(m.build(true));

  for (const side of [-1, 1]) {
    const e = onSurf(S, X(0.069), 66, side, -0.001);
    parts.push(eyeRings(e.p, e.n, [[0.0095, -0.0012, 0x2c2f33], [0.0078, 0.0022, 0x8a8f92], [0.0056, 0.003, 0x0b0c0e]], { k: 8, stretch: 1.1, glint: 0.0014 }));
    parts.push(line(S, [[X(0.017), 58], [X(0.0215), 63], [X(0.027), 66]], [0.003, 0.0062, 0.003], { hex: 0x15171a, side, lift: 0.0014, eps: 0.002 })); // 鼻孔
    for (const s of [0.203, 0.217, 0.231, 0.245, 0.258]) { // 鰓孔
      const pts = [62, 74, 87, 100, 113, 124].map((d, i) => [X(s + 0.005 * Math.sin((Math.PI * i) / 5)), d]);
      parts.push(line(S, pts, [0.0016, 0.0036, 0.004, 0.004, 0.0036, 0.0016], { hex: 0x1c1e21, side, lift: 0.0012 }));
      parts.push(line(S, pts.map(([x, d]) => [x - 0.0034, d]), 0.0026, { hex: 0x7c8084, side, lift: 0.0012 }));
    }
    parts.push(line(S, [0.27, 0.35, 0.43, 0.51, 0.59, 0.66].map((s) => [X(s), 72]), 0.0016, { hex: 0x2c2f33, side, lift: 0.001 }));
  }

  // ---- ひれ：付け根 base と外の縁 tips の折れ線（同じ割合で対応）の間に面を張る ----
  const sheet = (base, tips, n, hex, out, kind, split = 0.86) => {
    const g = new Faces();
    const pick = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
    const col = Array.from({ length: n + 1 }, (_, i) => { const a = pick(base, i / n); const b = pick(tips, i / n); return [a, a.clone().lerp(b, split), b]; });
    for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) {
      const h = hex(i, r, i / n);
      g.tri(col[i][r], col[i + 1][r], col[i][r + 1], h, out);
      g.tri(col[i + 1][r], col[i + 1][r + 1], col[i][r + 1], h, out);
    }
    const part = g.build(true);
    parts.push(part);
    fins.push([part, kind, col.map((c) => c[0].toArray())]);
  };
  const Z = V(0, 0, 1);
  const px = (L) => L.map(([x, y]) => [X(x / 1000), -y / 1000, 0]);
  const on = (P, a, b, dy, n = 6) => Array.from({ length: n }, (_, i) => { const s = a + ((b - a) * i) / (n - 1); return [X(s), P(s) + dy, 0]; });
  const dark = (i, r, u) => mix(i % 2 ? GREY : 0x3a3e43, 0x8a8f92, r && u > 0.55 ? 0.6 : 0);
  sheet(on(TOP, 0.331, 0.43, -0.004), px([[352, -78], [376, -94], [400, -107], [420, -112], [434, -104], [440, -88], [446, -72], [452, -58]]), 7, dark, Z, FIN.DORSAL);
  sheet(on(TOP, 0.545, 0.594, -0.003), px([[560, -52], [576, -60], [592, -64], [602, -58], [608, -48], [614, -38]]), 5, dark, Z, FIN.DORSAL);
  sheet(on(BOT, 0.613, 0.642, 0.003), px([[624, 38], [638, 47], [650, 48], [656, 38], [660, 29]]), 4, dark, Z, FIN.ANAL);
  // 尾びれは体の後ろの上下に付く膜。体と同じだけ曲がるよう、正中のひれとして印を付ける
  const CX = [0.668, 0.69, 0.712, 0.736, 0.764, 0.798, 0.836, 0.874, 0.91, 0.942, 0.964, TAIL];
  const tone = (i, r) => mix(i % 2 ? GREY : 0x3a3e43, 0x6c7074, r ? 0.35 : 0);
  sheet(CX.map((s) => [X(s), BOT(s) + 0.002, 0]), px([[688, 56], [726, 98], [768, 128], [780, 106], [792, 80], [812, 53], [850, 20], [888, -13], [926, -46], [962, -78], [984, -88], [1000, -118]]), 11, tone, Z, FIN.ANAL);
  sheet([0.664, 0.7, 0.745, 0.795, 0.845, 0.895, 0.94, TAIL].map((s) => [X(s), TOP(s) - 0.002, 0]), px([[672, -34], [712, -36], [760, -50], [812, -66], [864, -82], [916, -97], [962, -111], [1000, -118]]), 7, tone, Z, FIN.DORSAL);
  for (const side of [-1, 1]) for (const face of [1, -1]) { // 対のひれ：上の面は暗く、下の面は淡い
    const hex = (i, r) => (face > 0 ? (r ? 0xb8bcbe : i % 2 ? GREY : 0x3a3e43) : r ? 0x8c9195 : i % 2 ? 0x666b70 : 0x5d6267);
    const pair = (a, b, deg, tips, n, kind, dy) => {
      const base = [0, 0.33, 0.67, 1].map((k) => S(X(a + (b - a) * k), deg, side).multiply(V(1, 1, 0.93)).add(V(0, face * 0.0016, 0)).toArray());
      const y0 = base[0][1] - face * 0.0016;
      sheet(base, tips.map(([x, z]) => [X(x / 1000), y0 - dy * (z / 190) , side * (0.055 + z / 1000)]), n, hex, V(0, face, 0), kind, 0.9);
    };
    pair(0.258, 0.321, 112, [[338, 112], [376, 158], [396, 174], [405, 170], [395, 138], [373, 92], [351, 46], [338, 12]], 7, FIN.PAIRED, 0.07);
    pair(0.498, 0.552, 125, [[524, 18], [546, 34], [564, 36], [575, 24], [574, 4]], 5, FIN.PELVIC, 0.09);
  }
  finish(parts);
  for (const [g, kind, base] of fins) tagFin(g, kind, base);
  for (const g of parts) g.userData.photo = true;
  return { parts, mode: 0 };
}
