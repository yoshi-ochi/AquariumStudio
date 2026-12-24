import { clamp, lerp, sm } from './body.js';
import { shade } from './mesh.js';
import { gain, lameOf, mix, rgb } from './paint.js';
import { gillEdge } from './scales.js';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** 皮膚：頭はそのまま見え、胴はうろこの下地になる。lite のときは、これが体の全部（離れて見る形） */
export function addSkin(geo, body, L, paint, lite) {
  const [nh, nb, na] = lite ? [7, 26, 13] : [30, 20, 24];
  const HL = body.HL;
  const ts = [...Array.from({ length: nh }, (_, i) => HL * 1.02 * (i / nh) ** 1.35), ...Array.from({ length: nb + 1 }, (_, i) => lerp(HL * 1.02, 1.012, i / nb))];
  for (const side of [1, -1]) {
    const rows = ts.map((t) => Array.from({ length: na + 1 }, (_, j) => {
      const th = (j / na) * Math.PI;
      const under = lite ? 0 : -0.0011 * sm(HL * 0.5, HL * 1.05, t);
      const P = body.byAngle(t, th, side, under);
      let c = paint(t, P.p[1], P.p[2], side);
      if (L.rim) c = mix(c, rgb(L.rimhex ?? 0x15110f), L.rim * (lite ? 0.34 : 0.16) * sm(0.12, 0.3, t));
      if (!lite) c = gain(c, 1 - 0.22 * sm(HL * 0.9, HL * 1.1, t) * (1 - sm(0.97, 1, t)));
      if (lite && t > HL) {
        // 離れて見る形：うろこの明暗の平均と、うろこ1枚ぶんの大きさのラメ
        const e = body.sec(t);
        const lame = lameOf(L, t, (e.yt - P.p[1]) / (e.yt - e.yb), j * 131 + Math.round(t * 200) + (side > 0 || !j ? 0 : 5000));
        c = lame ? mix(c, lame.hex, lame.k * (L.frame ? 0.4 : 0.85)) : gain(c, L.rim ? 1 : 0.94);
      }
      if (L.lip != null) c = mix(c, rgb(L.lip), 0.5 * (1 - sm(0.012, 0.035, t)));
      return geo.v(P.p, shade(c, P.n, L.gloss ?? 0.2));
    }));
    geo.sheet(rows);
    // 吻端をふさぐ
    const tip = geo.v([body.X(0) + 0.002, (body.sec(0).yt + body.sec(0).yb) / 2, 0], shade(paint(0, 0, 0, side), [1, 0, 0]));
    for (let j = 0; j < na; j++) geo.tri(tip, rows[0][j], rows[0][j + 1]);
  }
}

/** 鰓ぶた：後ろの縁が浮いた1枚の板。虹色素胞で銀色に光る（透明鱗では中の鰓が赤く透ける） */
export function addOpercle(geo, body, L, paint) {
  const [nr, nt] = [14, 9];
  for (const side of [1, -1]) {
    const rows = Array.from({ length: nt + 1 }, (_, i) => Array.from({ length: nr + 1 }, (_, j) => {
      const r = lerp(-1.5, 5.4, j / nr);
      const edge = gillEdge(body, clamp(r, -1.39, 9)) + 0.45 * ((1 - body.HL) / body.S.count.lateral) * Math.sin((Math.PI * j) / nr) ** 0.5;
      const q = i / nt;
      const t = lerp(body.HL * 0.66, edge, q);
      const P = body.at(t, body.row(t, r), side, 0.0034 * sm(0.1, 1, q) * Math.sin((Math.PI * j) / nr) ** 0.35 - 0.0004);
      let c = paint(t, P.p[1], P.p[2], side);
      const inner = sm(0, 0.85, q) * Math.sin((Math.PI * j) / nr) ** 0.7;
      if (L.cheek) c = mix(c, rgb(L.cheek[0]), 0.35 * L.cheek[1] * inner);
      else c = mix(c, rgb(0xe6ecea), (L.silver ?? 0.26) * inner);
      c = gain(c, 1 - 0.34 * sm(0.86, 1, q));
      return geo.v(P.p, shade(c, [P.n[0] + 0.14 * (0.6 - q), P.n[1], P.n[2]], L.silver === 0 ? 0.1 : 0.42));
    }));
    geo.sheet(rows);
  }
}

