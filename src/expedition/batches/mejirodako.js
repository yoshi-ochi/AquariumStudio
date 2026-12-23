import { mix } from '../creatureKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { cutPaint } from '../creaturePaint.js';
import { arm, rings, papilla } from '../creatureCephArm.js';
import { V, D, Faces, column, columnAt, mesh, octoEye, photo, sack, smoothPath, web } from './kit77.js';

/**
 * メジロダコ（Amphioctopus marginatus。第77弾、参照なし型）。半分に割れたヤシの殻に胴を入れ、8本の腕を殻の外へ下ろして
 * 竹馬のように歩く姿（この種だけの行動として知られ、輪郭で見分けがつくので選んだ）。頭が +X、海底が y = 0、腕の差しわたしが約1。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 大きさ | 外套長 10cm まで・全長 30cm まで | 外套長 0.27（全長の約 1/3） | SeaLifeBase（検索結果の要旨） |
 * | 腕 | 8本。外套長の 2〜3 倍、第1腕が最も短い | 2.2〜2.5 倍 | △Gemini の調査 |
 * | 皮膚 | 枝分かれする濃い茶の筋が、外套から腕へ走る | 網目の線と、腕の背の濃い線 | Australian Museum（要旨） |
 * | 腕の縁 | 濃く、青白い吸盤と対照的 | 腕の口側の縁の面を濃くする | 同上 |
 * | 目の下 | 白〜クリーム色のくさび形 | 同じ | 同上 |
 * | 目の上の突起 | 片側に1つ | 同じ | △Gemini の調査 |
 * | 殻 | ヤシの殻・二枚貝を持ち歩く | ヤシの殻の半分。径 0.42・深さ 0.17 | 種の解説。大きさは推定 |
 *
 * 推定：外套の幅（長さの 0.8 倍）、頭の高さ、腕の曲がり、網目の細かさ、ひとみの形。
 */
const RIM = 0.208; // 殻の口の半径
const YR = 0.222; // 口の高さ
const DEEP = 0.172;
// 付け根の向き・底での曲がり・先の巻き・長さ
const ARMS = [[24, -0.2, 2.0, 0.33], [68, 0.35, 2.7, 0.38], [111, -0.25, 1.9, 0.36], [153, 0.2, 2.6, 0.37], [-155, 0.25, -2.0, 0.35], [-112, -0.3, -2.8, 0.39], [-66, 0.3, -1.8, 0.35], [-22, -0.25, -2.5, 0.35]];
const T = [0, 0.09, 0.18, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.81, 0.88, 0.94, 1];

/** 半分に割れたヤシの殻。外は毛羽立った茶、内は白い果肉 */
function husk() {
  const f = new Faces();
  const N = 18;
  const ring = (r, y, k) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    const w = 1 + (0.02 * Math.sin(a * 3 + 1) + 0.022 * (hash3(i, k, 1) - 0.5)) * k;
    return V(Math.cos(a) * r * w, y + (k > 0.5 && y > YR - 0.01 ? 0.008 * Math.sin(a * 5) : 0), Math.sin(a) * r * w);
  });
  const bowl = (r, d, q) => [Math.sin(q) * r, YR - Math.cos(q) * d];
  const out = [0.16, 0.5, 0.82, 1.14, 1.4, Math.PI / 2].map((q) => ring(...bowl(RIM, DEEP, q), 1));
  const inn = [Math.PI / 2, 1.1, 0.6].map((q) => ring(...bowl(RIM - 0.017, DEEP - 0.02, q), 0.6));
  const R = [...out, ...inn];
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) {
    const m = (i + 1) % N;
    const inside = j >= out.length;
    const hex = j >= out.length - 1 ? (inside ? mix(0xe9dfc8, 0xc9b894, hash3(j, i, 3) * 0.6) : 0xb99a72) : mix(0x8a6440, 0x4c3220, 0.15 + 0.6 * hash3(i, 1, 4) + 0.2 * hash3(i, j, 6)); // 縦の繊維
    for (const q of [[R[j][i], R[j][m], R[j + 1][i]], [R[j][m], R[j + 1][m], R[j + 1][i]]]) {
      const g = q[0].clone().add(q[1]).add(q[2]).divideScalar(3);
      f.tri(...q, hex, j === out.length - 1 ? V(0, 1, 0) : inside ? V(-g.x, YR - g.y, -g.z) : V(g.x, g.y - YR, g.z));
    }
  }
  const foot = R[0].reduce((v, p) => v.add(p), V(0, 0, 0)).divideScalar(N).setY(R[0][0].y - 0.002);
  R[0].forEach((p, i) => f.tri(foot, p, R[0][(i + 1) % N], 0x5c4028, V(0, -1, 0)));
  return f.build(true);
}

