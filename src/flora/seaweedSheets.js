import { Unit, V, at, rgb, mix, bead } from './floraKit.js';
import { TAU, limb } from './floraParts.js';
import { swayBy, lean } from './floraBrown.js';

/**
 * 海藻の形の型のうち、面でできたもの（S は高さ m、p は種ごとの値。表は seaweed*Items.js）。
 *   blades … 根元から出る葉（ノリ・アオサ・コンブの仲間・穴や凹凸・筋のある葉）
 *   fan    … 扇形の葉（同心円の縞・放射状の脈・網の縁）
 *   ribbon … 平たい帯が二又に分かれ続ける（アミジグサ・ツノマタなど）
 * 色は 16進（c 主・c2 縁や先）。
 */
export const SHAPES = {
  oval: (t) => Math.sin(Math.PI * (0.07 + t * 0.9)),
  round: (t) => Math.sqrt(Math.max(0.02, 1 - (2 * t - 1.04) ** 2)),
  lance: (t) => Math.sin(Math.PI * (0.08 + t * 0.9)) ** 0.7,
  strap: (t) => Math.min(1, 0.18 + t * 5) * (1 - Math.max(0, t - 0.75) * 2.4),
  wedge: (t) => (0.08 + 0.92 * t ** 0.8) * (t > 0.86 ? 1 - ((t - 0.86) / 0.14) ** 2 * 0.75 : 1),
  drop: (t) => Math.sin(Math.PI * Math.min(0.97, 0.04 + t ** 0.75 * 0.95)),
};

/** 根元の付着根 */
export function foot(u, r, R, color, n = 5) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + r() * 0.6;
    limb(u, [V(0, R * 1.1, 0), V(Math.cos(a) * R * 1.3, 0, Math.sin(a) * R * 1.3)], R * 0.5, R * 0.2, 3, color, { cap: 0.4 });
  }
}

/**
 * 葉1枚を格子で作る。hole(i, j, t, s) が真のます目は作らない。dimple：市松の凹凸（m）。
 * ribs：幅方向 -1〜1 の位置に盛り上がった筋。split：先のほうを中央で裂く（開始の高さ 0〜1）
 */
function panel(u, m, len, width, { nx = 4, ny = 10, shape = SHAPES.oval, ruffle = 0, waves = 3, bend = 0, twist = 0, dimple = 0, ribs = [], ribColor, mid, edge, tip, hole, sway = 0, phase = 0 }) {
  const P = [];
  const C = [];
  for (let j = 0; j <= ny; j++) {
    const t = j / ny;
    const w = (width / 2) * shape(t);
    const a = twist * t;
    for (let i = 0; i <= nx; i++) {
      const s = (i / nx) * 2 - 1;
      const rib = ribs.some((q) => Math.abs(q - s) < 1.01 / nx);
      const x = s * w;
      let z = bend * t * t * len + Math.sin(t * waves * TAU + phase + s * 2.2) * ruffle * Math.abs(s) * Math.min(1, t * 4);
      if (dimple && i > 0 && i < nx && j > 0 && j < ny) z += ((i + j) % 2 ? dimple : -dimple);
      if (rib) z += width * 0.035;
      P.push(V(x * Math.cos(a) - (z - bend * t * t * len) * Math.sin(a), len * t, x * Math.sin(a) + z * Math.cos(a)).applyMatrix4(m));
      let c = mix(mid, edge, Math.abs(s));
      if (tip) c = mix(c, tip, t ** 3);
      if (dimple) c = mix(c, [0, 0, 0], (i + j) % 2 ? 0 : 0.22);
      C.push(rib && ribColor ? ribColor : c);
    }
  }
  const W = nx + 1;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (hole?.(i, j, (j + 0.5) / ny, ((i + 0.5) / nx) * 2 - 1)) continue;
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
    u.tri(P[a], P[b], P[c], [C[a], C[b], C[c]], sway);
    u.tri(P[b], P[d], P[c], [C[b], C[d], C[c]], sway);
  }
}

