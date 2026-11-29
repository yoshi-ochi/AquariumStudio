import * as THREE from 'three';

/**
 * ドーリス類の外套に貼る模様の部品。面からわずかに浮かせた薄い面で描く（体の面の色分けでは出せない線・斑）。
 * face・dab・line は、体の面（四角）を基準にする。marks は、外套の面の上の点 P(a, k) を基準にする
 * （a：前を 0 とする向き、k：中心 0 → ふち 1）。
 */
const rnd = (i, row) => (((Math.sin(i * 12.9898 + row * 78.233) * 43758.5453) % 1) + 1) % 1;

/** 体の面（四角 A0-A1-B1-B0）の上の点を返す関数。u は A0→A1、t は A→B。面からわずかに浮かせる。.n は面の外向きの向き */
export function face([A0, A1, B0, B1]) {
  const n = new THREE.Vector3().crossVectors(A1.clone().sub(A0), B0.clone().sub(A0)).normalize();
  if (n.y < 0) n.negate();
  const at = (u, t) => A0.clone().lerp(A1, u).lerp(B0.clone().lerp(B1, u), t).addScaledVector(n, 0.003);
  at.n = n;
  return at;
}

/** 体の面に貼る丸い斑（半径 r。面からはみ出すぶんは縮める）。sides = 6 で六角（三角形4枚）、4 でひし形（2枚） */
export function dab(out, q, u, t, r, hex, sides = 6) {
  const at = face(q);
  const du = Math.min(r / at(0, t).distanceTo(at(1, t)), u, 1 - u);
  const dt = Math.min(r / at(u, 0).distanceTo(at(u, 1)), t, 1 - t);
  const ring = Array.from({ length: sides }, (_, k) => at(u + Math.cos((k / sides) * Math.PI * 2) * du, t + Math.sin((k / sides) * Math.PI * 2) * dt));
  for (let k = 1; k < sides - 1; k++) out.push([ring[0], ring[k], ring[k + 1], hex]);
}

/** 体の面に貼る細い線（面の中の2点を結ぶ。半幅 w） */
export function line(out, q, [u0, t0], [u1, t1], w, hex) {
  const at = face(q);
  const [a, b] = [at(u0, t0), at(u1, t1)];
  const s = new THREE.Vector3().crossVectors(at.n, b.clone().sub(a)).normalize().multiplyScalar(w);
  out.push([a.clone().add(s), b.clone().add(s), b.clone().sub(s), hex], [a.clone().add(s), b.clone().sub(s), a.clone().sub(s), hex]);
}

/**
 * 外套の面に、線（stripes）と斑（dots）を描く。
 *   stripes：[k, 色, 半幅, a0, a1, { wob: [振れ, 回数, ずれ], dash: [周期, 描く数], n: 分割 }]
 *     k > 0 … ふちと平行な弧（a0〜a1。左右対称に2本。a1 − a0 が一周なら輪1本）
 *     k = 0 … 背の中央の線（a0 = 前の端、a1 = 後ろの端。中心からの割合 −1〜1）
 *   dots：{ hex, r, n, k: [内, 外], halo: [色, 半径], raise: 盛り上がり, seed }　うずまき状に均等に散らす
 */
export function marks(out, S, P) {
  const frame = (a, k) => {
    const p = P(a, k);
    const ta = P(a + 0.03, k).sub(P(a - 0.03, k));
    const tk = P(a, Math.min(1, k + 0.03)).sub(P(a, Math.max(0.001, k - 0.03)));
    if (ta.lengthSq() < 1e-9) ta.set(-Math.sin(a), 0, Math.cos(a));
    const n = new THREE.Vector3().crossVectors(tk, ta).normalize();
    if (n.y < 0) n.negate();
    ta.normalize();
    return { p, n, ta, b: new THREE.Vector3().crossVectors(n, ta) };
  };
  const spot = (a, k, r, hex, d, raise = 0) => {
    const f = frame(a, k);
    const ring = Array.from({ length: 6 }, (_, i) => f.p.clone().addScaledVector(f.ta, Math.cos(i * 1.0472) * r).addScaledVector(f.b, Math.sin(i * 1.0472) * r).addScaledVector(f.n, d));
    if (!raise) for (let i = 1; i < 5; i++) out.push([ring[0], ring[i], ring[i + 1], hex]);
    else {
      const top = f.p.clone().addScaledVector(f.n, d + raise);
      for (let i = 0; i < 6; i++) out.push([ring[i], ring[(i + 1) % 6], top, hex]);
    }
  };
  const ribbon = (pts, w, hex, dash) => {
    const edge = pts.map(([a, k], j) => {
      const f = frame(a, k);
      const [q0, q1] = [pts[Math.max(0, j - 1)], pts[Math.min(pts.length - 1, j + 1)]];
      const t = P(q1[0], q1[1]).sub(P(q0[0], q0[1])).normalize();
      const s = new THREE.Vector3().crossVectors(f.n, t).normalize().multiplyScalar(w);
      const o = f.p.addScaledVector(f.n, 0.0045);
      return [o.clone().add(s), o.clone().sub(s)];
    });
    for (let j = 0; j < edge.length - 1; j++) {
      if (dash && j % dash[0] >= dash[1]) continue;
      out.push([edge[j][0], edge[j + 1][0], edge[j + 1][1], hex], [edge[j][0], edge[j + 1][1], edge[j][1], hex]);
    }
  };
  for (const [k, hex, w, a0, a1, o = {}] of S.stripes ?? []) {
    const n = o.n ?? 14;
    const [wa, wf, wp] = o.wob ?? [0, 0, 0];
    if (k === 0) {
      ribbon(Array.from({ length: n + 1 }, (_, j) => {
        const t = a0 + ((a1 - a0) * j) / n;
        return [t >= 0 ? wa * Math.sin(j * wf + wp) : Math.PI + wa * Math.sin(j * wf + wp), Math.max(0.001, Math.abs(t))];
      }), w, hex, o.dash);
      continue;
    }
    const loop = a1 - a0 > 6.2;
    for (const s of loop ? [1] : [1, -1]) {
      ribbon(Array.from({ length: n + 1 }, (_, j) => {
        const a = a0 + ((a1 - a0) * j) / n;
        return [s * a, k + wa * Math.sin(a * wf + wp + s)];
      }), w, hex, o.dash);
    }
  }
  for (const d of Array.isArray(S.dots) ? S.dots : []) { // サラサウミウシの dots: true は creatureSlugDoris.js の点（別物）
    const [k0, k1] = d.k ?? [0.12, 0.8];
    for (let j = 0; j < d.n; j++) {
      const k = Math.sqrt(k0 * k0 + ((k1 * k1 - k0 * k0) * (j + 0.5)) / d.n);
      const a = j * 2.39996 + (d.seed ?? 0);
      const r = d.r * (0.8 + 0.4 * rnd(j, d.seed ?? 0));
      if (d.halo) spot(a, k, d.halo[1] * (0.85 + 0.3 * rnd(j, 3)), d.halo[0], 0.003);
      spot(a, k, r, d.hex, d.halo ? 0.0048 : 0.004, d.raise);
    }
  }
}
