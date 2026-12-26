import { gain } from '../ui/rewardReveal.js';
import { getItem } from '../management/walletData.js';
import { t } from '../i18n/i18n.js';

const KIND = { day: t('日間'), week: t('週間'), month: t('月間') };
const BOOST = { 60: 'boost1h', 5: 'boost5m' };

/**
 * 順位の報酬の受け取り。受け取れる分を1回の通信で全部受け取り、無償ダイヤと加速アイテムを足す。
 * tokens：受け取りの合い言葉（{ get(), renew() }。セーブに入る）。返事が届かなかったとき・保存の前に閉じたときは、
 * 同じ合い言葉で呼び直すとサーバーが同じ報酬をもう一度返す。足したら作り直し、同じセーブに入れるので、取りこぼしも二重の受け取りも起きない。
 * save()：いますぐクラウドに保存する（できなければ例外）
 */
export class ShotRewards {
  constructor({ api, wallet, items, tokens, save, isVisiting, toast }) {
    Object.assign(this, { api, wallet, items, tokens, save, isVisiting, toast });
    this.busy = false;
  }

  /** me：shot_me の返事 */
  async claim(me) {
    if (this.busy || !me || this.isVisiting()) return;
    const old = this.tokens.get();
    if (!me.claimable && !(old && me.last_token === old)) return; // 受け取る物も、届いていない返事も無い
    this.busy = true;
    try {
      const token = old ?? this.tokens.renew();
      await this.save(); // 合い言葉がセーブに入ってから受け取る
      const rows = await this.api.claim(token);
      // 受け取りの途中で訪問を始めた・人が替わった：足さずにおく（次に開いたとき、同じ合い言葉でもう一度届く）
      if (this.isVisiting() || this.api.uid !== me.uid || this.tokens.get() !== token) return;
      this._give(rows);
      this.tokens.renew();
      await this.save();
      Object.assign(me, { claimable: 0, last_token: token });
    } catch (err) {
      console.warn('shot claim', err.message);
    } finally {
      this.busy = false;
    }
  }

  _give(rows) {
    const boosts = [];
    const lines = [];
    for (const r of rows) {
      const what = r.rank ? t('{0}{1}位', [KIND[r.kind], r.rank]) : t('{0}参加', [KIND[r.kind]]);
      if (r.dia) this.wallet.grant(r.dia, t('ベストショット {0}', [what])); // 獲得アイテム一覧には granted で出る
      const id = BOOST[r.boost];
      if (id && getItem(id)) {
        this.items.add(id);
        boosts.push({ kind: 'item', id });
      }
      const [, m, d] = r.start.split('-');
      lines.push(`${+m}/${+d} ${what}`);
    }
    if (boosts.length) gain(boosts);
    if (lines.length) this.toast(t('ベストショットの報酬：{0}', [lines.join('、')]));
  }
}
