import * as THREE from 'three';
import { at, tube, mix, lump, loft, spine, body, basis, plate } from './creatureKit.js';

/**
 * 殻や突起のある頭足類（c.kind で選ぶ。体形は cuttle）。全長1に正規化。
 *   nautilus   オウムガイ：巻いた殻・ずきん・多数の細い触手。殻（+X）を前にして泳ぐ
 *   flamboyant ハナイカ：太く短い外套、背の突起、幅の広い腕。第4腕と外套の下のひれで、頭（+X）を前に海底を歩く
 */

/**
 * 参考画像の比率：殻の直径に対して幅 0.5。1巻きで約3倍に広がる巻き。殻口のふちは、へそから前下へ斜めに下りる。
 * ずきんは、へその上の殻から触手の先へ向かって斜めに下がる三角の盾で、その下に目と触手がある。
 * 縞は殻の奥（背側）の3分の2にあり、殻口の近くは白い。ずきんの後ろの殻は黒い
 */
function nautilus(c, { grid, solid }) {
  const { body: shell, belly, fin } = c.colors;
  const stripe = c.mark ?? fin;
  const Rm = 0.285;
  const N = 10;
  const DEG = Math.PI / 180;
  const parts = [];
  // 殻：対数らせんに沿って太る管。th = -480°（奥）→ 0°（殻口）。殻口の中心は、へそから見て 231° の向き
  const rings = [];
  for (let th = -480; th <= 0; th += 15) {
    const R = Rm * 3 ** (th / 360);
    const ps = (231 - th) * DEG;
    const e = [Math.cos(ps), Math.sin(ps)];
    rings.push(Array.from({ length: N }, (_, i) => {
      const f = (i / N) * Math.PI * 2;
      // 内側の巻きを深く抱き込み（へそが小さい）、脇は内側まで幅を保つ
      const a = (Math.cos(f) > 0 ? 0.75 : 0.9) * R * Math.cos(f);
      return [e[0] * (R + a), e[1] * (R + a), 0.68 * R * Math.sign(Math.sin(f)) * Math.pow(Math.abs(Math.sin(f)), 0.55)];
    }));
  }
  parts.push(loft(rings, (j, i) => {
    const th = -480 + 15 * j;
    const outer = i <= 2 || i >= 7;
    if (!outer) return mix(shell, 0x8a7a6a, i === 4 || i === 5 ? 0.35 : 0.1); // へそ側
    if (th >= -285 && th < -215) return i === 0 || i === 9 ? 0x2a2422 : mix(0x2a2422, stripe, 0.35); // ずきんの後ろの黒い層
    if (th < -110 && (j + (i === 0 || i === 9 ? 0 : 1)) % 2 === 0) return stripe; // 縞は腹側（外周）で後ろへ折れる
    return shell;
  }));
  // へそをふさぐ滑層
  parts.push(solid(new THREE.SphereGeometry(1, 7, 5).scale(0.16 * Rm, 0.16 * Rm, 0.3 * Rm), mix(shell, 0x8a7a6a, 0.3), at(0, 0, 0)));
  // 殻口をふさぐ白い体と頭
  parts.push(solid(new THREE.SphereGeometry(1, 8, 6).scale(0.6 * Rm, 0.45 * Rm, 0.58 * Rm), belly, at(-0.78 * Rm, -0.62 * Rm, 0, 0, 0, 0.45)));
  // ずきん：殻口の上半分をふさぐ三角の盾。後ろのふちは、へそから前上の殻のふちへ。そこから触手の先へ斜めに下がる。
  // 左右へ屋根のように張り、中の古い巻きと頭を覆う。白い粒が散る
  const A = [-0.1, -0.05]; // へその前（下のふちの後ろの端）
  const B = [-0.66, 0.64]; // 殻のふち（稜の後ろの端）
  const T = [-1.92, -0.5]; // 先
  parts.push(grid(13, 11, (u, v) => {
    const w = Math.abs(u * 2 - 1);
    const k = Math.pow(w, 1.3);
    const ridge = [B[0] + (T[0] - B[0]) * v, B[1] + (T[1] - B[1]) * v];
    const edge = [A[0] + (T[0] - A[0]) * v, A[1] + (T[1] - A[1]) * v];
    const hw = Rm * (0.64 * (1 - v) + 0.07);
    const dot = Math.sin(u * 37 + v * 53) * Math.cos(u * 23 - v * 31) > 0.3;
    return [Rm * (ridge[0] + (edge[0] - ridge[0]) * k), Rm * (ridge[1] + (edge[1] - ridge[1]) * k), Math.sign(u - 0.5) * hw * Math.sin((w * Math.PI) / 2), dot ? 0xf4ece0 : mix(stripe, 0xc86a4a, 0.4)];
  }));
  // 目（ピンホールの瞳）
  for (const s of [-1, 1]) {
    parts.push(solid(new THREE.SphereGeometry(0.15 * Rm, 7, 5), mix(belly, 0xb8a898, 0.3), at(-0.62 * Rm, -0.42 * Rm, s * 0.5 * Rm)));
    parts.push(lump(solid, 0.05 * Rm, 0x0c1014, at(-0.64 * Rm, -0.42 * Rm, s * 0.64 * Rm)));
  }
  // 触手：ずきんの下から前へ束になって伸び、下の列ほど長く垂れる。白地に茶色の節
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2;
    const low = Math.sin(a) < 0;
    const len = Rm * (0.6 + ((k * 0.618) % 1) * (low ? 0.9 : 0.5));
    const y0 = Rm * (-0.72 + Math.sin(a) * 0.2);
    const z0 = Rm * Math.cos(a) * 0.3;
    const droop = 0.3 + (low ? 0.7 : 0.05) + ((k * 0.37) % 1) * 0.3;
    parts.push(tube(grid, (v) => [Rm * -1.05 - len * v, y0 - len * (0.25 * v + droop * v * v), z0 * (1 + v * 0.9)], (v) => Rm * 0.05 * (1 - v * 0.8), (v) => (Math.round(v * 6) % 2 ? mix(stripe, 0xc86a4a, 0.5) : belly), 4, 10));
  }
  parts.forEach((g) => g.translate(0.5 * Rm, 0.35 * Rm, 0));
  return parts;
}

