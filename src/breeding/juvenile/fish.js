import { Mesh, clamp, cross, lerp, lerp3, mix, norm, rand, smooth, sub } from './kit.js';
import { avgHex, lum, outlineOf } from './outline.js';
import { bandPolys, calm, emit, paintPoly, spotPoly } from './paint.js';
import { fishFins } from './fishFins.js';
import { fishFace } from './fishFace.js';
import { larvaMarks } from './larvaMarks.js';

/**
 * 魚の幼体。面の細かさは成魚のモデルと同じ（1匹 3,000 面未満）。形は成魚のデータ（outline.js）か S.o・S.F の数値から作り、比率は体の大きさから決める（ratios）。
 * 「幼く見せる」ための誇張はしない。位置は t（0 吻端 → 1 尾の付け根）と v（0 背 → 1 腹）。長さは全長1に対する比。
 *   h・w 体高と体幅の倍率（親と違うと分かっている種だけ） / fin ひれの倍率（数値か {D,A,C,P,V}） / er 目の半径（書かなければ成魚の値から計算）
 *   c 色 [背, 体側, 腹]（無ければ成魚の面の色）
 *   z 帯 [[t0, t1, v0, v1, 色, 傾き]] … 縦じまは v 0〜1、横じまは t 0〜1。傾きは腹側を後ろへずらす量 / clean 1 で縁をまっすぐに
 *   s 斑 [[t, v, 半径, 色, 内側の半径, 内側の色]] / d 点々 [[数, 半径, 色, t0, t1, v0, v1]]
 *   f ひれの色 {D, A, C, P, V, '*'}：1色か [内, 外, 境目] / fs ひれの斑 [[ひれ, 位置0〜1, 高さ0〜1, 半径, 色, 縁の色]]
 *   l 線 [[[t, v], …], 太さ, 色] / r 弧 [[t, v, 半径, 太さ, 色, 角度, 角度]] / hammer シュモクザメの頭 [半幅, 前後, 色]
 *   shark 1 でサメの比率と5本のえら穴 / gill 0 でえらぶたの線を描かない / tex うろこの濃淡の強さ（既定 0.035）
 *   eyes 平たい魚の目の位置（'pair' か [[t, v], [t, v]]） / yolk 卵黄 [t, 半径, 色] / lamp 誘引突起の灯り [t, v, [dx, dy], 半径, 色]
 *   iris 虹彩の色 / x 糸・ひげ・とげ [[t, v, [dx, dy, dz], 太さ, 色]]（dz が 0 でなければ左右） / n ひれを作らない種類 'PV' など（'J' は吻の近くの口・歯・唇の面）
 *   op 0.9 未満で体とひれが透ける（gutc 透けて見える腸の色）
 *   armor・spines・teeth 仔魚だけの骨の板・長い棘・歯（larvaMarks.js） / o.mouth 口の切れ目 [[t, v], [t, v]]
 *   nose [t0, p] 額のこぶを消して吻をなだらかにする / round 断面の丸み（小さいほど角ばる。ハコフグ 0.32）
 */
const MAX = 2850;

/**
 * 体の大きさの比 r（幼体／成体の全長）から決める比率。
 *   頭：体長の 0.94 乗（クロダイの稚魚は 0.82 乗。育つにつれて等比に近づくので弱める） / 目：0.85 乗
 *   サメ：胴は等比、尾びれは 0.75 乗（イタチザメ・オオメジロザメなど4種で 0.60〜0.96 乗）
 */
export function ratios(r, S) {
  const k = clamp(r, 0.02, 1);
  return S.shark ? { head: 1, eye: Math.min(1.25, k ** -0.15), tail: Math.min(1.22, k ** -0.15) } : { head: Math.min(1.12, k ** -0.06), eye: Math.min(1.32, k ** -0.15), tail: 1 };
}

export function fishParts(c, anatomy, S) {
  let res;
  for (const q of [1, 0.86, 0.74, 0.62, 0.52, 0.44, 0.36]) {
    res = build(c, anatomy, S, q);
    if (res.n <= MAX) break;
  }
  return res;
}

