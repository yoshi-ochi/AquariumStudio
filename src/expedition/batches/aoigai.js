import { mix, smooth } from '../creatureKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { arm, rings, papilla } from '../creatureCephArm.js';
import { V, D, Faces, carry, photo, scatter, smoothPath } from './kit77.js';
import { dot } from '../creatureCephKit.js';

/**
 * アオイガイ（Argonauta argo）の雌（第77弾、参照なし型）。頭が +X、原点は全体の中ほど。殻の長さが約 0.78。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 殻の長さ | 300mm まで | 0.78（全体の約7割。腕の分だけ前へはみ出す） | Wikipedia（A. argo） |
 * | 殻の形 | 左右から強く押された、平たい巻き。竜骨は狭い | 幅は長さの 0.3 倍、竜骨は 0.05 倍 | △Finn 2018 を引く Gemini の調査。比は推定 |
 * | ひだ | 滑らかな放射状のひだが多数 | 最後の一巻きに 36 本 | Wikipedia。本数は実物より少ない（大型の殻でこぶは片側50以上：△） |
 * | 竜骨のこぶ | 小さくとがったこぶが2列 | ひだの端ごとに左右1つずつ | Wikipedia |
 * | 色 | 白い磁器のよう。古い側のこぶは濃い褐色 | 同じ | △Gemini の調査 |
 * | 第1腕 | 大きな膜が広がり、殻の外側を覆う | 上〜後ろの縁だけを覆う（殻の輪郭とひだを見せる） | Wikipedia・△ |
 * | 目 | とても大きく張り出す。目の周りと第1腕に青い光沢 | 径は殻の長さの 0.14 倍 | Wikipedia（光沢）・△。径は推定 |
 *
 * 推定：巻きの広がり（一巻きで5倍）、泳ぐときの向き（口を上の前、巻きの中心を上の後ろに置いた。オウムガイと同じ）、腕の長さと姿。
 */
const R = 0.54; // 口の外の端までの半径
const GROW = Math.log(5) / 360; // 一巻きで5倍
const END = 335; // 口の外の端の向き（度。前が 0°、上が 90°）
const O = V(-0.17, 0.12, 0); // 巻きの中心
const RIBS = 36;
const dirOf = (a) => V(Math.cos(a * D), Math.sin(a * D), 0);
const outer = (back) => R * Math.exp(-GROW * back); // 口から back 度だけ巻き戻した所の、竜骨の半径
const keel = (back) => 0.02 * (outer(back) / R) ** 0.45;
// 竜骨（1）から巻きの中心側（0）への、殻の半幅（外の半径に対する比）
const WIDE = [[0, 0.17], [0.12, 0.205], [0.32, 0.215], [0.56, 0.185], [0.8, 0.108], [1, 0]];
const wideAt = (s) => { let i = 0; while (i < WIDE.length - 2 && WIDE[i + 1][0] < s) i++; const [a, b] = [WIDE[i], WIDE[i + 1]]; return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]); };
/** 殻の横の面。back：口から巻き戻した角度、s：巻きの中心側 0 → 竜骨 1、side：左右 */
const wall = (back, s, side, lift = 0) => {
  const ro = outer(back);
  const ri = ro * 0.19;
  const bow = 9 * Math.sin(Math.PI * s) * smooth(-2, 25, back); // ひだは少し弓なり
  const r = ri + (ro - ri) * s;
  const k = keel(back);
  return O.clone().add(dirOf(END - back - bow).multiplyScalar(r)).setZ(side * (k + ro * wideAt(s) * (1 - k / R) + lift));
};

