import { icon } from './icons.js';
import { confirmAttr } from './confirmClick.js';
import { ib, tabIb } from './iconBtn.js';
import { JOINT_PROJECTS, ALLIANCE_MEMBERS, ALLIANCE_NEXT_XP, allianceLevel, allianceBonus, getCreature } from '../expedition/creatureData.js';
import { artIcon } from './artIcons.js';
import { coin as yen, shortNum, usesMan } from './currency.js';
import { AllianceFriends } from './allianceFriends.js';
import { AllianceClaims } from './allianceClaims.js';
import { AllianceFund } from './allianceFund.js';
import { fundBurst } from './fundBurst.js';
import { LOCALE, t } from '../i18n/i18n.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const FUND_STEPS = [100000, 1000000, 10000000];
/** 同じ合同調査を同時に進められる回数（supabase/joint_daily.sql と同じ値） */
const MAX_PARALLEL = 99;

/** 同盟水族館：加入・メンバー訪問・合同調査 */
export class AllianceView {
  /** scene は採取の再現を再生する画面（fishingScene.js）。tokens・save は成果の受け取り（allianceClaims.js） */
  constructor({ api, online, economy, expeditions, mailbox, toast, onVisit, onChanged, scene, tokens, save }) {
    Object.assign(this, { api, online, economy, mailbox, toast, onVisit, onChanged });
    this.rerender = () => {};
    const changed = () => {
      this.onChanged();
      this.rerender();
    };
    this.claims = new AllianceClaims({ api, online, expeditions, mailbox, toast, scene, tokens, save, onChanged: changed });
    this.fund = new AllianceFund({ api, economy, toast, onChanged: changed });
    this.list = null;
    this.error = '';
    this.loading = false;
    this.draft = ''; // 入力中の同盟の名前（描き直しで入力欄が作り直されても残す）
    this.friends = new AllianceFriends({ online, toast, onVisit }); // メンバーの行からのフレンド申請と、フレンドの一覧
    this.tab = 'ally'; // 'ally'（同盟）| 'friend'（フレンド申請・一覧）
  }

  /** シートを開くときに最新の情報を読む */
  async load(rerender) {
    this.rerender = rerender;
    this.loading = true;
    this.error = '';
    try {
      await Promise.all([this.api.refresh(), this.friends.load()]);
      this.list = this.api.state ? null : await this.api.list();
      this.claims.sync();
    } catch (err) {
      this.error = err.message;
    }
    this.loading = false;
    this.onChanged();
    rerender();
  }

  /** 同盟の活動をメール（同盟タブ）に記録する */
  _log(title, body, extra = {}) {
    this.mailbox?.add({ key: `ally:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`, kind: 'ally', title, body, ...extra });
  }

  html() {
    const n = this.friends.incoming;
    const tab = (id, ic, name, count = 0) => `<button data-act="ally-tab" data-id="${id}" class="${this.tab === id ? 'active' : ''}">${tabIb(ic, name, count ? `<i class="ml-count">${count}</i>` : '')}</button>`;
    const tabs = `<div class="gs-tabs al-tabs">${tab('ally', 'ally', t('同盟'))}${tab('friend', 'people', t('フレンド'), n)}</div>`;
    if (this.tab === 'friend') return `${tabs}${this.friends.section()}`;
    if (this.error) return `${tabs}<p class="gs-empty">${esc(this.error)}</p>`;
    if (this.loading && !this.api.state && !this.list) return `${tabs}<p class="gs-empty">${t('読み込み中…')}</p>`;
    return tabs + (this.api.state ? this._joined() : this._browse());
  }

  _browse() {
    const rows = (this.list ?? []).map((a) => `<div class="gs-row"><div class="gs-info"><b>${esc(a.name)}</b><small>${t('Lv{0} ・ {1}/{2}人', [allianceLevel(a.xp), a.count, ALLIANCE_MEMBERS])}</small></div><button data-act="ally-join" data-id="${a.id}" class="primary"${a.count >= ALLIANCE_MEMBERS ? ' disabled' : ''}>${a.count >= ALLIANCE_MEMBERS ? ib('lock', t('満員')) : ib('userAdd', t('加入'))}</button></div>`);
    return `<p class="gs-empty">${t('同盟に入ると来館者が増え、仲間の水族館を訪問したり、合同調査に出資できます。')}</p>
      <div class="al-new"><input id="al-name" maxlength="16" value="${esc(this.draft)}" placeholder="${t('新しい同盟の名前')}" aria-label="${t('新しい同盟の名前')}"><button data-act="ally-create" class="primary">${ib('shieldAdd', t('設立'))}</button></div>
      <h4 class="gs-sub">${t('同盟を探す')}</h4>${rows.join('') || `<p class="gs-empty">${t('まだ同盟がありません。')}</p>`}`;
  }

