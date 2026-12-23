import * as THREE from 'three';
import { profile, hull, curve } from '../creatureHerpKit.js';
import { smooth, wound } from '../creatureKit.js';
import { LIMB, POSE_MODE, tagLimb } from '../creaturePose.js';
import { V, Faces, hash3, mix, noise, peg, TAU } from './kit79.js';

/**
 * センジュナマコ（Scotoplanes globosa）。参照なし型（写真をなぞらない）。体長を1、頭が +X、底が y=0。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | 体長 | 10〜15cm（属の値）。最大 18cm × 幅 11cm | en.wikipedia「Scotoplanes」、Museums Victoria（検索結果の要旨） |
 * | 体幅÷体長 | 0.5〜0.67（モデルは 0.5） | △Gemini（Théel 1882） |
 * | 管足 | 6対。体の中ほどが最も大きく、肛門の近くが最も小さい | en.wikipedia |
 * | 背の突起 | 前と後ろの両方にある。長い2対と、後ろの小さい1対 | 前後は Galathea Report 13（検索結果の要旨）、対の数は △Gemini |
 * | 触手 | 10本。口のまわりに並ぶ | en.wikipedia |
 * | 色 | 半透明の白〜淡い桃色 | △Gemini（Museums Victoria） |
 * | はう速さ | 毎時 5〜65cm（10cm の個体で体長の 0.0001〜0.002 倍/秒） | △Gemini（Station M の観測） |
 * | 体の高さ（0.42）・管足の太さと長さ（体長の 14〜22%）・突起の長さ（40% 前後）・透けて見える腸の道すじ | — | 推定 |
 */
