import { Capacitor } from '@capacitor/core';
import { PACKS, PASS, TEAM_UNLOCK, STORE_IDS } from '../management/walletData.js';
import { BIGWOOD_SET, objKey } from '../decor/decorData.js';
import { INTERIOR_DEFS } from '../tanks/tankData.js';
import { SLUG_STAGE } from '../building/slugHall.js';
import { promoSpecies } from '../promo/promoColors.js';
import { t, LOCALE } from '../i18n/i18n.js';
import { serverError } from '../i18n/serverText.js';

/**
 * 購入の窓口。有償ダイヤ・館長パス・調査隊の永久解放・大型流木セット・ウミウシ館はサーバー（supabase/wallet.sql・iap.sql）で管理する。
 * - store：iPhone アプリ（Capacitor）。App内課金は RevenueCat（StoreKit）で買い、付与はサーバー（RevenueCat の Webhook → Edge Function）
 * - dev：開発中（vite dev のブラウザ）。端末内に保存する「テスト購入」だけ
 * - web：公開版のブラウザ（GitHub Pages）。サーバーの値を読むだけで、買うのはアプリ版
 */
const DEV_KEY = 'aq-dev-wallet';
const DAY = 86400000;
const RC_KEY = import.meta.env.VITE_REVENUECAT_IOS_KEY;

export const purchaseMode = () => (Capacitor.isNativePlatform() ? 'store' : import.meta.env.DEV ? 'dev' : 'web');

