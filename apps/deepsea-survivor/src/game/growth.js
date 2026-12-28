import { ARMS, GIFTS, POWER_MAX, ARM_SLOTS } from '../data/powers.js';

/** 光を吸い寄せて取る */
export function moveGems(w, dt) {
  const reach = 74 + 30 * w.gift('magnet');
  let got = 0;
  for (const q of w.gems) {
    const a = w.x - q.x, b = w.y - q.y, d2 = a * a + b * b;
    if (!q.go && d2 >= reach * reach) continue;
    q.go = true;
    const d = Math.sqrt(d2), v = Math.min(1, 380 * dt / (d || 1));
    q.x += a * v; q.y += b * v;
    if (d < 18) { q.got = true; got++; w.xp += q.xp; }
  }
  if (got) { w.gems = w.gems.filter((q) => !q.got); w.on('gem', got); }
}
/** いま選べる力（[種類, 名前]） */
export function openPowers(w) {
  const out = [], full = Object.keys(w.arms).length >= ARM_SLOTS;
  for (const k of Object.keys(ARMS)) if ((w.arms[k] ?? 0) < POWER_MAX && (w.arms[k] || !full)) out.push(['arm', k]);
  for (const k of Object.keys(GIFTS)) if (w.gift(k) < POWER_MAX) out.push(['gift', k]);
  return out;
}
export function levelUp(w) {
  w.xp -= w.need; w.lv++;
  const offers = w.rng.shuffle(openPowers(w)).slice(0, 3);
  if (!offers.length) return;
  w.offers = offers;
  w.on('level', w.lv);
}
export function takePower(w, i) {
  const o = w.offers?.[i];
  if (!o) return;
  const [type, k] = o, box = type === 'arm' ? w.arms : w.gifts;
  box[k] = (box[k] ?? 0) + 1;
  if (k === 'vital') { w.hpMax += 25; w.hp = Math.min(w.hpMax, w.hp + 45); }
  w.offers = null; w.inv = Math.max(w.inv, 0.5);
  w.on('take', type, k);
}
