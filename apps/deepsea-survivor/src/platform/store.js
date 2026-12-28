/**
 * 進み具合の保存。iPhone アプリでは Capacitor の Preferences（消えにくい）、ブラウザでは localStorage。
 * 読むのは起動時の1回だけで、あとは手元の値を書き換えて save() する。
 */
const KEY = 'deepsea:save';
const FIRST = {
  v: 1, coin: 0, own: { mendako: 1 }, hero: 'mendako', perm: { hp: 0, pow: 0, luck: 0 },
  best: 0, deep: 0, wins: 0, runs: 0, kills: 0, run: null, seenHow: false, set: { bgm: true, se: true, vib: true },
};
const native = () => globalThis.Capacitor?.Plugins?.Preferences;
export class Store {
  constructor() { this.d = structuredClone(FIRST); }
  async load() {
    let s = null;
    try { s = native() ? (await native().get({ key: KEY })).value : localStorage.getItem(KEY); } catch { /* 読めないときは、はじめから */ }
    try { if (s) this.d = merge(FIRST, JSON.parse(s)); } catch { console.error('保存データを読めない'); }
    return this.d;
  }
  save() {
    const s = JSON.stringify(this.d);
    try { if (native()) native().set({ key: KEY, value: s }).catch(() => {}); else localStorage.setItem(KEY, s); } catch { /* 保存できない環境では、その回だけ */ }
  }
  /** 進み具合を消す（設定は残す） */
  clear() { this.d = { ...structuredClone(FIRST), set: this.d.set }; this.save(); }
}
/** 版が上がって増えた項目を、はじめの値で埋める */
function merge(first, got) {
  const out = { ...structuredClone(first), ...got };
  for (const k of ['perm', 'set', 'own']) out[k] = { ...first[k], ...got[k] };
  return out;
}
