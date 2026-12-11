import { askConfirm } from './dialog.js';
import { getDestination } from '../expedition/creatureData.js';
import { isHungry, feedCost, hasLife } from '../expedition/husbandry.js';
import { isCleaning, needsCleaning } from '../tanks/tankCleaning.js';
import { tankLabel } from '../tanks/tankLabel.js';
import { icon } from './icons.js';
import { countIds } from './catchBlocks.js';
import { TAB_OF } from '../game/mailbox.js';
import { coin as yen, coinText } from './currency.js';
import { gain, creatureGains } from './rewardReveal.js';
import { groupMails, groupRow, groupAct, tagBundle } from './mailBundle.js';
import { mailSummary, mailDetail } from './mailDetail.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const when = (t) => {
  const d = new Date(t);
  const sameDay = new Date().toDateString() === d.toDateString();
  const hm = d.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
  return sameDay ? hm : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
};
const KIND_ICON = { trip: 'expedition', offline: 'coin', daily: 'mail', clean: 'clean', cleanAll: 'clean', feed: 'care', ally: 'ally', allyrun: 'ally', discovery: 'coin' };
const TABS = [['system', 'システム'], ['report', '報告'], ['ally', '同盟']];

/**
 * メール画面。タブで分ける：
 *   システム … 1日の報告（評価・まとめ）・留守中の報告・掃除やエサの依頼
 *   報告     … 調査隊の採取結果（プレゼント）。1隊ずつ、またはすべてまとめて受け取る。2隊以上たまると1件のまとめにする（mailBundle.js）
 *   同盟     … 同盟の活動記録（設立・加入・合同調査の完了と受け取り）
 * どのタブも上部に「まとめて受け取る」を置く。受け取れるメールは一覧の行・開いた詳細（まとめの中は隊ごと）からも1通ずつ受け取れる。
 * scan() を毎秒呼ぶと、帰還した調査隊・空腹の水槽をメールで知らせる。汚れた水槽は「掃除が滞っている」1通にまとめる。
 */
export class MailView {
  /** onOpenClean：掃除の画面を開く（掃除が滞っているメールをタップしたとき） */
  constructor({ mailbox, manager, expeditions, economy, ops, cleanView, careView, allianceView, previews, toast, breeding, onOpenClean }) {
    Object.assign(this, { mailbox, manager, expeditions, economy, ops, cleanView, careView, allianceView, previews, toast, breeding, onOpenClean });
    this.open = null;
    this.tab = 'system';
    this.busy = false;
  }

  /** シートを開き直したとき：未読のあるタブを開く */
  reset() {
    this.open = null;
    const unread = TABS.find(([id]) => this.mailbox.items.some((m) => !m.read && TAB_OF(m.kind) === id));
    if (unread) this.tab = unread[0];
  }

  // ---- メールを届ける ------------------------------------------------------------

  scan(now = Date.now()) {
    const mb = this.mailbox;
    for (const trip of this.expeditions.trips) {
      if (!this.expeditions.isDone(trip, now)) continue;
      const d = getDestination(trip.dest);
      mb.add({ key: `trip:${trip.seed}`, kind: 'trip', title: `${d.name}の調査隊が帰還しました`, body: `${d.name}での採取を終えて戻りました。採取した生き物を受け取ってください。`, data: { seed: trip.seed, dest: d.name }, actionable: true });
    }
    const keepersShort = this.ops.staff.keeper < this.ops.required.keeper;
    for (const t of this.manager.tanks) {
      const uid = t.userData.uid;
      const name = tankLabel(this.manager, t);
      // 飼育員が足りているときは自動でエサをあげるので、足りないときだけ知らせる
      if (keepersShort && hasLife(t) && isHungry(t, now)) {
        mb.add({ key: `feed:${uid}:${t.userData.care?.fed ?? 0}`, kind: 'feed', title: `${name} の生き物がお腹をすかせています`, body: `飼育員が足りないため、${name}のエサやりが止まっています。エサやりを指示するか、スタッフで飼育員を増やしてください。`, data: { uid }, actionable: true });
      }
    }
    this._scanClean(now);
    // 他の画面で対応済みになったものは閉じる
    for (const m of mb.items) {
      if (!m.actionable || m.done) continue;
      const t = this.manager.objects.get(m.data.uid);
      if (m.kind === 'trip' && !this.expeditions.trips.some((x) => x.seed === m.data.seed)) mb.finish(m.id, '受け取り済みです');
      else if (m.kind === 'feed' && (!t || !isHungry(t, now))) mb.finish(m.id, '対応済みです');
      else if (m.kind === 'breed' && !this._breedPending(m.data, now)) mb.finish(m.id, '期限が過ぎたか、済んでいます');
    }
  }