function readDev() {
  try {
    return JSON.parse(localStorage.getItem(DEV_KEY)) ?? {};
  } catch {
    return {};
  }
}
function writeDev(v) {
  try {
    localStorage.setItem(DEV_KEY, JSON.stringify(v));
  } catch {
    /* 保存できなくても続ける */
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** 応答が無いまま止まらないように、決まった時間で失敗にする（どの段階で止まったかを画面に出す） */
const withTimeout = (p, ms, label) =>
  Promise.race([p, sleep(ms).then(() => { throw new Error(t('{0}が{1}秒たっても応答しません', [label, ms / 1000])); })]);
const BIGWOOD_KEYS = () => INTERIOR_DEFS.filter((d) => d.unlock === 'dia').map((d) => objKey(d.id));

export class Purchases {
  constructor({ wallet, items, online, decor }) {
    Object.assign(this, { wallet, items, online, decor });
    wallet.spendPaidRemote = (n, reason) => this._spendPaid(n, reason);
    this.rc = null; // RevenueCat（アプリのときだけ読み込む）
    this.prices = {}; // App Store の表示価格 { 商品ID: '¥480' }
    this.slugStage = false; // ウミウシ館の権利（main.js の onSlugStage でエリアを解放する）
    this.onSlugStage = null;
    this.onPromo = null; // 配布コードの限定種を受け取ったとき（[[種id, 数], …]）
  }

  get mode() {
    return purchaseMode();
  }

  /** 商品の App Store の ID（調査隊は1隊目・2隊目で別の商品） */
  storeId(productId) {
    if (productId === TEAM_UNLOCK.id) return this.wallet.teams >= 1 ? STORE_IDS.team2 : STORE_IDS.team1;
    return STORE_IDS[productId];
  }

  /** 表示する値段（アプリでは App Store の値段、それ以外は円） */
  priceLabel(productId, yen) {
    return this.prices[this.storeId(productId)] ?? `¥${yen.toLocaleString(LOCALE)}`;
  }

  /**
   * RevenueCat を準備する（ログインしたユーザーの ID で。Webhook がこの ID で付与する）。{ RC } を返す。
   * Capacitor のプラグインは、どの名前を引いても関数を返す（then も）。プラグインをそのまま Promise の値にすると
   * then を持つ値として扱われ、ネイティブの then() が失敗したまま永遠に待つ（「準備しています…」のまま止まる）。
   * そのため、プラグインは this.rc に置き、返すときは必ず包む
   */
  async _store() {
    if (this.rc) return { RC: this.rc };
    const uid = this.online?.user?.id;
    if (!RC_KEY) throw new Error(t('App内課金の設定（VITE_REVENUECAT_IOS_KEY）がありません。ビルドの環境変数を確認してください'));
    if (!uid) throw new Error(t('購入するにはログインしてください'));
    // 起動時の読み込みと購入ボタンが同時に呼んでも、準備は1回だけ
    this._rcReady ??= (async () => {
      const { Purchases: plugin } = await import('@revenuecat/purchases-capacitor');
      await withTimeout(plugin.configure({ apiKey: RC_KEY, appUserID: uid }), 15000, t('RevenueCat の準備'));
      this.rc = plugin; // 値として返さない（上の説明）
    })().catch((err) => {
      this._rcReady = null; // 次に押したときにやり直す
      throw err;
    });
    await this._rcReady;
    this._loadPrices().catch((err) => console.warn('値段の読み込みに失敗', err.message));
    return { RC: this.rc };
  }

  async _loadPrices() {
    const { products } = await this.rc.getProducts({ productIdentifiers: Object.values(STORE_IDS) });
    for (const p of products ?? []) this.prices[p.identifier] = p.priceString;
  }

  /** サーバー（開発中は端末内）の残高と権利を読み込む。パスの採取倍カードと大型流木セットもここで受け取る */
  async load() {
    if (this.mode === 'dev') {
      const d = readDev();
      this._setSlug(!!d.slugStage);
      if (d.colors?.length) {
        writeDev({ ...d, colors: [] }); // 開発中のテスト：受け取ったら空にする（二重に受け取らない）
        this._givePromo(Object.fromEntries(d.colors.map((p) => [p, 1])));
      }
      return this.wallet.applyServer(readDev());
    }
    const sb = this.online?.sb;
    const uid = this.online?.user?.id;
    if (!sb || !uid) return this.wallet.applyServer({});
    try {
      const [w, e] = await Promise.all([
        sb.from('wallets').select('paid').eq('user_id', uid).maybeSingle(),
        sb.from('entitlements').select('product, count, expires_at').eq('user_id', uid),
      ]);
      const rows = e.data ?? [];
      const row = (id) => rows.find((r) => r.product === id);
      const pass = row(PASS.id);
      this.wallet.applyServer({ paid: w.data?.paid ?? 0, passUntil: pass?.expires_at ? Date.parse(pass.expires_at) : 0, teams: row(TEAM_UNLOCK.id)?.count ?? 0 });
      if (row(BIGWOOD_SET.id)?.count > 0) this.decor?.grant(BIGWOOD_KEYS());
      this._setSlug(row(SLUG_STAGE.id)?.count > 0);
      if (rows.some((r) => r.product.startsWith('color_') && r.count > 0)) {
        // 配布コードの限定種：サーバーで0に戻してから在庫へ（二重に受け取らない）
        const { data, error } = await sb.rpc('claim_promo_creatures');
        if (!error && data) this._givePromo(data);
      }
      if (row('promo_dia')?.count > 0) {
        // 配布コードの無償ダイヤ：サーバーで0に戻してから財布へ（二重に受け取らない）
        const { data: n, error } = await sb.rpc('claim_promo_dia');
        if (!error && n > 0) this.wallet.grant(n, t('プレゼントコード'));
      }
      if (row('pass_cards')?.count > 0) {
        // 館長パスの採取倍カード：サーバーで0に戻してから持ち物へ（二重に受け取らない）
        const { data: n, error } = await sb.rpc('claim_pass_cards');
        if (!error && n > 0) this.items.add('catchX2', n);
      }
      if (this.mode === 'store') this._store().catch(() => {}); // 値段の表示のため
    } catch (err) {
      console.warn('財布の読み込みに失敗', err.message); // テーブルが無い環境でも遊べるようにする
    }
  }

  /** 配布コードを使う（付与はサーバーの redeem_promo_code）。返すのはコードの中身（'color_…' か 'dia_free'）。開発中は端末内のテスト用コード TEST-MIDNIGHT・TEST-DIA だけ */
  async redeem(code) {
    if (this.mode === 'dev') {
      if (code.trim().toUpperCase() === 'TEST-DIA') return this.wallet.grant(5000, t('プレゼントコード')), 'dia_free';
      if (code.trim().toUpperCase() !== 'TEST-MIDNIGHT') throw new Error(t('コードが見つかりません（開発中は TEST-MIDNIGHT）'));
      const d = readDev();
      writeDev({ ...d, colors: [...new Set([...(d.colors ?? []), 'color_kakure_midnight'])] });
      await this.load();
      return 'color_kakure_midnight';
    }
    const sb = this.online?.sb;
    if (!sb || !this.online?.user) throw new Error(t('ログインが必要です'));
    const { data, error } = await sb.rpc('redeem_promo_code', { p_code: code });
    if (error) throw serverError(error.message);
    await this.load();
    return data;
  }

  /** 配布コードの限定種を在庫へ（grants：{ product: 数 }）。main の onPromo が図鑑と獲得アイテム一覧に出す */
  _givePromo(grants) {
    const list = Object.entries(grants).map(([p, n]) => [promoSpecies(p), n | 0]).filter(([id, n]) => id && n > 0);
    if (list.length) this.onPromo?.(list);
  }

  /** ウミウシ館の権利（返金で消えても、建てたウミウシ館はそのまま残す） */
  _setSlug(on) {
    this.slugStage = on;
    if (on) this.onSlugStage?.();
  }

  /** 有償ダイヤをサーバーで減らし、残高を返す（wallet.pay が呼ぶ） */
  async _spendPaid(n, reason) {
    const before = this.wallet.paid;
    if (this.mode === 'dev') {
      writeDev({ ...readDev(), paid: before - n });
      return before - n;
    }
    const { sb, user } = this.online;
    const { data, error, status } = await sb.rpc('spend_paid', { p_amount: n, p_reason: reason });
    if (!error) return data;
    // 残高を読み直す。返事だけが届かなかった（サーバーでは減っている）なら、払えたものとして品物を渡す
    const noReply = !status || status >= 500;
    const now = await sb.from('wallets').select('paid').eq('user_id', user.id).maybeSingle();
    if (!now.error) {
      const paid = now.data?.paid ?? 0;
      if (noReply && paid === before - n) return paid;
      this.wallet.paid = paid;
    }
    throw noReply ? new Error(t('通信できませんでした。接続を確認してください')) : serverError(error.message);
  }

  /**
   * 生き物ガチャの乱数（1回に2つ）。有償ダイヤを使う回はサーバーで抽選の乱数を作り、有償ダイヤもサーバーで減らす（gacha.sql）。
   * { rand } を返す。端末の残高は、このあと wallet.spendDrawn で減らす
   */
  async gachaRandom(cat, count, paidPart) {
    if (this.mode === 'dev' || paidPart <= 0) {
      const a = new Uint32Array(count * 2);
      crypto.getRandomValues(a);
      if (paidPart > 0) writeDev({ ...readDev(), paid: this.wallet.paid - paidPart });
      return { rand: [...a].map((x) => x / 2 ** 32) };
    }
    const { data, error } = await this.online.sb.rpc('gacha_draw', { p_machine: cat, p_count: count, p_paid: paidPart });
    if (error) throw serverError(error.message);
    return { rand: data };
  }

  /**
   * 商品を買う。'done'：付与まで確かめた／'cancel'：やめた／'pending'：支払いは済んだが、付与をまだ確かめられない。
   * onStep(文) で途中の段階を知らせる（止まったときに、どこで止まったかを画面で読めるように）
   */
  async buy(productId, onStep = () => {}) {
    if (this.mode === 'dev') return this._devBuy(productId);
    if (this.mode !== 'store') throw new Error(t('購入はiPhoneアプリ版で行えます'));
    if (productId === TEAM_UNLOCK.id && this.wallet.teams >= TEAM_UNLOCK.max) throw new Error(t('これ以上解放できません'));
    if (productId === SLUG_STAGE.id && this.slugStage) throw new Error(t('ウミウシ館は解放済みです'));
    onStep(t('RevenueCat を準備しています…'));
    const { RC } = await this._store();
    const id = this.storeId(productId);
    onStep(t('App Store から商品を読み込んでいます…'));
    const { products } = await withTimeout(RC.getProducts({ productIdentifiers: [id] }), 20000, t('App Store からの商品の読み込み'));
    const product = products?.[0];
    // App Store が商品を返さない：有料アプリ契約が有効でない・商品が「送信準備完了」でない・IDが違う、のどれか
    if (!product) throw new Error(t('App Store に商品 {0} がありません（有料アプリ契約と商品の状態を確認してください）', [id]));
    onStep(t('購入の画面を開いています…'));
    try {
      await RC.purchaseStoreProduct({ product });
    } catch (err) {
      if (err?.userCancelled || err?.code === '1' || /cancel/i.test(err?.message ?? '')) return 'cancel';
      throw err;
    }
    onStep(t('支払いが済みました。反映を待っています…'));
    return (await this._waitGranted()) ? 'done' : 'pending';
  }

  /** 付与はサーバー（Webhook）なので、届くまで少し待って読み直す。届いたら true */
  async _waitGranted() {
    const state = () => JSON.stringify([this.wallet.paid, this.wallet.passUntil, this.wallet.teams, this.slugStage, this.decor?.kinds ?? 0]);
    const before = state();
    for (let i = 0; i < 12; i++) {
      await sleep(1500);
      await this.load();
      if (state() !== before) return true;
    }
    return false;
  }

  /** 購入の復元（非消耗型）。RevenueCat に同期し、サーバーの権利を読み直す。onStep は buy と同じ */
  async restore(onStep = () => {}) {
    if (this.mode !== 'store') return this.load();
    onStep(t('RevenueCat を準備しています…'));
    const { RC } = await this._store();
    onStep(t('App Store の購入履歴と照らし合わせています…'));
    await RC.restorePurchases();
    onStep(t('ゲームのサーバーから読み直しています…'));
    await this._waitGranted();
  }

  _devBuy(productId) {
    const w = this.wallet;
    const pack = PACKS.find((p) => p.id === productId);
    if (pack) w.paid += pack.dia;
    else if (productId === PASS.id) {
      w.passUntil = Math.max(Date.now(), w.passUntil) + PASS.days * DAY;
      w.paid += PASS.dia;
      this.items.add('catchX2', PASS.catchCards);
    } else if (productId === BIGWOOD_SET.id) {
      this.decor?.grant(BIGWOOD_KEYS()); // 大型流木を全部解放
    } else if (productId === TEAM_UNLOCK.id) {
      if (w.teams >= TEAM_UNLOCK.max) throw new Error(t('これ以上解放できません'));
      w.teams += 1;
    } else if (productId === SLUG_STAGE.id) {
      this._setSlug(true);
    } else throw new Error(t('商品が見つかりません'));
    writeDev({ paid: w.paid, passUntil: w.passUntil, teams: w.teams, slugStage: this.slugStage });
    w.applyServer({ paid: w.paid, passUntil: w.passUntil, teams: w.teams });
    return 'done';
  }
}
