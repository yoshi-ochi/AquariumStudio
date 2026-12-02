import { STATIONS, SEC_BLOB, PALETTE, CREST } from './creatureDangoData.js';
import { curve, spline, fbm, noise3, smooth, lerp, clamp, mix, sub, cross, unit, dot } from './creatureFine.js';

/**
 * ダンゴウオの体の曲面（精密モデル）。輪切り（STATIONS）を前後になめらかにつなぎ、輪切りの形は
 * おにぎり形（底が平ら）とだ円を混ぜる。体の上の点・法線を求める関数も出す（目・口・ひれを面に正確に載せるため）。
 */
const K = SEC_BLOB.length - 1;
const SEC_OVAL = SEC_BLOB.map((_, i) => [Math.sin((Math.PI * i) / K), (1 - Math.cos((Math.PI * i) / K)) / 2]);
// 背と腹の正中で左右がなめらかにつながるよう、端の傾きは真横にする
const sec = (pts) => spline(pts, [pts[1][0], 0], [-pts[K - 1][0], 0]);
const BLOB = sec(SEC_BLOB);
const OVAL = sec(SEC_OVAL);

// 前後の媒介変数：輪切りどうしの離れ（x・幅・高さ）の積み上げ。吻端と尾の端は丸く閉じる
const N = STATIONS.length;
const TAU = [0];
for (let i = 1; i < N; i++) {
  const [s, p] = [STATIONS[i], STATIONS[i - 1]];
  TAU.push(TAU[i - 1] + Math.hypot(s[0] - p[0], s[3] - p[3], (s[2] - s[1] - p[2] + p[1]) / 2));
}
export const TAU_MAX = TAU[N - 1];
const [a1, b1] = [STATIONS[1], STATIONS[N - 2]];
const [h0, h1] = [TAU[1], TAU_MAX - TAU[N - 2]];
const LINE = curve(STATIONS, TAU, [0, (a1[1] - a1[2]) / (2 * h0), (a1[2] - a1[1]) / (2 * h0), a1[3] / h0, 0], [0, (b1[2] - b1[1]) / (2 * h1), (b1[1] - b1[2]) / (2 * h1), -b1[3] / h1, 0]);

/** 輪切り：x、背・腹の y、半幅、おにぎり形の度合い */
export function station(tau) {
  const [x, top, bot, w, blob] = LINE(clamp(tau, 0, TAU_MAX));
  return { x, top, bot: Math.max(bot, top), w: Math.max(0, w), blob: clamp(blob) };
}
/** 輪切りの形：a（背 0 → 腹 1）での [幅の割合, 高さの割合] */
export const section = (a, blob) => {
  const [z, y] = mix(OVAL(a * K), BLOB(a * K), blob);
  return [Math.max(0, z), clamp(y)];
};
export function point(tau, a, side = 1) {
  const s = station(tau);
  const [zf, yf] = section(clamp(a), s.blob);
  return [s.x, s.top + (s.bot - s.top) * yf, side * s.w * zf];
}