  /**
   * 掃除の知らせは「滞っている」1通だけ。汚れた水槽がある間は1通を開いたままにして数を書き換え、無くなったら閉じる。
   * 前の版の水槽ごとの掃除のメールは消す。
   */
  _scanClean(now) {
    const mb = this.mailbox;
    for (const m of mb.items.filter((x) => x.kind === 'clean')) mb.remove(m.id);
    const dirty = this.manager.tanks.filter((t) => needsCleaning(t, now) && !isCleaning(t)).length;
    const open = mb.items.find((m) => m.kind === 'cleanAll' && !m.done);
    const body = (n) => `水槽${n}基の掃除が滞っていて、見栄えと集客が下がっています。タップすると掃除の画面を開き、まとめて掃除できます。`;
    if (dirty && !open) mb.add({ key: `cleanAll:${now}`, kind: 'cleanAll', title: '水槽の掃除が滞っています', body: body(dirty), data: { n: dirty }, actionable: true });
    else if (open && dirty && open.data.n !== dirty) {
      open.data.n = dirty;
      open.body = body(dirty);
    } else if (open && !dirty) mb.finish(open.id, '掃除を済ませました');
  }

  /** 繁殖の世話のメールの世話が、まだ期限内で済んでいないか */
  _breedPending({ uid, seed, stage, k }, now) {
    const job = this.breeding?.jobs[uid];
    const t = job && job.seed === seed && job.stage === stage ? job.tasks[k] : null;
    return !!t && !t.done && t.at <= now && now < t.until;
  }

  /** 帰還した隊（seed で指定）の成果をまとめて受け取り、対応するメールを閉じる。{ got, released, trips } を返す */
  claimTrips(seeds) {
    const ex = this.expeditions;
    const seenBefore = { ...ex.seen }; // 初めての種に NEW を付けるため、受け取る前の図鑑の記録
    const all = { got: [], released: [], trips: 0 };
    const mails = [];
    for (const seed of seeds) {
      const i = ex.trips.findIndex((x) => x.seed === seed);
      if (i < 0 || !ex.isDone(ex.trips[i])) continue;
      const got = ex.claim(i);
      const released = [...ex.released];
      all.got.push(...got);
      all.released.push(...released);
      all.trips++;
      const mail = this.mailbox.items.find((m) => m.key === `trip:${seed}`);
      if (mail) {
        mails.push(mail);
        mail.data.got = countIds(got);
        mail.data.released = countIds(released);
        this.mailbox.finish(mail.id, got.length || released.length ? '受け取りました' : '持ち帰れる生き物はいませんでした');
      }
    }
    gain([...creatureGains(all.got, false, seenBefore), ...creatureGains(all.released, true)]); // 受け取った物は獲得アイテム一覧で見せる
    const bundle = tagBundle(mails); // まとめて受け取った分は、受け取ったあとも1件のまとめで見せる
    return { got: countIds(all.got), released: countIds(all.released), trips: all.trips, bundle };
  }

  get readyTrips() {
    return this.expeditions.trips.filter((t) => this.expeditions.isDone(t));
  }

  // ---- 画面 ----------------------------------------------------------------------

  html() {
    const mb = this.mailbox;
    // 未読はまとめを1件と数える
    const unread = (id) => groupMails(mb.items.filter((m) => TAB_OF(m.kind) === id)).filter((e) => (e.group ? e.group.mails.some((m) => !m.read) : !e.mail.read)).length;
    const tabs = TABS.map(([id, name]) => {
      const n = unread(id);
      return `<button data-act="mail-tab" data-id="${id}" class="${this.tab === id ? 'active' : ''}">${name}${n ? `<i class="ml-count">${n}</i>` : ''}</button>`;
    }).join('');
    const list = groupMails(mb.items.filter((m) => TAB_OF(m.kind) === this.tab));
    const tools = list.length ? `<div class="ml-tools"><small>${list.length}件 ・ 未読 ${unread(this.tab)}件</small><button data-act="mail-read-all" ${unread(this.tab) ? '' : 'disabled'}>すべて既読</button><button data-act="mail-clear">既読を整理</button></div>` : '';
    const top = this._claimBox();
    const empty = {
      system: '1日の報告（評価・まとめ）や留守中の報告、水槽の掃除・エサやりの依頼が届きます。',
      report: '調査隊が帰還すると、採取結果がここに届きます。',
      ally: '同盟の設立・加入や、合同調査の完了と成果の受け取りが記録されます。',
    }[this.tab];
    const ctx = { busy: this.busy, when, expeditions: this.expeditions, previews: this.previews };
    const rows = list.map((e) => (e.group ? groupRow(e.group, { ...ctx, open: this.open === e.group.key }) : this._row(e.mail))).join('');
    return `<div class="gs-tabs ml-tabs">${tabs}</div>${top}${tools}${rows || `<p class="gs-empty">${empty}</p>`}`;
  }

