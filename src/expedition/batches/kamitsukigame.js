import { mix, smooth } from '../creatureKit.js';
import { spikes } from '../creatureHerpKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { backbone, curve, skull, spineBody, thorns, trunk } from '../creatureSpineKit.js';
import { Faces, V, done, hash3, limb } from './herp73.js';
import { EDGE, bigScutes, carapace, ring } from './shell73.js';

/**
 * カミツキガメ Chelydra serpentina（参照なし型）。数値と出典は docs/model/batches/73.md。
 * 口先から尾の先までを1、+X が頭、y = 0 が地面。甲羅は全長の約 0.46 で、頭・首・尾・あしが甲羅からはみ出す。
 * 皮は尾の先から口先まで、背骨に沿う一枚（creatureSpineKit。s は前後の位置そのもの）。甲羅の下では皮がそのまま見え、腹甲は小さい十字形の板。
 * ニホンイシガメとの違い：甲羅が小さく低い3本の隆起、後ろの縁の大きなぎざぎざ、大きな頭とかぎ形のくちばし、のこぎり状の隆起がある長い尾。
 */
const SCL = 0.46; // 甲長
const [CX, A, B] = [0.062, SCL / 2, (SCL * 0.82) / 2];
const TOP = 0.226; // 背甲の頂（腹甲の下面 0.046 から甲長の 0.39）
const PN = 2.15;
const rimY = (X) => 0.108 + 0.03 * smooth(0.5, 1, X) + 0.008 * smooth(0.4, 1, -X);

function dome(X, Z) {
  const th = Math.atan2(Z, X);
  const rho = Math.pow(Math.abs(Math.cos(th)) ** PN + Math.abs(Math.sin(th)) ** PN, -1 / PN);
  const r = Math.hypot(X, Z);
  const h = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, r), 2.3)), 0.72);
  const out = smooth(0.86, 1.06, r);
  const k = rho * (1 + 0.03 * out);
  const wide = 1 - 0.07 * smooth(-0.3, 1, X); // 前がややすぼまる
  const notch = out * (1 - smooth(0.1, 0.32, Math.abs(Z))) * smooth(0.6, 0.9, X) * 0.035; // 首の上の浅いくぼみ
  return V(CX + X * A * k - notch, rimY(X) + (TOP - rimY(X)) * h - 0.004 * out, Z * B * k * wide);
}

/** 縁甲板 左右12（臀甲板をふくむ）と項甲板。後ろの4対は、後ろの角が大きく突き出る */
function plates() {
  const out = bigScutes();
  const saw = [0, 0, 0, 0, 0, 0, 0, 0.05, 0.12, 0.17, 0.2];
  for (let k = 0; k < 11; k++) {
    const [a0, a1] = [EDGE[k], EDGE[k + 1]];
    const w = saw[k];
    out.push({ kind: 'm', k, pts: [ring(a0), ring(a0, 1), ...(w ? [ring(a0 + (a1 - a0) * 0.35, 1 + w * 0.55), ring(a0 + (a1 - a0) * 0.72, 1.02 + w)] : []), ring(a1, 1), ring(a1)] });
  }
  out.push({ kind: 'm', k: 11, pts: [ring(169), ring(169, 1), ring(172, 1.12), ring(175.5, 1.19), ring(180, 1.01), ring(180)] });
  out.push({ kind: 'n', mid: true, pts: [ring(-9, 0.9), ring(-8, 1.012), ring(8, 1.012), ring(9, 0.9)] });
  return out;
}

const HEIGHT = curve([[-0.5, 0.0065], [-0.42, 0.015], [-0.32, 0.03], [-0.22, 0.062], [-0.14, 0.09], [0, 0.1], [0.2, 0.106], [0.3, 0.12], [0.37, 0.134], [0.43, 0.137], [0.5, 0.128]]);
// 単位は全長の 1/1000
const BODY = [
  [-0.5, trunk(2.5, 2.5, 2.2)], [-0.46, trunk(8.5, 7, 7.5)], [-0.4, trunk(14, 12, 13.5)], [-0.32, trunk(22, 19, 23)], [-0.24, trunk(31, 28, 33)], [-0.18, trunk(35, 34, 46, 0.9)], [-0.12, trunk(40, 42, 86, 0.8)],
  [-0.02, trunk(46, 45, 124, 0.7)], [0.12, trunk(48, 47, 126, 0.7)], [0.21, trunk(46, 47, 100, 0.75)], [0.265, trunk(41, 46, 66, 0.85)], [0.3, trunk(35, 41, 48, 0.95)], [0.335, trunk(32, 37, 39)], [0.358, trunk(35, 37, 41)],
  [0.38, skull(42, [28, 38], [50, 10], [51, -8], [43, -27], -40)], [0.4, skull(45, [31, 41], [57, 10], [57.5, -10], [46, -30], -41)], [0.424, skull(43.5, [31.5, 40], [53, 10], [54.5, -11], [43, -30], -38.5)],
  [0.448, skull(39.5, [29, 37], [42, 9], [44.5, -12], [35, -28], -34.5)], [0.468, skull(33, [22.5, 30], [30.5, 6], [33.5, -14], [27, -27], -31.5)], [0.484, skull(27.5, [15, 24.5], [21, 2], [23.5, -17], [18, -26.5], -29)], [0.495, skull(21, [9.5, 18.5], [12.5, -2], [14.5, -21], [10, -27], -28)], [0.5, skull(11, [5, 8], [7, -8], [7.5, -23], [5, -26], -26.6)],
];
const RINGS = [-0.5, -0.478, -0.45, -0.42, -0.385, -0.35, -0.315, -0.28, -0.245, -0.21, -0.18, -0.14, -0.08, 0, 0.1, 0.18, 0.235, 0.268, 0.296, 0.318, 0.34, 0.36, 0.376, 0.39, 0.403, 0.418, 0.434, 0.449, 0.463, 0.475, 0.485, 0.493, 0.498, 0.5];