/** 目：頭の側面から半球に張り出す。虹彩は虹色素胞の輪、パンダ目・アルビノ・アースアイは色で分ける */
export function addEyes(geo, body, L, paint, lite) {
  const te = body.HL * 0.44;
  const R = 0.0505 * body.SL * (body.S.eye ?? lerp(1, 1.12, clamp(body.k - 1, 0, 1)));
  const n = lite ? 9 : 26;
  const iris = rgb(L.iris ?? 0xc8ccc4);
  const pupil = rgb(L.pupil ?? 0x07080b);
  const bands = lite ? [[1, 0], [0.62, 1], [0.6, 2], [0, 3]] : [[1, 4], [0.95, 0], [0.9, 1], [0.74, 1], [0.61, 1], [0.585, 2], [0.4, 3], [0.2, 3], [0, 3]];
  for (const side of [1, -1]) {
    // 頭の面の向きに合わせて傾け、縁を頭に沿わせる
    const o = body.at(te, -0.18 * body.U(te), side);
    const s = body.sec(te);
    const w = unit([o.n[0] * 1.15, o.n[1] * 0.5, o.n[2]]);
    const e1 = unit([w[2] * side, 0, -w[0] * side]);
    const e2 = unit(cross(w, e1).map((v) => v * side));
    const o0 = [o.p[0], lerp(o.p[1], (s.yt + s.yb) / 2 + 0.1 * (s.yt - s.yb), 0.4), o.p[2]].map((v, i) => v - w[i] * R * 0.17);
    const put = (x, y, h) => [0, 1, 2].map((i) => o0[i] + (e1[i] * x + e2[i] * y + w[i] * h) * R);
    const skin = gain(paint(te, o.p[1], o.p[2], side), 0.62);
    const tone = { 0: mix(iris, pupil, 0.6), 1: iris, 2: mix(iris, pupil, 0.6), 3: pupil, 4: skin };
    const rings = bands.map(([q, kind]) => Array.from({ length: n + 1 }, (_, j) => {
      const a = (j / n) * Math.PI * 2;
      const dome = Math.sqrt(Math.max(0, 1 - q * q));
      const [x, y] = [Math.cos(a) * q, Math.sin(a) * q];
      const N = unit([0, 1, 2].map((i) => e1[i] * x * 0.75 + e2[i] * y * 0.75 + w[i] * (dome + 0.05)));
      let c = tone[kind];
      if (kind === 1) c = gain(mix(c, rgb(L.eyeTop ?? 0xffffff), 0.16 * Math.max(0, Math.sin(a))), 0.88 + 0.056 * Math.sin(a * 13) + 0.1 * (0.9 - q));
      return geo.v(put(x, y, dome * 0.5), shade(c, N, kind === 3 ? 0.05 : 0.3));
    }));
    geo.sheet(rings);
    // 映り込み
    for (const [dx, dy, rr] of lite ? [[0.24, 0.3, 0.13]] : [[0.24, 0.3, 0.13], [-0.2, -0.24, 0.05]]) {
      const h = Math.sqrt(1 - dx * dx - dy * dy) * 0.5 + 0.035;
      const m = geo.v(put(dx, dy, h), [255, 255, 255]);
      const ring = Array.from({ length: 9 }, (_, j) => geo.v(put(dx + Math.cos((j * Math.PI) / 4) * rr, dy + Math.sin((j * Math.PI) / 4) * rr, h - 0.01), [240, 246, 250]));
      for (let j = 0; j < 8; j++) geo.tri(m, ring[j], ring[j + 1]);
    }
  }
}

/** 口：受け口（下あごが上向き）。上あごの縁の線と鼻孔 */
export function addMouth(geo, body, L, paint) {
  const dark = (c) => mix(gain(c, 0.42), [40, 14, 12], 0.35);
  for (const side of [1, -1]) {
    const rows = Array.from({ length: 7 }, (_, i) => {
      const q = i / 6;
      const t = lerp(-0.004, body.HL * 0.13, q);
      const s = body.sec(t);
      const s0 = body.sec(0);
      const y = (s0.yt + s0.yb) / 2 - 0.004 * q * q; // ほぼ水平に裂ける
      const a = lerp(-body.U(t), body.W(t), clamp((s.yt - y) / (s.yt - s.yb), 0, 1));
      const w = 0.0017 * (1 - 0.6 * q);
      const c = dark(paint(t, (s.yt + s.yb) / 2, s.w, side));
      if (!i) return [-w, w].map((d) => geo.v([body.X(0) + 0.0026, y - d, 0], c));
      if (i === 1) return [-w, w].map((d) => geo.v([body.X(0) + 0.0018, y - d, side * s0.w * 0.94], c));
      return [-w, w].map((d) => geo.v(body.at(t, a + d, side, i === 2 ? 0.0024 : 0.0011).p, c));
    });
    geo.sheet(rows);
    const n = body.at(body.HL * 0.15, -0.72 * body.U(body.HL * 0.15), side, 0.0009);
    const c = dark(paint(n.t, n.p[1], n.p[2], side));
    const m = geo.v(n.p, c);
    const ring = Array.from({ length: 7 }, (_, j) => geo.v([n.p[0] + Math.cos((j * Math.PI) / 3) * 0.0027, n.p[1] + Math.sin((j * Math.PI) / 3) * 0.0008, n.p[2] + Math.sin((j * Math.PI) / 3) * 0.0018 * side], c));
    for (let j = 0; j < 6; j++) geo.tri(m, ring[j], ring[j + 1]);
  }
}
