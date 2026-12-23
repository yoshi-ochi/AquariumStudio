import { profile, hull } from '../creatureHerpKit.js';
import { smooth, wound } from '../creatureKit.js';
import { V, Faces, hash3, mix, noise, peg, TAU } from './kit79.js';

/**
 * マナマコ（Apostichopus armatus。青・黒型）。参照なし型（写真をなぞらない）。体長を1、頭が +X、底が y=0。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | 体 | 円筒形で革のような皮膚。先の鈍い、とげ状の突起がある | en.wikipedia「Apostichopus japonicus」（広い意味のマナマコ） |
 * | 体長 | 20〜30cm | △Gemini（FAO。ページの本文は開けず） |
 * | 断面 | 背は丸く盛り上がり、腹は平ら | △Gemini |
 * | 背のいぼ足 | 背から体側に不規則な 6 列。根元の幅 5〜10mm、腹のふちの列は大きい | △Gemini |
 * | 管足 | 腹に密生し、3本の縦の帯になる | △Gemini |
 * | 口 | 短い触手の輪。20本で、先が盾形 | 輪は en.wikipedia、本数は △Gemini |
 * | 色 | 赤・緑（青）・黒の3型。このモデルは暗い青緑〜黒 | 型は en.wikipedia、色の塗りは推定 |
 * | はう速さ | 毎秒 0.7mm 未満（25cm の個体で体長の 0.003 倍/秒） | △Gemini |
 * | 体幅÷体長（0.25）・高さ（0.19）・体の曲がり・いぼの長さ（体長の 2〜5%） | — | 推定 |
 */
const D = Math.PI / 180;
export function manamako(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const dark = mix(fin, 0x14242a, 0.45);
  const teal = mix(body, 0x2c5450, 0.5);
  // [x, 幅の広い高さ, 背まで, 腹まで, 半幅, 丸み]。腹は平らに寝かせる
  const P = profile([
    [-0.5, 0.05, 0.014, 0.014, 0.02], [-0.485, 0.054, 0.044, 0.044, 0.05], [-0.44, 0.062, 0.082, 0.06, 0.083], [-0.34, 0.066, 0.108, 0.066, 0.111],
    [-0.15, 0.067, 0.122, 0.067, 0.124], [0.08, 0.067, 0.12, 0.067, 0.124], [0.28, 0.066, 0.106, 0.066, 0.113], [0.4, 0.061, 0.083, 0.06, 0.092], [0.45, 0.056, 0.058, 0.05, 0.068], [0.468, 0.053, 0.034, 0.033, 0.042],
  ]);
  const sway = (x) => 0.045 * Math.sin((x + 0.12) * 5.2); // 体をゆるく S 字に曲げる
  const shape = ([x, y, z], u, deg) => [x, Math.abs(deg) > 90 ? P(x).cy - P(x).bot * Math.min(1, Math.abs(Math.cos(deg * D)) ** 0.5) : y + 0.004 * Math.sin(x * 34 + deg * 0.03), z + sway(x)];
  const xs = [-0.5, -0.485, -0.465, -0.435, ...Array.from({ length: 22 }, (_, i) => -0.4 + i * 0.0375), 0.42, 0.445, 0.459, 0.468];
  const { geo, at } = hull(P, xs, [0, 22, 44, 66, 86, 104, 125, 150, 180], ({ x, y, z, deg, h }) => {
    const v = noise(x * 13 + 3, y * 13, z * 13 + 9);
    const back = mix(mix(dark, teal, 0.15 + 0.7 * v), belly, 0.06 * h);
    return mix(back, mix(mix(belly, body, 0.45), dark, 0.2 * h), smooth(100, 150, deg)); // 腹へ向けて淡くなる
  }, { shape });
  /** いぼ：広い根元 → 細まる軸 → 鈍い先 */
  const wart = (x, deg, side, len, r, k) => {
    const { p, n } = at(x, deg, side, -0.006);
    const d = n.clone().add(V((hash3(k, 1, 3) - 0.35) * 0.5, 0.12, 0)).normalize();
    const tone = mix(teal, dark, 0.7 * hash3(k, 2, 3));
    if (len < 0.014) return peg(f, [p, p.clone().addScaledVector(d, len + 0.006)], [r * 1.2, r * 0.45], () => mix(tone, 0x8aa89a, 0.12), 4, k); // 小さいいぼ
    const pts = [p, p.clone().addScaledVector(d, len * 0.5 + 0.003), p.clone().addScaledVector(d, len + 0.006)];
    peg(f, pts, [r * 1.25, r * 0.68, r * 0.3], (j) => (j ? mix(tone, 0x8aa89a, j === 1 ? 0.14 : 0.34) : tone), 6, k);
  };
  let k = 0;
  // 大きいいぼ：背の4列と、腹のふちの2列。間隔・位置・大きさをふぞろいにする
  for (const [deg, n, big] of [[20, 9, 1], [53, 10, 0.9], [84, 13, 0.85]]) for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
    k++;
    const x = -0.44 + (0.86 * (i + 0.5 + (side > 0 ? 0.3 : -0.1) + (hash3(k, 3, 3) - 0.5) * 0.6)) / n;
    const s = big * (0.55 + 0.65 * hash3(k, 4, 3)) * Math.min(1, 0.45 + (0.5 - Math.abs(x)) * 3.4);
    wart(Math.min(0.42, x), deg + (hash3(k, 5, 3) - 0.5) * 15, side, 0.044 * s, 0.021 * (0.5 + 0.5 * s), k);
  }
  // 小さいいぼ：あいだに散らす
  for (let i = 0; i < 70; i++) {
    k++;
    wart(-0.45 + 0.88 * hash3(i, 7, 3), 92 * hash3(i, 8, 3), i % 2 ? 1 : -1, 0.006 + 0.007 * hash3(i, 9, 3), 0.0068, k);
  }
  // 管足：腹の3本の帯。体の下のふちから少しのぞく
  for (const [row, n] of [[-1, 30], [0, 8], [1, 30]]) for (let i = 0; i < n; i++) {
    const x = -0.42 + (0.82 * (i + 0.5)) / n;
    const w = P(x).w;
    const z = sway(x) + row * w * (0.7 + 0.1 * (i % 2));
    peg(f, [V(x, 0.022, z), V(x + 0.003, 0.0022, z + row * 0.008)], [0.0055, 0.0062], () => mix(mix(belly, body, 0.45), dark, 0.3 * hash3(i, row, 4)), 4);
  }
  // 口：下向きの前端に、20本の短い触手。先は盾形に広がる
  const zc = sway(0.468);
  const mouth = V(0.463, 0.046, zc);
  for (let i = 0; i < 20; i++) {
    const a = ((i + 0.5) / 20) * TAU;
    const l = (i % 2 ? 0.046 : 0.03) + 0.012 * hash3(i, 1, 9);
    const u = V(0.75, Math.sin(a) * 0.6 - 0.35, Math.cos(a) * 0.95).normalize();
    const q = [mouth.clone().addScaledVector(V(0, Math.sin(a), Math.cos(a)), 0.02), null, null];
    q[1] = q[0].clone().addScaledVector(u, l * 0.7);
    q[2] = q[0].clone().addScaledVector(u, l);
    for (const p of q) p.y = Math.max(0.009, p.y);
    peg(f, q, [0.0045, 0.0038, 0.0105], (j) => mix(mix(teal, belly, j ? 0.6 : 0.35), dark, 0.25 * hash3(i, j, 8)), 5, i);
  }
  wound([geo]);
  geo.userData.photo = true;
  const g = f.build(true);
  g.userData.photo = true;
  return [geo, g];
}