/**
 * 参考画像の比率：外套の長さに対して幅 0.66、高さ 0.36。背に3対の尖った突起、目の上に1対。
 * 腕は幅が広く、先が紅色。外套のふちと模様の境に黄色い線
 */
function flamboyant(c, { fin: sheet, solid }) {
  const { body: dark, belly: white, fin: pink } = c.colors;
  const yellow = c.mark ?? 0xf0c428;
  // 輪の角度（背 0° → 腹 180°）。ひれの付け根の黄色い線を細くするため、脇の面だけ狭くする
  const HALF = [0, 30, 58, 82, 94, 125, 155, 180];
  const ANG = [...HALF, ...HALF.slice(1, -1).reverse().map((d) => 360 - d)].map((d) => (d * Math.PI) / 180);
  const N = ANG.length;
  const CY = 0.115;
  const parts = [];
  const half = (t) => 0.165 * Math.pow(Math.sin(Math.PI * (0.06 + t * 0.86)), 0.55);
  const rings = [];
  const RN = 11;
  for (let k = 0; k <= RN; k++) {
    const t = k / RN; // 0 が外套の後ろの端、1 が頭側のふち
    const w = half(t);
    const x = -0.48 + t * 0.5;
    rings.push(ANG.map((a) => [x, CY + Math.cos(a) * w * (Math.cos(a) > 0 ? 0.82 : 0.52), Math.sin(a) * w]));
  }
  parts.push(loft(rings, (j, i) => {
    const k = Math.min(i, N - 1 - i); // 0 背 / 1 肩 / 2 脇 / 3 ひれの付け根 / 4〜6 腹
    if (k === 3) return yellow; // ひれの付け根に沿う黄色い線
    if (k <= 1) {
      if (j === 4 || (j === 8 && k === 0)) return white; // 背を横切る白い斑
      if (j === 3 || j === 5) return k === 0 ? white : yellow; // 白い斑のふちの黄色
      if (j === 7 || j === 9) return k === 0 ? yellow : dark;
      return (j + i) % 3 === 0 ? mix(dark, 0x1a0c10, 0.4) : dark;
    }
    if (k === 2) return j % 4 === 1 ? mix(dark, pink, 0.3) : dark;
    return k === 6 ? mix(dark, pink, 0.35) : mix(dark, yellow, j % 3 === 0 ? 0.45 : 0.08);
  }));
  // ひれ：外套のふちを囲む細い膜
  for (const s of [-1, 1]) {
    const f = sheet((u) => [-0.46 + u * 0.46, CY, s * half(0.04 + u * 0.92)], (u) => [-0.46 + u * 0.46, CY - 0.01, s * (half(0.04 + u * 0.92) + 0.03 * Math.sin(Math.PI * u))], mix(yellow, white, 0.4), 12);
    f.userData.clear = true;
    f.userData.opacity = 0.7;
    parts.push(f);
  }
  // 背の突起（3対）と、目の上の突起
  const horn = (x, y, z, h, lean) => solid(new THREE.ConeGeometry(h * 0.3, h, 4), mix(dark, 0x1a0c10, 0.2), basis([x, y + h * 0.4, z], [-lean, 1, z > 0 ? 0.25 : -0.25]));
  for (const s of [-1, 1]) {
    parts.push(horn(-0.36, CY + 0.085, s * 0.06, 0.07, 0.5), horn(-0.22, CY + 0.12, s * 0.085, 0.085, 0.3), horn(-0.07, CY + 0.115, s * 0.08, 0.075, 0.1));
    parts.push(horn(0.07, CY + 0.07, s * 0.05, 0.045, -0.2));
  }
  // 頭と目（黄色いまぶた）
  parts.push(solid(new THREE.SphereGeometry(1, 8, 6).scale(0.1, 0.09, 0.105), dark, at(0.07, CY, 0)));
  for (const s of [-1, 1]) {
    parts.push(lump(solid, 0.034, yellow, at(0.1, CY + 0.03, s * 0.08)));
    parts.push(lump(solid, 0.022, 0x0c1014, at(0.105, CY + 0.03, s * 0.098)));
  }
  // 腕（4対）：幅の広い平たい刃で、ふちに保護膜（ひらひらした膜）がある。
  //   第1腕（背側）は短く、上へ立てて振る。第2・第3腕は前へ。第4腕（腹側）は幅広く平たく、海底について前足になる。
  //   [付け根の高さ, 先の位置, 刃の幅, 刃の向き（0 = 縦の刃、1 = 横に寝た刃）, 曲がり]
  const ARMS = [
    [0.055, [0.3, 0.33, 0.045], 0.03, 0, 0.05],
    [0.03, [0.42, 0.21, 0.09], 0.034, 0.3, 0.02],
    [0.0, [0.45, 0.11, 0.13], 0.036, 0.6, -0.01],
    [-0.035, [0.4, 0.006, 0.1], 0.042, 1, -0.03],
  ];
  for (const s of [-1, 1]) {
    ARMS.forEach(([dy, [tx, ty, tz], wide, flat, bend], k) => {
      const y0 = CY + dy;
      const P = (f, b) => [0.12 + (tx - 0.12) * f, y0 + (ty - y0) * f + bend * b, s * (0.025 + k * 0.01 + (tz - 0.025 - k * 0.01) * f)];
      const r = (w) => [w * (1 - flat) + w * 0.32 * flat, w * 0.32 * (1 - flat) + w * flat]; // 刃の幅と厚み
      const W = wide * 1.45;
      const sp = spine([P(0, 0), P(0.35, 0.8), P(0.7, 1), [tx, ty, s * tz]], [r(W), r(W * 0.95), r(W * 0.72), r(W * 0.25)], 9);
      // 腕の色：根元は暗い地に黄の斑、中ほどに白、先は紅色。刃のふち（保護膜）は黄白色
      parts.push(body(sp, (j, i) => {
        const rim = flat < 0.5 ? i === 0 || i === 3 : i === 1 || i === 4;
        if (j >= 6) return rim ? mix(pink, white, 0.3) : pink;
        if (j === 5) return white;
        if (rim) return mix(yellow, white, 0.4);
        return j === 3 ? yellow : (j + i) % 3 === 0 ? mix(dark, yellow, 0.4) : dark;
      }, 6));
    });
    // 歩行用のひれ：外套の腹側の後ろ寄りの左右のふち。第4腕と一緒に海底につく後ろ足
    parts.push(plate(solid, 0.06, 0.03, 0.01, mix(dark, pink, 0.25), basis([-0.27, 0.025, s * 0.075], [0, 0.35, s * 1], [1, 0, 0]), 7));
    parts.push(plate(solid, 0.05, 0.022, 0.012, mix(dark, 0x1a0c10, 0.3), basis([-0.27, 0.03, s * 0.072], [0, 0.35, s * 1], [1, 0, 0]), 7));
  }
  // 触腕（2本）は、ふだんは腕の付け根の袋にしまってあり見えない（獲物を捕るときだけ体長の2〜3倍に伸ばす）
  return parts;
}

const KINDS = { nautilus, flamboyant };

/** c.kind がここの体形なら部品の配列を返す（creatureSoft の cuttle から呼ぶ） */
export const cephalopodKind = (c, helpers) => KINDS[c.kind]?.(c, helpers) ?? null;
