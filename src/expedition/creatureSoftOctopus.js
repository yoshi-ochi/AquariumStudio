import { mix } from './creatureKit.js';
import { hash3 } from './creatureHerpKit.js';
import { eyeRings } from './creatureCephKit.js';
import { V, D, Faces, arm, blotch, rings, papilla, lerpV } from './creatureCephArm.js';

/**
 * マダコ・ミズダコ（第47弾。参照なし型）。海底で体を起こし、腕を広げて座る姿。頭が +X、海底が y = 0。出典の表は docs/model/creature.md の第47弾。
 * 全長（腕を伸ばしたとき）を1とする。腕の先は巻くので、見かけの広がりは1くらい。
 */
const SPEC = {
  // 外套長 0.27（全長60cm・外套長15cm なら 0.25）、外套幅は外套長の75%、腕は太くてほぼ同じ長さ（外套長の2.5〜3倍）
  madako: {
    mantle: [[0.02, 0.172, 0.062, 0.05], [-0.035, 0.188, 0.07, 0.06], [-0.095, 0.202, 0.096, 0.084], [-0.155, 0.202, 0.102, 0.09], [-0.21, 0.186, 0.088, 0.074], [-0.248, 0.168, 0.056, 0.046], [-0.264, 0.158, 0.02, 0.016]],
    fold: 0.03, L: 0.78, r: 0.043, web: 0.3, eye: 0.026,
    warts: [[0.36, 0], [0.56, 34], [0.56, -34], [0.78, 0]], // 外套の背の4つのいぼ（ひし形）
    wart: [0.013, 0.02, 1], cup: 0.3, brow: [[-0.004, 0.02], [-0.026, 0.01], [0.016, 0.009]],
  },
  // 外套は大きな袋で、体の縦方向にひだ、へら形の突起。腕は細長く、吸盤が大きい
  mizudako: {
    mantle: [[0.02, 0.165, 0.066, 0.052], [-0.035, 0.176, 0.07, 0.06], [-0.095, 0.18, 0.09, 0.08], [-0.155, 0.17, 0.1, 0.084], [-0.21, 0.146, 0.09, 0.074], [-0.252, 0.12, 0.062, 0.05], [-0.272, 0.104, 0.024, 0.02]],
    fold: 0.085, L: 0.86, r: 0.041, web: 0.36, eye: 0.021,
    warts: [[0.25, 22], [0.25, -22], [0.42, 48], [0.42, -48], [0.46, 8], [0.62, 30], [0.62, -30], [0.72, -4], [0.8, 44], [0.8, -44], [0.55, 74], [0.55, -74]],
    wart: [0.02, 0.021, 0.4], cup: 0.36, brow: [[0.006, 0.026], [-0.016, 0.022], [0.024, 0.014]],
  },
};
// 腕8本：付け根の向き（前が 0°）、途中の曲がり、先の巻き（ラジアン。+ は左回り）、先の持ち上がり、長さの倍率（第2・3腕が長い）
const ARMS = [[20, 0.3, 5.0, 0.06, 0.92], [62, 0.22, 4.7, 0, 1.03], [106, 0.3, -5.3, 0, 1.02], [152, 0.1, -4.6, 0, 0.96], [-157, 0.12, 4.9, 0, 0.96], [-112, 0.08, -4.8, 0, 1.03], [-68, -0.1, -5.2, 0, 1.0], [-25, -0.24, -4.4, 0.1, 0.92]];
const T = [0, 0.06, 0.12, 0.19, 0.27, 0.35, 0.44, 0.53, 0.61, 0.68, 0.74, 0.8, 0.855, 0.905, 0.955, 1];
const CX = 0.045; // 腕の付け根の中心

