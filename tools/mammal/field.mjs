/**
 * 四足の哺乳類を作る道具 1：骨と筋肉の「かたまり」を、なめらかに溶け合わせた立体（距離の場）。
 * かたまりは関数 d(x, y, z)（外が正・中が負。単位は全長 1）。左右対称なので z は |z| で渡し、左半分だけを書く。
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);

/**
 * 筋肉・骨：関節 a から b へ伸びる太さの変わる棒。ra・rb は両端の半径、belly は中ほどのふくらみ、flat は左右（z）のつぶし（1 で丸い）
 */
export function muscle(a, b, ra, rb = ra, { belly = 0, flat = 1 } = {}) {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L2 = dx * dx + dy * dy + dz * dz || 1e-9;
  return (x, y, z) => {
    const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / L2);
    const [qx, qy, qz] = [x - a[0] - dx * t, y - a[1] - dy * t, (z - a[2] - dz * t) / flat];
    return (Math.hypot(qx, qy, qz) - (ra + (rb - ra) * t + belly * 4 * t * (1 - t))) * Math.min(1, flat);
  };
}

/** だ円体：中心 c、半径 r [前後, 上下, 左右]、pitch は横から見た傾き（度。+ で前が上がる）、yaw は上から見た傾き（+ で前が外へ） */
export function ball(c, r, { pitch = 0, yaw = 0 } = {}) {
  const [cp, sp, cy, sy] = [Math.cos(pitch * Math.PI / 180), Math.sin(pitch * Math.PI / 180), Math.cos(yaw * Math.PI / 180), Math.sin(yaw * Math.PI / 180)];
  return (x, y, z) => {
    const [X, Y, Z] = [x - c[0], y - c[1], z - c[2]];
    const x1 = X * cy + Z * sy; const z1 = -X * sy + Z * cy;
    const [u, v, w] = [x1 * cp + Y * sp, -x1 * sp + Y * cp, z1];
    const k0 = Math.hypot(u / r[0], v / r[1], w / r[2]);
    const k1 = Math.hypot(u / (r[0] * r[0]), v / (r[1] * r[1]), w / (r[2] * r[2]));
    return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  };
}

/** かたまりの組。list：[かたまり, 溶け合う幅 k]（1つ目の k は使わない）。cut を付けると、くぼみとして削る */
export function group(list) {
  return (x, y, z) => {
    let d = Infinity;
    for (const [f, k, cut] of list) {
      const e = f(x, y, z);
      if (d === Infinity) d = e;
      else d = cut ? smax(d, -e, k) : smin(d, e, k);
    }
    return d;
  };
}

/** 面の向き（外向きの単位ベクトル）と、面の上への引き寄せ */
export function gradient(F, p, e = 5e-4) {
  const g = [F(p[0] + e, p[1], p[2]) - F(p[0] - e, p[1], p[2]), F(p[0], p[1] + e, p[2]) - F(p[0], p[1] - e, p[2]), F(p[0], p[1], p[2] + e) - F(p[0], p[1], p[2] - e)];
  const l = Math.hypot(...g) || 1e-9;
  return { n: g.map((v) => v / l), len: l / (2 * e) };
}
export function project(F, p, steps = 4, flatZ = false) {
  let q = [...p];
  for (let i = 0; i < steps; i++) {
    const { n, len } = gradient(F, q);
    if (flatZ) { n[2] = 0; const l = Math.hypot(n[0], n[1]) || 1; n[0] /= l; n[1] /= l; }
    const d = clamp(F(...q) / Math.max(0.3, len), -0.02, 0.02);
    q = q.map((v, k) => v - n[k] * d);
    if (flatZ) q[2] = 0;
  }
  return q;
}
/** 外から光線を当てて、面に当たった所（目・くちびるの線などを置く）。o から d の向きへ */
export function cast(F, o, d) {
  const l = Math.hypot(...d);
  let t = 0;
  for (let i = 0; i < 400; i++) {
    const p = o.map((v, k) => v + (d[k] / l) * t);
    const e = F(...p);
    if (e < 1e-5) return p;
    t += Math.max(1e-4, e * 0.5);
  }
  throw new Error('面に当たらない');
}

/** なめらかに結ぶ（行き過ぎない3次）。P = [[x, 値…], …] */
export function curve(P, k) {
  const n = P.length; const X = P.map((p) => p[0]); const Y = P.map((p) => p[k]);
  const s = X.slice(1).map((x, i) => (Y[i + 1] - Y[i]) / (x - X[i]));
  const m = X.map((_, i) => (i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i])));
  return (x) => {
    if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1];
    let i = 0; while (x > X[i + 1]) i++;
    const h = X[i + 1] - X[i]; const u = (x - X[i]) / h; const v = 1 - u;
    return (1 + 2 * u) * v * v * Y[i] + u * v * v * h * m[i] + u * u * (3 - 2 * u) * Y[i + 1] - u * u * v * h * m[i + 1];
  };
}
/** 断面を並べた立体（頭）。行 = [前後 u, 上の線, 下の線, 半幅, いちばん広い高さ, 角ばり（2 = だ円、大きいほど箱）]。(u, v 上, w 外) で聞く */
export function loft(rows) {
  const [top, low, half, mid, pow] = [1, 2, 3, 4, 5].map((k) => curve(rows, k)); const [u0, u1] = [rows[0][0], rows[rows.length - 1][0]];
  return (u, v, w) => {
    const c = Math.min(u1, Math.max(u0, u)); const m = mid(c); const dv = v - m; const e = pow(c); const r = Math.hypot(dv, w);
    const a = Math.abs(w) / half(c); const b = Math.abs(dv) / (dv > 0 ? top(c) - m : m - low(c)); const q = (a ** e + b ** e) ** (1 / e);
    const d = q < 1e-5 ? -Math.min(half(c), top(c) - m, m - low(c)) : r - r / q;
    return u === c ? d : Math.hypot(Math.max(0, d), u - c);
  };
}