  /** 受け取り待ちの合同調査のメール */
  get pendingRuns() {
    return this.mailbox.items.filter((m) => m.kind === 'allyrun' && m.actionable && !m.done);
  }

  /** 受け取り待ちの留守中の報告（売上。古い版のメール） */
  get pendingOffline() {
    return this.mailbox.items.filter((m) => m.kind === 'offline' && m.actionable && !m.done);
  }

  /** タブの上部：受け取れる物の件数と「まとめて受け取る」（受け取れる物が無くても置く） */
  _claimBox() {
    const [label, n, sub] = {
      system: () => {
        const list = this.pendingOffline;
        return ['報酬', list.length, list.length ? `合計 ${coinText(list.reduce((s, m) => s + m.data.net, 0))}` : ''];
      },
      report: () => {
        const ready = this.readyTrips;
        return ['採取結果', ready.length, ready.map((t) => getDestination(t.dest).name).join('・')];
      },
      ally: () => {
        const runs = this.pendingRuns;
        return ['合同調査の成果', runs.length, [...new Set(runs.map((m) => m.title.replace(/^合同調査「(.+)」.*$/, '$1')))].join('・')];
      },
    }[this.tab]();
    const busy = this.tab === 'ally' && this.busy;
    const head = n ? `🎁 受け取れる${label} ${n}件` : `受け取れる${label}はありません`;
    return `<div class="st-sum gf-ready ml-claim ${n ? '' : 'none'}"><b>${head}</b>${n && sub ? `<small>${esc(sub)}</small>` : ''}<button data-act="mail-claim-all" class="primary tv-wide" ${n && !busy ? '' : 'disabled'}>${busy ? '受け取り中…' : 'まとめて受け取る'}</button></div>`;
  }

  /** 留守中の売上を受け取る（1通でも、まとめてでも） */
  takeOffline(mails) {
    if (!mails.length) return;
    const total = mails.reduce((s, m) => s + m.data.net, 0);
    this.economy.earn(total);
    gain([{ kind: 'coin', n: total }]);
    for (const m of mails) this.mailbox.finish(m.id, `${coinText(m.data.net)} を受け取りました`);
  }

  /** 合同調査の成果をまとめて受け取る（サーバーへ数件ずつ並行で確認し、最後に1回だけ読み直す） */
  async claimAllRuns(rerender) {
    if (this.busy) return;
    this.busy = true;
    rerender?.();
    const mails = this.pendingRuns;
    const bundle = tagBundle(mails);
    if (bundle && this.open === 'pending:allyrun') this.open = `done:${bundle}`;
    try {
      const lists = await this.allianceView.claimMany(mails.map((m) => m.data));
      lists.forEach((list, i) => {
        if (!list) return;
        if (!list.length) this.mailbox.finish(mails[i].id, '受け取り済みです');
      });
    } catch (err) {
      this.toast(err.message, { error: true });
    } finally {
      this.busy = false;
    }
    rerender?.();
  }

  _row(m) {
    const open = this.open === m.id;
    const state = m.actionable && !m.done ? '<i class="ml-todo">要対応</i>' : '';
    const snippet = m.result && !open ? m.result : m.body;
    const top = `<button class="ml-head ${m.read ? '' : 'unread'}" data-act="mail-open" data-id="${m.id}"><span class="ml-ico">${icon(KIND_ICON[m.kind] ?? 'mail', 20)}</span><span class="ml-text"><span class="ml-title">${esc(m.title)}</span><span class="ml-snip">${esc(mailSummary(m) ?? snippet)}</span></span>${state}<small>${when(m.at)}</small></button>`;
    if (!open) return `<div class="ml-mail"><div class="ml-line">${top}${this._quick(m)}</div></div>`;
    const result = m.result ? `<p class="ml-result">${esc(m.result)}</p>` : '';
    const actions = m.done ? '' : this._actions(m);
    return `<div class="ml-mail open">${top}<div class="ml-body"><p>${esc(m.body)}</p>${mailDetail(m, this)}${result}<div class="gs-btns">${actions}<button data-act="mail-del" data-id="${m.id}">削除</button></div></div></div>`;
  }

