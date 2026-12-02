import { FIN } from './finTag.js';
import { FINS, PECTORAL, DISC, FACE, PALETTE } from './creatureDangoData.js';
import { at, front, topY, botY, skinOf, surf, TAU_MAX } from './creatureDangoBody.js';
import { add, sub, unit, mix, lerp, smooth, spline, noise3 } from './creatureFine.js';

const GILL = 7; // 鰓孔のすき間の分割

/**
 * ダンゴウオの部品（精密モデル）：ひれ（条と透ける膜）・胸びれ・吸盤・目・唇・鼻孔と感覚孔の管・鰓孔。
 * どれも体の曲面の上の点（creatureDangoBody.js の at・front）から作るので、浮いたり埋まったりしない。
 */
const NT = 9; // 条に沿った分割

/**
 * 条の並び（paths[r][t]）から、条（不透明の細い棒）と、条のあいだの膜（透ける）を作る。
 * 膜の縁は条のあいだでわずかにくぼむ。k：ひれの部位（泳ぎで動かす）。w：条の太さ（根元）
 */
function rayFin(solid, film, paths, k, P, w) {
  const tOf = (i) => i / (NT - 1);
  paths.forEach((path, r) => {
    const w0 = typeof w === 'function' ? w(r) : w;
    solid.tube(path, path.map((_, i) => w0 * (1 - 0.74 * tOf(i)) + 0.9), (i) => mix(P.ray, P.spot, i % 3 === 1 ? 0.55 : 0.08), { seg: 4, k, tOf });
  });
  const SUB = 3;
  const cols = [];
  for (let r = 0; r < paths.length - 1; r++) for (let f = 0; f < SUB + (r === paths.length - 2 ? 1 : 0); f++) {
    const u = f / SUB;
    const dip = 1 - 0.08 * Math.sin(Math.PI * u);
    const base = mix(paths[r][0], paths[r + 1][0], u);
    cols.push(paths[r].map((p, i) => {
      const q = mix(p, paths[r + 1][i], u);
      const t = tOf(i);
      return { p: add(base, sub(q, base), 1 - (1 - dip) * t), c: mix(P.fin, P.ray, 0.55 * (1 - t) ** 2 + 0.25 * noise3(q[0] / 9, q[1] / 9, r)), k, t };
    }));
  }
  film.grid(cols);
}

/** 第2背びれ・尻びれ・尾びれ（体の正中の面）。第2背びれは高さと長さがほぼ同じで、尻びれより少し前。尾びれは短く丸い */
export function buildFins(solid, film, sex) {
  const P = PALETTE[sex];
  const bend = (b, d, L) => Array.from({ length: NT }, (_, i) => {
    const t = i / (NT - 1);
    return [b[0] + d[0] * L * t + 0.12 * L * t * t, b[1] + d[1] * L * t, 0];
  });
  for (const [F, k] of [[FINS.dorsal, FIN.DORSAL], [FINS.anal, FIN.ANAL]]) {
    const paths = Array.from({ length: F.n }, (_, r) => {
      const u = r / (F.n - 1);
      const x = lerp(F.x0, F.x1, u);
      const a = (lerp(F.ang[0], F.ang[1], u) * Math.PI) / 180;
      const d = [Math.sin(a), F.up ? -Math.cos(a) : Math.cos(a)];
      const y = F.up ? topY(x) + 8 : botY(x) - 8;
      return bend([x - d[0] * 4, y - d[1] * 4], d, F.len * F.prof[r]);
    });
    rayFin(solid, film, paths, k, P, 5);
  }
  const C = FINS.caudal;
  const tail = Array.from({ length: C.n }, (_, r) => {
    const u = r / (C.n - 1);
    const a = (lerp(-C.spread, C.spread, u) * Math.PI) / 180;
    return bend([C.x - 8, lerp(C.y0, C.y1, u)], [Math.cos(a), Math.sin(a)], C.len * (0.84 + 0.16 * Math.sin(Math.PI * u)));
  });
  rayFin(solid, film, tail, FIN.CAUDAL, P, 5.5);
}

