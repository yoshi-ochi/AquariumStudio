import { t } from '../i18n/i18n.js';
import { serverError } from '../i18n/serverText.js';
/** 同盟・立地のサーバー通信（supabase/alliance.sql の表と、supabase/joint_daily.sql の関数を使う） */
const NOT_READY = /alliance|joint|lat|schema cache|does not exist/i;
/** 関数（supabase/joint_daily.sql）がまだ無いデータベースか */
const missingFn = (error) => !!error && (error.code === 'PGRST202' || /could not find the function/i.test(error.message));
const CLAIM_CHUNK = 300;
const DAY = 86400000;
/** 日本時間の日付の番号（合同調査の1日の区切り。サーバーの joint_started_today と同じ0時） */
const jstDay = (ms) => Math.floor((ms + 9 * 3600000) / DAY);

/** サーバーの読み直しの結果を、画面で使う形にそろえる（未加入なら null） */
function fromSync(s) {
  if (!s) return null;
  return { alliance: s.alliance, members: s.members, funded: s.funded, running: s.running, claimable: s.claimable, today: s.today, limit: s.limit, lastToken: s.last_token, skew: s.now * 1000 - Date.now(), at: Date.now() };
}

/** 前の関数（alliance_state）の結果から同じ形を作る。1日の回数は分からない（limit: null） */
function fromRuns(s) {
  if (!s) return null;
  const now = Date.now();
  const st = { alliance: s.alliance, members: s.members, funded: {}, running: {}, claimable: {}, today: 0, limit: null, skew: 0, at: now, runs: [] };
  const claimed = new Set(s.contribs.filter((c) => c.claimed).map((c) => c.run_id));
  for (const r of s.runs) {
    const done = r.done_at && Date.parse(r.done_at);
    if (!done) st.funded[r.project] = r.funded;
    else if (done > now) (st.running[r.project] ??= []).push([done / 1000, 1]);
    else if (!claimed.has(r.id) && done >= Date.parse(s.joined_at)) {
      st.claimable[r.project] = (st.claimable[r.project] ?? 0) + 1;
      st.runs.push(r);
    }
  }
  for (const list of Object.values(st.running)) list.sort((a, b) => a[0] - b[0]);
  return st;
}

export class AllianceApi {
  constructor(online) {
    this.online = online;
    this.state = null; // fromSync の形
    this.ready = true;
    this.old = false; // joint_daily.sql が未適用なら true（前の関数で動く）
  }

  get sb() {
    return this.online.sb;
  }

  _check(res) {
    if (res.error) {
      if (NOT_READY.test(res.error.message) && /exist|schema cache/i.test(res.error.message)) {
        this.ready = false;
        throw new Error(t('同盟機能のデータベース設定がまだ完了していません'));
      }
      throw serverError(res.error.message);
    }
    return res.data;
  }

  /** 新しい関数を呼ぶ。未適用のデータベースなら undefined（前の関数に切り替える） */
  async _rpc(fn, args) {
    if (this.old) return undefined;
    const res = await this.sb.rpc(fn, args);
    if (!missingFn(res.error)) return this._check(res);
    this.old = true;
    return undefined;
  }

  /**
   * 自分の同盟の情報を読み直す。未加入なら state = null。通信は1回。
   * maxAge（ミリ秒）を渡すと、それより新しい情報を持っているときは通信しない
   */
  async refresh({ maxAge = 0 } = {}) {
    if (!this.online.user) throw new Error(t('同盟機能にはログインが必要です'));
    if (maxAge && this.state && Date.now() - this.state.at < maxAge) return this.state;
    const s = await this._rpc('alliance_sync');
    return (this.state = s !== undefined ? fromSync(s) : fromRuns(this._check(await this.sb.rpc('alliance_state'))));
  }

  /** 加入できる同盟の一覧（人数つき） */
  async list() {
    const rows = this._check(await this.sb.from('alliances').select('id, name, xp').order('xp', { ascending: false }).limit(30));
    const mem = this._check(await this.sb.from('alliance_members').select('alliance_id').in('alliance_id', rows.map((r) => r.id)));
    return rows.map((r) => ({ ...r, count: mem.filter((m) => m.alliance_id === r.id).length }));
  }

  async create(name) {
    const res = await this.sb.rpc('create_alliance', { p_name: name });
    if (res.error?.code === '23505' && /alliances_name_key/.test(res.error.message)) throw new Error(t('この名前の同盟はすでにあります'));
    this._check(res);
    return this.refresh();
  }

  async join(id) {
    this._check(await this.sb.rpc('join_alliance', { p_id: id }));
    return this.refresh();
  }

  async leave() {
    this._check(await this.sb.rpc('leave_alliance'));
    this.state = null;
  }

  /** 出資する。実際に受け付けられた金額を返す。そのあとのようすも同じ通信で受け取る */
  async fund(project, amount) {
    const args = { p_project: project, p_amount: amount };
    const r = await this._rpc('fund_joint_sync', args);
    if (r !== undefined) {
      this.state = fromSync(r.state);
      return r.taken;
    }
    const taken = this._check(await this.sb.rpc('fund_joint', args));
    await this.refresh().catch(() => {}); // 出資は済んでいるので、読み直しの失敗で返金しない
    return taken;
  }

  /** サーバーの時計の今（端末の時計のずれを直す） */
  _now() {
    return Date.now() + (this.state?.skew ?? 0);
  }

  /** 調査ごとのようす：{ claimable: 受け取れる回数, running: 調査中の回数, next: 次の完了（端末の時計）, funded } */
  project(pid) {
    const st = this.state;
    const now = this._now();
    let claimable = st?.claimable[pid] ?? 0;
    let running = 0;
    let next = null;
    for (const [sec, n] of st?.running[pid] ?? []) {
      if (sec * 1000 <= now) claimable += n; // 読み直したあとに完了した分
      else {
        running += n;
        next ??= sec * 1000 - st.skew;
      }
    }
    return { claimable, running, next, funded: st?.funded[pid] ?? 0 };
  }

  /** 今日あと何回始められるか（日本時間の0時に戻る）。分からなければ null */
  get left() {
    const st = this.state;
    if (st?.limit == null) return null;
    const sameDay = jstDay(st.at + st.skew) === jstDay(this._now());
    return Math.max(0, st.limit - (sameDay ? st.today : 0));
  }

  /**
   * 受け取れる成果を全部受け取る：{ 調査: [回の id, …] }。同じ token で呼び直すと、同じ成果をもう一度返す（joint_daily.sql）。
   */
  async claimAll(token) {
    const r = await this._rpc('claim_joint_all', { p_token: token });
    if (r === null) return {};
    if (r !== undefined) {
      this.state = fromSync(r.state);
      return r.runs;
    }
    // 前の関数：300件ずつ確認する
    if (!this.state?.runs) await this.refresh();
    const runs = this.state?.runs ?? [];
    const out = {};
    for (let i = 0; i < runs.length; i += CLAIM_CHUNK) {
      const part = runs.slice(i, i + CLAIM_CHUNK);
      const got = new Set(this._check(await this.sb.rpc('claim_joint_many', { p_runs: part.map((x) => x.id) })));
      for (const x of part) if (got.has(x.id)) (out[x.project] ??= []).push(x.id);
    }
    await this.refresh().catch(() => {});
    return out;
  }

  /** 自分の立地を公開する（0.1度に丸める） */
  async setLocation({ lat, lon }) {
    const round = (v) => Math.round(v * 10) / 10;
    this._check(await this.sb.from('profiles').update({ lat: round(lat), lon: round(lon) }).eq('id', this.online.user.id));
  }
}