/** f が増える向きに 0 をまたぐ所を探す */
function bisect(f, lo, hi) {
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (f(m) < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
export const tauOfX = (x) => bisect((t) => station(t).x - x, 0, TAU_MAX);
const aOfYf = (yf, blob) => bisect((a) => section(a, blob)[1] - yf, 0, 1);
export const topY = (x) => station(tauOfX(x)).top;
export const botY = (x) => station(tauOfX(x)).bot;

function normalAt(tau, a, side) {
  const e = TAU_MAX * 0.002;
  const du = sub(point(Math.min(TAU_MAX, tau + e), a, side), point(Math.max(0, tau - e), a, side));
  const dv = sub(point(tau, Math.min(1, a + 0.01), side), point(tau, Math.max(0, a - 0.01), side));
  const n = unit(cross(du, dv));
  const s = station(tau);
  const p = point(tau, a, side);
  return dot(n, [0, p[1] - (s.top + s.bot) / 2, p[2]]) < 0 ? n.map((c) => -c) : n;
}
/** 横から見た位置 (x, y) の体表の点と外向きの法線（side：右 1・左 -1） */
export function at(x, y, side = 1) {
  const tau = tauOfX(x);
  const s = station(tau);
  const a = aOfYf(clamp((y - s.top) / Math.max(1, s.bot - s.top), 0.01, 0.975), s.blob);
  return { p: point(tau, a, side), n: normalAt(tau, a, side), tau, a };
}
/** 前から見た位置 (y, z) の体表の点と法線（吻のまわり。いちばん前の面） */
export function front(y, z) {
  const reach = (tau) => {
    const s = station(tau);
    if (y <= s.top || y >= s.bot) return -1;
    return s.w * section(aOfYf((y - s.top) / (s.bot - s.top), s.blob), s.blob)[0];
  };
  const tau = bisect((t) => reach(t) - Math.abs(z), 0, tauOfX(90));
  const s = station(tau);
  const a = aOfYf(clamp((y - s.top) / Math.max(1, s.bot - s.top), 0.01, 0.975), s.blob);
  const side = z < 0 ? -1 : 1;
  return { p: point(tau, a, side), n: normalAt(tau, a, side), tau, a };
}

/** 皮膚の色：背は濃く腹は淡い。なめらかなむら（オスは暗い雲、メスは赤紫のすじ）。小さな点は buildDots が粒として付ける */
export function skinOf(sex) {
  const P = PALETTE[sex];
  return ([x, y, z], yf) => {
    const n1 = fbm(x / 95, y / 95, z / 95 + 7);
    const n2 = fbm(x / 30 + 11, y / 30, z / 30);
    let c = mix(mix(P.back, P.side, smooth(0.02, 0.5, yf)), P.belly, smooth(0.66, 0.97, yf));
    const k = 1 + 0.24 * (n1 - 0.5) + 0.14 * (n2 - 0.5);
    c = c.map((v) => v * k);
    const upper = 1 - smooth(0.5, 0.9, yf);
    if (sex === 'male') {
      c = mix(c, P.pale, 0.34 * smooth(0.6, 0.74, fbm(x / 60 + 3, y / 60 + 8, z / 60)));
      c = mix(c, P.dark, 0.42 * smooth(0.5, 0.72, noise3(x / 62 + 4, y / 62, z / 62 + 9)) * upper);
    } else {
      c = mix(c, P.dark, 0.5 * (1 - smooth(0, 0.13, Math.abs(noise3(x / 85 + 2, y / 85, z / 85 + 5) - 0.5))) * upper);
    }
    return c;
  };
}

/** 体表の点と法線（tau：前後、a：背 0 → 腹 1） */
export const surf = (tau, a, side = 1) => ({ p: point(tau, a, side), n: normalAt(tau, a, side) });

/** 体：前後 rings 段 × 周り around×2 の格子。なめらかな1枚の曲面にする */
export function buildBody(fine, sex, { rings = 152, around = 50 } = {}) {
  const skin = skinOf(sex);
  const rows = Array.from({ length: rings + 1 }, (_, i) => {
    const s = station((TAU_MAX * i) / rings);
    const mid = (s.top + s.bot) / 2;
    return Array.from({ length: around * 2 }, (_, j) => {
      const a = j <= around ? j / around : (2 * around - j) / around;
      const [zf, yf] = section(a, s.blob);
      const p = [s.x, s.top + (s.bot - s.top) * yf, (j <= around ? 1 : -1) * s.w * zf];
      return { p, o: [0, p[1] - mid, p[2]], c: skin(p, yf) };
    });
  });
  fine.grid(rows, { wrap: true });
}

/**
 * 第1背びれ：厚い皮に包まれた肉質のとさか。付け根は体の中に沈め、すそを広げて背になじませる。
 * 中の棘（6〜7本）に沿って厚みと上の縁がわずかに波打つ。オスは高く、メスは低い
 */
export function buildCrest(fine, sex, { na = 40, nb = 18 } = {}) {
  const C = CREST[sex];
  const P = PALETTE[sex];
  const skin = skinOf(sex);
  const prof = curve(C.prof.map((p) => [p[1]]), C.prof.map((p) => p[0]));
  const rows = Array.from({ length: na + 1 }, (_, i) => {
    const a = i / na;
    const wave = Math.cos(2 * Math.PI * C.spines * a);
    const h = C.h * Math.max(0, prof(a)[0]) * (1 + 0.014 * wave);
    const xb = lerp(C.x0, C.x1, a);
    const yb = topY(xb) + 34;
    const edge = Math.sin(Math.PI * a) ** 0.55;
    return Array.from({ length: nb * 2 + 1 }, (_, j) => {
      const b = j <= nb ? j / nb : (2 * nb - j) / nb;
      const sg = j <= nb ? 1 : -1;
      const thick = C.thick * edge * (1 - b) ** 0.75 * (1 + 0.32 * wave * b * (1 - b)) + 50 * Math.exp(-b * 8) * edge;
      const p = [xb + C.lean * b * h, yb - b * (h + 34), (sg * thick) / 2];
      return { p, o: [0, -1, sg * 0.8], c: mix(skin(p, 0.03), P.dark, 0.26 * b + 0.05 * Math.max(0, -wave) * b) };
    });
  });
  fine.grid(rows);
}