function shell(c, f) {
  const white = mix(c.colors.belly, 0xffffff, 0.4);
  const shade = mix(white, 0xb9aea6, 0.5);
  const old = 0x4a3028;
  const step = 360 / RIBS / 2;
  const S = [0, 0.13, 0.32, 0.56, 0.8, 1];
  const backs = [];
  for (let b = 0; b <= 396; b += step) backs.push(b);
  for (let b = 414; b < 800; b += 24) backs.push(b);
  const rows = backs.map((b, j) => {
    const rib = b < 397 && j % 2 ? 0.0085 * (outer(b) / R) ** 0.7 : 0; // ひだの山
    return [1, -1].map((side) => S.map((s) => {
      const p = wall(b, s, side, rib * (s > 0.99 ? 0 : 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, s * 1.1))));
      return p;
    }));
  });
  for (let j = 0; j < rows.length - 1; j++) {
    const brown = smooth(330, 620, backs[j]);
    const tone = (h, s) => mix(mix(j % 2 ? shade : white, white, 0.25 + 0.35 * h), old, brown * 0.5 + 0.1 * smooth(150, 330, backs[j]) * s);
    [0, 1].forEach((q) => {
      const side = q ? -1 : 1;
      for (let i = 0; i < S.length - 1; i++) {
        const [a, b, d, e] = [rows[j][q][i], rows[j][q][i + 1], rows[j + 1][q][i], rows[j + 1][q][i + 1]];
        const out = V(0, 0, side);
        f.tri(a, b, d, tone(hash3(i, j, 1), S[i]), out);
        f.tri(b, e, d, tone(hash3(i, j, 2), S[i]), out);
      }
    });
    // 竜骨の面
    const [a, b, d, e] = [rows[j][0].at(-1), rows[j][1].at(-1), rows[j + 1][0].at(-1), rows[j + 1][1].at(-1)];
    const out = a.clone().sub(O).setZ(0);
    f.tri(a, b, d, mix(white, old, brown * 0.7), out);
    f.tri(b, e, d, mix(white, old, brown * 0.7), out);
  }
  // こぶ：竜骨の左右の縁に、ひだごとに1つずつ
  for (let j = 1; j < rows.length && backs[j] < 350; j += 2) for (const q of [0, 1]) {
    const p = rows[j][q].at(-1);
    const n = p.clone().sub(O).setZ(0).normalize().add(V(0, 0, q ? -0.75 : 0.75)).normalize();
    const k = (outer(backs[j]) / R) ** 0.5;
    papilla(f, p, n, 0.0125 * k, 0.021 * k, mix(white, old, smooth(60, 260, backs[j]) * 0.85), { k: 4, tip: mix(shade, old, smooth(40, 230, backs[j]) * 0.95) });
  }
}

