import { icon } from './icons.js';
import { ib, tabIb } from './iconBtn.js';
import './missionView.css';
import { CHAPTERS, GOALS } from '../game/gameData.js';
import { EARN } from '../management/walletData.js';
import { loginDia } from '../game/loginStreak.js';
import { confirmRestore, restoreHtml } from './loginBonus.js';
import { coin, dia } from './currency.js';
import { t } from '../i18n/i18n.js';

const bar = (have, need) => `<div class="mo-bar"><span style="width:${(have / need) * 100}%"></span></div>`;

/**
 * ミッションの画面（左上の目標カードから開く）。タブは［デイリー］（先に出す）と［セクション］（第1章〜の目標）。
 * life：セクションの目標（lifeSystems）、daily：デイリーと連続ログイン。onGuide(goal)：進め方の案内を始める、onGo(go)：デイリーを進める画面を開く
 */
export class MissionView {
  constructor({ daily, life, onGuide, onGo, onChange }) {
    Object.assign(this, { daily, life, onGuide, onGo, onChange, tab: 'daily' });
  }

  html() {
    const ready = { daily: this.daily.info.ready, section: this.life.goalReady ? 1 : 0 };
    const tab = (id, ic, label) => `<button data-act="ms-tab" data-id="${id}" class="${this.tab === id ? 'active' : ''}">${tabIb(ic, label)}${ready[id] ? `<i class="ms-dot" aria-label="${t('受け取れます')}"></i>` : ''}</button>`;
    return `<div class="gs-tabs st-tabs">${tab('daily', 'calendar', t('デイリーミッション'))}${tab('section', 'flag', t('セクションミッション'))}</div>${this.tab === 'section' ? this._section() : this._daily()}`;
  }

  _daily() {
    const d = this.daily;
    const { ready } = d.info;
    const rows = d.missions().map((m) => {
      const pay = `${m.dia ? dia(m.dia) : ''}${m.coin ? coin(m.coin) : ''}`;
      const btn = m.claimed ? `<button disabled>${ib('check', t('受け取り済み'))}</button>` : `<button data-act="ms-claim" data-id="${m.id}" class="primary" ${m.done ? '' : 'disabled'} aria-label="${t('{0}：報酬を受け取る', [m.text])}">${ib('take', t('受け取る'), pay)}</button>`;
      const info = `<b>${m.text}</b>${bar(m.have, m.n)}<small>${m.have} / ${m.n}</small>`;
      return `<div class="gs-row ${m.bonus ? 'ms-bonus' : ''} ${m.claimed ? 'ms-got' : ''}">${m.go ? `<button data-act="ms-go" data-id="${m.go}" class="gs-info ms-go">${info}</button>` : `<div class="gs-info">${info}</div>`}${btn}</div>`;
    });
    const streak = `<div class="st-sum"><b>${t('連続ログイン {0}日目', [d.streak])}</b><small>${t('今日のボーナス {0} は受け取り済み ・ 明日は {1}', [dia(loginDia(d.streak)), dia(loginDia(d.streak + 1))])}</small>${restoreHtml(d, 'ms-streak')}</div>`;
    return `${streak}<p class="gs-empty">${t('日本時間の0時に新しくなります。達成して受け取り忘れた報酬は、次に開いたときに自動で届きます。')}</p>
      <button data-act="ms-all" class="primary ms-all" ${ready ? '' : 'disabled'}>${ready ? ib('take', t('まとめて受け取る（{0}件）', [ready]), ready) : ib('take', t('受け取れる報酬はありません'))}</button>${rows.join('')}`;
  }

  /** 章ごとの目標：今の章は全部を並べ、済んだ章と先の章は1行 */
  _section() {
    const done = this.life.state.goals;
    const now = this.life.currentGoal;
    const stats = this.life.stats();
    return CHAPTERS.map((name, i) => {
      const list = GOALS.filter((g) => g.chapter === i + 1);
      const got = list.filter((g) => done.includes(g.id)).length;
      const open = now?.chapter === i + 1;
      const state = open ? `${got} / ${list.length}` : got === list.length ? `${icon('check', 14)} ${t('達成')}` : `${icon('lock', 14)} ${t('前の章のあと')}`;
      const head = `<div class="ms-chapter ${open ? 'open' : ''}"><b>${t('第{0}章 {1}', [i + 1, name])}</b><small>${state}</small></div>`;
      return head + (open ? list.map((g) => this._goal(g, { claimed: done.includes(g.id), current: g === now, stats })).join('') : '');
    }).join('');
  }

  _goal(g, { claimed, current, stats }) {
    const p = !claimed && g.progress?.(stats);
    const pay = `${coin(g.reward)} ${dia(EARN.goal[g.chapter] ?? 0)}`;
    const btn = claimed ? `<button disabled>${ib('check', t('受け取り済み'))}</button>`
      : !current ? `<button disabled>${ib('lock', t('前の目標のあと'))}</button>`
        : g.done(stats) ? `<button data-act="ms-goal" data-id="${g.id}" class="primary">${ib('take', t('受け取る'))}</button>`
          : `<button data-act="ms-guide" data-id="${g.id}">${ib('signpost', t('進め方'))}</button>`;
    return `<div class="gs-row ${claimed ? 'ms-got' : ''} ${current ? 'ms-now' : ''}"><div class="gs-info"><b>${g.text}</b>${p ? `${bar(p[0], p[1])}<small>${p[0]} / ${p[1]}</small>` : ''}<small>${t('報酬 {0}', [pay])}</small></div>${btn}</div>`;
  }

  act(act, id) {
    if (act === 'ms-tab') this.tab = id === 'section' ? 'section' : 'daily';
    else if (act === 'ms-go') this.onGo(id);
    else if (act === 'ms-claim') this.daily.claim([id]);
    else if (act === 'ms-all') this.daily.claim();
    else if (act === 'ms-goal') this.life.claimGoal(id);
    else if (act === 'ms-streak') confirmRestore(this.daily).then((ok) => ok && this.onChange?.());
    else if (act === 'ms-guide') this.onGuide(GOALS.find((g) => g.id === id));
    else return false;
    return true;
  }
}