export function octopusSkin(c) {
  const Q = SPEC[c.id];
  if (!Q) return null;
  const { body, belly, fin } = c.colors;
  const pale = c.mark ?? mix(body, belly, 0.55);
  const f = new Faces();
  const cups = new Faces();
  // 皮膚：暗い網目と淡いまだら。下（口側）へ淡くなる
  const tone = (p, side = 0) => {
    const b = blotch(p, 0.052);
    const h = hash3(p.x * 9, p.y * 9, p.z * 9 + 0.2);
    const col = b < 0.42 ? mix(body, fin, 0.35 + 0.4 * h) : b > 0.6 ? mix(body, pale, 0.16 + 0.5 * h * h) : mix(body, fin, 0.3 * h);
    return side > 0.72 ? mix(col, belly, 0.85) : side > 0.55 ? mix(col, belly, 0.4) : col;
  };

  // ---- 腕：付け根から山なりに下り、海底を曲がりながら伸びて、先を巻く ----
  const paths = ARMS.map(([deg, bend, curl, lift, len], q) => {
    const N = 90;
    const pts = [V(CX + Math.cos(deg * D) * 0.05, 0.105, Math.sin(deg * D) * 0.05)];
    for (let i = 1; i <= N; i++) {
      const t = i / N;
      const a = deg * D + bend * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.34 * Math.sin(t * 8.5 + q * 2.1) * Math.min(1, t * 5) + curl * Math.max(0, (t - 0.56) / 0.44) ** 1.7;
      const p = pts[i - 1].clone();
      p.x += (Math.cos(a) * Q.L * len) / N;
      p.z += (Math.sin(a) * Q.L * len) / N;
      pts.push(p);
    }
    const R = (t) => Q.r * (1 - 0.94 * t ** 1.02);
    const P = T.map((t) => {
      const p = pts[Math.round(t * N)].clone();
      const drop = Math.exp(-((t / 0.17) ** 2));
      p.y = R(t) * 0.86 + 0.066 * drop + 0.012 * Math.sin(t * 13 + q) ** 2 * (t > 0.3 && t < 0.7 ? 1 : 0) + lift * Math.max(0, (t - 0.3) / 0.7) ** 1.5;
      return p;
    });
    return { P, r: T.map(R), curl };
  });
  paths.forEach(({ P, r, curl }) => {
    // 口側は下。先へ行くほど、巻いた外側へ向いて吸盤が見える
    const oral = P.map((p, j) => {
      const d = P[Math.min(P.length - 1, j + 1)].clone().sub(P[Math.max(0, j - 1)]).setY(0).normalize();
      const w = Math.max(0, (T[j] - 0.34) / 0.66);
      const out = V(d.z, 0, -d.x).multiplyScalar(curl > 0 ? 1 : -1);
      return V(0, -1, 0).multiplyScalar(1 - w * 0.9).addScaledVector(out, w * 1.25);
    });
    arm(f, cups, { P, r, oral, skin: tone, cups: { from: 0.22, to: 0.88, n: 11, size: Q.cup, hex: mix(belly, 0xffffff, 0.35) } });
  });

  // ---- 傘膜：となり合う腕のあいだ ----
  const at = (a, t) => {
    let i = 0;
    while (i < T.length - 2 && T[i + 1] < t) i++;
    const w = (t - T[i]) / (T[i + 1] - T[i]);
    return lerpV(a.P[i], a.P[i + 1], w);
  };
  for (let q = 0; q < 8; q++) {
    const [A, B] = [paths[q], paths[(q + 1) % 8]];
    const pt = (i, j) => {
      const u = i / 4;
      const t = (0.02 + (Q.web * j) / 3) * (1 - 0.42 * Math.sin(Math.PI * u) ** 0.8 * (j / 3));
      const p = lerpV(at(A, t), at(B, t), u);
      p.y = Math.max(0.006, p.y + (0.012 - 0.024 * (j / 3)) * Math.sin(Math.PI * u) * 1.2);
      return p;
    };
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
      const [a, b, d, e] = [pt(i, j), pt(i + 1, j), pt(i, j + 1), pt(i + 1, j + 1)];
      for (const tri of (i + j) % 2 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]]) { const g = tri[0].clone().add(tri[1]).add(tri[2]).divideScalar(3); f.tri(...tri, mix(tone(g), j === 2 ? pale : body, 0.3), V(g.x - CX, 0.35, g.z)); }
    }
  }

  // ---- 頭：腕の付け根から盛り上がる。目の所で横へ張る ----
  const HN = 16;
  const HEAD = [[0.232, 0.02, 0.026, 0.024], [0.224, 0.024, 0.052, 0.052], [0.2, 0.03, 0.07, 0.076], [0.168, 0.036, 0.076, 0.08], [0.138, 0.042, 0.08, 0.079], [0.108, CX, 0.1, 0.1], [0.08, CX, 0.118, 0.118]];
  rings(f, HEAD.map(([y, x, rx, rz], j) => Array.from({ length: HN }, (_, i) => {
    const a = (i / HN) * Math.PI * 2;
    const k = 1 + (j > 4 ? 0.07 * Math.cos(a * 8 - 1.2) : 0);
    return V(x + Math.cos(a) * rx * k, y, Math.sin(a) * rz * k);
  })), (p) => tone(p), { end: false });

  // ---- 外套：頭の後ろのくびれから、後ろへふくらむ袋 ----
  const MN = 14;
  const M = Q.mantle;
  const ring = (u, deg, lift = 0) => { // u：0 くびれ → 1 後ろの端
    const v = Math.min(M.length - 1.001, u * (M.length - 1));
    const i = Math.floor(v);
    const [x, y, w, h] = M[i].map((s, k) => s + (M[i + 1][k] - s) * (v - i));
    const a = deg * D;
    const k = 1 + Q.fold * Math.cos(a * 7) * Math.sin(Math.PI * Math.min(1, u * 1.1)) + 0.02 * Math.sin(u * 17 + a * 3);
    return V(x, y + Math.cos(a) * (h * k + lift) * (Math.cos(a) < 0 ? 0.86 : 1), Math.sin(a) * (w * k + lift));
  };
  const us = [0, 0.13, 0.25, 0.37, 0.5, 0.62, 0.74, 0.84, 0.93, 1];
  rings(f, us.map((u) => Array.from({ length: MN }, (_, i) => ring(u, (i / MN) * 360))), (p, j, i) => {
    const under = Math.abs(((i + 0.5) / MN) * 360 - 180) < 50;
    const col = tone(p, under ? 0.6 : 0);
    return Q.fold > 0.05 && i % 2 ? mix(col, fin, 0.3) : col;
  });
  for (const [u, deg] of Q.warts) {
    const p = ring(u, deg, -0.002);
    const n = ring(u, deg, 0.01).sub(p).normalize().add(V(-0.25, 0.2, 0)).normalize();
    papilla(f, p, n, Q.wart[0], Q.wart[1], mix(body, pale, 0.12), { k: 5, flat: Q.wart[2], tip: mix(body, pale, 0.42) });
  }

  // ---- 漏斗：外套の口の左わきから前へのぞく ----
  const F = [[-0.02, 0.135, 0.062, 0.022], [0.012, 0.128, 0.084, 0.018], [0.038, 0.13, 0.1, 0.012]];
  rings(f, F.map(([x, y, z, r]) => Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return V(x + Math.sin(a) * r * 0.5, y + Math.cos(a) * r, z - Math.sin(a) * r * 0.8); })), (p, j) => mix(tone(p), belly, 0.45 + j * 0.15));

  // ---- 目：頭の上の両脇に盛り上がる。横長の黒いひとみ。上に皮膚の突起 ----
  const parts = [];
  for (const s of [-1, 1]) {
    const E = V(0.034, 0.21, s * 0.062);
    const n = V(0.1, 0.32, s).normalize();
    const r = Q.eye;
    parts.push(eyeRings(E, n, [[r * 1.55, -r * 0.7, mix(body, fin, 0.35)], [r * 1.18, r * 0.42, (i) => (i % 2 ? body : mix(body, pale, 0.4))], [r * 0.78, r * 0.72, mix(0xb98f4c, body, 0.3)], [r * 0.6, r * 0.8, mix(0xc9a261, body, 0.25)]], { k: 10 }));
    const e1 = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const e2 = n.clone().cross(e1);
    const o = E.clone().addScaledVector(n, r * 0.96);
    const q = (a, b) => o.clone().addScaledVector(e2, a * r * 0.56).addScaledVector(e1, b * r * 0.2);
    const [a, b, d, e] = [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)];
    f.tri(a, b, d, 0x0b0c10, n);
    f.tri(a, d, e, 0x0b0c10, n);
    for (const [dx, h] of Q.brow) papilla(f, V(E.x + dx, E.y + r * 0.95, E.z - s * r * 0.15), V(-0.2, 1, s * 0.25).normalize(), h * 0.55, h * 1.1, mix(body, fin, 0.15), { k: 4, tip: mix(body, pale, 0.3), flat: Math.max(0.5, Q.wart[2]) });
  }
  return [f.build(true), cups.build(true), ...parts].map((g) => { g.userData.photo = true; return g; });
}
