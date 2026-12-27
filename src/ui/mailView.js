import { confirmAttr } from './confirmClick.js';
import { ib, tabIb } from './iconBtn.js';
import { askConfirm } from './dialog.js';
import { getDestination, JOINT_PROJECTS } from '../expedition/creatureData.js';
import { isHungry, feedCost, hasLife } from '../expedition/husbandry.js';
import { isCleaning, needsCleaning } from '../tanks/tankCleaning.js';
import { tankLabel } from '../tanks/tankLabel.js';
import { icon } from './icons.js';
import { countIds } from './catchBlocks.js';
import { askCatchMults } from './catchUse.js';
import { TAB_OF } from '../game/mailbox.js';
import { claimRewards, isGift, isReward, rewardText, sumRewards } from '../game/mailRewards.js';
import { coin as yen, coinText, dia } from './currency.js';
import { gain, creatureGains } from './rewardReveal.js';
import { groupMails, groupRow, groupAct, stateMark, tagBundle } from './mailBundle.js';
import { mailSummary, mailDetail } from './mailDetail.js';
import { LOCALE, t as tr } from '../i18n/i18n.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const when = (t) => {
  const d = new Date(t);
  const sameDay = new Date().toDateString() === d.toDateString();
  const hm = d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
  return sameDay ? hm : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
};
const KIND_ICON = { trip: 'expedition', offline: 'coin', daily: 'mail', clean: 'clean', cleanAll: 'clean', feed: 'care', ally: 'ally', allyrun: 'ally', allyall: 'ally', discovery: 'coin', news: 'event', breedCare: 'capsule', breedResult: 'capsule', baby: 'capsule', build: 'layout', reward: 'gift' };
const TABS = [['system', 'bell', tr('システム')], ['report', 'expedition', tr('報告')], ['ally', 'ally', tr('同盟')]];

/**
 * メール画面。タブで分ける：
 *   システム … 1日の報告（評価・まとめ）・新種発見などの報酬（mailRewards.js）・運営のお知らせ・掃除やエサの依頼
 *   報告     … 調査隊の採取結果（プレゼント）。1隊ずつ、またはすべてまとめて受け取る。2隊以上たまると1件のまとめにする（mailBundle.js）
 *   同盟     … 同盟の活動記録（設立・加入・合同調査の完了と受け取り）
 * どのタブも上部に「まとめて受け取る」を置く。受け取れるメールは一覧の行・開いた詳細（まとめの中は隊ごと）からも1通ずつ受け取れる。
 * 受け取ったメールは既読にする。受け取っていない報酬があるメールの行にギフトボックスを出す。
 * scan() を毎秒呼ぶと、帰還した調査隊・空腹の水槽をメールで知らせる。汚れた水槽は「掃除が滞っている」1通にまとめる。
 */
