import { Capacitor } from '@capacitor/core';
import { createClient } from '@supabase/supabase-js';
import { SaveConflict } from './autoSave.js';
import { writeRow } from './saveRow.js';
import { encodeRow, encodeRowAsync, decodeRow } from './saveCodec.js';
import { socialSignIn, socialLink, afterRedirect, revokeApple } from './socialAuth.js';
import { t } from '../i18n/i18n.js';
import { serverText } from '../i18n/serverText.js';

/** データベースに zdata 列がまだ無い（compress.sql 未実行） */
const missingColumn = (err) => !!err && (err.code === '42703' || err.code === 'PGRST204') && /zdata/.test(err.message ?? '');

/**
 * オンライン機能（Supabase）：アカウント・セーブ・フレンド。
 * VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY が無いビルドでは enabled = false（オフラインのみ）。
 * 公開キー（anon）は公開前提の値。データの保護はデータベース側の行レベルセキュリティで行う。
 */
const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const JA = [
  [/invalid login credentials/i, t('メールアドレスまたはパスワードが違います')],
  [/email not confirmed/i, t('メールの確認が済んでいません。届いたメールのリンクを開いてください')],
  [/already registered/i, t('このメールアドレスは登録済みです')],
  [/rate limit|too many/i, t('操作が多すぎます。しばらく待ってからお試しください')],
  [/password should be|weak/i, t('パスワードは6文字以上にしてください')],
  [/different from the old/i, t('現在と違うパスワードを入力してください')],
  [/valid email|invalid format|missing email/i, t('メールアドレスを正しく入力してください')],
  [/failed to fetch|network/i, t('通信できませんでした。接続を確認してください')],
  [/already linked|identity.*exists/i, t('このアカウントは、すでに別のプレイヤーで使われています')],
  [/manual linking/i, t('いまは連携できません（サーバーの設定が無効です）')],
  [/anonymous sign-ins are disabled/i, t('いまはログインせずに始められません（サーバーの設定が無効です）')],
];
const ja = (m) => JA.find(([re]) => re.test(m))?.[1] ?? serverText(m);
// メールのリンク（登録の確認・パスワードの再設定）の戻り先。iPhone アプリの中のページ（capacitor://）には戻れないので公開版へ
const WEB_HOME = 'https://yoshi-ochi.github.io/AquariumStudio/';
const HOME = () => (Capacitor.isNativePlatform() ? WEB_HOME : location.origin + location.pathname);

export class Online {
  constructor() {
    this.enabled = !!(URL_ && KEY);
    this.recovery = location.hash.includes('type=recovery'); // 再設定メールから来た（現在のパスワード不要）
    this.fromRedirect = /access_token=|[?&]code=/.test(location.hash + location.search); // 外部ログイン・確認メールから戻った（ログインの記録用）
    this.sb = this.enabled ? createClient(URL_, KEY) : null;
    this.url = URL_;
    this.key = KEY;
    this.providerList = null; // Supabase で有効な外部ログイン（providers() で読む）
    this.user = null;
    this.profile = null;
    this.sent = new Set(); // 返事を受け取れていないかもしれない保存の時刻（saveRow.js）
  }

  _check(res) {
    if (res.error) throw new Error(ja(res.error.message));
    return res.data;
  }

  // ---- アカウント ------------------------------------------------------------

  /** 保存済みのログイン状態を復元 */
  async restore() {
    if (!this.enabled) return null;
    const { data } = await this.sb.auth.getSession();
    this.user = data.session?.user ?? null;
    if (this.user) {
      await afterRedirect(this, data.session);
      await this._loadProfile();
    }
    return this.user;
  }

  home() {
    return HOME();
  }