export function aoigai(c) {
  const { body, belly, fin } = c.colors;
  const pearl = mix(body, 0xdfe6ee, 0.35);
  const red = mix(fin, 0x8a2f34, 0.35);
  const blue = 0x7fa6d8;
  const h3 = (p) => hash3(p.x * 9, p.y * 9, p.z * 9 + 0.8);
  const f = new Faces();
  const cups = new Faces();
  shell(c, f);

  // ---- 体：殻の口から出る頭。軸は口の向き（上の前） ----
  const lip = dirOf(END); // 口の外の端の側（腹側）
  const up = dirOf(END + 90); // 口の開く向き
  const at = (l, u, z = 0) => O.clone().addScaledVector(lip, l).addScaledVector(up, u).setZ(z);
  const skin = (p) => mix(mix(pearl, red, 0.12 + 0.3 * h3(p)), belly, 0.25);
  const g = new Faces();
  const N = 14;
  const ax = 0.3; // 頭の芯：巻きの中心から外の端の側へ
  const BODY = [[-0.17, ax - 0.02, 0.06, 0.05], [-0.08, ax - 0.01, 0.15, 0.088], [0.0, ax, 0.172, 0.096], [0.05, ax, 0.135, 0.092], [0.1, ax + 0.008, 0.105, 0.092], [0.15, ax + 0.016, 0.092, 0.084], [0.19, ax + 0.024, 0.07, 0.062], [0.205, ax + 0.028, 0.03, 0.028]];
  rings(g, BODY.map(([u, l, rl, rz]) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return at(l + Math.cos(a) * rl, u, Math.sin(a) * rz); })), skin);
  const head = g.build(true);
  scatter(head, 60, (i) => hash3(i, 3, 7), (p) => p.clone().sub(O).dot(up) > 0.02).forEach(({ p, n }, i) => dot(f, p.clone().addScaledVector(n, 0.0014), n, 0.004 + 0.004 * hash3(i, 1, 1), red, { k: 4 }));
  const parts = [head];
  // 漏斗：外の端の側から前へ突き出す
  rings(f, [[0.4, 0.05, 0.04], [0.46, 0.085, 0.034], [0.515, 0.13, 0.024]].map(([l, u, r]) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return at(l - Math.cos(a) * r * 0.6, u + Math.cos(a) * r * 0.75, Math.sin(a) * r); })), (p) => mix(skin(p), belly, 0.4));
  // 目：とても大きい。青い光沢のふち
  for (const s of [-1, 1]) {
    const E = at(ax + 0.02, 0.105, s * 0.083);
    const n = V(0.12, 0.05, s).normalize();
    const r = 0.055;
    parts.push(eyeRings(E, n, [[r * 1.12, -0.03, pearl], [r * 1.02, 0.008, (i) => (i % 2 ? blue : mix(blue, pearl, 0.6))], [r * 0.84, 0.021, 0xd9dfe6], [r * 0.6, 0.027, 0x0b0d12]], { k: 12, glint: 0.008 }));
  }

  // ---- 腕8本 ----
  const T = [0, 0.1, 0.22, 0.35, 0.48, 0.61, 0.74, 0.86, 0.94, 1];
  const axis = (p) => { const u = Math.max(0.2, p.clone().sub(O).dot(up)); return at(ax + 0.02 + 0.5 * Math.max(0, u - 0.2), u); };
  const limb = (pts, r, hex, cup = {}) => {
    const w = smoothPath(pts.map((p) => p.toArray()), 60);
    const P = T.map(w);
    const oral = cup.oral ?? carry(P, axis(P[3]).sub(P[3]));
    arm(f, cups, { P, r: T.map((t) => r * (1 - 0.88 * t ** 1.2)), oral, half: [0, 62, 128], skin: hex, cups: { from: 0.12, to: 0.9, n: 9, size: 0.34, hex: mix(belly, 0xffffff, 0.5), k: 4, ...cup } });
  };
  const armSkin = (p, side) => (side > 0.6 ? mix(belly, red, 0.12) : mix(mix(pearl, red, 0.2 + 0.35 * h3(p)), belly, 0.15));
  for (const s of [-1, 1]) {
    const k = s > 0 ? 1 : 0.93;
    // 第2腕：上へのびて前へ曲がる。第3腕：横へ開き、先を下へ巻く。第4腕：前へのび、外の端をまたいで下がる
    limb([at(0.27, 0.175, s * 0.045), at(0.25, 0.27 * k, s * 0.09), at(0.29, 0.36 * k, s * 0.125), at(0.38, 0.41 * k, s * 0.12), at(0.46, 0.39 * k, s * 0.095), at(0.47, 0.34 * k, s * 0.085)], 0.027, armSkin);
    limb([at(0.33, 0.175, s * 0.058), at(0.37, 0.25, s * 0.135), at(0.45, 0.29 * k, s * 0.2), at(0.545, 0.27 * k, s * 0.225), at(0.6, 0.2, s * 0.21), at(0.59, 0.145, s * 0.19)], 0.028, armSkin);
    limb([at(0.38, 0.165, s * 0.035), at(0.46, 0.215, s * 0.058), at(0.56, 0.21 * k, s * 0.075), at(0.64, 0.13 * k, s * 0.085), at(0.655, 0.04, s * 0.09), at(0.62, -0.02 * k, s * 0.105)], 0.026, armSkin);
    // 第1腕：巻きの中心の上を越えて後ろへ回り、竜骨に沿って下りる。膜を殻の横へ垂らす
    const along = [[250, 0.034], [228, 0.024], [203, 0.016], [175, 0.014], [148, 0.012], [126, 0.012]].map(([b, l]) => { const p = wall(b, 1, s); return p.add(dirOf(END - b).multiplyScalar(l)).setZ(s * (keel(b) + 0.018)); });
    const path = [at(0.275, 0.165, s * 0.042), at(0.2, 0.2, s * 0.062), at(0.11, 0.185, s * 0.062), at(0.03, 0.165, s * 0.052), ...along];
    const line = smoothPath(path.map((v) => v.toArray()), 60);
    limb(path, 0.025, (p, side) => mix(armSkin(p, side), blue, 0.32), { n: 12, size: 0.3, oral: T.map((t) => O.clone().sub(line(t)).setZ(0)) });

    // 膜：腕から殻の横の面に沿って垂れる、ひらひらした旗の形
    const m = new Faces();
    const K = 15;
    const M = 4;
    const lo = (i) => { const t = i / K; return 1 - (0.2 + 0.62 * Math.sin(Math.PI * (0.1 + 0.86 * t)) ** 0.8 + 0.05 * Math.sin(t * 19 + s)) * (1 - 0.15 * t); };
    const pt = (i, j) => {
      const b = 268 - (146 * i) / K;
      const sv = 1 - ((1 - lo(i)) * j) / M;
      const lift = 0.016 + 0.006 * Math.sin(i * 1.7 + j) * (j / M);
      return j === 0 ? wall(b, 1, s).add(dirOf(END - b).multiplyScalar(0.012)).setZ(s * (keel(b) + 0.018)) : wall(b, sv, s, lift);
    };
    for (let i = 0; i < K; i++) for (let j = 0; j < M; j++) {
      const [a, b, d, e] = [pt(i, j), pt(i + 1, j), pt(i, j + 1), pt(i + 1, j + 1)];
      const hex = (q) => { const h = hash3(i, j, q); return mix(mix(pearl, blue, 0.2 + 0.25 * h), red, j === M - 1 ? 0.55 : 0.18 + 0.2 * h); };
      m.tri(a, b, d, hex(1), V(0, 0, s));
      m.tri(b, e, d, hex(2), V(0, 0, s));
    }
    const G = m.build(true);
    G.userData.clear = true;
    G.userData.opacity = 0.72;
    parts.push(G);
  }
  return photo([f.build(true), cups.build(true), ...parts]);
}
