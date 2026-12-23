import { body, mix, smooth, spine } from './creatureKit.js';
import { hash3 } from './creatureHerpKit.js';
import { Faces, V } from './creatureZone.js';
import { FIN } from './finTag.js';
import { assemble, eyeball, spike } from './creatureReliefKit.js';
import { flesh, skinLine } from './creatureFlesh.js';
import { MASSES } from './creatureFrogfishBody.js';

/**
 * カエルアンコウ（Antennarius striatus）。参照なし型（2026-12-23 作り直し）。
 * 体はかたまりの肉付け（creatureFrogfishBody.js）で、横・正面・上の3つの輪郭に合わせた。口は輪の流れで作る。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 体 | 短く丸い、左右に平たい | 体高は標準体長の 0.63 倍 | FishBase。体長/体高 1.3〜2.2 の範囲（Gemini の要約） |
 * | 口 | 大きく、強い斜め〜ほぼ垂直で前上を向く。下あごが張り出す | 顔の正面の中ほどに「∩」形、下にあご袋 | Tree of Life・FAO（Gemini の要約）。線の形と位置は、写真を見て理解した形からの推定 |
 * | 目 | 径は標準体長の 3.5〜7.4% | 5.3% | FishBase（Gemini の要約） |
 * | 背びれの棘 | 3本。竿は標準体長の 13.6〜22.7%、第2棘 11.4〜19.0%（ほぼ垂直）、第3棘 16.7〜29.3%（後ろへ曲がり、膜で頭につながる） | 17%・15%・20% | FishBase（Gemini の要約） |
 * | 擬餌 | ミミズに似た 2〜7本の付属物 | 3本 | FishBase（Gemini の要約） |
 * | 軟条 | 背 11〜12・尻 7・胸 9〜12・腹 1棘5軟条 | 12・7・10・5 | FishBase（背・尻は自分で確認）、Fishes of Australia |
 * | 胸びれ | 体の横に付く腕の形。手首で条が下へ曲がって外・前へ接地する | ARM の表 | FishBase（自分で確認：体の横に付く）、Dickson & Pierce 2019・Edwards 1989（Gemini の要約） |
 * | えら穴 | 胸びれの付け根の後ろ下の小さな孔 | 同じ | FAO |
 * | 模様 | 頭・体・ひれの全体に、平行な暗い筋 | 同じ | FishBase（自分で確認） |
 * 推定：正面と上の輪郭（体幅）、ひれの付け根の範囲、尾びれの長さ、腕の長さと曲がる角度、筋の並び。
 */
const SL = 0.76;
const X = (s) => 0.5 - s;
const F = flesh(MASSES);
const [UP, DOWN] = [V(0, 1, 0), V(0, -1, 0)];
const topY = (s) => F.hit(V(X(Math.min(s, 0.75)), 0.02, 0), UP, 0.4).y;
const botY = (s) => F.hit(V(X(Math.min(s, 0.75)), 0.01, 0), DOWN, 0.4).y;
const flank = (side) => (s, y, lift = 0) => F.side(X(s), y, side, lift);
const face = (y, z, lift = 0) => F.front(y, z, 0.3, lift);

const [TAN, PALE, DARK, STREAK] = [0xc58f45, 0xdfbd80, 0x93602c, 0x43291a];
/** 地の色：背は濃い黄土色、腹は淡い。皮膚のざらつきは面ごとの濃淡で見せる */
const skinHex = (p) => mix(mix(mix(TAN, DARK, 0.36 * smooth(0.08, 0.24, p.y)), PALE, 0.55 * smooth(-0.04, -0.2, p.y)), hash3(p.x, p.y, p.z) > 0.5 ? 0xe2b768 : 0x7a4c22, 0.15 * hash3(p.y, p.z, p.x));

