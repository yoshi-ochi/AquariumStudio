/**
 * いいねのまとめ送り（docs/best-shot.md の「いいね」）。押した瞬間に画面の数を変え、3秒（最長10秒）ぶんを1回で送る。
 * 送る前に押し直したら送らない。返事が無いときは送り直し、それでもだめなら元の数に戻す。
 * send(on[], off[]) → { posts: { id: { likes, liked } }, limited }、onChange()：数が変わった、onError(文)
 */
const WAIT = 3_000;
const MAX_WAIT = 10_000;
const TRIES = 3;

export class ShotLikes {
  constructor({ send, onChange, onError, onLimit }) {
    Object.assign(this, { send, onChange, onError, onLimit });
    this.posts = new Map(); // id → 画面の投稿（一覧・順位・開いた画面で同じ物を使う）
    this.clear();
    const now = () => document.visibilityState === 'hidden' && this.flush();
    document.addEventListener('visibilitychange', now);
    window.addEventListener('pagehide', () => this.flush());
  }

  /** ログインした人が替わった：覚えていることを捨てる */
  clear() {
    clearTimeout(this.timer);
    this.posts.clear();
    this.server = new Map(); // id → サーバーの { likes, liked }
    this.want = new Map(); // まだ送っていない id → 押したか
    this.flying = null; // 送っている途中の Map
    this.unsure = new Set(); // 返事が無く、サーバーに届いたか分からない id（元と同じでも必ず送る）
    this.since = 0;
    this.tries = 0;
  }

  /** サーバーから届いた投稿を覚える。まだ届いていないいいねは重ねて見せる */
  adopt(row) {
    let post = this.posts.get(row.id);
    if (post) Object.assign(post, row);
    else this.posts.set(row.id, (post = { ...row }));
    this.server.set(row.id, { likes: row.likes, liked: row.liked });
    if (!this.flying?.has(row.id) && !this.want.has(row.id)) this.unsure.delete(row.id);
    this._show(row.id);
    return post;
  }

  /** サーバーの数に、送っていない分を重ねて画面の数にする */
  _show(id) {
    const post = this.posts.get(id);
    const s = this.server.get(id);
    if (!post || !s) return;
    const liked = this.want.get(id) ?? this.flying?.get(id) ?? s.liked;
    post.liked = liked;
    post.likes = Math.max(0, s.likes + (liked === s.liked ? 0 : liked ? 1 : -1));
  }

  toggle(id) {
    const post = this.posts.get(id);
    if (!post) return;
    const on = !post.liked;
    const base = this.flying?.get(id) ?? this.server.get(id).liked;
    if (on === base && !this.unsure.has(id)) this.want.delete(id);
    else this.want.set(id, on);
    this._show(id);
    this.onChange();
    this._schedule();
  }

  _schedule(wait = WAIT) {
    clearTimeout(this.timer);
    if (!this.want.size) return void (this.since = 0);
    this.since ||= Date.now();
    this.timer = setTimeout(() => this.flush(), Math.max(0, Math.min(wait, this.since + MAX_WAIT - Date.now())));
  }

  /** いますぐ送る（画面を閉じる・裏へ回すとき） */
  async flush() {
    if (this.flying || !this.want.size) return;
    clearTimeout(this.timer);
    const { posts } = this;
    const batch = (this.flying = new Map([...this.want].slice(0, 200)));
    for (const id of batch.keys()) this.want.delete(id);
    this.since = 0;
    const pick = (v) => [...batch].filter(([, on]) => on === v).map(([id]) => id);
    let lost = null;
    try {
      const res = await this.send(pick(true), pick(false));
      if (this.flying !== batch) return; // 人が替わった
      this.tries = 0;
      for (const [id, s] of Object.entries(res.posts)) this.server.set(id, s);
      for (const id of batch.keys()) this.unsure.delete(id);
      if (res.limited) this.onLimit();
    } catch (err) {
      if (this.flying !== batch) return;
      if (!err.known) for (const id of batch.keys()) this.unsure.add(id);
      if (!err.known && ++this.tries < TRIES) lost = err;
      else {
        this.tries = 0;
        this.onError(err.message);
      }
    }
    this.flying = null;
    for (const [id, on] of batch) {
      // 返事が無いときは届いたか分からないので、あとで必ず送り直す（同じ物を2回送っても数は変わらない）
      if (lost) this.want.set(id, this.want.get(id) ?? on);
      else if (this.want.get(id) === this.server.get(id)?.liked) this.want.delete(id);
      if (posts.has(id)) this._show(id);
    }
    this.onChange();
    this._schedule(lost ? MAX_WAIT : WAIT);
  }
}