  /** Supabase 側で有効になっている外部ログイン */
  async providers() {
    try {
      const res = await fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: KEY } });
      const { external = {} } = await res.json();
      return (this.providerList = ['apple', 'google'].filter((p) => external[p]));
    } catch {
      return [];
    }
  }

  /** 外部ログイン。その場でログインできたら true（Web は画面遷移して false） */
  async oauth(provider) {
    if (!(await socialSignIn(this, provider))) return false;
    await this.refreshUser();
    await this._loadProfile();
    return true;
  }

  /** 今のアカウントに外部ログインを足す。その場で済んだら true */
  async link(provider) {
    if (!(await socialLink(this, provider))) return false;
    await this.refreshUser();
    return true;
  }

  async refreshUser() {
    this.user = this._check(await this.sb.auth.getUser()).user;
  }

  /** つながっているログイン方法（'email'・'google'・'apple'） */
  get linked() {
    return [...new Set([...(this.user?.identities ?? []).map((i) => i.provider), ...(this.user?.app_metadata?.providers ?? [])])];
  }

  async resetPassword(email) {
    this._check(await this.sb.auth.resetPasswordForEmail(email, { redirectTo: HOME() }));
  }

  /** メール＋パスワードでログインできるアカウントか */
  get hasPassword() {
    if (this.recovery) return false;
    return !!this.user?.identities?.some((i) => i.provider === 'email') || !!this.user?.app_metadata?.providers?.includes('email');
  }

  async changeEmail(email) {
    this._check(await this.sb.auth.updateUser({ email }, { emailRedirectTo: HOME() }));
  }

  async changePassword(current, password) {
    if (this.hasPassword) {
      // 端末を離れた隙に変更されないよう、現在のパスワードを確認
      const res = await this.sb.auth.signInWithPassword({ email: this.user.email, password: current });
      if (res.error) throw new Error(t('現在のパスワードが違います'));
    }
    const data = this._check(await this.sb.auth.updateUser({ password }));
    this.user = data.user;
    this.recovery = false;
  }

  /** 表示名は登録時にプレイヤーIDになる（あとで変更できる） */
  async signUp(email, password) {
    const data = this._check(await this.sb.auth.signUp({ email, password, options: { emailRedirectTo: HOME() } }));
    this.user = data.session?.user ?? null; // メール確認が有効なら session は null
    if (this.user) await this._loadProfile();
    return !!this.user;
  }

  /**
   * ログインせずに始める（審査ガイドライン 5.1.1(v)）。名前もメールも要らない匿名のアカウントを作る。
   * セーブ・購入はこのアカウントに付き、あとからメール・Apple・Google を登録すると正式なアカウントになる（同じ ID のまま）
   */
  async guest() {
    const data = this._check(await this.sb.auth.signInAnonymously());
    this.user = data.user;
    await this._loadProfile();
  }

  /** ゲスト（ログイン方法をまだ登録していない匿名のアカウント） */
  get isGuest() {
    return !!this.user?.is_anonymous;
  }

  async signIn(email, password) {
    const data = this._check(await this.sb.auth.signInWithPassword({ email, password }));
    this.user = data.user;
    await this._loadProfile();
  }

  async signOut() {
    await this.sb.auth.signOut({ scope: 'local' }); // この端末だけログアウト
    this.user = this.profile = null;
  }

  /** アカウントとサーバー上の全データを削除し、この端末のログイン情報も消す */
  async deleteAccount() {
    await this._removeShareImages(); // 先に消す（失敗したら、アカウントを残してやり直せるように止める）
    await revokeApple(this); // Apple の決まり：削除のときに Sign in with Apple の連携も取り消す
    const { error } = await this.sb.rpc('delete_my_account');
    if (error) {
      const missing = error.code === 'PGRST202' || /could not find the function/i.test(error.message);
      throw new Error(missing ? t('アカウント削除は現在ご利用いただけません') : ja(error.message));
    }
    this.user = this.profile = null; // 以後の自動保存を止める
    try {
      await this.sb.auth.signOut({ scope: 'local' });
    } catch (err) {
      console.warn(err.message);
    }
    Object.keys(localStorage).filter((k) => k.startsWith('sb-')).forEach((k) => localStorage.removeItem(k));
  }

  /** 共有した水槽の画像を消す。公開ストレージの画像は、アカウントを消しても一緒には消えない */
  async _removeShareImages() {
    const box = this.sb.storage.from('share-img');
    for (;;) {
      const files = this._check(await box.list(this.user.id, { limit: 100 }));
      if (!files.length) return;
      const gone = this._check(await box.remove(files.map((f) => `${this.user.id}/${f.name}`)));
      if (!gone.length) throw new Error(t('通信できませんでした。接続を確認してください')); // 消えないまま繰り返さない
    }
  }

  async _loadProfile() {
    this.profile = this._check(await this.sb.from('profiles').select('*').eq('id', this.user.id).single());
  }

  async rename(name) {
    this._check(await this.sb.from('profiles').update({ name }).eq('id', this.user.id));
    this.profile.name = name;
  }

  // ---- ログインの記録（supabase/login_log.sql） -----------------------------------

  /** ゲームに入ったことを1行記録する（kind：signin＝ログインした、resume＝保存済みのログインで起動）。失敗してもゲームは止めない */
  async logLogin(kind) {
    if (!this.user) return;
    const { error } = await this.sb.rpc('log_login', { p_platform: Capacitor.getPlatform(), p_kind: kind });
    if (error && !(error.code === 'PGRST202' || /could not find the function/i.test(error.message))) console.warn(error.message);
  }

  // ---- ランキング（supabase/ranking.sql） ---------------------------------------

  /** 総合レベルを送る。ランキング用の SQL がまだ無いときは送らずに済ませる */
  async submitScore(score, species) {
    if (!this.user || this.noRanking) return;
    const { error } = await this.sb.rpc('submit_score', { p_score: score, p_species: species });
    if (error && (error.code === 'PGRST202' || /could not find the function/i.test(error.message))) this.noRanking = true;
    else if (error) throw new Error(ja(error.message));
  }

  /** 上位100人と自分の順位 */
  async ranking() {
    const [top, mine] = await Promise.all([this.sb.rpc('top_ranking', { p_limit: 100 }), this.sb.rpc('my_rank')]);
    if (top.error && (top.error.code === 'PGRST202' || /could not find the function/i.test(top.error.message))) throw new Error(t('ランキングは準備中です'));
    return { rows: this._check(top), rank: mine.error ? null : mine.data };
  }

  // ---- セーブ ----------------------------------------------------------------

  /** 前回の読込・保存以降に別の端末が更新していたら SaveConflict。force なら上書き */
  async save(data, force = false, urgent = false) {
    // 圧縮の列（zdata）がまだ無いデータベースでは、圧縮せずに保存する。
    // urgent（画面を閉じる・裏へ回す瞬間）はその場で圧縮して、すぐ送る。ふだんは小分けに圧縮して画面を止めない
    const body = this.noZ ? { data } : urgent ? encodeRow(data) : await encodeRowAsync(data);
    const row = { user_id: this.user.id, ...body, updated_at: new Date().toISOString() };
    const res = await writeRow(this, row, force);
    if (!this.noZ && missingColumn(res.error)) {
      this.noZ = true;
      return this.save(data, force, urgent);
    }
    if (res.error?.code === '23505') throw new SaveConflict(t('別の端末で更新されています'));
    const rows = this._check(res);
    if (!rows.length) throw new SaveConflict(t('別の端末で更新されています'));
    this.rev = rows[0].updated_at;
  }

  /** 自分（id 省略）またはフレンドのセーブ。無ければ null */
  async load(id = this.user.id) {
    let res = await this.sb.from('saves').select(this.noZ ? 'data, updated_at' : 'data, zdata, updated_at').eq('user_id', id).limit(1);
    if (!this.noZ && missingColumn(res.error)) {
      this.noZ = true;
      return this.load(id);
    }
    const rows = this._check(res);
    if (id === this.user.id) {
      this.rev = rows[0]?.updated_at ?? null;
      this.sent.clear();
    }
    return decodeRow(rows[0]);
  }

  // ---- フレンド --------------------------------------------------------------

  /** { friends, incoming, outgoing }：各要素は { id, name, friend_code, lat, lon } */
  async friends() {
    const me = this.user.id;
    const rows = this._check(await this.sb.from('friendships').select('requester, addressee, status'));
    const ids = [...new Set(rows.flatMap((r) => [r.requester, r.addressee]).filter((x) => x !== me))];
    const profs = ids.length ? this._check(await this.sb.from('profiles').select('id, name, friend_code, lat, lon').in('id', ids)) : [];
    const byId = new Map(profs.map((p) => [p.id, p]));
    const out = { friends: [], incoming: [], outgoing: [] };
    for (const r of rows) {
      const other = byId.get(r.requester === me ? r.addressee : r.requester);
      if (!other) continue;
      if (r.status === 'accepted') out.friends.push(other);
      else (r.addressee === me ? out.incoming : out.outgoing).push(other);
    }
    return out;
  }

  /** フレンドコードで申請（相手から申請が来ていればそのまま承認） */
  async request(code) {
    const c = code.trim().toUpperCase();
    const rows = this._check(await this.sb.from('profiles').select('id, name').eq('friend_code', c).limit(1));
    const target = rows[0];
    if (!target) throw new Error(t('そのフレンドコードは見つかりません'));
    if (target.id === this.user.id) throw new Error(t('自分のコードです'));
    return this._requestTo(target);
  }

  /** プレイヤー（id と表示名）へ申請する（同盟のメンバーの行から）。相手から申請が来ていればそのまま承認 */
  async requestUser(id, name) {
    if (id === this.user.id) throw new Error(t('自分には申請できません'));
    return this._requestTo({ id, name });
  }

  async _requestTo(target) {
    const back = this._check(
      await this.sb.from('friendships').select('status').eq('requester', target.id).eq('addressee', this.user.id).limit(1),
    );
    if (back.length) {
      await this.accept(target.id);
      return t('{0} さんとフレンドになりました', [target.name]);
    }
    const res = await this.sb.from('friendships').insert({ requester: this.user.id, addressee: target.id });
    if (res.error?.code === '23505') throw new Error(t('すでに申請済みです'));
    this._check(res);
    return t('{0} さんに申請しました', [target.name]);
  }

  async accept(id) {
    this._check(await this.sb.from('friendships').update({ status: 'accepted' }).eq('requester', id).eq('addressee', this.user.id));
  }

  /** 申請の取り消し・拒否・フレンド解除 */
  async remove(id) {
    const me = this.user.id;
    this._check(await this.sb.from('friendships').delete().or(`and(requester.eq.${me},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${me})`));
  }
}