/** ひれの色：条をまたいで斜めに流れる暗い帯。i は半条ごと、k は付け根からの段 */
const finHex = (a, b, c) => (i, k) => (Math.sin(i * a + k * b + c) > 0.42 ? mix(STREAK, 0x5a3c20, 0.6 * hash3(i, k, c)) : mix(TAN, i % 2 ? DARK : PALE, 0.32));
/** 条のあるひれ：付け根から先まで3段。段は頂点を分け合うので、揺れても離れない。arch は途中のふくらみ */
function rayFin(base, tips, n, hex, { notch = 0.9, fold = 0.004, arch = 0 } = {}) {
  const g = new Faces();
  const at = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
  const M = n * 2 - 1;
  const A = Array.from({ length: M }, (_, i) => { const [a, b] = [at(base, i / (M - 1)), at(tips, i / (M - 1))]; return [0, 0.36, 0.7, i % 2 ? notch : 1].map((k) => a.clone().lerp(b, k).add(V(0, arch * Math.sin(Math.min(1, k) * Math.PI), 0))); });
  const nrm = A[M - 1][0].clone().sub(A[0][0]).cross(A[n - 1][3].clone().sub(A[n - 1][0])).normalize();
  A.forEach((q, i) => q.forEach((p, k) => k && p.addScaledVector(nrm, i % 2 ? -fold : fold)));
  for (let i = 0; i < M - 1; i++) for (let k = 0; k < 3; k++) {
    g.tri(A[i][k], A[i + 1][k], A[i][k + 1], hex(i, k), nrm);
    g.tri(A[i + 1][k], A[i + 1][k + 1], A[i][k + 1], hex(i, k), nrm);
  }
  return g.build(true);
}

/** 皮膚をかぶった太い棘・腕：path の点ごとに [体に沿う半径, 横の半径] */
const limb = (path, radii, steps, hex, n = 7) => body(spine(path, radii, steps), hex, n);
const blotch = (seed, q = 0.7) => (j, i) => (j > 0 && hash3(j, i, seed) > q ? mix(STREAK, DARK, 0.2 * hash3(i, j, seed)) : mix(TAN, DARK, 0.4 * hash3(j, i, seed + 1)));

/** 口：正面から見た「∩」形の線（y 中央の高さ、drop 両端の下がり、w 半幅）と、線から外へ広がる輪 [離れ, 上くちびるの高さ, 下くちびるの高さ] */
const MOUTH = { y: 0.056, drop: 0.07, w: 0.106 };
const LIPS = [[0, -0.022, -0.02], [0.005, -0.002, 0.004], [0.013, 0.008, 0.013], [0.024, 0.0015, 0.006], [0.04, 0, 0]];
const HALF = 10; // 半周の分割。HALF / 2 が口の角

/** 皮：口の輪 → 顔を包む輪（頭の中の点から扇に広げる）→ 胴の輪切り、の順につなぐ。どの輪も点の数は同じ */
function hide(f) {
  const rows = LIPS.map(([t, up, lo]) => Array.from({ length: HALF + 1 }, (_, i) => {
    const a = (i / HALF) * Math.PI;
    const [k, c] = [Math.sin(a), Math.cos(a)];
    const y = MOUTH.y - MOUTH.drop * k ** 2.2 + t * c;
    const edge = 1 - 0.6 * k ** 6; // 角へ向かってくちびるが薄くなる
    return face(y, (MOUTH.w + t * 0.8) * k, (c >= 0 ? up : lo) * edge).p;
  }));
  const C = V(X(0.22), 0.05, 0); // 口の輪の内側に見える高さ（外れると、あごの下で輪が裏返る）
  // 輪ごとの開きの角度は、くちびるの外の輪が見える角度から 82° まで等分（あご袋の側は口に近い所から細かく刻む）
  const rim = rows[rows.length - 1].map((p) => Math.acos(p.clone().sub(C).normalize().x));
  for (const u of [0.16, 0.32, 0.49, 0.66, 0.83, 1]) rows.push(rim.map((q0, i) => {
    const p = rows[LIPS.length - 1][i].clone().sub(C);
    const a = (i / HALF) * Math.PI;
    const a0 = Math.atan2(p.z, p.y);
    const [q, b] = [q0 + (1.43 - q0) * u, a0 + (a - a0) * smooth(0, 1, u)];
    return F.hit(C, V(Math.cos(q), Math.sin(q) * Math.cos(b), Math.sin(q) * Math.sin(b)));
  }));
  for (const s of [0.23, 0.285, 0.34, 0.395, 0.45, 0.505, 0.56, 0.615, 0.67, 0.72, SL]) {
    rows.push(Array.from({ length: HALF + 1 }, (_, i) => { const a = (i / HALF) * Math.PI; return F.hit(V(X(s), 0.004, 0), V(0, Math.cos(a), Math.sin(a)), 0.4); }));
  }
  const mir = (p, side) => V(p.x, p.y, p.z * side);
  for (const side of [1, -1]) for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < HALF; i++) {
    const [a, b, c, d] = [rows[j][i], rows[j + 1][i], rows[j][i + 1], rows[j + 1][i + 1]];
    for (const q of (i + j) % 2 ? [[a, b, c], [c, b, d]] : [[a, b, d], [a, d, c]]) {
      const m = q[0].clone().add(q[1]).add(q[2]).divideScalar(3);
      const lip = j === 1 ? mix(PALE, 0xc98a62, 0.55) : j === 2 ? mix(PALE, TAN, 0.35 + 0.3 * hash3(i, j, side)) : null;
      f.tri(...q.map((p) => mir(p, side)), j === 0 ? (Math.abs(i + 0.5 - HALF / 2) < 1 ? 0x6b4226 : 0x2c1712) : lip ?? skinHex(m), mir(j < 3 ? V(1, i < HALF / 2 === (j === 1) ? -0.4 : 0.4, 0) : F.normal(m), side));
    }
  }
}

