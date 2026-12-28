import { t } from '../i18n/i18n.js';
import { ZONES } from '../data/depth.js';

/** 戦いで起きたことを、演出・音・振動に変える */
export function feedback({ fx, sound, haptics, world }) {
  const last = 3;
  let warned = false;
  return {
    zone(z) { fx.banner(t(ZONES[z].name), { color: '#7fe0f0', sub: t(ZONES[z].note), life: 2.2 }); sound.play('good'); },
    press() { const w = world(); fx.flash('#b03a3a', 0.6, 0.26); fx.shake(3, 0.3); sound.play('creak'); haptics.light(); if (!warned) { warned = true; fx.banner(t('水圧で体がきしむ'), { color: '#ff9a7a', sub: t('レベルを上げると、もっと深くもぐれる') }); } fx.burst(w.x, w.y, { n: 4, colors: ['#ff8d6a'], speed: 70 }); },
    start() { warned = false; fx.banner(t('4分間、生きのびろ'), { life: 1.6 }); sound.play('up'); },
    hurt(f, v) { if (f.boss || Math.random() < 0.35) fx.pop(String(Math.max(1, Math.round(v))), f.x + (Math.random() - 0.5) * 20, f.y - f.r, { size: f.boss ? 15 : 12 }); },
    kill(f) { fx.burst(f.x, f.y, { n: 5, colors: ['#9ff0ff', '#fff'] }); },
    boss(f) { fx.banner(t(f.name), { color: '#ff9a7a', sub: f.boss === last ? t('これが最後。たおせば夜明け') : t('光をたくさん落とす'), life: 1.9 }); sound.play('boom'); haptics.heavy(); },
    bossDown(f) { fx.burst(f.x, f.y, { n: 40, colors: ['#9ff0ff', '#fff', '#ffe27a'], speed: 300, life: 0.8, size: 6 }); fx.ring(f.x, f.y, { r: 190, color: '#ffe27a', life: 0.6, w: 9 }); fx.shake(14, 0.4); sound.play('boom'); haptics.heavy(); fx.banner(t('{name}をたおした！', { name: t(f.name) }), { color: '#ffe27a' }); },
    hit() { fx.flash('#e0503c', 0.3, 0.2); fx.shake(6); sound.play('hit'); haptics.medium(); },
    fire(k) { if (k === 'shot') sound.play('shot'); if (k === 'bolt') sound.play('shot', { pitch: 12 }); },
    gem() { sound.play('tick', { pitch: 6 }); },
    level() { const w = world(); fx.ring(w.x, w.y, { r: 120, color: '#7fe0f0', life: 0.5, w: 7 }); sound.play('up'); haptics.light(); },
    take() { sound.play('good'); },
    end(r) { sound.play(r.won ? 'win' : 'lose'); if (r.won) haptics.success(); else haptics.heavy(); },
  };
}