export function mejirodako(c) {
  const { body, belly, fin } = c.colors;
  const tan = mix(body, 0xc98a58, 0.62);
  const vein = mix(body, 0x1e0e0c, 0.82);
  const cup = mix(mix(belly, fin, 0.12), 0xeaf4ff, 0.75); // 青白い吸盤
  const h3 = (p) => hash3(p.x * 9, p.y * 9, p.z * 9 + 0.6);
  const skin = (p) => mix(tan, body, 0.1 + 0.4 * h3(p));
  const f = new Faces();
  const cups = new Faces();
  const R = (t) => 0.034 * (1 - 0.9 * t ** 1.25);

  // ---- 腕：頭の下から殻のふちを越え、外を下って底に着き、先を巻く ----
  const paths = ARMS.map(([deg, bend, curl, far]) => {
    const pts = [[0.05, 0.268], [0.135, 0.268], [RIM + 0.022, YR + 0.02], [RIM + 0.05, 0.13], [RIM + 0.06, 0.045]].map(([r, y]) => [Math.cos(deg * D) * r, y, Math.sin(deg * D) * r]);
    let [x, , z] = pts.at(-1);
    for (let k = 1; k <= 12; k++) {
      const t = k / 12;
      const a = deg * D + bend * Math.sin(Math.PI * t) + curl * Math.max(0, (t - 0.35) / 0.65) ** 1.4;
      x += (Math.cos(a) * far) / 12;
      z += (Math.sin(a) * far) / 12;
      pts.push([x, 0.014 + 0.012 * (1 - t), z]);
    }
    return smoothPath(pts, 110);
  });
  paths.forEach((at, q) => {
    const [deg] = ARMS[q];
    const P = T.map(at);
    P.forEach((p, j) => { if (T[j] > 0.5) p.y = Math.max(p.y, R(T[j]) * 0.86); });
    let sign = 0;
    const oral = P.map((p, j) => {
      const d = P[Math.min(P.length - 1, j + 1)].clone().sub(P[Math.max(0, j - 1)]).normalize();
      const wall = V(-Math.cos(deg * D), -1.1, -Math.sin(deg * D)); // 殻と底の側
      const o = wall.addScaledVector(d, -wall.dot(d)).normalize();
      const e = d.clone().cross(o); // 吸盤の列が見えるように、前後の腕は外へ、脇の腕は前へねじる
      const see = Math.abs(Math.cos(deg * D)) > 0.7 ? V(0, 0, Math.sign(deg)) : V(1, 0, 0);
      sign ||= Math.sign(e.dot(see));
      const turn = sign * (0.8 + 0.7 * T[j]);
      return o.clone().multiplyScalar(Math.cos(turn)).addScaledVector(e, Math.sin(turn));
    });
    arm(f, cups, {
      P, r: T.map(R), oral, half: [13, 56, 98, 140],
      skin: (p, side) => (side > 0.8 ? mix(belly, tan, 0.25) : side > 0.55 ? vein : side < 0.1 ? mix(vein, body, 0.25) : side > 0.3 ? mix(skin(p), body, 0.35) : skin(p)),
      cups: { from: 0.2, to: 0.93, n: 13, size: 0.36, hex: cup, k: 4 },
    });
  });
  for (let q = 0; q < 8; q++) web(f, paths[q], paths[(q + 1) % 8], { depth: 0.27, notch: 0.34, sag: 0.014, mid: V(0, 0, 0), up: 0.12, skin: (p, j) => (j === 2 ? mix(vein, body, 0.3) : skin(p)) });

  // ---- 頭と外套 ----
  const b = new Faces();
  const HX = 0.055;
  const HEAD = [[0.424, 0.05, 0.02, 0.022], [0.417, 0.053, 0.045, 0.052], [0.394, HX, 0.06, 0.072], [0.364, HX, 0.063, 0.07], [0.332, HX - 0.004, 0.068, 0.068], [0.298, 0.04, 0.086, 0.086], [0.258, 0.02, 0.118, 0.118]];
  rings(b, column(HEAD, 14), skin, { end: false });
  const S = sack([[0.03, 0.352, 0.05, 0.05], [-0.022, 0.37, 0.07, 0.066], [-0.09, 0.392, 0.1, 0.09], [-0.155, 0.4, 0.102, 0.092], [-0.205, 0.396, 0.074, 0.068], [-0.232, 0.392, 0.018, 0.018]]);
  rings(b, S.rings([0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.71, 0.81, 0.91, 1], 14), (p, j, i) => (Math.abs(i - 6.5) < 2 ? mix(skin(p), belly, 0.45) : skin(p)));
  // 網目：外套と頭に、ふぞろいな六角の目の筋を張る
  mesh(f, S.at, [0.2, 0.36, 0.52, 0.68, 0.84], 6, 0.0052, vein, { seed: 1, keep: (u, d) => d < 128 || d > 232 });
  mesh(f, columnAt(HEAD), [0.14, 0.32, 0.5, 0.68], 5, 0.0048, vein, { seed: 5, keep: (u, d) => d < 40 || d > 320 });
  const white = mix(belly, 0xffffff, 0.6);
  // 目の下のくさび：上が広く、下へとがる
  const wedge = (p) => (Math.abs(p.z) < 0.03 || p.x < 0 ? -1 : Math.min(0.383 - p.y, 0.031 * ((p.y - 0.303) / 0.08) - Math.abs(p.x - 0.066 - 0.25 * (0.383 - p.y))));
  const parts = [husk(), cutPaint(b.build(true), wedge, white, 1)];
  rings(f, [[0.02, 0.322, 0.066, 0.022], [0.052, 0.314, 0.088, 0.018], [0.08, 0.314, 0.102, 0.012]].map(([x, y, z, r]) => Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return V(x + Math.sin(a) * r * 0.5, y + Math.cos(a) * r, z - Math.sin(a) * r * 0.8); })), (p) => mix(skin(p), belly, 0.5)); // 漏斗

  // ---- 目：頭の上の両脇。目の上に突起が1つ ----
  for (const s of [-1, 1]) {
    const E = V(0.066, 0.4, s * 0.058);
    const n = V(0.18, 0.2, s).normalize();
    parts.push(...octoEye(E, n, 0.024, { lid: mix(body, vein, 0.4), rim: (i) => (i > 4 ? white : mix(tan, body, 0.3)), iris: mix(0xd8b070, tan, 0.3) }));
    papilla(f, V(0.054, 0.421, s * 0.052), V(-0.25, 1, s * 0.35).normalize(), 0.012, 0.028, mix(body, vein, 0.3), { k: 5, tip: tan });
  }
  return photo([f.build(true), cups.build(true), ...parts]);
}