/**
 * 胸びれ（右。左は z を反転）。肩は体の横の後ろ下。上腕は短く後ろ下・外へ出て、ひじは体のすぐ後ろ。
 * ひじから先は前下へ向きを変えて幅を増し、手首から先の条が前と外へ開いて海底を踏む。
 * 腹とあご袋が海底すれすれになる高さ（指先 y = -0.238、腹の底 -0.235）まで体を沈め、腕は下でなく横へ張り出す
 */
const ARM = [[X(0.375), -0.06, 0.1], [X(0.45), -0.092, 0.158], [X(0.482), -0.13, 0.198], [X(0.46), -0.172, 0.224], [X(0.422), -0.214, 0.24]];
const ARM_R = [[0.082, 0.045], [0.06, 0.044], [0.052, 0.038], [0.049, 0.034], [0.04, 0.022]];
const PALM = [[X(0.386), -0.2, 0.216], [X(0.392), -0.21, 0.246], [X(0.424), -0.214, 0.26], [X(0.456), -0.206, 0.248]];
const TOES = [[X(0.28), -0.234, 0.208], [X(0.288), -0.238, 0.286], [X(0.356), -0.239, 0.346], [X(0.444), -0.238, 0.354], [X(0.512), -0.232, 0.31]];
/** 腹びれ：のどの下の小さな手。前と外へ開く */
const LEG = [[X(0.215), -0.15, 0.07], [X(0.2), -0.192, 0.116], [X(0.18), -0.218, 0.138]];
const SOLE = [[X(0.158), -0.219, 0.124], [X(0.164), -0.223, 0.148], [X(0.198), -0.219, 0.154]];
const LEG_TIP = [[X(0.1), -0.235, 0.112], [X(0.108), -0.238, 0.176], [X(0.17), -0.238, 0.206], [X(0.222), -0.234, 0.184]];