export function blades(S, r, p) {
  const u = new Unit().shade(S * 0.55, p.ao ?? 0.62);
  const sw = swayBy(S, S * (p.sway ?? 0.1), 1.5);
  const base = rgb(p.c);
  const stem = mix(base, [0, 0, 0], 0.3);
  const sh = S * (p.stipe ?? 0);
  const n = p.n ?? 3;
  foot(u, r, 0.004 + S * 0.012, stem, p.stipe ? 6 : 4);
  if (sh) limb(u, [V(), V(S * 0.006, sh * 0.5, 0), V(0, sh, 0)], (p.stipeR ?? 0.012) * S + 0.0015, (p.stipeR ?? 0.012) * S * 0.7 + 0.001, 6, stem, { cap: 0, sway: sw });
  const [l0, l1] = p.lean ?? [0.1, 0.7];
  for (let k = 0; k < n; k++) {
    const len = (S - sh) * (1 - r() * (p.vary ?? 0.3));
    const width = len * (p.w ?? 0.4);
    const col = rgb(k % 2 && p.c3 ? p.c3 : p.c, 0.92 + r() * 0.16);
    const tilt = l0 + (l1 - l0) * (n > 1 ? r() : 0.2);
    const m = at([0, sh * 0.96, 0], lean(tilt, (k / n) * TAU + r() * 0.8));
    const holes = p.holes;
    const seed = Math.floor(r() * 9973);
    panel(u, m, len, width, {
      nx: p.nx ?? 4,
      ny: p.ny ?? 10,
      shape: SHAPES[p.shape ?? 'oval'],
      ruffle: len * (p.ruffle ?? 0.03),
      waves: p.waves ?? 3,
      bend: (p.bend ?? 0.25) * (0.6 + r() * 0.8),
      twist: p.twist ?? 0,
      dimple: p.dimple ? width * p.dimple : 0,
      ribs: p.ribs,
      ribColor: p.rib ? rgb(p.rib) : null,
      mid: p.mid ? rgb(p.mid) : col,
      edge: p.c2 ? rgb(p.c2) : col,
      tip: p.tip ? rgb(p.tip) : null,
      phase: r() * 6,
      sway: sw,
      hole: (i, j, t, s) => {
        if (p.split && t > p.split && Math.abs(s) < 1.4 / (p.nx ?? 4)) return true;
        if (p.fingers && t > 0.45 && i % p.fingers === p.fingers - 1) return true;
        if (!holes) return false;
        return (Math.imul((i * 73856093) ^ (j * 19349663) ^ (seed * 83492791), 0x2c1b3c6d) >>> 16) % 100 < holes * 100 && !(p.mid && Math.abs(s) < 0.3);
      },
    });
    // 胞子葉（茎の根元の左右に並ぶ小さな葉）
    for (let q = 0; q < (k ? 0 : p.sporo ?? 0); q++) {
      const side = q % 2 ? 1 : -1;
      panel(u, at([0, sh * (0.3 + (q / p.sporo) * 0.6), 0], [0, (q % 2) * 0.4, -side * (0.8 + r() * 0.3), 'YXZ']), S * 0.17, S * 0.04, { nx: 2, ny: 4, mid: col, edge: col, sway: sw });
    }
  }
  return u;
}

export function fan(S, r, p) {
  const u = new Unit().shade(S * 0.6, 0.62);
  const sw = swayBy(S, S * (p.sway ?? 0.07), 1.5);
  const base = rgb(p.c);
  const stem = p.stemC ? rgb(p.stemC) : mix(base, [0, 0, 0], 0.25);
  const n = p.n ?? 3;
  const na = p.na ?? 12;
  const nr = p.nr ?? 6;
  foot(u, r, 0.004 + S * 0.01, stem, 4);
  for (let k = 0; k < n; k++) {
    const sh = S * (p.stipe ?? 0.12) * (0.7 + r() * 0.6);
    const R = (S - sh) * (1 - r() * 0.28);
    const yaw = (k / n) * TAU + r();
    const tilt = n > 1 ? (p.lean ?? 0.35) * (0.4 + r() * 0.9) : 0.08;
    const m = at([0, 0, 0], lean(tilt, yaw));
    limb(u, [V(), V(0, sh * 0.6, 0).applyMatrix4(m), V(0, sh * 1.05, 0).applyMatrix4(m)], S * (p.stipeR ?? 0.012) + 0.001, S * (p.stipeR ?? 0.012) + 0.0008, 4, stem, { cap: 0, sway: sw });
    const arc = (p.arc ?? 2.6) * (0.9 + r() * 0.2);
    const ph = r() * 6;
    const P = [];
    const C = [];
    for (let j = 0; j <= nr; j++) {
      const t = j / nr;
      for (let i = 0; i <= na; i++) {
        const q = i / na;
        const a = (q - 0.5) * arc;
        const rim = R * (1 - (p.round ?? 0.12) * (q - 0.5) ** 2 * 4) * (1 + (p.wavy ?? 0.05) * Math.sin(q * 17 + ph));
        const rho = t * rim;
        const z = (p.cup ?? 0.18) * R * t * t + Math.sin(a * 5 + ph) * R * (p.ruffle ?? 0.02) * t;
        P.push(V(Math.sin(a) * rho, sh + Math.cos(a) * rho, z).applyMatrix4(m));
        let c = mix(mix(base, [0, 0, 0], 0.18 * (1 - t)), p.c2 ? rgb(p.c2) : base, t ** 2);
        if (p.zone && j % 2 === 0 && j > 0) c = mix(c, rgb(p.zone), 0.75);
        if (p.vein && i % 2 === 0) c = mix(c, rgb(p.vein), 0.65);
        C.push(c);
      }
    }
    const W = na + 1;
    for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) {
      if (p.split && j >= nr / 2 && i % p.split === p.split - 1) continue;
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      if (p.net && j >= nr - p.net) {
        for (const [e, f, g, h] of [[a, b, c, d], [a, c, b, d], ...(j === nr - 1 ? [[c, d, a, b]] : [])]) {
          const e2 = P[e].clone().lerp(P[g], 0.2), f2 = P[f].clone().lerp(P[h], 0.2);
          u.tri(P[e], P[f], e2, [C[e], C[f], C[e]], sw);
          u.tri(P[f], f2, e2, [C[f], C[f], C[e]], sw);
        }
        continue;
      }
      u.tri(P[a], P[b], P[c], [C[a], C[b], C[c]], sw);
      u.tri(P[b], P[d], P[c], [C[b], C[d], C[c]], sw);
    }
  }
  return u;
}