function build(c, anatomy, S, q) {
  const O = outlineOf(anatomy, S);
  const m = new Mesh();
  const clear = (S.op ?? 1) < 0.9;
  const core = clear ? new Mesh() : m; // 透ける体の中の、透けない部品
  const flat = O.topView;
  const h = S.h ?? 1;
  const wk = S.w ?? 1;
  const R = ratios(S.len / c.len, S);
  const hk = S.o ? 1 : S.head ?? R.head;
  const TH = 0.27;
  const warp = (t) => (t <= 0 || t >= 1 ? t : t < TH ? t * hk : TH * hk + ((t - TH) * (1 - TH * hk)) / (1 - TH));
  const X = (t) => O.x0 - warp(t) * O.L;
  const M = ([x, y, z]) => [X((O.x0 - x) / O.L), y * h, z];
  const round = S.round ?? 0.6;
  const H = (t) => Math.max(0.02, (O.top(clamp(t)) - O.bot(clamp(t))) * h);
  /** 体の面の上の点（side = ±1、lift で浮かせる） */
  const at = (t, v, side = 1, lift = 0) => [X(t), lerp(O.top(t), O.bot(t), v) * h, side * (O.wid(t) * wk * Math.sin(Math.PI * clamp(v, 0.0001, 0.9999)) ** round + lift)];
  const normal = (t, v, side) => {
    const n = norm(cross(sub(at(Math.min(1, t + 0.03), v, side), at(Math.max(0, t - 0.03), v, side)), sub(at(t, Math.min(1, v + 0.08), side), at(t, Math.max(0, v - 0.08), side))));
    return n[2] * side < 0 ? n.map((p) => -p) : n;
  };

  // ---- 地の色：背から腹へなめらかに移る（海の魚の体の明暗） ----
  const cs = S.c == null ? null : [S.c].flat();
  const under = S.under ?? O.under ?? cs?.at(-1) ?? 0xe8e4da;
  const base = (t, v, side, k) => {
    if (flat && side > 0) return under;
    if (!cs) return O.sample(t, v, k);
    if (flat) return cs[0];
    const [b, s = b, l = s] = cs;
    return v < 0.58 ? mix(b, s, smooth(0.08, 0.5, v)) : mix(s, l, smooth(0.58, 0.84, v));
  };

  // ---- 体の面 ----
  const pick = (l, n) => (l.length <= n + 1 ? l : Array.from({ length: n + 1 }, (_, i) => l[Math.round((i / n) * (l.length - 1))]));
  const NC = Math.round((O.cols ? Math.min(38, O.cols.length - 1) : 34) * q);
  const NR = Math.max(6, Math.round((O.rows ?? 10) * (q < 0.8 ? 0.8 : 1)));
  const cols = O.cols ? pick([...O.cols.slice(0, -1), 1], NC) : Array.from({ length: NC + 1 }, (_, i) => (i / NC) ** 1.12);
  const tex = S.tex ?? (S.shark ? 0.012 : 0.035);
  let tris = [];
  for (const side of [1, -1]) {
    const P = (i, j) => { const [t, v] = [cols[i], j / NR]; return [...at(t, v, side), t, v]; };
    for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < NR; j++) {
      const [a, b, d, e] = [P(i, j), P(i, j + 1), P(i + 1, j), P(i + 1, j + 1)];
      const face = cols[i] < 0.2 ? 0.4 : 1;
      ((i + j) % 2 ? [[a, d, b], [b, d, e]] : [[a, d, e], [a, e, b]]).forEach((p, k) => {
        const [t, v] = [(p[0][3] + p[1][3] + p[2][3]) / 3, (p[0][4] + p[1][4] + p[2][4]) / 3];
        const tone = cs ? 1 + ((k ? -1 : 1) * tex + (rand(i * 13 + j, side + 3) - 0.5) * tex) * face : 1;
        tris.push({ p, side, tone, hex: base(t, v, side, k) });
      });
    }
  }
  const only = flat ? -1 : 0;
  const ratio = Math.min(1, Math.max(...[0.3, 0.45, 0.6].map(H)) / O.L);
  for (const z of S.z ?? []) for (const poly of bandPolys(z, ratio, S.clean ? 0 : 1, q < 0.7 ? 2 : 5)) tris = paintPoly(tris, poly, z[4], only);
  const small = [];
  for (const [t, v, r, hex, r2, hex2] of S.s ?? []) for (const [rr, hx] of r2 ? [[r, hex], [r2, hex2]] : [[r, hex]]) {
    if (rr < 0.016) small.push([t, v, rr, hx]); else tris = paintPoly(tris, spotPoly(t, v, rr, O.L, H(t), rr > 0.03 ? 10 : 8), hx, only);
  }
  const shade = calm;
  emit(m, tris, shade, (t) => { const u = (t.p[0][3] + t.p[1][3] + t.p[2][3]) / 3; return [(t.p[0][0] + t.p[1][0] + t.p[2][0]) / 3, ((O.top(u) + O.bot(u)) / 2) * h, 0]; });
  const hexAt = (t, v, side = 1) => {
    let hex = base(t, v, side, 0);
    for (const [t0, t1, v0, v1, z, lean = 0] of S.z ?? []) { const k = t - lean * (v - 0.5); if (k >= t0 && k <= t1 && v >= v0 && v <= v1) hex = z; }
    return hex;
  };
  // 尾の付け根と吻端をふさぐ
  for (const [t, d] of [[1, -1], [0, 1]]) for (const side of [1, -1]) for (let j = 0; j < NR; j++) {
    const mid = [X(t) + d * (t ? Math.min(0.03, H(1) * 0.5) : 0.002), ((O.top(t) + O.bot(t)) / 2) * h, 0];
    m.out([X(t) - d * 0.05, mid[1], 0], mid, at(t, j / NR, side), at(t, (j + 1) / NR, side), hexAt(t, (j + 0.5) / NR, side));
  }

  const sides = flat ? [-1] : [1, -1];
  const F = { O, S, R, m, at, normal, H, M, X, h, hexAt, sides, flat, cs, small, q, shade, avgHex, lum, lerp3 };
  fishFace.marks(F);
  fishFins(F);
  fishFace.head(clear ? { ...F, m: core } : F);
  larvaMarks(F, core);
  if (clear) {
    const mid = (t, v) => [X(t), lerp(O.top(t), O.bot(t), v) * h, 0];
    core.tube([0.2, 0.45, 0.7, 0.98].map((t) => mid(t, 0.42)), [0.005, 0.0045, 0.0035, 0.002], 0xf4f6f4, { n: 4 });
    core.tube([0.22, 0.36, 0.52, 0.66].map((t) => mid(t, 0.86)), [0.006, 0.009, 0.007, 0.003], S.gutc ?? 0xd4d8d0, { n: 5 });
    return { parts: [core.build(), m.build({ clear: true, opacity: S.op })], mode: O.mode ?? 0, opacity: 1, n: (core.pos.length + m.pos.length) / 9 };
  }
  const g = m.build();
  if (flat) g.rotateX(Math.PI / 2);
  return { parts: [g], mode: O.mode ?? 0, opacity: 1, n: g.attributes.position.count / 3 };
}