/** 体の筋：[s, y] の折れ線。目のまわりは放射、後ろは背びれへ流れる。先は細くとがる */
const STREAKS = [
  [[0.128, 0.118], [0.15, 0.14], [0.168, 0.166]], [[0.134, 0.1], [0.17, 0.112], [0.208, 0.134]], [[0.132, 0.082], [0.168, 0.076], [0.206, 0.084]], [[0.12, 0.066], [0.142, 0.042], [0.172, 0.026]], [[0.1, 0.06], [0.106, 0.03], [0.12, 0.004]],
  [[0.25, 0.17], [0.29, 0.178], [0.335, 0.198]], [[0.245, 0.128], [0.295, 0.134], [0.35, 0.156]], [[0.24, 0.088], [0.3, 0.09], [0.36, 0.11], [0.41, 0.142]], [[0.215, 0.046], [0.27, 0.042], [0.33, 0.056]],
  [[0.375, 0.062], [0.43, 0.084], [0.48, 0.118], [0.52, 0.15]], [[0.2, 0.004], [0.255, -0.008], [0.315, -0.002]], [[0.35, 0.012], [0.415, 0.026], [0.48, 0.058], [0.53, 0.092]], [[0.545, 0.05], [0.585, 0.07], [0.625, 0.09]],
  [[0.46, -0.006], [0.52, 0.012], [0.585, 0.034]], [[0.615, 0.022], [0.66, 0.036], [0.7, 0.048]], [[0.53, -0.044], [0.6, -0.022], [0.66, -0.006]], [[0.69, 0.002], [0.72, 0.004], [0.748, 0.004]],
  [[0.52, -0.1], [0.57, -0.08], [0.625, -0.062]], [[0.65, -0.044], [0.69, -0.038], [0.73, -0.036]], [[0.15, -0.032], [0.2, -0.052], [0.26, -0.058]], [[0.13, -0.076], [0.18, -0.104], [0.24, -0.114]], [[0.17, -0.148], [0.22, -0.164], [0.28, -0.17]],
];
/** 顔とあご袋の筋：正面から見た [y, z]。口から下へ流れる短い筋 */
const CHIN = [[[-0.05, 0.03], [-0.085, 0.034]], [[-0.045, 0.078], [-0.09, 0.09]], [[-0.03, 0.122], [-0.07, 0.136]], [[0.125, 0.03], [0.15, 0.022]], [[0.1, 0.055], [0.112, 0.036]]];

