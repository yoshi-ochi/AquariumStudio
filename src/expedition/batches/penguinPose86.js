/**
 * 泳ぐ姿勢（../creatureSoftPenguinWild.js の straighten の写し。元は公開されていない）：断面 neck 番から先の首と、tail 番から後ろの尾の背骨を、
 * 体の軸（+Y）に沿ってまっすぐ伸ばす。断面は同じ形のまま間隔も保って並べ直すので、首の太い種でもうなじが折れない
 */
export function straighten(secs, neck, tail) {
  const frame = (u) => {
    const i = Math.min(secs.length - 2, Math.floor(u));
    const [bx, by, vx, vy] = secs[i].map((v, k) => v + (secs[i + 1][k] - v) * (u - i));
    return { x: (bx + vx) / 2, y: (by + vy) / 2, a: Math.atan2(vx - bx, by - vy), l: Math.hypot(vx - bx, vy - by) };
  };
  const chain = (from, to) => {
    const n = Math.round(Math.abs(to - from) * 8);
    const A = Array.from({ length: n + 1 }, (_, i) => frame(from + ((to - from) * i) / n));
    const B = [A[0]];
    for (let i = 1; i <= n; i++) {
      const [p, q] = [A[i - 1], A[i]];
      const a = A[0].a + (Math.PI / 2 - A[0].a) * Math.min(1, i / Math.min(24, n));
      const turn = (B[i - 1].a + a - p.a - q.a) / 2;
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      B.push({ x: B[i - 1].x + dx * Math.cos(turn) - dy * Math.sin(turn), y: B[i - 1].y + dx * Math.sin(turn) + dy * Math.cos(turn), a });
    }
    return { A, B, way: Math.sign(to - from) };
  };
  const chains = [chain(neck, secs.length - 1), chain(tail, 0)];
  const past = (p, f) => (p.x - f.x) * Math.cos(f.a) + (p.y - f.y) * Math.sin(f.a);
  return (p) => {
    const c = chains.find(({ A, way }) => past(p, A[0]) * way > 0);
    if (!c) return; // 胴は動かさない
    let k = 0;
    let near = Infinity;
    c.A.forEach((f, i) => {
      const d = Math.abs(past(p, f)) * 10 + Math.max(0, Math.hypot(p.x - f.x, p.y - f.y) - f.l * 0.5);
      if (d < near) (near = d), (k = i);
    });
    const [f, g] = [c.A[k], c.B[k]];
    const [dx, dy, t] = [p.x - f.x, p.y - f.y, g.a - f.a];
    p.set(g.x + dx * Math.cos(t) - dy * Math.sin(t), g.y + dx * Math.sin(t) + dy * Math.cos(t), p.z);
  };
}