export function kamitsukigame(c) {
  const shell = mix(c.colors.body, 0x3a3222, 0.25);
  const hide = mix(c.colors.fin, 0x4c4a3e, 0.45);
  const dark = mix(hide, 0x1e1c16, 0.6);
  const pale = mix(c.colors.belly, 0xa09c8c, 0.7);
  const seam = mix(shell, 0x14100a, 0.6);
  const steps = (sc) => (sc.kind === 'm' || sc.kind === 'n'
    ? [[1, 0, seam], [0.8, 0.0028, mix(shell, 0x2a2216, 0.3)]]
    : [[1, 0, seam], [0.9, 0.0035, mix(shell, 0x2a2216, 0.4)], [0.6, 0.006, shell]]);
  const parts = [carapace(plates(), dome, steps, {
    // 3本の弱い隆起：椎甲板と肋甲板の、後ろ寄りのこぶが前後に並ぶ
    peak: (sc) => (sc.kind === 'v' ? [-0.075, 0.0095] : sc.kind === 'c' ? [-0.07, 0.0135] : [0, 0.0006]),
    paint: (hex, sc, h) => mix(hex, h < 0.5 ? 0x1c1810 : 0x7a6c4a, 0.16 * Math.abs(h - 0.5) * 2),
    under: V(CX, 0.14, 0), underHex: dark,
  })];
  const sk = spineBody(backbone({ from: -0.5, to: 0.5, height: HEIGHT }), BODY);
  parts.push(sk.skin(RINGS, (s, t, h) => {
    if (s > 0.37) { // 頭：上は暗く、あごは淡い地に暗い筋
      if (s > 0.4955 && t < 10) return mix(hide, 0x8a7c54, 0.38);
      if (t > 6 && t < 7) return 0x1c1812;
      if (t > 7) return h < 0.35 ? mix(pale, dark, 0.55) : mix(pale, hide, 0.35);
      if (s > 0.474 && t > 4) return mix(hide, 0x8a7c54, 0.18 + 0.2 * smooth(0.474, 0.495, s)); // くちばし
      return mix(dark, hide, (t > 4 ? 0.55 : 0.25) + 0.45 * h);
    }
    if (t > 8.2) return s < -0.2 ? mix(pale, hide, 0.55) : mix(pale, hide, 0.2 + 0.3 * h);
    if (t > 6) return mix(hide, pale, 0.15 + 0.3 * h);
    return mix(dark, hide, 0.25 + 0.6 * h);
  }));
  // 腹甲：十字形の小さい板。左右の橋は細い
  const half = [[0.243, 0], [0.236, 0.03], [0.185, 0.052], [0.125, 0.064], [0.108, 0.105], [0.098, 0.142], [0.056, 0.142], [0.046, 0.1], [0.028, 0.062], [-0.04, 0.036], [-0.098, 0.014], [-0.104, 0]];
  const loop = [...half, ...half.slice(1, -1).reverse().map(([x, z]) => [x, -z])];
  const f = new Faces();
  const low = ([x, z], y) => V(x, y + 0.028 * smooth(0.07, 0.15, Math.abs(z)), z);
  const mid = [0.076, 0];
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    const [p1, q1] = [p, q].map(([x, z]) => [mid[0] + (x - mid[0]) * 0.86, z * 0.86]);
    f.tri(low(p, 0.05), low(q, 0.05), low(p1, 0.0455), mix(pale, shell, 0.35), V(0, -1, 0));
    f.tri(low(q, 0.05), low(q1, 0.0455), low(p1, 0.0455), mix(pale, shell, 0.35), V(0, -1, 0));
    f.tri(low(p1, 0.0455), low(q1, 0.0455), low(mid, 0.0455), mix(pale, 0xc8c2b0, 0.6), V(0, -1, 0));
    f.tri(low(p, 0.05), low(q, 0.05), low(mid, 0.06), shell, V(0, 1, 0));
  });
  parts.push(f.build(true));
  // 尾の隆起：正中の1列が大きく、その脇に小さい2列
  const saw = [];
  const crest = (s, t, side, len, w, h) => {
    const q = sk.on(s, t, side, -0.0018);
    saw.push({ p: q.p, n: q.n, long: q.f, len, w, h, lean: -0.55, hex: mix(dark, shell, 0.35 + 0.5 * hash3(s * 7, t, 1)) });
  };
  for (let k = 0; k < 13; k++) { const u = k / 12; crest(-0.196 - 0.282 * u ** 0.94, 0, 1, 0.0155 - 0.0085 * u, 0.0085 - 0.0052 * u, 0.0315 - 0.0225 * u); }
  const warts = [];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 11; k++) { const u = k / 10; crest(-0.2 - 0.26 * u, 3.3, side, 0.01 - 0.005 * u, 0.0065 - 0.003 * u, 0.0135 - 0.008 * u); }
    // 首のいぼ：後ろへ寝た短いとげ
    for (let k = 0; k < 12; k++) {
      const q = sk.on(0.292 + (k % 4) * 0.021 + (k % 3) * 0.004, 1.4 + Math.floor(k / 4) * 2 + (k % 2) * 0.7, side, -0.001);
      warts.push({ p: q.p, n: q.n, dir: q.f.clone().negate().addScaledVector(q.n, 0.9), len: 0.0085, w: 0.0036, hex: k % 2 ? hide : dark });
    }
    const chin = sk.on(0.462, 9.2, side, -0.001); // あごのひげ（1対）
    warts.push({ p: chin.p, n: chin.n, dir: V(0.2, -1, side * 0.2), len: 0.011, w: 0.0024, hex: mix(pale, hide, 0.5) });
    // 目：口先の近くで、斜め上を向く
    const e = sk.on(0.457, 3.35, side, -0.0022);
    parts.push(eyeRings(e.p, e.n, [[0.0115, -0.001, dark], [0.0084, 0.004, mix(hide, dark, 0.35)], [0.0061, 0.0048, 0x94824a]], { k: 10, stretch: 1.12 }));
    parts.push(eyeRings(e.p.clone().addScaledVector(e.n, 0.0051), e.n, [[0.0038, 0, 0x0e0c08], [0.003, 0.0012, 0x0e0c08]], { k: 8, glint: 0.0011 }));
    const n = sk.on(0.4935, 2.6, side, 0);
    parts.push(eyeRings(n.p, n.n, [[0.0026, 0, dark], [0.0016, 0.0005, 0x100e0a]], { k: 6 }));
    // あし：太く、爪が長い。前は5本とも、後ろは4本に爪
    const tone = (j, i) => mix(dark, hide, 0.25 + 0.7 * hash3(j, i, 2));
    const scale = (list) => spikes(list.map(([x, y, z, nx], k) => ({ p: V(x, y, side * z), n: V(nx, 0.5, side * 0.75), long: V(0, 1, 0), len: 0.0105, w: 0.0105, h: 0.0055, lean: -0.4, hex: k % 2 ? hide : dark })));
    parts.push(...limb([[0.205, 0.102, side * 0.085], [0.262, 0.094, side * 0.182], [0.276, 0.034, side * 0.214], [0.3, 0.0125, side * 0.224]], [0.05, 0.04, 0.0285, [0.0125, 0.0255]], tone,
      { n: 5, len: 0.05, spread: 112, dir: [1, side * 0.45], r: 0.0082, hex: (i, j) => (j ? hide : dark), claw: 0.027, clawHex: 0x2a241a, web: mix(dark, hide, 0.4), short: 0.24 },
      { steps: 9, seg: 9, extra: [scale([[0.29, 0.08, 0.206, 0.8], [0.295, 0.06, 0.216, 0.8], [0.278, 0.066, 0.236, 0.2], [0.298, 0.042, 0.222, 0.9]])] }));
    parts.push(...limb([[-0.055, 0.1, side * 0.09], [-0.05, 0.096, side * 0.19], [-0.108, 0.036, side * 0.214], [-0.092, 0.0125, side * 0.232]], [0.056, 0.047, 0.031, [0.0125, 0.027]], tone,
      { n: 5, len: 0.055, spread: 106, dir: [0.75, side * 0.7], r: 0.0082, hex: (i, j) => (j ? hide : dark), claw: 0.025, clawHex: 0x2a241a, clawed: (i) => (side > 0 ? i !== 0 : i !== 4), web: mix(dark, hide, 0.4), short: 0.24 }, { steps: 9, seg: 9 }));
  }
  // かぎ形のくちばし：上あごの先が下へ曲がる
  warts.push({ p: V(0.4935, 0.1115, 0), n: V(1, 0.2, 0), dir: V(0.12, -1, 0), len: 0.0165, w: 0.0088, hex: mix(hide, 0x8a7c54, 0.38), flat: 1 });
  parts.push(spikes(saw), thorns(warts));
  return done(parts);
}
