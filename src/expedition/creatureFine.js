import * as THREE from 'three';

/**
 * 精密モデル用の道具。細かい格子でなめらかな曲面を作り、頂点ごとに明暗を焼き込む（面ごとの塗り分けはしない）。
 * 使うのは、条件を外して作り込む種だけ（ダンゴウオ：creatureDango.js）。
 */
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
export const add = (p, q, k = 1) => p.map((v, i) => v + q[i] * k);
export const sub = (p, q) => p.map((v, i) => v - q[i]);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => {
  const m = Math.hypot(...v) || 1;
  return v.map((c) => c / m);
};

const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** なめらかな乱れ（0〜1）。皮膚のむら・斑点に使う */
export function noise3(x, y, z) {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = [x - ix, y - iy, z - iz].map((t) => t * t * (3 - 2 * t));
  const at = (dx, dy, dz) => hash(ix + dx, iy + dy, iz + dz);
  const x00 = lerp(at(0, 0, 0), at(1, 0, 0), f[0]);
  const x10 = lerp(at(0, 1, 0), at(1, 1, 0), f[0]);
  const x01 = lerp(at(0, 0, 1), at(1, 0, 1), f[0]);
  const x11 = lerp(at(0, 1, 1), at(1, 1, 1), f[0]);
  return lerp(lerp(x00, x10, f[1]), lerp(x01, x11, f[1]), f[2]);
}
export const fbm = (x, y, z) => noise3(x, y, z) * 0.5 + noise3(x * 2.03 + 5.1, y * 2.03, z * 2.03) * 0.3 + noise3(x * 4.1, y * 4.1 + 9.2, z * 4.1) * 0.2;

/** 点列 P（各点は同じ長さの配列）を、媒介変数 T でなめらかに結ぶ（端の傾き m0・m1 は省くと片側の差分） */
export function curve(P, T, m0, m1) {
  const n = P.length;
  const slope = (a, b, h) => a.map((v, i) => (v - b[i]) / h);
  const M = P.map((_, i) => (i === 0 ? m0 ?? slope(P[1], P[0], T[1] - T[0]) : i === n - 1 ? m1 ?? slope(P[n - 1], P[n - 2], T[n - 1] - T[n - 2]) : slope(P[i + 1], P[i - 1], T[i + 1] - T[i - 1])));
  return (t) => {
    let k = 0;
    while (k < n - 2 && t > T[k + 1]) k++;
    const h = T[k + 1] - T[k];
    const u = clamp((t - T[k]) / h);
    const [u2, u3] = [u * u, u * u * u];
    const [a, b, c, d] = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, -2 * u3 + 3 * u2, u3 - u2];
    return P[k].map((v, i) => a * v + b * h * M[k][i] + c * P[k + 1][i] + d * h * M[k + 1][i]);
  };
}
/** 等間隔の番号を媒介変数にした curve */
export const spline = (P, m0, m1) => curve(P, P.map((_, i) => i), m0, m1);

const LIGHT = unit([0.3, 0.86, 0.42]);
const tmp = new THREE.Color();

/** 面をためて BufferGeometry にする。座標は設計用の単位で受け取り、toModel でモデル座標へ直す */
export class Fine {
  pos = [];
  col = [];
  fin = [];
  ft = [];

  constructor(toModel) {
    this.map = toModel;
  }

