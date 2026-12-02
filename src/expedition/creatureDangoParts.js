import { FIN } from './finTag.js';
import { FINS, PECTORAL, DISC, FACE, PALETTE } from './creatureDangoData.js';
import { at, front, topY, botY, skinOf, surf, TAU_MAX } from './creatureDangoBody.js';
import { add, sub, unit, mix, lerp, smooth, spline } from './creatureFine.js';

/**
 * ダンゴウオの部品：ひれ・胸びれ・吸盤・目・口・鼻孔と感覚孔の管・皮膚の粒。
 * どれも体の曲面の上の点（creatureDangoBody.js の at・front・surf）から作るので、浮いたり埋まったりしない。
 * 面の数は全体で約2000枚に収める（ユーザーの指示）。配分は docs/areas/model.md。
 */
const NT = 3; // ひれの付け根→先の分割

/**
 * ひれ：透ける膜1枚。条の列は濃い色、条のあいだの列は淡い色にして、条の筋を見せる（膜の縁は条のあいだでわずかにくぼむ）。
 * paths[r][t]：条の中心線。k：ひれの部位（泳ぎで動かす）
 */
function filmFin(film, paths, k, P) {
  const cols = [];
  paths.forEach((path, r) => {
    cols.push(path.map((p, i) => ({ p, c: mix(P.ray, P.spot, 0.25), k, t: i / (NT - 1) })));
    if (r === paths.length - 1) return;
    const base = mix(path[0], paths[r + 1][0], 0.5);
    cols.push(path.map((p, i) => {
      const t = i / (NT - 1);
      return { p: add(base, sub(mix(p, paths[r + 1][i], 0.5), base), 1 - 0.1 * t), c: mix(P.fin, P.ray, 0.5 * (1 - t) ** 2), k, t };
    }));
  });
  film.grid(cols);
}

/** 第2背びれ・尻びれ・尾びれ（体の正中の面）。第2背びれは高さと長さがほぼ同じで、尻びれより少し前。尾びれは短く丸い */
export function buildFins(film, sex) {
  const P = PALETTE[sex];
  const bend = (b, d, L) => Array.from({ length: NT }, (_, i) => {
    const t = i / (NT - 1);
    return [b[0] + d[0] * L * t + 0.12 * L * t * t, b[1] + d[1] * L * t, 0];
  });
  for (const [F, k] of [[FINS.dorsal, FIN.DORSAL], [FINS.anal, FIN.ANAL]]) {
    filmFin(film, Array.from({ length: F.n }, (_, r) => {
      const u = r / (F.n - 1);
      const x = lerp(F.x0, F.x1, u);
      const a = (lerp(F.ang[0], F.ang[1], u) * Math.PI) / 180;
      const d = [Math.sin(a), F.up ? -Math.cos(a) : Math.cos(a)];
      const y = F.up ? topY(x) + 8 : botY(x) - 8;
      return bend([x - d[0] * 4, y - d[1] * 4], d, F.len * F.prof[r]);
    }), k, P);
  }
  const C = FINS.caudal;
  filmFin(film, Array.from({ length: C.n }, (_, r) => {
    const u = r / (C.n - 1);
    const a = (lerp(-C.spread, C.spread, u) * Math.PI) / 180;
    return bend([C.x - 8, lerp(C.y0, C.y1, u)], [Math.cos(a), Math.sin(a)], C.len * (0.84 + 0.16 * Math.sin(Math.PI * u)));
  }), FIN.CAUDAL, P);
}

/** 胸びれ：長い基底から後ろへ扇に開く。体の面に沿わせ、先ほど体から浮かせる。下の条は短い */
export function buildPectorals(film, sex) {
  const P = PALETTE[sex];
  const base = spline(PECTORAL.base);
  for (const sg of [1, -1]) {
    filmFin(film, Array.from({ length: PECTORAL.n }, (_, r) => {
      const u = r / (PECTORAL.n - 1);
      const [bx, by] = base(u * (PECTORAL.base.length - 1));
      const d = unit([1, lerp(PECTORAL.fan[0], PECTORAL.fan[1], u), 0]);
      const L = PECTORAL.len * PECTORAL.prof[r];
      return Array.from({ length: NT }, (_, i) => {
        const t = i / (NT - 1);
        const x = bx + d[0] * L * t;
        const A = at(x, Math.min(by + d[1] * L * t, botY(x) - 6), sg);
        return add(A.p, A.n, (t ? 2 : -4) + lerp(12, 26, u) * t ** 1.6);
      });
    }), FIN.PAIRED, P);
  }
}

/** 低い丸い盛り上がり（半径 rad、高さ hgt）を体表の点 A に載せる。colorOf(中心 0 → 縁 1) */
function bump(solid, A, rad, hgt, colorOf, opt) {
  const R = (rad * rad + hgt * hgt) / (2 * hgt);
  const max = Math.asin(rad / R);
  solid.dome(add(A.p, A.n, hgt - R - 0.3), A.n, R, max, (phi) => colorOf(phi / max), opt);
}

