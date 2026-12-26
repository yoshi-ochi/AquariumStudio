import { t } from '../i18n/i18n.js';
import { ShotLikes } from './shotLikes.js';

/** 読んだ物を使い回す時間（サーバーの使用量を抑える） */
const FRESH = 300_000;
/** 「今日の人気」の続きを読める所まで（supabase/shots.sql の shot_list と同じ） */
const HOT_MAX = 300;

/** 日本時間の今日（YYYY-MM-DD） */
export const jstToday = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
export const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

/**
 * タイムライン・順位・アーカイブの読み込みと覚え書き。画面は shotFeedView.js・shotRankView.js・shotViewer.js。
 * 箱（box）は { at, loading, error, … }。5分以内に読んだ物は読み直さない。投稿は likes.posts に1つずつ持つ。
 */
export class ShotFeed {
  constructor({ api, toast, onChange }) {
    Object.assign(this, { api, onChange });
    const fail = (m) => toast(m, { error: true });
    this.likes = new ShotLikes({
      send: (on, off) => api.like(on, off), onChange: () => this.onChange(), onError: fail,
      onLimit: () => fail(t('いいねは1日100件までです')),
    });
    this.clear();
    api.onStale = () => this.stale();
  }

  clear() {
    this.uid = this.api.uid;
    this.lists = {};
    this.boards = {};
    this.archives = {};
    this.likes.clear();
  }

  /** 次に開いたときに読み直す（いま見えている物は残す） */
  stale() {
    for (const box of [...Object.values(this.lists), ...Object.values(this.boards), ...Object.values(this.archives)]) box.at = 0;
  }

  /** ログインした人が替わっていたら捨てる。ログインしていなければ false */
  _user() {
    if (this.api.uid !== this.uid) this.clear();
    return !!this.uid;
  }

  post(id) {
    return this.likes.posts.get(id);
  }

  list(tab, sort) {
    return (this.lists[`${tab}:${sort}`] ??= { ids: [], more: false, at: 0 });
  }

  board(kind, start) {
    return (this.boards[`${kind}:${start ?? ''}`] ??= { data: null, at: 0 });
  }

  archive(kind) {
    return (this.archives[kind] ??= { groups: [], more: false, at: 0 });
  }

  /** 箱に読み込む。読み込み中なら何もしない。読めたら true */
  async _run(box, job) {
    if (box.loading) return false;
    const { uid } = this;
    box.loading = true;
    box.error = '';
    this.onChange();
    try {
      const data = await job();
      if (this.uid !== uid) return false;
      box.apply(data);
    } catch (err) {
      box.error = err.message;
    } finally {
      box.loading = false;
    }
    this.onChange();
    return !box.error;
  }

  /** 一覧を読む。next：続き。最初の30件と一緒に、自分のようす（shot_me）も届く */
  async loadList(tab, sort, { force = false, next = false } = {}) {
    if (!this._user()) return false;
    const box = this.list(tab, sort);
    if (next ? !box.more : !force && Date.now() - box.at < FRESH) return false;
    box.apply = (res) => {
      if (res.me) this.api.adopt(res.me);
      const ids = res.rows.map((r) => this.likes.adopt(r).id);
      box.ids = next ? [...new Set([...box.ids, ...ids])] : ids;
      box.offset = (next ? box.offset : 0) + ids.length;
      box.before = res.rows.at(-1)?.at ?? box.before;
      box.more = res.more && (sort === 'new' || box.offset <= HOT_MAX);
      if (!next) box.at = Date.now();
    };
    return this._run(box, () => this.api.list(tab, sort, next ? (sort === 'new' ? { before: box.before } : { offset: box.offset }) : {}));
  }

  /** 順位を読む。start：期間の中の日（省くと今の期間） */
  async loadBoard(kind, start = null, { force = false } = {}) {
    if (!this._user()) return false;
    const box = this.board(kind, start);
    if (!force && Date.now() - box.at < FRESH) return false;
    box.apply = (data) => {
      for (const r of data.rows) r.shot = this._ranked(r);
      box.data = data;
      box.at = Date.now();
    };
    return this._run(box, () => this.api.ranking(kind, start));
  }

  async loadArchive(kind, { force = false, next = false } = {}) {
    if (!this._user()) return false;
    const box = this.archive(kind);
    if (next ? !box.more : !force && Date.now() - box.at < FRESH) return false;
    box.apply = (groups) => {
      for (const g of groups) for (const r of g.rows) r.shot = this._ranked(r);
      box.groups = next ? [...box.groups, ...groups] : groups;
      box.more = groups.length === 10;
      if (!next) box.at = Date.now();
    };
    return this._run(box, () => this.api.archive(kind, next ? box.groups.at(-1).start : null));
  }

  /** 順位の行の投稿を覚え、番号を返す（見られない投稿は null） */
  _ranked(r) {
    return r.shot && this.likes.adopt({ ...r.shot, scope: 'world', user_id: r.user_id, name: r.name }).id;
  }

  /** 画面から外す（消した投稿・ブロックした人の投稿）。順位は次に開いたとき読み直す */
  _drop(gone) {
    for (const box of Object.values(this.lists)) box.ids = box.ids.filter((id) => !gone(this.post(id)));
    const rows = [...Object.values(this.boards).flatMap((b) => b.data?.rows ?? []), ...Object.values(this.archives).flatMap((b) => b.groups.flatMap((g) => g.rows))];
    for (const r of rows) if (r.shot && gone(this.post(r.shot))) r.shot = null;
    this.stale();
    this.onChange();
  }

  async remove(id) {
    await this.api.remove(id);
    this._drop((p) => p.id === id);
    await this.api.me({ force: true }).catch(() => {});
    this.onChange();
  }

  async block(user) {
    await this.api.block(user, true);
    this._drop((p) => p.user_id === user);
  }
}