/** 胸びれ：長い基底から後ろへ扇に開く22本の条。体の面に沿わせ、先ほど体から浮かせる。下の条は短く太い */
export function buildPectorals(solid, film, sex) {
  const P = PALETTE[sex];
  const base = spline(PECTORAL.base);
  for (const sg of [1, -1]) {
    const paths = Array.from({ length: PECTORAL.n }, (_, r) => {
      const u = r / (PECTORAL.n - 1);
      const [bx, by] = base(u * (PECTORAL.base.length - 1));
      const d = unit([1, lerp(PECTORAL.fan[0], PECTORAL.fan[1], u), 0]);
      const L = PECTORAL.len * PECTORAL.prof[r];
      return Array.from({ length: NT }, (_, i) => {
        const t = i / (NT - 1);
        const x = bx + d[0] * L * t;
        const A = at(x, Math.min(by + d[1] * L * t, botY(x) - 6), sg);
        return add(A.p, A.n, lerp(-5, 1, Math.min(1, t * 5)) + lerp(12, 26, u) * t ** 1.6);
      });
    });
    rayFin(solid, film, paths, FIN.PAIRED, P, (r) => lerp(4.4, 8.6, smooth(0.6, 1, r / (PECTORAL.n - 1))));
  }
}

/** 吸盤（腹びれ）：平らな腹に付く肉厚の円盤。外縁、中央へくぼむ底、内外2列の小突起。前はわずかにくびれる */
export function buildDisc(solid, sex) {
  const P = PALETTE[sex];
  const skin = skinOf(sex);
  const { cx, r, y } = DISC;
  const pinch = (th) => 1 - 0.05 * Math.max(0, -Math.cos(th)) ** 2;
  // [半径の割合, 腹からの下がり, 色]
  const prof = [[1.06, -8, 0], [1.05, 3, 0], [1.02, 10, 1], [0.97, 15, 1], [0.92, 17, 1], [0.88, 15.5, 2], [0.62, 16, 2], [0.44, 14, 2], [0.28, 10, 3], [0.12, 7, 3], [0, 6, 3]];
  const SEG = 56;
  solid.grid(prof.map(([rf, dy, kind]) => Array.from({ length: SEG }, (_, j) => {
    const th = (j / SEG) * Math.PI * 2;
    const rr = r * rf * pinch(th);
    const p = [cx + rr * Math.cos(th), y + dy, rr * 0.97 * Math.sin(th)];
    const c = kind === 0 ? skin(p, 0.99) : kind === 1 ? P.discRim : kind === 2 ? P.discFloor : mix(P.discFloor, P.discRim, 0.25);
    return { p, o: [Math.cos(th) * rf, 1, Math.sin(th) * rf], c };
  })), { wrap: true });
  for (const [n, rf, rad, hgt] of DISC.rings) for (let k = 0; k < n; k++) {
    const th = ((k + 0.5) / n) * Math.PI * 2;
    const rr = r * rf * pinch(th);
    const R = (rad * rad + hgt * hgt) / (2 * hgt);
    solid.dome([cx + rr * Math.cos(th), y + 15.5 - (R - hgt), rr * 0.97 * Math.sin(th)], [0, 1, 0], R, Math.asin(rad / R), () => P.discBump, { rings: 4, seg: 10, gain: 1.12 });
  }
}

/** 目：皮膚から盛り上がる球。瞳・瞳の縁・虹彩（放射状のむら）・外縁・まぶた。光の点を1つ入れる */
export function buildEyes(solid, sex) {
  const P = PALETTE[sex];
  const skin = skinOf(sex);
  const { x, y, r } = FACE.eye;
  for (const sg of [1, -1]) {
    const A = at(x, y, sg);
    const R = r * 1.15;
    const glint = unit([-0.45, -0.72, sg * 0.52]);
    solid.dome(add(A.p, A.n, -R * 0.62), A.n, R, 1.3, (phi, th, o) => {
      let c;
      if (phi < 0.36) c = P.pupil;
      else if (phi < 0.41) c = mix(P.iris, [1, 1, 0.85], 0.35);
      else if (phi < 0.76) c = mix(P.iris, P.limbus, 0.4 * noise3(th * 5, phi * 9, sg + 2) + 0.6 * smooth(0.6, 0.76, phi));
      else if (phi < 0.84) c = P.limbus;
      else c = mix(P.lid, skin(add(A.p, o), 0.3), smooth(0.9, 1.25, phi));
      const u = unit(o);
      return mix(c, [1, 1, 1], phi < 0.8 ? smooth(0.95, 0.975, u[0] * glint[0] + u[1] * glint[1] + u[2] * glint[2]) : 0);
    }, { rings: 18, seg: 32, gain: 1.06 });
  }
}