/** 吸盤（腹びれ）：平らな腹に付く肉厚の円盤。外縁、中央へくぼむ底、小突起の輪。前はわずかにくびれる */
export function buildDisc(solid, sex) {
  const P = PALETTE[sex];
  const skin = skinOf(sex);
  const { cx, r, y, seg, bumps } = DISC;
  const pinch = (th) => 1 - 0.05 * Math.max(0, -Math.cos(th)) ** 2;
  // [半径の割合, 腹からの下がり, 色]
  const prof = [[1.06, -8, 0], [1.03, 9, 1], [0.92, 16, 1], [0.84, 14.5, 2], [0, 7, 3]];
  solid.grid(prof.map(([rf, dy, kind]) => Array.from({ length: seg }, (_, j) => {
    const th = (j / seg) * Math.PI * 2;
    const rr = r * rf * pinch(th);
    const p = [cx + rr * Math.cos(th), y + dy, rr * 0.97 * Math.sin(th)];
    return { p, o: [Math.cos(th) * rf, 1, Math.sin(th) * rf], c: kind === 0 ? skin(p, 0.99) : kind === 1 ? P.discRim : kind === 2 ? P.discFloor : mix(P.discFloor, P.discRim, 0.3) };
  })), { wrap: true });
  const [n, rf, rad, hgt] = bumps;
  for (let k = 0; k < n; k++) {
    const th = ((k + 0.5) / n) * Math.PI * 2;
    const rr = r * rf * pinch(th);
    bump(solid, { p: [cx + rr * Math.cos(th), y + 13.5, rr * 0.97 * Math.sin(th)], n: [0, 1, 0] }, rad, hgt, () => P.discBump, { rings: 1, seg: 6, gain: 1.12 });
  }
}

/** 目：大きく、少し前を向く。まぶた・虹彩の球に、大きな瞳と光の点2つを重ねる（可愛く見せるため、瞳は目の6割、光は大小2つ） */
export function buildEyes(solid, sex) {
  const P = PALETTE[sex];
  const skin = skinOf(sex);
  const { x, y, r } = FACE.eye;
  for (const sg of [1, -1]) {
    const A = at(x, y, sg);
    const ax = unit(add(A.n, [-0.5, -0.05, 0]));
    const R = r * 1.1;
    const c = add(A.p, ax, -R * 0.6);
    solid.dome(c, ax, R, 1.26, (phi, th, o) => (phi < 0.9 ? mix(P.iris, P.limbus, smooth(0.5, 0.9, phi)) : mix(P.lid, skin(add(c, o), 0.3), 0.4)), { rings: 3, seg: 12, gain: 1.06 });
    solid.dome(c, ax, R + 3, 0.6, () => P.pupil, { rings: 1, seg: 10 });
    const up = unit([-0.35, -0.8, sg * 0.45]);
    for (const [k, size] of [[0.34, 0.2], [-0.32, 0.1]]) solid.dome(c, unit(add(ax, up, k)), R + 6, size, () => [1, 1, 1], { rings: 1, seg: 6, gain: 1.3 });
  }
}

/** 口：小さく、口角を上げる（ほほえんだ形）。前端の面に沿う細い帯 */
export function buildMouth(solid, sex) {
  const P = PALETTE[sex];
  const { y, half, up, n } = FACE.mouth;
  const path = Array.from({ length: n + 1 }, (_, k) => {
    const z = -half + (2 * half * k) / n;
    const A = front(y - up * (z / half) ** 2, z);
    return add(A.p, A.n, 1.4);
  });
  const taper = (k) => Math.sin((Math.PI * k) / n) ** 0.5;
  solid.tube(path, path.map((_, k) => [5.4 * taper(k) + 0.5, 3.4 * taper(k) + 0.4]), () => P.mouth, { seg: 4 });
}

/** 先のとがった短い管：前の鼻孔（長めの管）と、下あごの感覚孔（ひげのように見える） */
export function buildTubes(solid, sex) {
  const P = PALETTE[sex];
  const skin = skinOf(sex);
  for (const sg of [1, -1]) {
    const [y, z, len] = FACE.nostril;
    const N = front(y, sg * z);
    const d = unit(add(N.n, [-0.35, -0.3, 0]));
    solid.tube([-4, len * 0.6, len].map((s) => add(N.p, d, s)), [6.4, 5, 0], () => mix(skin(N.p, 0.4), P.pale, 0.4), { seg: 4 });
    for (const [px, py] of FACE.pores) {
      const A = at(px, py, sg);
      const e = unit(add(A.n, [0, 0.55, 0]));
      solid.tube([add(A.p, e, -3), add(A.p, e, 13)], [3.8, 0], () => P.tube, { seg: 3 });
    }
  }
}

/** 皮膚の粒：オスは暗い点、メスは白い粒。体の上半分に、間をあけて散らす */
export function buildDots(solid, sex, n = FACE.dots) {
  const P = PALETTE[sex];
  let seed = sex === 'male' ? 271 : 613;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const color = sex === 'male' ? P.dark : [1, 0.97, 0.98];
  const put = [];
  for (let tries = 0; put.length < n && tries < 400; tries++) {
    const A = surf(lerp(0.12, 0.72, rnd()) * TAU_MAX, lerp(0.08, 0.5, rnd()), rnd() < 0.5 ? 1 : -1);
    const near = (q, d) => Math.hypot(...sub(A.p, q)) < d;
    if (near([FACE.eye.x, FACE.eye.y, A.p[2]], FACE.eye.r * 1.7) || put.some((q) => near(q, 90))) continue; // 目のまわりと、粒どうしの近くは避ける
    put.push(A.p);
    const r = lerp(5.5, 9, rnd());
    bump(solid, A, r, r * (sex === 'male' ? 0.2 : 0.4), () => color, { rings: 1, seg: 5 });
  }
}
