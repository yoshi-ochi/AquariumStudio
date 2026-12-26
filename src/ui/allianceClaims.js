import { JOINT_PROJECTS, getCreature } from '../expedition/creatureData.js';
import { mulberry32 } from '../tanks/random.js';
import { gain } from './rewardReveal.js';
import { t } from '../i18n/i18n.js';

const REWARD_COUNT = 2;
/** 受け取りの合い言葉（UUID v4）。crypto.randomUUID はアプリの画面（capacitor://）で使えないことがあるので自分で作る */
export function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('');
}
const num = (counts) => Object.values(counts).reduce((s, n) => s + n, 0);

/** 合同調査の成果（調査と本人ごとに固定） */
function rollReward(project, runId, userId) {
  let seed = 7;
  for (const ch of runId + userId) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  const rand = mulberry32(seed);
  return Array.from({ length: REWARD_COUNT }, () => project.pool[Math.floor(rand() * project.pool.length)]);
}

/** 受け取った成果を1行で（シーラカンス×2、…） */
function gotText(got) {
  const all = Object.entries(got).filter(([id]) => getCreature(id)).map(([id, n]) => `${getCreature(id).name}×${n}`).join('、');
  return all ? t('成果：{0}', [all]) : t('受け取れる成果はありませんでした（受け取り済みです）。');
}

/**
 * 合同調査の成果の受け取り。受け取れる成果は、件数によらず1回の操作・1回の通信で全部受け取る（supabase/joint_daily.sql の claim_joint_all）。
 * tokens：受け取りの合い言葉（{ get(), renew() }。セーブに入る）。返事が届かなかったとき・保存の前に閉じたときは同じ合い言葉で呼び直すと、
 * サーバーが同じ成果をもう一度返す。成果を反映したら作り直し、同じセーブに入れるので、取りこぼしも二重の受け取りも起きない。
 * save：受け取った直後にクラウドへ保存する。
 */
export class AllianceClaims {
  constructor({ api, online, expeditions, mailbox, toast, scene, tokens, save, onChanged }) {
    Object.assign(this, { api, online, expeditions, mailbox, toast, scene, tokens, save, onChanged });
    this.busy = false;
  }

  /** 受け取れる回数（調査ごと） */
  counts() {
    const out = {};
    for (const p of JOINT_PROJECTS) {
      const n = this.api.state ? this.api.project(p.id).claimable : 0;
      if (n) out[p.id] = n;
    }
    return out;
  }

  get total() {
    return num(this.counts());
  }

  /** 受け取り待ちのメール（1通だけ） */
  get mail() {
    return this.mailbox?.items.find((m) => m.kind === 'allyall' && !m.done);
  }

  /** 毎秒と読み直しのあと：受け取り待ちのメールを1通だけ保ち、件数を合わせる。返事が届いていない受け取りがあれば続きをする */
  sync() {
    const st = this.api.state;
    if (!st || !this.mailbox || this.busy) return;
    if (!this.tokens.get()) this.tokens.renew(); // 受け取る前にセーブへ入るよう、先に作っておく
    if (st.lastToken && st.lastToken === this.tokens.get() && this._resumed !== st) {
      this._resumed = st; // 1回の読み直しにつき1度だけ（通信できないときに毎秒くり返さない）
      this.claimAll().catch((err) => console.warn(err.message));
      return;
    }
    // 前の版が1回の調査ごとに作った受け取り待ちのメールは、1通にまとめる
    for (const m of this.mailbox.items.filter((x) => x.kind === 'allyrun' && x.actionable && !x.done)) this.mailbox.remove(m.id);
    const by = this.counts();
    const n = num(by);
    const open = this.mail;
    if (!n) return open && this.mailbox.finish(open.id, t('受け取り済みです'));
    if (open?.data.n === n) return;
    const text = { title: t('合同調査が{0}件完了しました', [n]), body: t('同盟「{0}」の合同調査が完了しました。出資していないメンバーも、すべての成果をまとめて受け取れます。', [st.alliance.name]) };
    if (open) this.mailbox.update(open.id, { ...text, data: { n, by } });
    else this.mailbox.add({ key: `allyall:${Date.now()}`, kind: 'allyall', ...text, data: { n, by }, actionable: true });
  }

  /** 全部受け取る。通信の間は、受け取る調査の採取の様子を再生し、終わると成果を出す（同盟画面・メールの両方から）。read: false なら受け取ったメールを既読にしない */
  async claimAll({ read = true } = {}) {
    if (this.busy) return null;
    this.busy = true;
    const work = this._claim(read).finally(() => (this.busy = false));
    const text = work.then(gotText, (err) => t('受け取れませんでした（{0}）', [err.message]));
    const pids = Object.keys(this.counts());
    this.scene?.playSurveys(pids, text).catch((err) => console.warn(err.message));
    try {
      return await work;
    } finally {
      this.onChanged();
      this.sync();
    }
  }

  async _claim(read) {
    const token = this.tokens.get() ?? this.tokens.renew();
    let runs;
    try {
      runs = await this.api.claimAll(token);
    } catch (err) {
      if (err.known) throw err;
      runs = await this.api.claimAll(token); // 返事が届かなかっただけのことがあるので、1度だけ呼び直す
    }
    const got = {};
    const by = {};
    for (const p of JOINT_PROJECTS) {
      for (const id of runs[p.id] ?? []) for (const c of rollReward(p, id, this.online.user.id)) got[c] = (got[c] ?? 0) + 1;
      if (runs[p.id]?.length) by[p.id] = runs[p.id].length;
    }
    const seenBefore = { ...this.expeditions.seen }; // 初めての種に NEW を付けるため
    const { kept, refused } = this.expeditions.receiveMany(got);
    this.tokens.renew();
    const blocks = (counts, gone = false) => Object.entries(counts).filter(([id]) => getCreature(id)).map(([id, n]) => ({ kind: 'creature', id, n, gone, isNew: !gone && !(seenBefore[id] > 0) }));
    gain([...blocks(kept), ...blocks(refused, 'refuse')]); // 再生が終わってから獲得アイテム一覧に出る
    const n = num(by);
    if (n) {
      const text = { title: t('合同調査{0}件の成果を受け取りました', [n]), body: t('合同調査で見つかった生き物を受け取りました。'), data: { n, by, got } };
      const mail = this.mail ?? this.mailbox?.add({ key: `allyall:${Date.now()}`, kind: 'allyall', ...text, actionable: true });
      if (mail) {
        this.mailbox.update(mail.id, text);
        this.mailbox.finish(mail.id, t('成果を受け取りました'), { read });
      }
    }
    Promise.resolve(this.save?.()).catch((err) => console.warn(err.message)); // 受け取りの直後はすぐ保存する
    return got;
  }
}