/** 口：前端を横切る幅広い口。厚い上唇と下唇（口角へ細くなる）と、あいだの暗いすき間 */
export function buildMouth(solid, sex) {
  const P = PALETTE[sex];
  const { y, half, droop } = FACE.mouth;
  const N = 28;
  const line = (dy, lift) => Array.from({ length: N + 1 }, (_, k) => {
    const z = -half + (2 * half * k) / N;
    const A = front(y + droop * (z / half) ** 2 + dy, z);
    return add(A.p, A.n, lift);
  });
  const taper = (k) => Math.sin((Math.PI * k) / N) ** 0.55;
  const lip = (dy, big) => solid.tube(line(dy, 2), Array.from({ length: N + 1 }, (_, k) => [big * taper(k) + 0.6, big * 0.8 * taper(k) + 0.5]), (i, j) => mix(P.lip, P.limbus, 0.12 * (j % 2)), { seg: 8, gain: 1.04 });
  lip(-9.5, 9);
  lip(10.5, 10.5);
  solid.tube(line(0.5, 0.5), Array.from({ length: N + 1 }, (_, k) => [6 * taper(k) + 0.4, 4 * taper(k) + 0.3]), () => P.mouth, { seg: 6 });
}

/**
 * 皮膚の小さな点：オスは暗い点、メスは白い粒（わずかに盛り上がる）。体の上半分に散らす。
 * 頂点の色では細かい点が角ばるので、小さな丸い粒を体表に載せる
 */
export function buildDots(solid, sex, n = 170) {
  const P = PALETTE[sex];
  let seed = sex === 'male' ? 271 : 613;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const color = sex === 'male' ? P.dark : [1, 0.97, 0.98];
  for (let i = 0; i < n; i++) {
    const [tau, a, sg, r] = [lerp(0.06, 0.8, rnd()) * TAU_MAX, lerp(0.05, 0.6, rnd() ** 1.3), rnd() < 0.5 ? 1 : -1, lerp(3.2, 7.4, rnd() ** 2)];
    const A = surf(tau, a, sg);
    const [ex, ey] = [A.p[0] - FACE.eye.x, A.p[1] - FACE.eye.y];
    if (Math.hypot(ex, ey) < FACE.eye.r * 1.5) continue; // 目のまわりは避ける
    const h = r * (sex === 'male' ? 0.22 : 0.42);
    const R = (r * r + h * h) / (2 * h);
    solid.dome(add(A.p, A.n, h - R - 0.3), A.n, R, Math.asin(r / R), () => color, { rings: 2, seg: 8 });
  }
}

/** 短い管（先に暗い穴）：鼻孔と、下あごの感覚孔 */
function stub(solid, A, len, r, color, lean, dark) {
  const d = unit(add(A.n, lean));
  const steps = [[-5, 1.3], [len * 0.4, 1.05], [len * 0.85, 0.95], [len, 0.9], [len - 0.8, 0.55], [len - 2.5, 0]];
  solid.tube(steps.map(([s]) => add(A.p, d, s)), steps.map(([, k]) => r * k), (i) => (i >= 4 ? dark : color), { seg: 8 });
}
/** 鼻孔（前は長めの管、後ろは短い管）、下あごの感覚孔の管3対（ひげのように見える）、鰓孔（胸びれの上の短いすき間） */
export function buildTubes(solid, sex) {
  const P = PALETTE[sex];
  const skin = skinOf(sex);
  for (const sg of [1, -1]) {
    for (const [y, z, len] of FACE.nostrils) {
      const A = front(y, sg * z);
      stub(solid, A, len, 6, mix(skin(A.p, 0.4), P.pale, 0.35), [-0.35, -0.3, 0], P.mouth);
    }
    for (const [x, y] of FACE.pores) {
      const A = at(x, y, sg);
      stub(solid, A, 16, 4.4, P.tube, [0, 0.55, 0], P.limbus);
    }
    const arc = spline(FACE.gill);
    const slit = Array.from({ length: GILL }, (_, i) => at(...arc((i / (GILL - 1)) * (FACE.gill.length - 1)), sg));
    solid.tube(slit.map((A) => add(A.p, A.n, 0.6)), slit.map((_, i) => [1.2, 0.3 + 2.6 * Math.sin((Math.PI * i) / (GILL - 1))]), () => P.dark, { seg: 6, side: [1, 0, 0] });
  }
}