const LIFT = 0.13;
export function senjunamako(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const pale = mix(belly, 0xffffff, 0.12);
  // [x, 幅の広い高さ, 背まで, 腹まで, 半幅]
  const P = profile([
    [-0.47, 0.3, 0.02, 0.02, 0.02], [-0.45, 0.3, 0.07, 0.06, 0.075], [-0.38, 0.305, 0.135, 0.115, 0.15], [-0.24, 0.315, 0.195, 0.16, 0.215], [-0.04, 0.32, 0.22, 0.18, 0.245],
    [0.16, 0.315, 0.205, 0.175, 0.23], [0.31, 0.295, 0.155, 0.145, 0.18], [0.39, 0.265, 0.105, 0.105, 0.125], [0.425, 0.245, 0.06, 0.062, 0.075], [0.435, 0.24, 0.03, 0.03, 0.04],
  ]);
  const half = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180];
  const xs = [-0.47, -0.45, -0.42, -0.37, -0.31, -0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24, 0.31, 0.36, 0.4, 0.425, 0.435];
  // ---- 透ける皮 ----
  const { geo: skin, at } = hull(P, xs, half, ({ x, y, z, deg, h }) => mix(mix(body, pale, 0.15 + 0.6 * noise(x * 7, y * 7, z * 7 + 3)), fin, 0.12 * h));
  // ---- 中の体（皮の内側に少し小さく。下の面ほど濃い）と、背ごしに見える腸 ----
  const Q = (x) => { const s = P(x); return { ...s, top: s.top * 0.93, bot: s.bot * 0.93, w: s.w * 0.93 }; };
  const { geo: core, at: on } = hull(Q, xs.filter((_, i) => i % 2 === 0).map((x) => x * 0.975), half.filter((_, i) => i % 3 === 0 || i === 4), ({ x, y, z, h }) => mix(mix(body, fin, 0.4 * noise(x * 6, y * 6 + 4, z * 6)), pale, 0.25 * h + 0.2 * smooth(0.35, 0.5, y)));
  for (const [s, path] of [[1, [[0.27, 74], [0.17, 52], [0.02, 44], [-0.13, 50], [-0.25, 72], [-0.19, 94], [-0.04, 99], [0.12, 92]]], [-1, [[0.12, 96], [-0.02, 78], [-0.15, 62], [-0.27, 74], [-0.36, 86]]]]) {
    const way = new THREE.CatmullRomCurve3(path.map(([x, d]) => on(x, d, s, -0.002).p));
    const n = path.length * 2;
    const q = Array.from({ length: n + 1 }, (_, k) => { const p = way.getPoint(k / n); return on(p.x, (Math.atan2(Math.abs(p.z), p.y - 0.3) * 180) / Math.PI, s, -0.002).p; });
    const r = q.map((_, k) => 0.004 + 0.014 * Math.sin(Math.min(1, (Math.min(k, n - k) / n) * 5) * 1.57));
    // 節ごとに向きを合わせる（曲がりの急な所でつぶれない）
    for (let k = 0; k < n; k++) peg(f, [q[k], q[k + 1]], [r[k], r[k + 1]], () => mix(0xa8685c, body, 0.42 + 0.12 * hash3(k, s, 3)), 5);
  }
  // ---- 管足：6対。太い付け根からふくらんだ節、底に着く丸い先 ----
  const legs = [new Faces(), new Faces()]; // 交互に踏み出す2組
  const size = curve([[0, 0.8], [2, 1], [3, 1], [5, 0.6]]);
  const legX = [0.3, 0.18, 0.05, -0.09, -0.22, -0.33];
  legX.forEach((x, i) => { for (const s of [-1, 1]) {
    const q = size(i);
    const { p, n } = at(x, 128, s, -0.03);
    const step = (((i + (s > 0 ? 1 : 0)) % 2) - 0.5) * 0.05; // 左右交互に踏み出した姿
    const knee = p.clone().addScaledVector(n, 0.05).add(V(step * 0.3, 0, s * 0.045 * q)).setY(LIFT * 0.95);
    const foot = V(x + step + (i < 2 ? 0.025 : i > 3 ? -0.025 : 0), 0.0095, knee.z + s * 0.035 * q);
    const ankle = knee.clone().lerp(foot, 0.62);
    const sole = foot.clone().setY(0.026);
    const col = (j, k) => mix(mix(body, pale, 0.3 + 0.12 * j), fin, k % 2 ? 0.1 : 0.2);
    peg(legs[(i + (s > 0 ? 1 : 0)) % 2], [p, knee, ankle, sole, foot], [0.056 * q, 0.051 * q, 0.036 * q, 0.036 * q, 0.022 * q], col, 8, 0.2);
  } });
  // ---- 背の突起：前の長い1対・後ろの長い1対・そのすぐ後ろの小さい1対 ----
  const horn = (x, deg, s, len, lean, out, r) => {
    const { p, n } = at(x, deg, s, -0.02);
    const dir = n.clone().multiplyScalar(0.75).add(V(lean, 0.55, s * out)).normalize();
    const pts = [0, 0.12, 0.34, 0.58, 0.8, 0.94, 1].map((k) => p.clone().addScaledVector(dir, len * k).add(V(lean * len * 0.45 * k * k, -0.1 * len * k * k, s * out * 0.35 * len * k * k)));
    peg(f, pts, [r * 1.5, r, r * 0.82, r * 0.68, r * 0.58, r * 0.5, r * 0.2], (j) => mix(mix(body, pale, 0.2 + 0.1 * j), fin, 0.12), 7);
  };
  for (const s of [-1, 1]) {
    horn(0.24, 30, s, 0.4, 0.42, 0.34, 0.025);
    horn(-0.16, 26, s, 0.44, -0.42, 0.3, 0.025);
    horn(-0.27, 30, s, 0.09, -0.5, 0.2, 0.016);
  }
  // ---- 口のまわりの触手：10本。下前へ開き、先は丸い盾形 ----
  const mouth = V(0.405, 0.205, 0);
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * TAU;
    const r = V(0, Math.sin(a) * 0.7, Math.cos(a));
    const p = mouth.clone().addScaledVector(r, 0.048);
    const tip = p.clone().add(V(0.05, -0.05 - 0.02 * hash3(i, 1, 5), 0)).addScaledVector(r, 0.05);
    const mid = p.clone().lerp(tip, 0.55).add(V(0.018, 0.006, 0));
    const end = tip.clone().add(tip.clone().sub(mid).multiplyScalar(0.35));
    peg(f, [p, mid, tip, end], [0.016, 0.013, 0.024, 0.012], (j) => mix(mix(body, pale, 0.35), 0xc8786c, j > 1 ? 0.3 : 0.1), 6, i);
  }
  const g = f.build(true);
  wound([skin, core]);
  skin.userData.clear = true;
  skin.userData.opacity = 0.5;
  const feet = legs.map((l, i) => tagLimb(l.build(true), i ? LIMB.LEG_R : LIMB.LEG, (p) => 1 - smooth(0.02, 0.24, p.y))); // 歩くときに足先だけを前後へ振る
  const parts = [core, g, ...feet, skin];
  for (const q of parts) q.userData.photo = true;
  return { parts, mode: POSE_MODE.stilt };
}
