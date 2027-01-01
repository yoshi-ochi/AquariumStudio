/**
 * 自由形の水槽（polyTank.js）の内側の判定。pts = [[x, z], ...]（水槽ローカル、m）。
 * L字などの凹んだ形でも、輪郭を囲む箱ではなく輪郭そのものの内側に収める。
 */

/** 点が多角形の内側か（偶奇判定） */
export function inPoly(pts, x, z) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i];
    const [xj, zj] = pts[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** 輪郭上でいちばん近い点と、その辺の内向きの法線 */
function nearestEdge(pts, x, z) {
  let best = null;
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % pts.length];
    sign += x0 * z1 - x1 * z0;
  }
  const s = sign >= 0 ? 1 : -1; // 向き（反時計回りなら左が内側）
  for (let i = 0; i < pts.length; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % pts.length];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const l2 = dx * dx + dz * dz || 1e-9;
    const t = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / l2));
    const qx = x0 + dx * t;
    const qz = z0 + dz * t;
    const d = Math.hypot(x - qx, z - qz);
    if (!best || d < best.d) {
      const l = Math.sqrt(l2);
      best = { d, qx, qz, nx: (-dz / l) * s, nz: (dx / l) * s, tip: t === 0 || t === 1 };
    }
  }
  return best;
}

/** 内側で、どの辺からも margin 以上離れているか */
export function inPolyMargin(pts, x, z, margin = 0) {
  return inPoly(pts, x, z) && (margin <= 0 || nearestEdge(pts, x, z).d >= margin);
}

/** p（{x, z}）を内側（辺から margin 以上）へ寄せる。細くて入らないところは輪郭のすぐ内側 */
export function clampPoly(pts, p, margin = 0) {
  for (let k = 0; k < 4; k++) {
    if (inPolyMargin(pts, p.x, p.z, margin)) return p;
    const e = nearestEdge(pts, p.x, p.z);
    // 内角の頂点のそばでは、頂点から離れる向きへ（隣り合う2辺のどちらを選ぶかで位置が飛ばないように）
    if (e.tip && e.d > 1e-6 && inPoly(pts, p.x, p.z)) (e.nx = (p.x - e.qx) / e.d), (e.nz = (p.z - e.qz) / e.d);
    p.x = e.qx + e.nx * margin;
    p.z = e.qz + e.nz * margin;
  }
  if (!inPoly(pts, p.x, p.z)) {
    const e = nearestEdge(pts, p.x, p.z);
    p.x = e.qx + e.nx * 0.005;
    p.z = e.qz + e.nz * 0.005;
  }
  return p;
}

/** 中心 (cx, cz)・半幅 (ax, az) の長方形が、辺から margin 以上離れて内側に収まるか */
function rectFits(pts, cx, cz, ax, az, margin) {
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (!inPolyMargin(pts, cx + sx * ax, cz + sz * az, margin)) return false;
  // 凹んだ角（L字の内角）が長方形に食い込んでいないか
  return !pts.some(([x, z]) => Math.abs(x - cx) < ax + margin && Math.abs(z - cz) < az + margin);
}

/**
 * 縦横比 ax:az の長方形を、内側に収まる大きな大きさで置ける中心を探す。
 * r（乱数）があれば、いちばん大きいものの7割以上に入る候補から選ぶ（L字の両方の腕を使う）。
 * 戻り値 { cx, cz, s }：長方形の半幅は (ax * s, az * s)（s ≤ 1）
 */
export function fitRect(pts, ax, az, margin = 0, r = null) {
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const N = 9;
  const found = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const cx = x0 + ((x1 - x0) * (i + 0.5)) / N;
      const cz = z0 + ((z1 - z0) * (j + 0.5)) / N;
      if (!rectFits(pts, cx, cz, 0, 0, margin)) continue;
      let lo = 0;
      let hi = 1;
      if (rectFits(pts, cx, cz, ax, az, margin)) lo = 1;
      else
        for (let k = 0; k < 10; k++) {
          const mid = (lo + hi) / 2;
          if (rectFits(pts, cx, cz, ax * mid, az * mid, margin)) lo = mid;
          else hi = mid;
        }
      found.push({ cx, cz, s: lo });
    }
  }
  const top = Math.max(0, ...found.map((f) => f.s));
  if (top > 0) {
    const pool = found.filter((f) => f.s >= top * 0.7);
    return r ? pool[Math.floor(r() * pool.length)] : found.find((f) => f.s === top);
  }
  const p = clampPoly(pts, { x: (x0 + x1) / 2, z: (z0 + z1) / 2 }, margin);
  return { cx: p.x, cz: p.z, s: 0 };
}