export function frogfish() {
  const f = new Faces();
  hide(f);
  const parts = [];
  const fins = [];
  const dark = (i) => mix(STREAK, 0x5b3a1e, 0.35 * hash3(i, 2.2, 1));
  const taper = (q, w) => q.map((_, i) => (i === 0 ? w * 0.45 : i === q.length - 1 ? w * 0.2 : w));

  for (const side of [1, -1]) {
    const m = (pts) => pts.map(([x, y, z]) => [x, y, z * side]);
    STREAKS.forEach((q, k) => skinLine(f, flank(side), q.map(([s, y]) => [s, y + (hash3(k, s, side) - 0.5) * 0.005]), taper(q, 0.0085 + 0.0035 * hash3(k, 1.3, side)), dark));
    CHIN.forEach((q, k) => skinLine(f, (y, z) => face(y, z, 0.0015), q.map(([y, z]) => [y, z * side]), taper(q, 0.0085 + 0.002 * hash3(k, 3.3, side)).map((w) => Math.max(w, 0.003)), dark));
    parts.push(...eyeball({ p: flank(side)(0.105, 0.09, 0.0015).p, n: V(0.38, 0.24, side).normalize() }, 0.0145, { rim: 0x8a5a28, iris: [0xd2a552, 0x7c4e22], open: 0.5, bulge: 1.1, m: 9 }));
    skinLine(f, flank(side), [[0.488, -0.13], [0.494, -0.14], [0.5, -0.15]], [0.004, 0.011, 0.004], () => 0x24150c); // えら穴

    parts.push(limb(m(ARM), ARM_R, 8, blotch(side + 5, 0.76), 8));
    fins.push([rayFin(m(PALM), m(TOES), 10, finHex(0.5, 1.5, side), { notch: 0.8, fold: 0.004, arch: 0.012 }), FIN.PAIRED, m(PALM)]);
    parts.push(limb(m(LEG), [[0.036, 0.026], [0.024, 0.019], [0.023, 0.012]], 4, blotch(side + 9), 6));
    fins.push([rayFin(m(SOLE), m(LEG_TIP), 5, finHex(0.7, 1.4, side), { notch: 0.8, fold: 0.002, arch: 0.006 }), FIN.PELVIC, m(SOLE)]);

    // 皮膚の小さな皮弁：あご袋と腹にまばらに
    for (let i = 0; i < 7; i++) {
      const { p, n } = flank(side)(0.09 + 0.4 * hash3(i, 5.1, side), -0.05 - 0.12 * hash3(i, 2.7, side), -0.002);
      spike(f, p, p.clone().addScaledVector(n, 0.012 + 0.008 * hash3(i, 1, side)).add(V(0, -0.004, 0)), 0.0035, (k) => mix(PALE, DARK, k / 3), 3);
    }
  }

  // 第1棘（竿）と、ミミズに似た擬餌
  const root = [X(0.048), topY(0.048) - 0.008, 0];
  const tip = V(root[0] + 0.062, root[1] + 0.112, 0);
  parts.push(limb([root, [root[0] + 0.014, root[1] + 0.046, 0], [root[0] + 0.036, root[1] + 0.086, 0], tip.toArray()], [0.0062, 0.0042, 0.0034, 0.003], 7, (j) => (j % 2 ? STREAK : TAN), 5));
  for (const [x, y, z, r] of [[0.05, -0.014, 0.012, 0.0062], [0.026, -0.05, -0.014, 0.0056], [-0.012, 0.034, 0.006, 0.005]]) {
    const q = (k, w) => [tip.x + x * k + w * y * 0.25, tip.y + y * k + w * x * 0.25, z * k];
    parts.push(limb([q(0, 0), q(0.35, 1), q(0.7, -1), q(1, 0)], [r * 0.6, r, r * 0.85, r * 0.25], 5, (j, i) => mix(0xf0d9bd, 0xd9a988, 0.7 * hash3(j, i, r * 100)), 4));
  }
  // 第2棘：口のすぐ上に立つ、皮膚をかぶった太い指。先は丸い
  const y2 = topY(0.09);
  parts.push(limb([[X(0.094), y2 - 0.03, 0], [X(0.09), y2 + 0.02, 0], [X(0.088), y2 + 0.058, 0], [X(0.092), y2 + 0.088, 0], [X(0.096), y2 + 0.102, 0]], [[0.05, 0.034], [0.034, 0.026], [0.028, 0.022], [0.022, 0.018], [0.009, 0.008]], 8, blotch(2, 0.84), 8));
  // 第3棘：背の上の、先の丸い大きなこぶ。後ろへ傾き、後ろの膜が背へなだらかにつながる
  const y3 = topY(0.235);
  const hump = [[0.225, -0.045, 0.082, 0.05], [0.236, 0.012, 0.062, 0.041], [0.252, 0.056, 0.049, 0.032], [0.272, 0.092, 0.036, 0.024], [0.286, 0.11, 0.015, 0.011]];
  parts.push(limb(hump.map(([s, h]) => [X(s), y3 + h, 0]), hump.map(([, , a, b]) => [a, b]), 9, blotch(4, 0.82), 10));
  const ridge = [[0.25, 0.05, 0.042, 0.024], [0.292, 0.022, 0.036, 0.018], [0.335, -0.006, 0.024, 0.011], [0.362, -0.02, 0.01, 0.005]];
  parts.push(limb(ridge.map(([s, h]) => [X(s), y3 + h, 0]), ridge.map(([, , a, b]) => [a, b]), 6, blotch(6, 0.9), 7));
  parts.unshift(f.build(true));

  const o = { notch: 0.92, fold: 0.004 };
  const on = (at, pts) => pts.map(([s, h]) => [X(s), at(s) + h, 0]);
  const d = on(topY, [[0.372, -0.008], [0.45, -0.008], [0.53, -0.008], [0.605, -0.008], [0.662, -0.006]]);
  fins.push([rayFin(d, on(topY, [[0.392, 0.092], [0.48, 0.142], [0.58, 0.17], [0.672, 0.166], [0.735, 0.1]]), 12, finHex(0.62, 1.15, 0.4), o), FIN.DORSAL, d]);
  const a = on(botY, [[0.56, 0.008], [0.62, 0.008], [0.676, 0.006]]);
  fins.push([rayFin(a, on(botY, [[0.59, -0.086], [0.68, -0.14], [0.742, -0.086]]), 7, finHex(0.6, 1.3, 1.6), o), FIN.ANAL, a]);
  const cb = [[X(SL - 0.008), topY(0.75) - 0.004, 0], [X(SL - 0.002), 0.004, 0], [X(SL - 0.008), botY(0.75) + 0.004, 0]];
  fins.push([rayFin(cb, [[X(0.915), 0.136, 0], [X(0.98), 0.084, 0], [X(1), 0.004, 0], [X(0.98), -0.076, 0], [X(0.915), -0.128, 0]], 9, finHex(0.36, 1.9, 0.5), o), FIN.CAUDAL, cb]);
  return { parts: assemble(parts, fins), mode: 0 };
}
