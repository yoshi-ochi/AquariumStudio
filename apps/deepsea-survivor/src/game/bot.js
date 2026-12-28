/** 自動プレイ。skill 0.35＝初心者、0.7＝慣れた人、1＝上手い人。難しさの調整と、画面の確認に使う */
export class Bot {
  constructor(skill, rng, plan = 'limit') { this.plan = plan; this.skill = skill; this.rng = rng; this.wait = 0; this.stick = null; }
  pick(w) {
    if (this.skill <= 0.5) return 0;
    return Math.max(0, w.offers.findIndex(([t, k]) => t === 'arm' || k === 'might'));
  }
  /** いま倒している向き。world.step に渡す */
  steer(w, dt) {
    this.wait -= dt;
    if (this.wait > 0) return this.stick;
    this.wait = 0.26 - 0.2 * this.skill;
    let ax = 0, ay = 0;
    for (const f of w.foes) {
      const d = Math.hypot(f.x - w.x, f.y - w.y) || 1;
      if (d < 150) { const k = (150 - d) / 150 * (f.boss ? 3 : 1); ax -= (f.x - w.x) / d * k; ay -= (f.y - w.y) / d * k; }
    }
    let best = null, bd = Infinity;
    for (const q of w.gems) { const d = Math.hypot(q.x - w.x, q.y - w.y); if (d < bd) { bd = d; best = q; } }
    if (best) { ax += (best.x - w.x) / (bd || 1) * 0.75; ay += (best.y - w.y) / (bd || 1) * 0.75; }
    // 深さの作戦：limit＝耐圧の少し手前を保つ／shallow＝はじめの深さにとどまる／free＝気にしない
    if (this.plan !== 'free') { const goal = this.plan === 'limit' ? w.limit - 150 : 600, k = (goal - w.depth) / 150; ay += Math.max(-1.6, Math.min(0.45, k * 0.45)); }
    const len = Math.hypot(ax, ay), e = (1 - this.skill) * 1.2, a = Math.atan2(ay, ax) + this.rng.range(-e, e);
    const px = 50 * Math.min(1, len * 3);
    this.stick = px > 8 ? { x: Math.cos(a), y: Math.sin(a), k: Math.min(1, px / 36) } : null;
    return this.stick;
  }
}
