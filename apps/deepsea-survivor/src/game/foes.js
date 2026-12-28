const BODY = 15, CELL = 40;
/** 敵を主人公へ寄せ、重なりをほどき、触れたら痛みを与える */
export function moveFoes(w, dt) {
  const near = new Map();
  for (const f of w.foes) {
    if (f.dead) continue;
    f.hit -= dt; f.slow -= dt;
    const a = w.x - f.x, b = w.y - f.y, d = Math.hypot(a, b) || 1, v = f.sp * (f.slow > 0 ? 0.45 : 1);
    f.x += a / d * v * dt; f.y += b / d * v * dt; f.flip = a < 0;
    if (d > 620 && !f.boss) { const q = w.rng.angle(); f.x = w.x + Math.cos(q) * 340; f.y = w.y + Math.sin(q) * 440; }
    const key = Math.floor(f.x / CELL) * 65536 + Math.floor(f.y / CELL), l = near.get(key);
    if (l) { for (const o of l) apart(f, o); l.push(f); } else near.set(key, [f]);
    if (w.inv <= 0 && d < f.r + BODY) touch(w, f);
    if (w.ended) break;
  }
  w.foes = w.foes.filter((f) => !f.dead);
}
function apart(f, o) {
  const c = f.x - o.x, e = f.y - o.y, h = Math.hypot(c, e) || 1, m = (f.r + o.r) * 0.9;
  if (h < m) { f.x += c / h * (m - h) * 0.4; f.y += e / h * (m - h) * 0.4; }
}
function touch(w, f) {
  w.hp -= f.dmg; w.inv = 0.55;
  w.on('hit', f.dmg);
  if (w.hp <= 0) { w.hp = 0; w.finish(false); }
}