  /** 明暗：上から斜めの光。左右は同じ明るさにし、下を向く面は少し落とす */
  shade(c, n, gain = 1) {
    const w = 0.5 + 0.5 * (n[0] * LIGHT[0] + n[1] * LIGHT[1] + Math.abs(n[2]) * LIGHT[2]);
    let k = (0.66 + 0.44 * w ** 1.3) * gain;
    if (n[1] < 0) k *= 1 + 0.12 * n[1];
    tmp.setRGB(clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k), THREE.SRGBColorSpace);
    return [tmp.r, tmp.g, tmp.b];
  }

  /**
   * 格子の面。pts[i][j] = { p: 位置, c: 地の色 [r,g,b]（sRGB 0〜1）, o: 外向きの目安（省略可）, k: ひれの部位, t: 付け根0→先1, g: 明るさの倍率 }
   * wrap：j 方向を輪にする。法線は格子のとなりの点から求め、頂点ごとに明暗を付ける（なめらかに見える）
   */
  grid(pts, { wrap = false } = {}) {
    const [ni, nj] = [pts.length, pts[0].length];
    const M = pts.map((row) => row.map((v) => this.map(v.p)));
    const J = (j) => (wrap ? (j + nj) % nj : clamp(j, 0, nj - 1));
    const N = M.map((row, i) => row.map((_, j) => {
      const n = cross(sub(M[Math.min(ni - 1, i + 1)][j], M[Math.max(0, i - 1)][j]), sub(M[i][J(j + 1)], M[i][J(j - 1)]));
      const m = Math.hypot(...n);
      return m > 1e-14 ? n.map((c) => c / m) : null;
    }));
    // 向きをそろえる：外向きの目安（o）と合う向きに、格子全体をまとめて裏返す
    let sign = 0;
    pts.forEach((row, i) => row.forEach((v, j) => {
      if (v.o && N[i][j]) sign += dot(N[i][j], [-v.o[0], -v.o[1], v.o[2]]);
    }));
    if (sign < 0) N.forEach((row) => row.forEach((n) => n && n.forEach((c, k) => (n[k] = -c))));
    // 輪が1点に集まる所（極）は、となりの輪の法線の平均にする
    N.forEach((row, i) => row.forEach((n, j) => {
      if (n) return;
      const near = [N[i - 1], N[i + 1]].filter(Boolean).flat().filter(Boolean);
      row[j] = near.length ? unit(near.reduce((s, q) => add(s, q), [0, 0, 0])) : [0, 1, 0];
    }));
    const C = pts.map((row, i) => row.map((v, j) => this.shade(v.c, N[i][j], v.g ?? 1)));
    const put = (i, j) => {
      this.pos.push(...M[i][j]);
      this.col.push(...C[i][j]);
      this.fin.push(pts[i][j].k ?? 0);
      this.ft.push(pts[i][j].t ?? 0);
    };
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < (wrap ? nj : nj - 1); j++) {
      const j1 = J(j + 1);
      put(i, j); put(i + 1, j); put(i + 1, j1);
      put(i, j); put(i + 1, j1); put(i, j1);
    }
  }

  /**
   * 管（中心線 path、半径 rad[i] または [幅方向, 厚み方向]）。colorOf(i, j) が地の色を返す。両端は rad を 0 にすると閉じる。
   * side：断面の幅方向の目安（省くと自動）。k・tOf：ひれの部位と、付け根0→先1
   */
  tube(path, rad, colorOf, { seg = 8, side = null, k = 0, tOf = null, gain = 1 } = {}) {
    let b1 = null;
    const rows = path.map((p, i) => {
      const t = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
      const ref = b1 ?? side ?? (Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
      b1 = unit(sub(ref, t.map((c) => c * dot(ref, t))));
      const b2 = cross(t, b1);
      const [rx, ry] = Array.isArray(rad[i]) ? rad[i] : [rad[i], rad[i]];
      return Array.from({ length: seg }, (_, j) => {
        const a = (j / seg) * Math.PI * 2;
        const o = add(b1.map((c) => c * Math.cos(a) * rx), b2, Math.sin(a) * ry);
        return { p: add(p, o), o, c: colorOf(i, j), k, t: tOf ? tOf(i) : 0, g: gain };
      });
    });
    this.grid(rows, { wrap: true });
  }

  /** 球の一部（中心 c、軸 axis の向きに phiMax まで）。colorOf(phi, theta, 点) が地の色を返す */
  dome(c, axis, R, phiMax, colorOf, { rings = 10, seg = 24, squash = 1, gain = 1 } = {}) {
    const ax = unit(axis);
    const e1 = unit(cross(ax, Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const e2 = cross(ax, e1);
    const rows = Array.from({ length: rings + 1 }, (_, i) => {
      const phi = (phiMax * i) / rings;
      return Array.from({ length: seg }, (_, j) => {
        const th = (j / seg) * Math.PI * 2;
        const o = add(add(ax.map((v) => v * Math.cos(phi) * R * squash), e1, Math.sin(phi) * Math.cos(th) * R), e2, Math.sin(phi) * Math.sin(th) * R);
        return { p: add(c, o), o, c: colorOf(phi, th, o), g: gain };
      });
    });
    this.grid(rows, { wrap: true });
  }

  /** baked：明暗を焼き込み済み（creatureBuilder は面ごとの塗り分けをしない） */
  toGeometry(userData = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aFin', new THREE.Float32BufferAttribute(this.fin, 1));
    g.setAttribute('aFinT', new THREE.Float32BufferAttribute(this.ft, 1));
    Object.assign(g.userData, { baked: true }, userData);
    return g;
  }
}
