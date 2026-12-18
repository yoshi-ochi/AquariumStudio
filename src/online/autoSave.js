import { t as tr } from '../i18n/i18n.js';
/**
 * クラウドへの自動保存。
 * レイアウト等の変更は操作が落ち着いてから保存し（前の保存から2分は空ける）、資金だけの変化は5分ごとにまとめる。
 * 画面を閉じる・裏へ回すときにも保存する。別の端末の新しいデータは上書きしない。
 * keep(s, urgent) があれば、変更のたびと閉じる瞬間（urgent）に端末内の控えへ書く（通信が間に合わなくても失わない）。
 * save(s, force, urgent)：urgent は閉じる・裏へ回す瞬間（圧縮を待たずにすぐ送る）。
 */
const KEEP_MONEY_MS = 60_000;
const TICK_MS = 10_000;
const MAX_WAIT_MS = 30_000;
// クラウドへの保存どうしの最短の間隔（通信の回数を抑える。そのあいだの変更は端末内の控えが守る）
const MIN_GAP_MS = 120_000;
const MONEY_INTERVAL_MS = 300_000;

export class SaveConflict extends Error {}

/** 毎秒増える資金と保存時刻を除いた内容 */
// 資金・その日の集計（メールの1日の報告）は毎秒変わるので、変更の判定から外す
const fingerprint = (s) => JSON.stringify({ ...s, savedAt: 0, economy: { ...s.economy, money: 0 }, ops: { ...s.ops, live: 0 }, life: s.life?.mail ? { ...s.life, mail: { ...s.life.mail, day: 0 } } : s.life });

export class AutoSave {
  constructor({ save, getSnapshot, isPaused, onState, onConflict, keep = () => {}, onSaved = () => {}, now = () => Date.now(), visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden' }) {
    Object.assign(this, { save, getSnapshot, isPaused, onState, onConflict, keep, onSaved, now, visible });
    this.saving = null;
    this.blocked = false;
  }

  start() {
    this.markLoaded();
    setInterval(() => this.tick(), TICK_MS);
    const flush = () => {
      this._keep(true); // 通信より先に、端末内へ同期的に書く
      this.flush(true);
    };
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
    window.addEventListener('pagehide', flush);
  }

  /** 今の状態を「保存済み」として扱う（読込直後に呼ぶ） */
  markLoaded() {
    const s = this.getSnapshot();
    this.savedFp = this.lastFp = fingerprint(s);
    this.savedMoney = s.economy.money;
    this.savedAt = this.now();
    this.dirtySince = null;
    this.blocked = false;
    this.keptFp = this.savedFp;
    this.keptAt = this.now();
    this.onState('saved');
  }

  /** 端末内の控えを書く。force（閉じる瞬間）でなければ、構造の変更はすぐ、資金だけの変化は1分ごと */
  _keep(force = false, s = null, fp = null) {
    if (this.isPaused()) return;
    s ??= this.getSnapshot();
    fp ??= fingerprint(s);
    const t = this.now();
    if (!force && fp === this.keptFp && t - this.keptAt < KEEP_MONEY_MS) return;
    if (fp === this.savedFp && s.economy.money === this.savedMoney) return; // クラウドと同じ
    this.keep(s, force);
    this.keptFp = fp;
    this.keptAt = t;
  }

  get _idle() {
    return !this.blocked && !this.saving && !this.isPaused();
  }

  tick() {
    if (this.isPaused()) return;
    // スナップショットと中身の比較は、控えと保存の判定で1回だけ作る（大きな館では1回 数〜数十ミリ秒）
    const s = this.getSnapshot();
    const fp = fingerprint(s);
    const t = this.now();
    this._keep(false, s, fp);
    if (!this._idle) return;
    if (fp !== this.savedFp) {
      this.dirtySince ??= t;
      const settled = fp === this.lastFp || t - this.dirtySince >= MAX_WAIT_MS;
      this.lastFp = fp;
      if (settled && t - this.savedAt >= MIN_GAP_MS) return this._write(s, fp);
      return this.onState('dirty');
    }
    // 資金だけの変化の定期保存は、画面が見えている間だけ（裏に回すときは flush で保存する）
    if (s.economy.money !== this.savedMoney && t - this.savedAt >= MONEY_INTERVAL_MS && this.visible()) return this._write(s, fp);
  }

  /** 未保存の内容があれば今すぐ保存する。urgent：画面を閉じる・裏へ回す瞬間（圧縮を待たずに送る） */
  async flush(urgent = false) {
    if (this.saving) await this.saving;
    if (!this._idle) return;
    const s = this.getSnapshot();
    const fp = fingerprint(s);
    if (fp !== this.savedFp || s.economy.money !== this.savedMoney) await this._write(s, fp, false, urgent);
  }

  /** 手動保存。失敗したら例外を投げる */
  async saveNow() {
    if (this.saving) await this.saving;
    if (this.blocked) throw new SaveConflict(tr('別の端末で更新されています'));
    const s = this.getSnapshot();
    if (!(await this._write(s, fingerprint(s)))) throw new Error(tr('保存できませんでした。通信を確認してください'));
  }

  /** 競合時に、この端末の内容で上書きする */
  async overwrite() {
    this.blocked = false;
    const s = this.getSnapshot();
    return this._write(s, fingerprint(s), true);
  }

  _write(s, fp, force = false, urgent = false) {
    this.onState('saving');
    this.saving = (async () => {
      try {
        await this.save(s, force, urgent);
        this.savedFp = this.lastFp = fp;
        this.savedMoney = s.economy.money;
        this.savedAt = this.now();
        this.dirtySince = null;
        this.onSaved();
        this.onState('saved');
        return true;
      } catch (err) {
        if (err instanceof SaveConflict) {
          this.blocked = true;
          this.onState('conflict');
          this.onConflict();
        } else {
          console.error(err);
          this.onState('error'); // 次の周期で再試行
        }
        return false;
      } finally {
        this.saving = null;
      }
    })();
    return this.saving;
  }
}
