import { CARE_GAP } from '../breeding/breedData.js';
import { isLongJob } from '../management/buildTimes.js';
import { getCreature } from '../expedition/creatureData.js';
import { t } from '../i18n/i18n.js';

/**
 * iPhone の通知の計画（計算だけ。送るのは notifier.js）。いまの状態から「いつ・何を知らせるか」を作る。
 *   care＝世話ができる／raised＝赤ちゃんが育った／build＝長い工事の完了／offline＝放置収入が上限
 * うるさくしない決まり：22時〜8時は朝8時に送る。近い時刻の同じ種類は1通にまとめる。1日に MAX_PER_DAY 通まで（KINDS の順に残す）。
 */
export const KINDS = ['raised', 'build', 'offline', 'care']; // 多すぎる日に残す順
const MAX_PER_DAY = 3;
const NIGHT_FROM = 22;
const NIGHT_TO = 8;
const MERGE_MS = 3600000;
const H = 3600000;

/** 種類ごとの通知の番号。同じ番号で予約し直すと置き換わる */
const BASE_ID = { care: 100, raised: 200, build: 300, offline: 400 };
const MAX_SAME = 20;
export const ALL_IDS = KINDS.flatMap((k) => Array.from({ length: k === 'raised' ? MAX_SAME : 1 }, (_, i) => BASE_ID[k] + i));

/** 夜の間なら、次の朝8時（端末の時刻） */
export function avoidNight(at) {
  const d = new Date(at);
  if (d.getHours() < NIGHT_FROM && d.getHours() >= NIGHT_TO) return at;
  if (d.getHours() >= NIGHT_FROM) d.setDate(d.getDate() + 1);
  return d.setHours(NIGHT_TO, 0, 0, 0);
}

/** 時刻の近いもの（MERGE_MS 以内）を1つにまとめる。まとめた時刻はその中でいちばん遅いもの */
function merge(list) {
  const out = [];
  for (const x of [...list].sort((a, b) => a.at - b.at)) {
    const g = out.at(-1);
    if (g && x.at - g.from <= MERGE_MS) {
      g.at = x.at;
      g.items.push(x);
    } else out.push({ from: x.at, at: x.at, items: [x] });
  }
  return out;
}

/** 次に手で世話ができる時刻（保育管理が済ませる分は飛ばす）。もう世話がなければ null */
function careAt(breeding, job) {
  const need = breeding.need(job);
  const end = breeding.doneAt(job);
  let at = Math.max(job.last, job.begin) + CARE_GAP * 1000;
  for (let n = job.cares; n < need && at < end; n++, at += CARE_GAP * 1000) if (at > (job.autoUntil ?? 0)) return at;
  return null;
}

/** 放置収入が上限に達する時刻と、その上限の時間。館長パスが途中で切れるなら、切れた時点で短いほうの上限になる */
export function offlineFull({ now, hours, passHours, passUntil = 0 }) {
  const at = Math.max(now + hours * H, Math.min(passUntil, now + passHours * H));
  return { at, hours: at === now + passHours * H ? passHours : hours };
}

/**
 * @param {{ now: number, breeding: object, jobs: object[], offline: { at: number, hours: number } | null, prefs: Record<string, boolean> }} p
 *   jobs＝進行中の工事、offline＝収入が無ければ null
 * @returns {{ id: number, kind: string, at: number, title: string, body: string }[]}
 */
export function planNotices({ now, breeding, jobs, offline, prefs }) {
  const out = [];
  const add = (kind, at, title, body, n = 0) => at > now && out.push({ id: BASE_ID[kind] + n, kind, at, title, body });
  const capsules = Object.values(breeding.jobs);

  if (prefs.care) {
    // 閉じている間に1通だけ。閉じる前からできた世話は知らせない
    const ready = capsules
      .map((job) => ({ at: careAt(breeding, job), end: breeding.doneAt(job) }))
      .filter((x) => x.at > now)
      .map((x) => ({ ...x, at: avoidNight(x.at) }))
      .filter((x) => x.at < x.end); // 朝まで待つ間に育ち終わる
    const first = merge(ready)[0];
    if (first) add('care', first.at, t('繁殖施設で世話ができます'), t('育成カプセルの赤ちゃんが世話を待っています。タップすると繁殖施設を開きます。'));
  }
  if (prefs.raised) {
    merge(capsules.map((job) => ({ at: avoidNight(breeding.doneAt(job)), name: getCreature(job.id)?.name ?? '' }))).slice(0, MAX_SAME).forEach((g, i) => {
      const { name } = g.items[0];
      add('raised', g.at, g.items.length > 1 ? t('{0}など、{1}つのカプセルの赤ちゃんが育ちました', [name, g.items.length]) : t('{0}の赤ちゃんが育ちました', [name]), t('アプリを開いて、育った数を確かめましょう。'), i);
    });
  }
  if (prefs.build) {
    const job = jobs.find(isLongJob);
    if (job) add('build', avoidNight(job.until), t('{0}の工事が完了しました', [job.label]), t('アプリを開くと使えるようになります。'));
  }
  if (prefs.offline && offline) add('offline', avoidNight(offline.at), t('留守中の収入がいっぱいです'), t('上限の{0}時間分がたまりました。アプリを開いて受け取りましょう。', [offline.hours]));

  const perDay = {};
  return out
    .sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.at - b.at)
    .filter((x) => {
      const day = new Date(x.at).toDateString();
      return (perDay[day] = (perDay[day] ?? 0) + 1) <= MAX_PER_DAY;
    });
}
