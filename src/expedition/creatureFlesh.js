import { V } from './creatureZone.js';

/**
 * 肉付けの部品：楕円体のかたまり（額・あご・腹・肩…）をなめらかにつないで、1枚の皮にする。
 * 1本の軸に輪切りを並べる作り方では出ない、鈍い顔・張り出したあご袋・肩のふくらみを作る。
 * かたまりは [x, y, z, rx, ry, rz]。左右対称なので z は 0 以上で書き、k はつなぎ目の丸み。
 */
export function flesh(masses, k = 0.04) {
  /** 皮までのおよその距離（中が負） */
  const d = (x, y, z) => {
    let out = 1e3;
    const w = Math.abs(z);
    for (const [cx, cy, cz, rx, ry, rz] of masses) {
      const [a, b, c] = [x - cx, y - cy, w - cz];
      const k0 = Math.hypot(a / rx, b / ry, c / rz);
      const k1 = Math.hypot(a / (rx * rx), b / (ry * ry), c / (rz * rz));
      const e = k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
      const h = Math.max(0, k - Math.abs(out - e)) / k;
      out = Math.min(out, e) - h * h * k * 0.25;
    }
    return out;
  };
  const normal = (p) => {
    const e = 0.002;
    return V(d(p.x + e, p.y, p.z) - d(p.x - e, p.y, p.z), d(p.x, p.y + e, p.z) - d(p.x, p.y - e, p.z), d(p.x, p.y, p.z + e) - d(p.x, p.y, p.z - e)).normalize();
  };
  /** 点 o から向き dir（長さ1）へ、いちばん外の皮まで。外から内へ刻み、見つけた区間を二分する */
  const hit = (o, dir, max = 0.6, steps = 48) => {
    const at = (t) => d(o.x + dir.x * t, o.y + dir.y * t, o.z + dir.z * t);
    let hi = max;
    for (let i = steps - 1; i >= 0; i--) {
      let lo = (max * i) / steps;
      if (at(lo) < 0) {
        for (let j = 0; j < 14; j++) { const m = (lo + hi) / 2; if (at(m) < 0) lo = m; else hi = m; }
        break;
      }
      hi = lo;
    }
    return o.clone().addScaledVector(dir, hi);
  };
  const skin = (p, lift = 0) => { const n = normal(p); return { p: p.clone().addScaledVector(n, lift), n }; };
  return {
    d, normal, hit,
    /** 横から見た位置 (x, y) の皮（side = ±1） */
    side: (x, y, side = 1, lift = 0) => skin(hit(V(x, y, 0), V(0, 0, side), 0.3), lift),
    /** 正面から見た位置 (y, z) の皮。from は中に入っている x */
    front: (y, z, from, lift = 0) => skin(hit(V(from, y, z), V(1, 0, 0), 0.4), lift),
  };
}

/** 面 surf の上の折れ線に沿う細い帯。pts は surf に渡す2つの数、w は幅の列。長い区間は中間の点も皮に沿わせる */
export function skinLine(f, surf, pts, w, hex, lift = 0.003) {
  const P = [];
  pts.forEach((q, i) => {
    if (i && Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 0.042) P.push([surf((q[0] + pts[i - 1][0]) / 2, (q[1] + pts[i - 1][1]) / 2, lift), (w[i] + w[i - 1]) / 2]);
    P.push([surf(q[0], q[1], lift), w[i]]);
  });
  const E = P.map(([{ p, n }, r], i) => {
    const t = P[Math.min(P.length - 1, i + 1)][0].p.clone().sub(P[Math.max(0, i - 1)][0].p).normalize().cross(n).normalize().multiplyScalar(r / 2);
    return [p.clone().add(t), p.clone().sub(t), n];
  });
  for (let i = 0; i < E.length - 1; i++) {
    f.tri(E[i][0], E[i][1], E[i + 1][0], hex(i), E[i][2]);
    f.tri(E[i][1], E[i + 1][1], E[i + 1][0], hex(i), E[i][2]);
  }
}