  _joined() {
    const { alliance: a, members } = this.api.state;
    const level = allianceLevel(a.xp);
    const next = ALLIANCE_NEXT_XP[level];
    const bonus = Math.round((allianceBonus(level) - 1) * 100);
    const me = this.online.user.id;
    // メンバーの行（ユーザーバー）：自分以外はタップでフレンドの申請・承認（状態の印つき）
    const memberRows = members.map((m) => {
      const inner = `<b>${esc(m.name)}${m.id === a.owner ? t(' ・ 盟主') : ''}</b>`;
      if (m.id === me) return `<div class="gs-row"><div class="gs-info">${inner}</div></div>`;
      return `<div class="gs-row">${this.friends.memberBar(m, inner)}<button data-act="ally-visit" data-id="${m.id}" data-name="${esc(m.name)}" class="primary">${ib('enter', t('訪問'))}</button></div>`;
    });
    const projects = JOINT_PROJECTS.map((p) => this._project(p, level));
    return `<div class="st-sum"><div class="st-head"><b>${esc(a.name)} Lv${level}</b><small>${t('来館者 +{0}%', [bonus])}</small></div>
        <div class="st-bar"><i style="width:${next ? Math.min(100, (a.xp / next) * 100) : 100}%"></i></div>
        <small>${next ? t('次のレベルまで {0} 貢献', [(next - a.xp).toLocaleString(LOCALE)]) : t('最大レベル')}</small></div>
      <h4 class="gs-sub">${t('合同調査')}</h4>${this._claimBox()}${this._quota()}${projects.join('')}
      <h4 class="gs-sub">${t('メンバー {0}/{1}人', [members.length, ALLIANCE_MEMBERS])}</h4>${memberRows.join('')}
      <button data-act="ally-leave" ${confirmAttr({ title: t('同盟を脱退'), text: t('同盟{0}を脱退しますか？', [`「${a.name}」`]), ok: t('脱退する') })} class="al-leave">${ib('exit', t('同盟を脱退'))}</button>`;
  }

  /** 受け取れる成果（全部の調査をまとめて1回で受け取る） */
  _claimBox() {
    const by = this.claims.counts();
    const list = JOINT_PROJECTS.filter((p) => by[p.id]);
    if (!list.length) return '';
    const n = list.reduce((s, p) => s + by[p.id], 0);
    const busy = this.claims.busy;
    return `<div class="st-sum gf-ready"><b>${icon('gift', 18)} ${t('受け取れる{0} {1}件', [t('合同調査の成果'), n.toLocaleString(LOCALE)])}</b><small>${list.map((p) => `${p.name} ${t('{0}回', [by[p.id].toLocaleString(LOCALE)])}`).join(t('・'))}</small><button data-act="ally-claim" class="primary tv-wide" ${busy ? 'disabled' : ''}>${busy ? ib('take', t('受け取り中…'), '…') : ib('take', t('全部まとめて受け取る'), n.toLocaleString(LOCALE))}</button></div>`;
  }

  /** 今日あと何回始められるか（3つの調査を合わせて、同盟で1日300回。日本時間の0時に戻る） */
  _quota() {
    const left = this._left();
    if (left == null) return '';
    if (left > 0) return `<p class="gs-empty">${t('今日始められる合同調査：あと{0}回（同盟で1日{1}回まで・日本時間の0時に戻ります）', [left, this.api.state.limit])}</p>`;
    return `<p class="gs-alert al-full" role="status">${t('今日の合同調査は上限（{0}回）に達しました。日本時間の0時から、また出資できます。調査中の分はそのまま進み、成果も受け取れます。', [this.api.state.limit])}</p>`;
  }

  /** 送っている途中の出資で始まる分を引いた、今日の残り（分からなければ null） */
  _left() {
    if (this.api.left == null) return null;
    return Math.max(0, this.api.left - JOINT_PROJECTS.reduce((s, p) => s + this._funding(p).starting, 0));
  }

  /** 資金集め中の回の金額と、返事を待っている出資で始まる見込みの回数 */
  _funding(p) {
    const total = this.api.project(p.id).funded + this.fund.pending(p.id);
    return { funded: total % p.cost, starting: Math.floor(total / p.cost) };
  }