  /** 一覧の行から開かずに受け取るボタン（受け取れるメールだけ） */
  _quick(m) {
    if (!m.actionable || m.done) return '';
    const act = { trip: 'mail-claim', offline: 'mail-take', allyrun: 'mail-ally-claim' }[m.kind];
    return act ? `<button class="ml-quick primary" data-act="${act}" data-id="${m.id}" ${m.kind === 'allyrun' && this.busy ? 'disabled' : ''}>受け取る</button>` : '';
  }

  _actions(m) {
    if (!m.actionable) return ''; // 記録だけのメール
    const btn = (act, text, ok = true, primary = true) => `<button data-act="${act}" data-id="${m.id}" class="${primary ? 'primary' : ''}" ${ok ? '' : 'disabled'}>${text}</button>`;
    if (m.kind === 'trip') return btn('mail-claim', '受け取る');
    if (m.kind === 'offline') return btn('mail-take', `受け取る ${yen(m.data.net)}`);
    if (m.kind === 'allyrun') return btn('mail-ally-claim', '成果を受け取る');
    const t = this.manager.objects.get(m.data.uid);
    if (!t) return '';
    if (m.kind === 'breed') return btn('mail-breed', '世話をする');
    if (m.kind === 'feed') return btn('mail-feed', `エサやり ${yen(feedCost(t))}`, this.economy.canAfford(feedCost(t)));
    return '';
  }

  act(act, id, b, rerender) {
    if (!act.startsWith('mail-')) return false;
    const mb = this.mailbox;
    if (act === 'mail-tab') return (this.tab = id), (this.open = null), true;
    if (act === 'mail-read-all') return mb.items.forEach((m) => TAB_OF(m.kind) === this.tab && mb.read(m.id)), true;
    if (act === 'mail-clear') return mb.clearDone((m) => TAB_OF(m.kind) === this.tab), (this.open = null), true;
    if (act === 'mail-claim-all') {
      if (this.tab === 'system') return this.takeOffline(this.pendingOffline), true;
      act = this.tab === 'report' ? 'mail-gift-all' : 'mail-ally-all';
    }
    if (act === 'mail-gift-all') {
      const { bundle } = this.claimTrips(this.readyTrips.map((t) => t.seed));
      if (bundle && this.open === 'pending:trip') this.open = `done:${bundle}`; // 受け取った結果をまとめのまま開いておく
      return true;
    }
    if (act.startsWith('mail-group')) return groupAct(this, act, id, (m) => TAB_OF(m.kind) === this.tab), true;
    if (act === 'mail-ally-all') return this.claimAllRuns(rerender), true;
    const m = mb.get(+id);
    if (!m) return true;
    if (act === 'mail-open' && m.kind === 'cleanAll' && !m.done && this.onOpenClean) {
      // 掃除が滞っている知らせ：開かずに掃除の画面へ（まとめて掃除できる）
      mb.read(m.id);
      this.onOpenClean();
      return true;
    }
    if (act === 'mail-open') {
      this.open = this.open === m.id ? null : m.id;
      mb.read(m.id);
    } else if (act === 'mail-del') {
      if (m.actionable && !m.done) {
        askConfirm({ title: 'メールの削除', text: 'まだ対応していないメールです。削除しますか？', ok: '削除する', danger: true }).then((ok) => {
          if (!ok) return;
          mb.remove(m.id);
          rerender?.();
        });
        return true;
      }
      mb.remove(m.id);
    } else if (act === 'mail-take') {
      if (!m.done) this.takeOffline([m]);
    } else if (act === 'mail-claim') {
      if (!this.claimTrips([m.data.seed]).trips) mb.finish(m.id, '受け取り済みです');
    } else if (act === 'mail-ally-claim') {
      this.allianceView.claimRun(m.data.project, m.data.run).then(() => rerender?.()).catch((err) => this.toast(err.message, { error: true }));
    } else if (act === 'mail-breed') {
      if (this.breeding?.care(m.data.uid)) mb.finish(m.id, '世話をしました');
      else mb.finish(m.id, '期限が過ぎたか、済んでいます');
    } else if (act === 'mail-feed') {
      const t = this.manager.objects.get(m.data.uid);
      if (t) this.careView.act('care-feed', String(m.data.uid));
      if (t && !isHungry(t)) mb.finish(m.id, 'エサをあげました');
    }
    return true;
  }
}
