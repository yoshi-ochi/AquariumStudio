import { getItem } from './walletData.js';

/** 持っているアイテム（無期限）。counts = { アイテムid: 個数 } */
export class Items extends EventTarget {
  constructor({ wallet }) {
    super();
    this.wallet = wallet;
    this.counts = {};
  }

  count(id) {
    return this.counts[id] ?? 0;
  }

  add(id, n = 1) {
    if (!getItem(id) || !(n > 0)) return;
    this.counts[id] = this.count(id) + n;
    this._emit();
  }

  /** ダイヤで買う。払えたら true */
  async buy(id, n = 1) {
    const item = getItem(id);
    if (!item || !(await this.wallet.pay(item.price * n, `item:${id}`))) return false;
    this.add(id, n);
    return true;
  }

  /** n 個使う。足りない分は買って使う（buy=true のとき） */
  async use(id, { buy = false, n = 1 } = {}) {
    if (this.count(id) < n && !(buy && (await this.buy(id, n - this.count(id))))) return false;
    if (this.count(id) < n) return false; // 支払いを待つ間にほかで使った
    this.counts[id] -= n;
    if (!this.counts[id]) delete this.counts[id];
    this._emit();
    return true;
  }

  toJSON() {
    return { ...this.counts };
  }

  fromJSON(data) {
    this.counts = {};
    for (const [id, n] of Object.entries(data ?? {})) if (getItem(id) && n > 0) this.counts[id] = n | 0;
    this._emit();
  }

  _emit() {
    this.dispatchEvent(new Event('change'));
  }
}
