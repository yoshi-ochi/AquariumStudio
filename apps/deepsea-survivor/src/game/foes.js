const BODY = 15, CELL = 40, SIZE = 1024;
const head = new Int32Array(SIZE), next = new Int32Array(1024);
/** 敵を主人公へ寄せ、重なりをほどき、触れたら痛みを与える */
export function moveFoes(w, dt) {
  const { foes } = w;
  let dead = 0;
  head.fill(-1);
  for (let n = 0; n < foes.length; n++) {
    const f = foes[n];
    if (f.dead) { dead++; continue; }
    f.hit -= dt; f.slow -= dt;
    const a = w.x - f.x, b = w.y - f.y, d = Math.sqrt(a * a + b * b) || 1, v = f.sp * (f.slow > 0 ? 0.45 : 1) * dt / d;
    f.x += a * v; f.y += b * v; f.flip = a < 0;
    if (d > 620 && !f.boss) { const q = w.rng.angle(); f.x = w.x + Math.cos(q) * 340; f.y = w.y + Math.sin(q) * 440; }
    // 同じ区画にいる、先に動いた敵とだけ重なりをほどく
    const s = (Math.imul(Math.floor(f.x / CELL), 73856093) ^ Math.imul(Math.floor(f.y / CELL), 19349663)) & (SIZE - 1);
    for (let i = head[s]; i >= 0; i = next[i]) apart(f, foes[i]);
    next[n] = head[s]; head[s] = n;
    if (w.inv <= 0 && d < f.r + BODY) { touch(w, f); if (w.ended) break; }
  }
  if (dead || w.ended) w.foes = foes.filter((f) => !f.dead);
}
function apart(f, o) {
  const c = f.x - o.x, e = f.y - o.y, m = (f.r + o.r) * 0.9, h2 = c * c + e * e;
  if (h2 >= m * m) return;
  const h = Math.sqrt(h2) || 1, k = (m - h) * 0.4 / h;
  f.x += c * k; f.y += e * k;
}
function touch(w, f) {
  w.hp -= f.dmg; w.inv = 0.55;
  w.on('hit', f.dmg);
  if (w.hp <= 0) { w.hp = 0; w.finish(false); }
}
