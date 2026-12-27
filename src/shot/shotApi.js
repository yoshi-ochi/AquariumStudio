import { serverError } from '../i18n/serverText.js';
import { SHOT_BASE as BASE, lostError, shotToken, deleteShot } from './shotRemote.js';

const TIMEOUT = 90_000;
const FRESH = 300_000;

/** 投稿に付ける情報（x-shot-meta）。pose は 階・x・z・向き・上下の向き・画角 の順（supabase/shots.sql） */
export function shotMeta({ shot, scope, level, agree }) {
  const p = shot.pose;
  const round = (n) => Math.round((Number(n) || 0) * 1e4) / 1e4;
  return {
    scope,
    kind: shot.kind,
    level: Math.min(999, Math.max(1, Math.round(level) || 1)),
    pose: [p.floor, p.x, p.z, p.yaw, p.pitch, p.fov].map(round),
    agree: !!agree,
    thumb: shot.thumb.size,
  };
}

/** ベストショットの通信。動画と画像は Worker へ、記録は Supabase の関数へ */
export class ShotApi {
  constructor(online) {
    this.online = online;
    this.state = null; // shot_me の返事 { today, agreed, banned, claimable, … }
    this.at = 0;
    this.unsure = null; // 送ったが、届いたか分からない投稿（返事が無かった）
    this.onStale = () => {}; // 投稿した・取り下げた・ブロックを解除した（一覧を読み直すため。shotFeed.js）
  }

  /** 投稿の仕組みがあるビルドか */
  get ready() {
    return this.online.enabled && !!BASE;
  }

  get uid() {
    return this.online.user?.id ?? null;
  }

  /** Supabase の関数を呼ぶ。失敗は画面に出せる文にそろえる（known：サーバーが断った理由） */
  async rpc(fn, args) {
    const res = await this.online.sb.rpc(fn, args);
    if (!res.error) return res.data;
    const err = serverError(res.error.message);
    throw err.known ? err : lostError(); // 英語の通信エラーをそのまま出さない
  }

  /** 自分のようす（今日の投稿・同意・停止）。5分以内に読んでいれば通信しない */
  async me({ force = false } = {}) {
    const { uid } = this;
    if (!uid) return null;
    if (!force && this.state?.uid === uid && Date.now() - this.at < FRESH) return this.state;
    return this.adopt(await this.rpc('shot_me'), uid);
  }

  /** 一覧と一緒に届いた自分のようすを覚える */
  adopt(me, uid = this.uid) {
    this.at = Date.now();
    return (this.state = { ...me, uid });
  }

  // ---- タイムライン（supabase/shots*.sql。使い方は shotFeed.js） ----
  list(tab, sort, { before = null, offset = 0 } = {}) {
    return this.rpc('shot_list', { p_tab: tab, p_sort: sort, p_before: before, p_offset: offset });
  }

  like(on, off) {
    return this.rpc('shot_like', { p_on: on, p_off: off });
  }

  ranking(kind, day = null) {
    return this.rpc('shot_ranking', { p_kind: kind, p_day: day });
  }

  archive(kind, before = null) {
    return this.rpc('shot_archive', { p_kind: kind, p_before: before });
  }

  claim(token) {
    return this.rpc('shot_claim', { p_token: token });
  }

  report(id, reason) {
    return this.rpc('shot_report', { p_id: id, p_reason: reason });
  }

  async block(user, on) {
    await this.rpc('shot_block', { p_user: user, p_on: on });
    if (!on) this.onStale();
  }

  blocked() {
    return this.rpc('shot_blocked');
  }

  async remove(id) {
    await deleteShot(this.online.sb, id);
    this.at = 0;
    this.onStale();
  }

  /**
   * 投稿する。shot：{ kind, main, thumb, pose }、onProgress(0〜1)。
   * 返事が無かったときは、届いていたかを確かめてから失敗にする（届いていれば成功として返す）
   */
  async post({ shot, scope, level, agree, onProgress }) {
    const before = this.unsure;
    if (before && (await this._arrived())) {
      if (before === shot) return;
      throw serverError('今日はもう投稿しました'); // 撮り直す前の投稿が届いていた
    }
    const token = await shotToken(this.online.sb);
    try {
      await this._send({ shot, meta: shotMeta({ shot, scope, level, agree }), token, onProgress });
    } catch (err) {
      if (err.known) throw err;
      this.unsure = shot;
      this.at = 0;
      if (!(await this._arrived().catch(() => false))) throw err;
    }
    this.unsure = null;
    this.at = 0; // 今日の投稿の有無が変わったので、次は読み直す
    this.onStale();
  }

  /** 今日の投稿がもうサーバーにあるか */
  async _arrived() {
    const me = await this.me({ force: true });
    this.unsure = null;
    return me?.today?.state === 'live';
  }

  _send({ shot, meta, token, onProgress }) {
    // 送った割合を出すため、fetch ではなく XMLHttpRequest を使う
    return new Promise((ok, no) => {
      const x = new XMLHttpRequest();
      x.open('POST', `${BASE}/shots`);
      x.timeout = TIMEOUT;
      x.setRequestHeader('Authorization', `Bearer ${token}`);
      x.setRequestHeader('x-shot-meta', JSON.stringify(meta));
      x.setRequestHeader('Content-Type', 'application/octet-stream');
      x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
      const lost = () => no(lostError());
      x.onerror = lost;
      x.ontimeout = lost;
      x.onabort = lost;
      x.onload = () => {
        let body = null;
        try {
          body = JSON.parse(x.responseText);
        } catch {
          /* Worker の外からの返事（障害のページなど） */
        }
        if (x.status === 200 && body?.id) return ok(body.id);
        if (x.status >= 500 || !body?.error) {
          const err = serverError('混み合っています。少し待ってからお試しください');
          err.known = false; // 公開まで済んでいることがあるので、届いたかを確かめる
          return no(err);
        }
        no(serverError(body.error));
      };
      x.send(new Blob([shot.thumb, shot.main]));
    });
  }
}