  _project(p, level) {
    if (p.level > level) return `<div class="gs-row locked">${artIcon(p.id)}<div class="gs-info"><b>${p.name}</b><small>${t('同盟Lv{0}で解放 ・ 総額 {1}', [p.level, yen(p.cost)])}</small></div></div>`;
    const { running, next } = this.api.project(p.id);
    const { funded, starting } = this._funding(p);
    const full = running + starting >= MAX_PARALLEL;
    const stop = full || this._left() === 0;
    const species = p.pool.map((id) => getCreature(id).name).join('、');
    const buttons = FUND_STEPS.map((n) => `<button data-act="ally-fund" data-repeat="300" data-id="${p.id}:${n}" ${!stop && this.economy.canAfford(n) ? '' : 'disabled'}>${ib('put', t('{0}万出資', [usesMan ? n / 10000 : shortNum(n)]), yen(n))}</button>`).join('');
    const status = running ? `<small class="al-runs"><b>${t('調査中 {0}回', [running])}</b> ${t('・ 次の完了まで')} <span data-until="${next}"></span></small>` : '';
    return `<div class="gs-row wrap">${artIcon(p.id)}<div class="gs-info"><b>${p.name}</b><small>${t('発見：{0}', [species])}</small>
        ${status}
        ${this._fundBar(p, funded)}<small>${t('{0} / {1} ・ {2}時間', [yen(funded), yen(p.cost), p.hours])}</small>
        ${full ? `<small class="gs-alert">${t('上限（{0}回）まで調査中', [MAX_PARALLEL])}</small>` : ''}</div>
      <div class="gs-btns">${buttons}</div></div>`;
  }

  /** 出資の進み具合のバー。出資した直後の1回だけ、前の長さから伸ばす */
  _fundBar(p, funded) {
    const w = (funded / p.cost) * 100;
    const f = this.lastFund?.pid === p.id && !this.lastFund.shown ? this.lastFund : null;
    if (f) f.shown = true;
    return f ? `<div class="st-bar al-funding"><i style="width:${w}%;--from:${Math.min(w, (f.from / p.cost) * 100)}%"></i></div>` : `<div class="st-bar"><i style="width:${w}%"></i></div>`;
  }

  /** 入力欄の文字（gameSheet.js から届く） */
  input(el) {
    if (el.id === 'al-name') this.draft = el.value;
  }

  act(act, id, btn, rerender) {
    if (!act.startsWith('ally-')) return false;
    this.rerender = rerender;
    if (act === 'ally-tab') return (this.tab = id === 'friend' ? 'friend' : 'ally'), true;
    if (act === 'ally-fund') return this._fund(id, btn), true;
    this._run(act, id, btn).catch((err) => this.toast(err.message, { error: true })).finally(() => { this.onChanged(); rerender(); });
    return true;
  }

  async _run(act, id, btn) {
    const api = this.api;
    if (await this.friends.act(act, id, btn)) return;
    if (act === 'ally-create') {
      const name = this.draft.trim(); // 入力欄は押した直後の描き直しで作り直されるので、そこからは読まない
      if ([...name].length < 2) throw new Error(t('同盟の名前は2文字以上にしてください'));
      await api.create(name);
      this.draft = '';
      this.toast(t('同盟「{0}」を設立しました', [name]));
      this._log(t('同盟「{0}」を設立しました', [name]), t('盟主として同盟を設立しました。仲間を誘って合同調査に挑みましょう。'));
    } else if (act === 'ally-join') {
      await api.join(id);
      this.toast(t('同盟に加入しました'));
      const name = api.state?.alliance?.name ?? this.list?.find((a) => a.id === id)?.name ?? '';
      this._log(t('同盟{0}に加入しました', [name ? `「${name}」` : '']), t('同盟の仲間と合同調査に出資したり、仲間の水族館を訪問できます。'));
    } else if (act === 'ally-leave') {
      const name = api.state?.alliance?.name ?? '';
      await api.leave();
      this.list = await api.list();
      this.toast(t('同盟を脱退しました'));
      this._log(t('同盟{0}を脱退しました', [name ? `「${name}」` : '']), t('同盟から脱退しました。'));
    } else if (act === 'ally-visit') {
      await this.onVisit(id, btn.dataset.name);
    } else if (act === 'ally-claim') {
      await this.claims.claimAll();
    }
  }

  /** 出資：押した分はすぐ画面に出し、通信は続けて押した分をまとめて送る（allianceFund.js） */
  _fund(id, btn) {
    const [pid, n] = id.split(':');
    const p = JOINT_PROJECTS.find((x) => x.id === pid);
    const before = this._funding(p).funded;
    if (!this.fund.add(pid, +n)) return;
    fundBurst(btn, +n); // コインが調査のバーへ飛ぶ
    // バーを前の長さから伸ばす（集め終わって次の回に移ったときは 0 から）
    const after = this._funding(p).funded;
    this.lastFund = { pid, from: after >= before ? before : 0, shown: false };
  }
}