export class MailView {
  /** onOpenClean・onOpenBreed：掃除の画面・繁殖施設を開く、onShowTank：水槽を映す（知らせのメールをタップしたとき） */
  constructor({ mailbox, manager, expeditions, economy, wallet, items, ops, cleanView, careView, allianceView, previews, toast, breeding, onOpenClean, onOpenBreed, onShowTank }) {
    Object.assign(this, { mailbox, manager, expeditions, economy, wallet, items, ops, cleanView, careView, allianceView, previews, toast, breeding, onOpenClean, onOpenBreed, onShowTank });
    this.open = null;
    this.tab = 'system';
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
    this.allianceView?.claims.sync();
    for (const trip of this.expeditions.trips) {
      if (!this.expeditions.isDone(trip, now)) continue;
      const d = getDestination(trip.dest);
      mb.add({ key: `trip:${trip.seed}`, kind: 'trip', title: tr('{0}の調査隊が帰還しました', [d.name]), body: tr('{0}での採取を終えて戻りました。採取した生き物を受け取ってください。', [d.name]), data: { seed: trip.seed, dest: d.name }, actionable: true });
    }
    const keepersShort = this.ops.staff.keeper < this.ops.required.keeper;
    for (const t of this.manager.tanks) {
      const uid = t.userData.uid;
      const name = tankLabel(this.manager, t);
      // 飼育員が足りているときは自動でエサをあげるので、足りないときだけ知らせる
      if (keepersShort && hasLife(t) && isHungry(t, now)) {
        mb.add({ key: `feed:${uid}:${t.userData.care?.fed ?? 0}`, kind: 'feed', title: tr('{0} の生き物がお腹をすかせています', [name]), body: tr('飼育員が足りないため、{0}のエサやりが止まっています。エサやりを指示するか、スタッフで飼育員を増やしてください。', [name]), data: { uid }, actionable: true });
      }
    }
    this._scanClean(now);
    // 他の画面で対応済みになったものは閉じる
    for (const m of [...mb.items]) {
      if (!m.actionable || m.done) continue;
      const t = this.manager.objects.get(m.data.uid);
      if (m.kind === 'trip' && !this.expeditions.trips.some((x) => x.seed === m.data.seed)) mb.finish(m.id, tr('受け取り済みです'));
      else if (m.kind === 'feed' && (!t || !isHungry(t, now))) mb.finish(m.id, tr('対応済みです'));
      else if (m.kind === 'breed') mb.remove(m.id); // 前の版の、期限つきの世話の知らせ
      else if (m.kind === 'baby' && this.breeding.births.of(m.data.uid)?.seed !== m.data.seed) mb.finish(m.id, tr('稚魚は回収済みか、水槽がなくなりました'));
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
    const body = (n) => tr('水槽{0}基の掃除が滞っていて、見栄えと集客が下がっています。タップすると掃除の画面を開き、まとめて掃除できます。', [n]);
    if (dirty && !open) mb.add({ key: `cleanAll:${now}`, kind: 'cleanAll', title: tr('水槽の掃除が滞っています'), body: body(dirty), data: { n: dirty }, actionable: true });
    else if (open && dirty && open.data.n !== dirty) {
      open.data.n = dirty;
      open.body = body(dirty);
    } else if (open && !dirty) mb.finish(open.id, tr('掃除を済ませました'));
  }

  /** 採取倍を使うか聞いてから、帰還した隊の成果を受け取る。やめたら null */
  async askAndClaim(trips) {
    const mults = await askCatchMults({ items: this.items, expeditions: this.expeditions, trips });
    return mults && this.claimTrips(trips.map((t) => t.seed), mults);
  }

  /** 帰還した隊（seed で指定）の成果をまとめて受け取り、対応するメールを閉じる。mults：{ seed: 採取倍の倍数 }。{ got, released, trips } を返す */
  claimTrips(seeds, mults = {}) {
    const ex = this.expeditions;
    const seenBefore = { ...ex.seen }; // 初めての種に NEW を付けるため、受け取る前の図鑑の記録
    const all = { got: [], released: [], refused: [], trips: 0 };
    const mails = [];
    for (const seed of seeds) {
      const i = ex.trips.findIndex((x) => x.seed === seed);
      if (i < 0 || !ex.isDone(ex.trips[i])) continue;
      const got = ex.claim(i, Date.now(), mults[seed]);
      const released = [...ex.released];
      all.got.push(...got);
      all.released.push(...released);
      all.refused.push(...ex.refused);
      all.trips++;
      const mail = this.mailbox.items.find((m) => m.key === `trip:${seed}`);
      if (mail) {
        mails.push(mail);
        mail.data.got = countIds(got);
        mail.data.released = countIds(released);
        this.mailbox.finish(mail.id, got.length || released.length || ex.refused.length ? tr('受け取りました') : tr('持ち帰れる生き物はいませんでした'));
      }
    }
    gain([...creatureGains(all.got, false, seenBefore), ...creatureGains(all.released, true), ...creatureGains(all.refused, 'refuse')]); // 受け取った物は獲得アイテム一覧で見せる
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
    const tabs = TABS.map(([id, ic, name]) => {
      const n = unread(id);
      return `<button data-act="mail-tab" data-id="${id}" class="${this.tab === id ? 'active' : ''}">${tabIb(ic, name, n ? `<i class="ml-count">${n}</i>` : '')}</button>`;
    }).join('');
    const list = groupMails(mb.items.filter((m) => TAB_OF(m.kind) === this.tab));
    const tools = list.length ? `<div class="ml-tools"><small>${tr('{0}件 ・ 未読 {1}件', [list.length, unread(this.tab)])}</small><button data-act="mail-read-all" ${unread(this.tab) ? '' : 'disabled'}>${ib('checkAll', tr('すべて既読'))}</button><button data-act="mail-clear" ${confirmAttr({ title: tr('既読を整理'), text: tr('このタブの読み終わったメールを消します。まだ対応していないメールは残ります。'), ok: tr('整理する') })}>${ib('eraser', tr('既読を整理'))}</button></div>` : '';
    const top = this._claimBox();
    const empty = {
      system: tr('運営からのお知らせ、1日の報告（評価・まとめ）や留守中の報告、水槽の掃除・エサやりの依頼が届きます。'),
      report: tr('調査隊が帰還すると、採取結果がここに届きます。'),
      ally: tr('同盟の設立・加入や、合同調査の完了と成果の受け取りが記録されます。'),
    }[this.tab];
    const ctx = { when, expeditions: this.expeditions, previews: this.previews };
    const rows = list.map((e) => (e.group ? groupRow(e.group, { ...ctx, open: this.open === e.group.key }) : this._row(e.mail))).join('');
    return `<div class="gs-tabs ml-tabs">${tabs}</div>${top}${tools}${rows || `<p class="gs-empty">${empty}</p>`}`;
  }

  /** システムタブの、受け取っていない報酬のメール */
  get systemGifts() {
    return this.mailbox.items.filter((m) => isGift(m) && TAB_OF(m.kind) === 'system');
  }

  /** タブの上部：受け取れる物の件数と「まとめて受け取る」（受け取れる物が無いときは出さない） */
  _claimBox() {
    const [label, n, sub] = {
      system: () => {
        const list = this.systemGifts;
        return [tr('報酬'), list.length, list.length ? tr('合計 {0}', [rewardText(sumRewards(list))]) : ''];
      },
      report: () => {
        const ready = this.readyTrips;
        return [tr('採取結果'), ready.length, ready.map((t) => getDestination(t.dest).name).join(tr('・'))];
      },
      ally: () => {
        const by = this.allianceView.claims.counts();
        const list = JOINT_PROJECTS.filter((p) => by[p.id]);
        return [tr('合同調査の成果'), list.reduce((s, p) => s + by[p.id], 0), list.map((p) => p.name).join(tr('・'))];
      },
    }[this.tab]();
    if (!n) return '';
    const busy = this.tab === 'ally' && this.allianceView.claims.busy;
    return `<div class="st-sum gf-ready"><b>${icon('gift', 18)} ${tr('受け取れる{0} {1}件', [label, n])}</b>${sub ? `<small>${esc(sub)}</small>` : ''}<button data-act="mail-claim-all" class="primary tv-wide" ${busy ? 'disabled' : ''}>${busy ? ib('take', tr('受け取り中…'), '…') : ib('take', tr('まとめて受け取る'), n)}</button></div>`;
  }

  /** システムタブの報酬を全部受け取る */
  async takeSystem(rerender) {
    const list = this.systemGifts;
    this.takeOffline(list.filter((m) => m.kind === 'offline'));
    this.takeRewards(list);
    // 運営の添付は1通ずつサーバーに聞く。1通が失敗しても残りは受け取る
    for (const m of list.filter((x) => x.kind === 'news')) await this.news?.claim(m).catch((err) => this.toast(err.message, { error: true }));
    rerender?.();
  }

  /** 新種発見などの報酬を受け取る（中身は mailRewards.js） */
  takeRewards(mails) {
    const { mailbox, economy, wallet, items } = this;
    claimRewards(mails, { mailbox, economy, wallet, items });
  }

  /** 留守中の売上を受け取る（古い版のメール。1通でも、まとめてでも） */
  takeOffline(mails) {
    if (!mails.length) return;
    const total = mails.reduce((s, m) => s + m.data.net, 0);
    this.economy.earn(total);
    gain([{ kind: 'coin', n: total }]);
    for (const m of mails) this.mailbox.finish(m.id, tr('{0} を受け取りました', [coinText(m.data.net)]));
  }

  /** 合同調査の成果を全部受け取る（同盟画面と同じ処理） */
  claimAllRuns(rerender) {
    this.allianceView.claims.claimAll().catch((err) => this.toast(err.message, { error: true })).finally(() => rerender?.());
  }

  _row(m) {
    const open = this.open === m.id;
    const state = stateMark(isGift(m), m.actionable && !m.done);
    const snippet = m.result && !open ? m.result : m.body;
    const top = `<button class="ml-head ${m.read ? '' : 'unread'}" data-act="mail-open" data-id="${m.id}"><span class="ml-ico">${icon(KIND_ICON[m.kind] ?? 'mail', 20)}</span><span class="ml-text"><span class="ml-title">${esc(m.title)}</span><span class="ml-snip">${esc(mailSummary(m) ?? snippet)}</span></span>${state}<small>${when(m.at)}</small></button>`;
    if (!open) return `<div class="ml-mail"><div class="ml-line">${top}${this._quick(m)}</div></div>`;
    const result = m.result ? `<p class="ml-result">${esc(m.result)}</p>` : '';
    const actions = m.done ? '' : this._actions(m);
    return `<div class="ml-mail open">${top}<div class="ml-body"><p>${esc(m.body)}</p>${this._gift(m)}${mailDetail(m, this)}${result}<div class="gs-btns">${actions}${m.kind === 'allyall' && !m.done ? '' : `<button data-act="mail-del" data-id="${m.id}">${ib('trash', tr('削除'))}</button>`}</div></div></div>`;
  }

  /** 運営のお知らせの添付ダイヤ：本文のすぐ下のボタンを押したときだけ受け取る */
  _gift(m) {
    if (m.kind !== 'news' || !m.actionable || m.done) return '';
    return `<div class="gs-btns"><button data-act="mail-news" data-id="${m.id}" class="primary">${ib('take', tr('{0}ダイヤを受け取る', [m.data.gems]), dia(m.data.gems))}</button></div>`;
  }

  /** 一覧の行から開かずに受け取るボタン（受け取れるメールだけ） */
  _quick(m) {
    if (!m.actionable || m.done) return '';
    const act = isReward(m) ? 'mail-reward' : { trip: 'mail-claim', offline: 'mail-take', allyall: 'mail-ally-all' }[m.kind];
    return act ? `<button class="ml-quick primary" data-act="${act}" data-id="${m.id}" ${m.kind === 'allyall' && this.allianceView.claims.busy ? 'disabled' : ''}>${ib('take', tr('受け取る'))}</button>` : '';
  }

  _actions(m) {
    if (!m.actionable) return ''; // 記録だけのメール
    const btn = (act, text, ok = true, primary = true) => `<button data-act="${act}" data-id="${m.id}" class="${primary ? 'primary' : ''}" ${ok ? '' : 'disabled'}>${text}</button>`;
    if (isReward(m)) return btn('mail-reward', ib('take', tr('受け取る')));
    if (m.kind === 'trip') return btn('mail-claim', ib('take', tr('受け取る')));
    if (m.kind === 'offline') return btn('mail-take', ib('take', tr('受け取る'), yen(m.data.net)));
    if (m.kind === 'allyall') return btn('mail-ally-all', ib('take', tr('成果をまとめて受け取る')), !this.allianceView.claims.busy);
    if (m.kind === 'news') return ''; // 受け取りボタンは本文のすぐ下（_gift）
    const t = this.manager.objects.get(m.data.uid);
    if (!t) return '';
    if (m.kind === 'feed') return btn('mail-feed', ib('feed', tr('エサやり'), yen(feedCost(t))), this.economy.canAfford(feedCost(t)));
    return '';
  }

  act(act, id, b, rerender) {
    if (!act.startsWith('mail-')) return false;
    const mb = this.mailbox;
    if (act === 'mail-tab') return (this.tab = id), (this.open = null), true;
    if (act === 'mail-read-all') return mb.items.forEach((m) => TAB_OF(m.kind) === this.tab && mb.read(m.id)), true;
    if (act === 'mail-clear') return mb.clearDone((m) => TAB_OF(m.kind) === this.tab), (this.open = null), true;
    if (act === 'mail-claim-all') {
      if (this.tab === 'system') return this.takeSystem(rerender), true;
      act = this.tab === 'report' ? 'mail-gift-all' : 'mail-ally-all';
    }
    if (act === 'mail-gift-all') {
      this.askAndClaim(this.readyTrips).then((r) => {
        if (r?.bundle && this.open === 'pending:trip') this.open = `done:${r.bundle}`; // 受け取った結果をまとめのまま開いておく
        rerender?.();
      });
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
    if (act === 'mail-open' && !m.done && { breedCare: this.onOpenBreed, baby: this.onShowTank }[m.kind]) {
      // 世話の知らせは繁殖施設へ、赤ちゃんの知らせはその水槽へ
      mb.read(m.id);
      if (m.kind === 'baby') this.onShowTank(m.data.uid);
      else this.onOpenBreed();
      return true;
    }
    if (act === 'mail-open') {
      this.open = this.open === m.id ? null : m.id;
      mb.read(m.id);
    } else if (act === 'mail-del') {
      if (m.actionable && !m.done) {
        askConfirm({ title: tr('メールの削除'), text: isReward(m) || (m.kind === 'news' && isGift(m)) ? tr('まだ報酬を受け取っていないメールです。削除すると受け取れません。削除しますか？') : tr('まだ対応していないメールです。削除しますか？'), ok: tr('削除する'), danger: true }).then((ok) => {
          if (!ok) return;
          mb.remove(m.id);
          rerender?.();
        });
        return true;
      }
      mb.remove(m.id);
    } else if (act === 'mail-reward') {
      this.takeRewards([m]);
    } else if (act === 'mail-take') {
      if (!m.done) this.takeOffline([m]);
    } else if (act === 'mail-claim') {
      const trip = this.readyTrips.find((t) => t.seed === m.data.seed);
      if (trip) this.askAndClaim([trip]).then(() => rerender?.());
      else mb.finish(m.id, tr('受け取り済みです'));
    } else if (act === 'mail-news') {
      this.news?.claim(m).catch((err) => this.toast(err.message, { error: true })).finally(() => rerender?.());
    } else if (act === 'mail-feed') {
      const t = this.manager.objects.get(m.data.uid);
      if (t) this.careView.act('care-feed', String(m.data.uid));
      if (t && !isHungry(t)) mb.finish(m.id, tr('エサをあげました'));
    }
    return true;
  }
}
