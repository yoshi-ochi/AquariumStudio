import { ib } from './iconBtn.js';
import { ITEMS, PACKS, PASS, TEAM_UNLOCK, EXCHANGE, EARN } from '../management/walletData.js';
import { jobHtml, boostButton } from '../building/builder.js';
import { coin, dia, diaBtn } from './currency.js';
import { loginDia } from '../game/loginStreak.js';
import { confirmRestore, restoreHtml } from './loginBonus.js';
import { BIGWOOD_SET } from '../decor/decorData.js';
import { INTERIOR_DEFS } from '../tanks/tankData.js';
import { SLUG_STAGE } from '../building/slugHall.js';
import { icon } from './icons.js';
import { gain } from './rewardReveal.js';
import { openPurchaseWait, showAppOnly } from './purchaseWait.js';
import { appStoreUrl } from '../online/appLinks.js';
import { t as tr, LOCALE } from '../i18n/i18n.js';

/** 購入・復元の失敗の理由。ストアの英語のエラーはそのまま出さず、日本語の案内に原因を添える */
const reason = (err) => {
  const m = String(err?.message ?? err ?? '');
  return err?.known || /[ぁ-んァ-ヶ一-龠]/.test(m) ? m : tr('通信やストアの状態を確かめて、もう一度お試しください。{0}', [m ? `（${m}）` : '']);
};
const date = (t) => new Date(t).toLocaleDateString(LOCALE, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const kindName = { catch: tr('採取倍'), boost: tr('加速'), nurse: tr('保育管理'), event: tr('イベントカード') };
/** 種類ごとの説明（カードには名前・所持数・値段だけを出す） */
const kindNote = {
  catch: tr('遠征の成果を見てから使い、受け取る数を増やす（合同調査を除く）'),
  boost: tr('建築・遠征・繁殖（産卵・ふ化）の残り時間を縮める'),
  nurse: tr('保育中の世話を、その時間ぶん自動で済ませる'),
  event: tr('館内イベントを1回開催できる'),
};
/** カードの名前：見出しの種類名と重なる頭の部分を省く（「イベントカード：特別展」→「特別展」、「加速 1分」→「1分」） */
const shortName = (it) => it.name.replace(/^(イベントカード：|加速 |保育管理 )/, '');

/**
 * ショップの中身。アイテムの「ショップ」タブでは 水槽・ダイヤ・アイテム・工事 のタブに分けて出す（section）：
 *   ダイヤ：財布と両替・ダイヤを買う・毎日のダイヤ
 *   アイテム：館長パスと解放（調査隊・大型流木・ウミウシ館）・ダイヤで買うカード
 *   工事：進めている工事と加速
 * 有料の商品は purchases.js を通す（iPhone アプリは App内課金、開発中はテスト購入、公開版のブラウザは表示だけ）。
 */
export class StoreView {
  constructor({ wallet, items, daily, purchases, builder, toast, onChange, onMissions }) {
    Object.assign(this, { wallet, items, daily, purchases, builder, toast, onChange, onMissions });
  }

  /** すべてを1つに並べる（単独のショップの画面） */
  html() {
    const p = this._parts();
    return `${p.wallet}${p.buyDia}${p.pass}${p.teams}${p.wood}${p.slug}${p.daily}${p.work}${p.groups}`;
  }

  /** タブごとの中身：'dia' | 'items' | 'work' */
  section(tab) {
    const p = this._parts();
    if (tab === 'items') return `<h4 class="gs-sub">${tr('パスと解放')}</h4>${p.pass}${p.teams}${p.wood}${p.slug}${p.restore}${p.groups}`;
    if (tab === 'work') return p.work;
    return `${p.wallet}${p.buyDia}${p.daily}`;
  }

  _parts() {
    const w = this.wallet;
    const mode = this.purchases.mode;
    const dev = mode === 'dev';
    const ex = (units) => `<button ${diaBtn(w, EXCHANGE.dia * units, 'st-exchange', units, { cls: '' })}>${dia(EXCHANGE.dia * units)} → ${coin(EXCHANGE.coin * units)}</button>`;
    const wallet = `<div class="st-sum"><div class="st-head"><b>${tr('ダイヤ {0}', [dia(w.total)])}</b><small>${tr('無償 {0} ・ 有償 {1}', [w.free.toLocaleString(LOCALE), w.paid.toLocaleString(LOCALE)])}</small></div>
      <small>${tr('使うときは無償ダイヤから先に減ります。ダイヤはコインに両替できます（コインはダイヤにできません）。')}</small>
      <div class="gs-btns">${ex(1)}${ex(10)}</div></div>`;
    const d = this.daily;
    const { done, total, ready } = d.info;
    const daily = `<h4 class="gs-sub">${tr('毎日のダイヤ')}</h4><div class="st-sum"><small>${tr('連続ログインボーナス 今日 {0}（連続{1}日目 ・ 受け取り済み） ・ 明日 {2}', [dia(loginDia(d.streak)), d.streak, dia(loginDia(d.streak + 1))])}</small>${restoreHtml(d, 'st-streak')}
      <div class="gs-btns"><button data-act="st-mission" class="${ready ? 'primary' : ''}">${ib('checklist', tr('デイリーミッション'), `${done}/${total}`)}</button></div>
      <small>${tr('清掃完了 {0}/回 ・ 今日あと{1}回 ・ 1日の評価 S {2}〜C {3}', [dia(EARN.clean), d.cleanLeft, EARN.daily.S, EARN.daily.C])}</small></div>`;
    const job = this.builder.construction.jobs[0];
    const work = `<h4 class="gs-sub">${tr('工事')}</h4>${job ? `<div class="gs-row"><div class="gs-info"><b>${job.label}</b>${jobHtml(job)}</div>${boostButton(job)}</div>` : `<p class="gs-empty">${tr('進めている工事はありません。増築・昇格・生け簀の工事は同時に1件です。')}</p>`}`;
    const card = (it) => `<div class="st-item" title="${it.text}"><b>${shortName(it)}</b><small>${tr('所持 {0}', [this.items.count(it.id)])}</small><button ${diaBtn(w, it.price, 'st-item', it.id)}>${dia(it.price)}</button></div>`;
    const groups = Object.keys(kindName).map((k) => `<h4 class="gs-sub">${kindName[k]}</h4><p class="st-note">${kindNote[k]}</p><div class="st-items">${ITEMS.filter((it) => it.kind === k).map(card).join('')}</div>`).join('');
    const buy = (id, yen, ok = true) => `<button data-act="st-buy" data-id="${id}" class="primary" ${ok && !this.busy ? '' : 'disabled'}>${this.purchases.priceLabel(id, yen)}${dev ? tr('（テスト）') : ''}</button>`;
    const pass = `<div class="gs-row"><div class="gs-info"><b>${tr('館長パス（{0}日）', [PASS.days])}</b>
      <small>${tr('放置収入の上限{0}時間 ・ 調査隊+{1}（期間中） ・ 採取倍{2}枚 ・ {3}ダイヤ', [PASS.offlineHours, PASS.teams, PASS.catchCards, PASS.dia.toLocaleString(LOCALE)])}</small>
      <small>${tr('{0} ・ 自動更新はありません', [w.hasPass() ? tr('有効：{0}まで（買い足すと{1}日延長）', [date(w.passUntil), PASS.days]) : tr('未購入')])}</small></div>${buy(PASS.id, PASS.yen)}</div>`;
    const teams = `<div class="gs-row"><div class="gs-info"><b>${tr('調査隊の永久解放')}</b><small>${tr('同時に出せる調査隊が1隊ずつ増えます（{0}隊まで） ・ 解放済み {1}/{2}', [TEAM_UNLOCK.max, w.teams, TEAM_UNLOCK.max])}</small></div>${buy(TEAM_UNLOCK.id, TEAM_UNLOCK.yen, w.teams < TEAM_UNLOCK.max)}</div>`;
    const woodOwned = INTERIOR_DEFS.filter((d) => d.unlock === 'dia');
    const woodLeft = woodOwned.filter((d) => !this.purchases.decor?.ownsDef(d)).length;
    const wood = `<div class="gs-row"><div class="gs-info"><b>${tr('大型流木セット')}</b><small>${tr('大型流木{0}形（{1}）をまとめて解放。1形ずつならカタログから{2}ダイヤ ・ 未解放 {3}/{4}', [woodOwned.length, woodOwned.map((d) => d.name.replace(tr('大型流木：'), '')).join(tr('・')), BIGWOOD_SET.dia ?? 300, woodLeft, woodOwned.length])}</small></div>${buy(BIGWOOD_SET.id, BIGWOOD_SET.yen, woodLeft > 0)}</div>`;
    const owned = this.purchases.slugStage;
    const slug = `<div class="gs-row"><div class="gs-info"><b>${tr('ウミウシ館')}</b><small>${tr('ウミウシだけを展示する専用の棟（2Fから上はコインで建て増し）と、ウミウシだけを捕る調査隊の「ウミウシモード」を解放。ウミウシは通常の調査隊では捕れません')}</small><small>${owned ? tr('解放済み') : tr('未購入')}</small></div>${buy(SLUG_STAGE.id, SLUG_STAGE.yen, !owned)}</div>`;
    // 一番小さいパックの単価を基準にした「お得」の割合
    const base = PACKS[0].dia / PACKS[0].yen;
    const packs = PACKS.map((p) => {
      const bonus = Math.round(((p.dia / p.yen) / base - 1) * 100);
      return `<div class="gs-row st-pack"><span class="st-pack-ico">${icon('gem', 26)}</span><div class="gs-info"><b>${p.dia.toLocaleString(LOCALE)}<small>${tr('ダイヤ')}</small></b>${bonus >= 1 ? `<em class="st-bonus">${tr('{0}%お得', [bonus])}</em>` : ''}</div>${buy(p.id, p.yen)}</div>`;
    }).join('');
    const note = dev
      ? `<p class="gs-empty">${tr('開発中のテスト購入です（この端末にだけ記録され、お金はかかりません）。')}</p>`
      : mode === 'store'
        ? `<p class="gs-empty">${tr('購入した有償ダイヤ・パス・解放はアカウントに記録されます。{0}', [this.purchases.online?.isGuest ? tr('ゲストのままだと、アプリを消したときに戻せません。ユーザー設定でメールアドレスか Apple・Google を登録しておくと安心です。') : ''])}</p>`
        : `<p class="gs-empty">${tr('購入は App Store のアプリ版で行えます。買った分はこの画面にも反映されます。')}</p>`;
    const restore = mode === 'store' ? `<button data-act="st-restore" class="tv-wide">${tr('購入を復元')}</button>` : '';
    const buyDia = `<h4 class="gs-sub" id="st-packs">${tr('ダイヤを買う')}</h4>${note}${packs}${restore}`;
    // 解放（非消耗型）の並ぶアイテムのタブにも「購入を復元」を出す
    return { wallet, buyDia, pass, teams, wood, slug, daily, work, groups, restore };
  }

  act(act, id) {
    if (act === 'st-exchange') {
      this.wallet.exchange(+id).then((ok) => ok && gain([{ kind: 'coin', n: EXCHANGE.coin * id }]));
    } else if (act === 'st-mission') {
      this.onMissions?.();
    } else if (act === 'st-streak') {
      confirmRestore(this.daily).then((ok) => ok && this.onChange?.());
    } else if (act === 'st-item') {
      this.items.buy(id).then((ok) => ok && gain([{ kind: 'item', id }]));
    } else if (act === 'build-boost') {
      const [kind, jid] = id.split('|');
      this.builder.boost(kind, kind === 'stage' ? +jid : jid);
    } else if (act === 'st-restore') {
      if (this.busy) return true;
      this.busy = true;
      // 待つ間は画面を切り替える（途中の段階は待ち画面に出す）
      const wait = this.purchases.mode === 'store' ? openPurchaseWait({ title: tr('購入を復元しています'), steps: [tr('準備'), tr('照合'), tr('反映')] }) : null;
      this.purchases.restore((t) => wait?.step(t)).finally(() => { this.busy = false; }).then(async () => {
        if (wait) await wait.finish(tr('購入を復元しました'));
        else this.toast(tr('購入を復元しました'));
        this.onChange?.();
      }, async (err) => {
        if (wait) await wait.fail(reason(err), { title: tr('復元できませんでした') });
        else this.toast(tr('復元できませんでした：{0}', [reason(err)]), { error: true, duration: 10000 });
        this.onChange?.();
      });
    } else if (act === 'st-buy') {
      if (this.purchases.mode === 'web') { // Web版では買えない。アプリ版へ案内する
        showAppOnly(appStoreUrl('web_shop'));
        return true;
      }
      if (this.busy) return true;
      this.busy = true;
      // 待つ間は画面を切り替え、途中の段階を出し続ける（止まったときに、どこで止まったかが分かるように）
      const wait = this.purchases.mode === 'store' ? openPurchaseWait({ title: tr('購入しています'), steps: [tr('準備'), tr('商品'), tr('支払い'), tr('反映')] }) : null;
      this.purchases.buy(id, (t) => wait?.step(t)).finally(() => { this.busy = false; }).then(async (result) => {
        if (result === 'cancel') {
          wait?.close();
          if (!wait) this.toast(tr('購入をやめました'));
          return this.onChange?.();
        }
        if (result === 'pending') {
          // 支払いは済んでいる。付与（RevenueCat の Webhook → サーバー）が遅れているか、届いていない
          const msg = tr('反映に時間がかかっています。しばらくしてからショップを開き直してください');
          if (wait) await wait.fail(msg, { title: tr('支払いは済みました'), soft: true });
          else this.toast(tr('支払いは済みました。{0}', [msg]), { duration: 12000 });
          return this.onChange?.();
        }
        if (wait) await wait.finish(tr('購入できました'));
        // 見せるだけ（ダイヤやアイテムの付与はサーバー側・purchases.js で済んでいる）
        const pack = PACKS.find((p) => p.id === id);
        if (pack) gain([{ kind: 'dia', n: pack.dia }]);
        else if (id === PASS.id) gain([{ kind: 'dia', n: PASS.dia }, { kind: 'item', id: 'catchX2', n: PASS.catchCards }]);
        else if (id === BIGWOOD_SET.id) gain(INTERIOR_DEFS.filter((d) => d.unlock === 'dia').map((d) => ({ kind: 'decor', key: `obj:${d.id}`, name: d.name, n: 1 })));
        else if (!wait) this.toast(tr('購入しました'));
        this.onChange?.();
      }, async (err) => {
        // 原因が読めるように、閉じるまで出したままにする
        if (wait) await wait.fail(reason(err), { title: tr('購入できませんでした') });
        else this.toast(tr('購入できませんでした：{0}', [reason(err)]), { error: true, duration: 10000 });
        this.onChange?.();
      });
    } else return false;
    return true;
  }
}
