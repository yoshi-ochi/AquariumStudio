import { ITEMS, PACKS, PASS, TEAM_UNLOCK, EXCHANGE, EARN } from '../management/walletData.js';
import { jobHtml, boostButton } from '../building/builder.js';
import { coin, dia, diaBtn } from './currency.js';
import { BIGWOOD_SET } from '../decor/decorData.js';
import { INTERIOR_DEFS } from '../tanks/tankData.js';
import { SLUG_STAGE } from '../building/slugHall.js';
import { icon } from './icons.js';
import { gain } from './rewardReveal.js';
import { openPurchaseWait, showAppOnly } from './purchaseWait.js';
import { appStoreUrl } from '../online/appLinks.js';

/** 購入・復元の失敗の理由。ストアの英語のエラーはそのまま出さず、日本語の案内に原因を添える */
const reason = (err) => {
  const m = String(err?.message ?? err ?? '');
  return /[ぁ-んァ-ヶ一-龠]/.test(m) ? m : `通信やストアの状態を確かめて、もう一度お試しください。${m ? `（${m}）` : ''}`;
};
const date = (t) => new Date(t).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const kindName = { catch: '採取倍', boost: '加速', nurse: '保育管理', event: 'イベントカード' };
/** 種類ごとの説明（カードには名前・所持数・値段だけを出す） */
const kindNote = {
  catch: '遠征の成果を見てから使い、受け取る数を増やす（合同調査を除く）',
  boost: '建築・遠征・繁殖（産卵・ふ化）・卵のふ化の残り時間を縮める',
  nurse: '保育中の世話を、その時間ぶん自動で済ませる',
  event: '館内イベントを1回開催できる',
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
  constructor({ wallet, items, daily, purchases, builder, toast, onChange }) {
    Object.assign(this, { wallet, items, daily, purchases, builder, toast, onChange });
  }

  /** すべてを1つに並べる（単独のショップの画面） */
  html() {
    const p = this._parts();
    return `${p.wallet}${p.buyDia}${p.pass}${p.teams}${p.wood}${p.slug}${p.daily}${p.work}${p.groups}`;
  }

  /** タブごとの中身：'dia' | 'items' | 'work' */
  section(tab) {
    const p = this._parts();
    if (tab === 'items') return `<h4 class="gs-sub">パスと解放</h4>${p.pass}${p.teams}${p.wood}${p.slug}${p.restore}${p.groups}`;
    if (tab === 'work') return p.work;
    return `${p.wallet}${p.buyDia}${p.daily}`;
  }

  _parts() {
    const w = this.wallet;
    const mode = this.purchases.mode;
    const dev = mode === 'dev';
    const ex = (units) => `<button ${diaBtn(w, EXCHANGE.dia * units, 'st-exchange', units, { cls: '' })}>${dia(EXCHANGE.dia * units)} → ${coin(EXCHANGE.coin * units)}</button>`;
    const wallet = `<div class="st-sum"><div class="st-head"><b>ダイヤ ${dia(w.total)}</b><small>無償 ${w.free.toLocaleString('ja-JP')} ・ 有償 ${w.paid.toLocaleString('ja-JP')}</small></div>
      <small>使うときは無償ダイヤから先に減ります。ダイヤはコインに両替できます（コインはダイヤにできません）。</small>
      <div class="gs-btns">${ex(1)}${ex(10)}</div></div>`;
    const d = this.daily;
    const tasks = d.tasks.map((t) => `<li class="${t.done ? 'done' : ''}">${t.done ? '✓' : '・'} ${t.text}（${dia(t.dia)}）</li>`).join('');
    const daily = `<h4 class="gs-sub">毎日のダイヤ</h4><div class="st-sum"><small>ログインボーナス ${dia(EARN.login)}${d.state.login ? ' ・ 受け取り済み' : ''}</small>
      <ul class="st-tasks">${tasks}</ul>
      <small>清掃完了 ${dia(EARN.clean)}/回 ・ 今日あと${d.cleanLeft}回 ・ 1日の評価 S ${EARN.daily.S}〜C ${EARN.daily.C}</small></div>`;
    const job = this.builder.construction.jobs[0];
    const work = `<h4 class="gs-sub">工事</h4>${job ? `<div class="gs-row"><div class="gs-info"><b>${job.label}</b>${jobHtml(job)}</div>${boostButton(job)}</div>` : '<p class="gs-empty">進めている工事はありません。増築・昇格・生け簀の工事は同時に1件です。</p>'}`;
    const card = (it) => `<div class="st-item" title="${it.text}"><b>${shortName(it)}</b><small>所持 ${this.items.count(it.id)}</small><button ${diaBtn(w, it.price, 'st-item', it.id)}>${dia(it.price)}</button></div>`;
    const groups = Object.keys(kindName).map((k) => `<h4 class="gs-sub">${kindName[k]}</h4><p class="st-note">${kindNote[k]}</p><div class="st-items">${ITEMS.filter((it) => it.kind === k).map(card).join('')}</div>`).join('');
    const buy = (id, yen, ok = true) => `<button data-act="st-buy" data-id="${id}" class="primary" ${ok && !this.busy ? '' : 'disabled'}>${this.purchases.priceLabel(id, yen)}${dev ? '（テスト）' : ''}</button>`;
    const pass = `<div class="gs-row"><div class="gs-info"><b>館長パス（${PASS.days}日）</b>
      <small>放置収入の上限${PASS.offlineHours}時間 ・ 調査隊+${PASS.teams}（期間中） ・ 採取倍${PASS.catchCards}枚 ・ ${PASS.dia.toLocaleString('ja-JP')}ダイヤ</small>
      <small>${w.hasPass() ? `有効：${date(w.passUntil)}まで（買い足すと${PASS.days}日延長）` : '未購入'} ・ 自動更新はありません</small></div>${buy(PASS.id, PASS.yen)}</div>`;
    const teams = `<div class="gs-row"><div class="gs-info"><b>調査隊の永久解放</b><small>同時に出せる調査隊が1隊ずつ増えます（${TEAM_UNLOCK.max}隊まで） ・ 解放済み ${w.teams}/${TEAM_UNLOCK.max}</small></div>${buy(TEAM_UNLOCK.id, TEAM_UNLOCK.yen, w.teams < TEAM_UNLOCK.max)}</div>`;
    const woodOwned = INTERIOR_DEFS.filter((d) => d.unlock === 'dia');
    const woodLeft = woodOwned.filter((d) => !this.purchases.decor?.ownsDef(d)).length;
    const wood = `<div class="gs-row"><div class="gs-info"><b>大型流木セット</b><small>大型流木${woodOwned.length}形（${woodOwned.map((d) => d.name.replace('大型流木：', '')).join('・')}）をまとめて解放。1形ずつならカタログから${BIGWOOD_SET.dia ?? 300}ダイヤ ・ 未解放 ${woodLeft}/${woodOwned.length}</small></div>${buy(BIGWOOD_SET.id, BIGWOOD_SET.yen, woodLeft > 0)}</div>`;
    const owned = this.purchases.slugStage;
    const slug = `<div class="gs-row"><div class="gs-info"><b>ウミウシ館</b><small>ウミウシだけを展示する専用の棟（2Fから上はコインで建て増し）と、ウミウシだけを捕る調査隊の「ウミウシモード」を解放。ウミウシは通常の調査隊では捕れません</small><small>${owned ? '解放済み' : '未購入'}</small></div>${buy(SLUG_STAGE.id, SLUG_STAGE.yen, !owned)}</div>`;
    // 一番小さいパックの単価を基準にした「お得」の割合
    const base = PACKS[0].dia / PACKS[0].yen;
    const packs = PACKS.map((p) => {
      const bonus = Math.round(((p.dia / p.yen) / base - 1) * 100);
      return `<div class="gs-row st-pack"><span class="st-pack-ico">${icon('gem', 26)}</span><div class="gs-info"><b>${p.dia.toLocaleString('ja-JP')}<small>ダイヤ</small></b>${bonus >= 1 ? `<em class="st-bonus">${bonus}%お得</em>` : ''}</div>${buy(p.id, p.yen)}</div>`;
    }).join('');
    const note = dev
      ? '<p class="gs-empty">開発中のテスト購入です（この端末にだけ記録され、お金はかかりません）。</p>'
      : mode === 'store'
        ? `<p class="gs-empty">購入した有償ダイヤ・パス・解放はアカウントに記録されます。${this.purchases.online?.isGuest ? 'ゲストのままだと、アプリを消したときに戻せません。ユーザー設定でメールアドレスか Apple・Google を登録しておくと安心です。' : ''}</p>`
        : '<p class="gs-empty">購入は App Store のアプリ版で行えます。買った分はこの画面にも反映されます。</p>';
    const restore = mode === 'store' ? '<button data-act="st-restore" class="tv-wide">購入を復元</button>' : '';
    const buyDia = `<h4 class="gs-sub" id="st-packs">ダイヤを買う</h4>${note}${packs}${restore}`;
    // 解放（非消耗型）の並ぶアイテムのタブにも「購入を復元」を出す
    return { wallet, buyDia, pass, teams, wood, slug, daily, work, groups, restore };
  }

  act(act, id) {
    if (act === 'st-exchange') {
      if (this.wallet.exchange(+id)) gain([{ kind: 'coin', n: EXCHANGE.coin * id }]);
    } else if (act === 'st-item') {
      if (this.items.buy(id)) gain([{ kind: 'item', id }]);
      else this.toast('ダイヤが足りません', { error: true });
    } else if (act === 'build-boost') {
      const [kind, jid] = id.split('|');
      this.builder.boost(kind, kind === 'stage' ? +jid : jid);
    } else if (act === 'st-restore') {
      if (this.busy) return true;
      this.busy = true;
      // 待つ間は画面を切り替える（途中の段階は待ち画面に出す）
      const wait = this.purchases.mode === 'store' ? openPurchaseWait({ title: '購入を復元しています', steps: ['準備', '照合', '反映'] }) : null;
      this.purchases.restore((t) => wait?.step(t)).finally(() => { this.busy = false; }).then(async () => {
        if (wait) await wait.finish('購入を復元しました');
        else this.toast('購入を復元しました');
        this.onChange?.();
      }, async (err) => {
        if (wait) await wait.fail(reason(err), { title: '復元できませんでした' });
        else this.toast(`復元できませんでした：${reason(err)}`, { error: true, duration: 10000 });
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
      const wait = this.purchases.mode === 'store' ? openPurchaseWait({ title: '購入しています', steps: ['準備', '商品', '支払い', '反映'] }) : null;
      this.purchases.buy(id, (t) => wait?.step(t)).finally(() => { this.busy = false; }).then(async (result) => {
        if (result === 'cancel') {
          wait?.close();
          if (!wait) this.toast('購入をやめました');
          return this.onChange?.();
        }
        if (result === 'pending') {
          // 支払いは済んでいる。付与（RevenueCat の Webhook → サーバー）が遅れているか、届いていない
          const msg = '反映に時間がかかっています。しばらくしてからショップを開き直してください';
          if (wait) await wait.fail(msg, { title: '支払いは済みました', soft: true });
          else this.toast(`支払いは済みました。${msg}`, { duration: 12000 });
          return this.onChange?.();
        }
        if (wait) await wait.finish('購入できました');
        // 見せるだけ（ダイヤやアイテムの付与はサーバー側・purchases.js で済んでいる）
        const pack = PACKS.find((p) => p.id === id);
        if (pack) gain([{ kind: 'dia', n: pack.dia }]);
        else if (id === PASS.id) gain([{ kind: 'dia', n: PASS.dia }, { kind: 'item', id: 'catchX2', n: PASS.catchCards }]);
        else if (id === BIGWOOD_SET.id) gain(INTERIOR_DEFS.filter((d) => d.unlock === 'dia').map((d) => ({ kind: 'decor', key: `obj:${d.id}`, name: d.name, n: 1 })));
        else if (!wait) this.toast('購入しました');
        this.onChange?.();
      }, async (err) => {
        // 原因が読めるように、閉じるまで出したままにする
        if (wait) await wait.fail(reason(err), { title: '購入できませんでした' });
        else this.toast(`購入できませんでした：${reason(err)}`, { error: true, duration: 10000 });
        this.onChange?.();
      });
    } else return false;
    return true;
  }
}