export function ribbon(S, r, p) {
  const u = new Unit().shade(S * 0.55, 0.62);
  const sw = swayBy(S, S * (p.sway ?? 0.09), 1.5);
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const n = p.n ?? 4;
  const depth = p.depth ?? 3;
  const open = p.open ?? 0.45;
  const step = S / (depth + 0.7);
  u.add(SEED, c0, at([0, 0.002, 0], V(0, 1, 0), 0.004 + S * 0.012));
  for (let f = 0; f < n; f++) {
    const m = at([(r() - 0.5) * 0.008, 0, (r() - 0.5) * 0.008], lean(0.1 + r() * (p.lean ?? 0.6), (f / n) * TAU + r()));
    const curve = (r() - 0.3) * (p.bend ?? 0.35);
    const Z = (y) => curve * (y / S) ** 2 * S;
    const seg = (x, y, ang, width, d) => {
      const L = step * (0.8 + r() * 0.4) * (d ? 1 : 1.2);
      const x1 = x + Math.sin(ang) * L;
      const y1 = y + Math.cos(ang) * L;
      const w1 = width * (p.taper ?? 0.9);
      const nx = Math.cos(ang), ny = -Math.sin(ang);
      const col = mix(c0, c1, d / (depth + 1));
      const col2 = mix(c0, c1, (d + 1) / (depth + 1));
      const margin = p.margin ? rgb(p.margin) : null;
      const rows = [0, 0.5, 1].map((t, k) => {
        const cx = x + (x1 - x) * t, cy = y + (y1 - y) * t;
        const w = (width + (w1 - width) * t) * (k === 1 ? p.belly ?? 1.08 : 1);
        const wz = k === 1 ? (p.ruffle ?? 0) * S : 0;
        return [-1, 0, 1].map((s) => V(cx + nx * s * w, cy + ny * s * w, Z(cy) + wz * s + (s ? 0 : (p.rib ? width * 0.45 : 0))).applyMatrix4(m));
      });
      const mid = p.rib ? rgb(p.rib) : col;
      for (let k = 0; k < 2; k++) {
        const ka = k ? col2 : col, kb = k ? col2 : mix(col, col2, 0.5);
        for (const s of [0, 1]) {
          const [a, b, c, e] = [rows[k][s], rows[k][s + 1], rows[k + 1][s], rows[k + 1][s + 1]];
          const side = (ca) => [s === 0 ? margin ?? ca : mid, s === 0 ? mid : margin ?? ca];
          const [la, ra] = side(ka), [lb, rb] = side(kb);
          u.tri(a, b, c, [la, ra, lb], sw);
          u.tri(b, e, c, [ra, rb, lb], sw);
        }
      }
      if (d >= depth) {
        const end = V(x1, y1, Z(y1)).applyMatrix4(m);
        if (p.swell) u.add(SEED, rgb(p.swell), at(end, V(0, 1, 0), [w1 * 1.9, w1 * 2.6, w1 * 1.5]), sw);
        else {
          const top = V(x1 + Math.sin(ang) * w1 * 1.8, y1 + Math.cos(ang) * w1 * 1.8, Z(y1)).applyMatrix4(m);
          u.tri(rows[2][0], rows[2][2], top, [margin ?? col2, margin ?? col2, col2], sw);
        }
        return;
      }
      for (const s of [-1, 1]) seg(x1, y1, ang * 0.7 + s * open * (0.8 + r() * 0.4), w1, d + 1);
    };
    seg(0, 0, (r() - 0.5) * 0.3, (S * (p.w ?? 0.05)) / 2, 0);
  }
  return u;
}

const SEED = bead();
export { panel };
