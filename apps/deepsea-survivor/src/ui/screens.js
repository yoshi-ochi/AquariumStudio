import { t } from '../i18n/i18n.js';
import { HEROES, PERM, PERM_MAX, permCost } from '../data/heroes.js';
import { GOAL } from '../data/foes.js';
import { ARMS, GIFTS } from '../data/powers.js';
import { spriteUrl, spriteBox } from '../view/sprites.js';
import { clock } from '../core/math.js';
import { icon } from './icons.js';

/** 画面ごとの HTML。押せる物には data-act（と data-k）を付け、動きは app.js が受け持つ */
const num = (n) => Math.round(n).toLocaleString();
const coin = (n) => `<span class="coin">${num(n)}</span>`;
const btn = (act, label, cls = '') => `<button type="button" class="btn ${cls}" data-act="${act}">${label}</button>`;
const power = ([type, k]) => (type === 'arm' ? ARMS : GIFTS)[k];

/** 余白を除いた絵を、箱（bw × bh）に収まる大きさで背景に置く */
function pic(id, bw = 92, bh = 62) {
  const [x, y, w, h] = spriteBox(id), k = Math.min(bw / w, bh / h);
  return `<span class="pic" style="width:${w * k}px;height:${h * k}px;margin:${(bh - h * k) / 2}px 0;background-image:url(${spriteUrl(id)});background-size:${256 * k}px;background-position:${-x * k}px ${-y * k}px"></span>`;
}

export function home(d) {
  const heroes = Object.entries(HEROES).map(([k, h]) => `<button type="button" class="hero ${d.own[k] ? '' : 'locked'}" data-act="hero" data-k="${k}" aria-pressed="${d.hero === k}">
    ${pic(k)}<b>${t(h.name)}</b>${d.own[k] ? `<span class="sub">${t('体力')} ${h.hp}</span><span class="sub">${t(ARMS[h.first].name)}</span>` : coin(h.cost)}</button>`).join('');
  const perms = Object.entries(PERM).map(([k, p]) => {
    const l = d.perm[k], max = l >= PERM_MAX, c = permCost(l);
    return `<div class="perm"><div><b>${t(p.name)}</b> <span class="sub">${t(p.note)}</span><div class="pips">${Array.from({ length: PERM_MAX }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div>
      <button type="button" class="buy" data-act="perm" data-k="${k}" aria-label="${t(p.name)}" aria-disabled="${max || d.coin < c}">${max ? t('最大') : coin(c)}</button></div>`;
  }).join('');
  return `<section class="screen">
    <div class="row"><div><h1>${t('深海サバイバー')}</h1><div class="sub">${d.best ? t('最高 {n}点', { n: num(d.best) }) : t('夜明けまで、4分間')}${d.deep ? `　${t('最深 {n}m', { n: num(d.deep) })}` : ''}${d.wins ? `　${t('生還 {n}回', { n: d.wins })}` : ''}</div></div>
      <button type="button" class="icon" data-act="settings" aria-label="${t('設定')}">${icon('gear')}</button></div>
    <div class="heroes">${heroes}</div>
    <p class="center sub" style="margin:10px 0 2px">${t(HEROES[d.hero].note)}</p>
    <div class="row" style="justify-content:space-between;margin-top:8px"><b>${t('ずっと続く強化')}</b>${coin(d.coin)}</div>
    ${perms}
    <div class="push ${d.run ? 'pair' : ''}" style="padding-top:12px">${d.run ? btn('dive', t('はじめから')) + btn('resume', `${t('続きから')}<small>${t('残り {t}', { t: clock(Math.max(0, GOAL - d.run.T)) })}</small>`, 'main') : btn('dive', t('もぐる'), 'main')}</div>
  </section>`;
}
export function choose(w) {
  const cards = w.offers.map((o, i) => {
    const p = power(o), l = (o[0] === 'arm' ? w.arms : w.gifts)[o[1]] ?? 0;
    return `<button type="button" class="power" data-act="take" data-k="${i}" style="--col:${p.col}">${icon(o[1])}<span><b>${t(p.name)}<em>${l ? `Lv ${l} → ${l + 1}` : t('新しい力')}</em></b><span class="sub">${t(Array.isArray(p.note) ? p.note[l ? 1 : 0] : p.note)}</span></span></button>`;
  }).join('');
  return `<section class="screen veil mid"><h2 class="new">${t('レベル {n}！', { n: w.lv })}</h2><p class="center sub">${t('力をひとつ選ぶ')}</p>${cards}</section>`;
}
export const chips = (w) => `<div class="chips">${[...Object.entries(w.arms).map(([k, l]) => [k, l, ARMS[k]]), ...Object.entries(w.gifts).map(([k, l]) => [k, l, GIFTS[k]])].map(([k, l, p]) => `<span class="chip" style="--col:${p.col}">${icon(k)}${t(p.name)} ${l}</span>`).join('')}</div>`;

export const pause = (w) => `<section class="screen veil mid"><h2>${t('ひとやすみ')}</h2><p class="center sub">${t('残り {t}', { t: clock(w.left) })}　Lv ${w.lv}　${t('{n}匹', { n: w.kills })}</p>${chips(w)}
  ${btn('back', t('続ける'), 'main')}${btn('settings', t('設定'))}${btn('quit', t('中断して戻る'))}${btn('giveup', t('ここで終わる'), 'warn')}</section>`;

export function result(r, w, d, fresh) {
  return `<section class="screen veil mid"><h2 class="${r.won ? 'new' : ''}">${r.won ? t('夜明けまで生きのびた！') : t('{t} もぐっていた', { t: clock(r.sec) })}</h2>
    <p class="center ${fresh ? 'new' : 'sub'}">${fresh ? t('自己ベスト更新！') : t('最高 {n}点', { n: num(d.best) })}</p>
    <div class="stats"><div><b>${num(r.score)}</b><span>${t('点')}</span></div><div><b>${num(r.kills)}</b><span>${t('たおした数')}</span></div><div><b>${num(r.deepest)}m</b><span>${t('いちばん深い所')}</span></div><div><b>${coin(r.coins)}</b><span>${t('もらったコイン')}</span></div></div>
    ${chips(w)}${btn('dive', t('もう一度もぐる'), 'main')}${btn('home', t('強化する'))}</section>`;
}
const toggle = (k, label, on) => `<button type="button" class="toggle" role="switch" data-act="set" data-k="${k}" aria-checked="${on}">${label}<i></i></button>`;
export const HOW = [
  '指を置いて動かした方へ泳ぐ。攻撃は自動', '落ちた光を集めるとレベルが上がり、力をひとつ選べる',
  '下へ泳ぐほど深い。敵は強く、光は多くなる',
  '左の目盛りの赤い線が、耐えられる深さ。こえると体力がけずられ、レベルが上がると線が下がる',
  '4分間生きのびて、最後の主をたおせば夜明け'];
export const settings = (d) => `<section class="screen veil" style="background:var(--bg)"><h2>${t('設定')}</h2>
  ${toggle('bgm', t('曲'), d.set.bgm)}${toggle('se', t('効果音'), d.set.se)}${toggle('vib', t('振動'), d.set.vib)}
  <h2 style="margin-top:26px;font-size:19px">${t('遊び方')}</h2><ul class="how">${HOW.map((h) => `<li>${t(h)}</li>`).join('')}</ul>
  <div class="push">${btn('close', t('閉じる'), 'main')}</div></section>`;
export const ask = (text, yes, act) => `<section class="screen veil mid"><h2 style="font-size:21px;margin-bottom:16px">${text}</h2>${btn(act, yes, 'warn')}${btn('close', t('やめる'))}</section>`;
