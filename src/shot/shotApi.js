import { t } from '../i18n/i18n.js';
import { serverError } from '../i18n/serverText.js';

/** Worker（worker/src/shots.js）の URL。無いビルドでは投稿できない */
const BASE = (import.meta.env.VITE_SHARE_BASE ?? '').replace(/\/$/, '');
const TIMEOUT = 90_000;
const FRESH = 300_000;
const lostError = () => new Error(t('通信できませんでした。接続を確認してください'));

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
    // 通報・ブロックとプライバシーの表示がそろうまで（#572 の段階4）、公開版で投稿できるのは管理者だけ
    this.trial = !import.meta.env.DEV;
    this.unsure = null; // 送ったが、届いたか分からない投稿（返事が無かった）
  }

  /** 投稿の仕組みがあるビルドか */
  get ready() {
    return this.online.enabled && !!BASE;
  }

  /** いまの公開の段階で投稿してよい人か（聞けなければ false） */
  async allowed() {
    if (!this.trial) return true;
    return (await this.online.sb.rpc('is_admin')).data === true;
  }

  /** 自分のようす（今日の投稿・同意・停止）。5分以内に読んでいれば通信しない */
  async me({ force = false } = {}) {
    const uid = this.online.user?.id;
    if (!uid) return null;
    if (!force && this.state?.uid === uid && Date.now() - this.at < FRESH) return this.state;
    const res = await this.online.sb.rpc('shot_me');
    if (res.error) {
      const err = serverError(res.error.message);
      throw err.known ? err : lostError(); // 英語の通信エラーをそのまま出さない
    }
    this.at = Date.now();
    return (this.state = { ...res.data, uid });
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
    const { data, error } = await this.online.sb.auth.getSession(); // 期限が切れていれば、ここで新しくなる
    if (!data.session) throw error?.name === 'AuthRetryableFetchError' ? lostError() : serverError('ログインが必要です');
    try {
      await this._send({ shot, meta: shotMeta({ shot, scope, level, agree }), token: data.session.access_token, onProgress });
    } catch (err) {
      if (err.known) throw err;
      this.unsure = shot;
      this.at = 0;
      if (!(await this._arrived().catch(() => false))) throw err;
    }
    this.unsure = null;
    this.at = 0; // 今日の投稿の有無が変わったので、次は読み直す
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
