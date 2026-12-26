// まだ取り込んでいない日のレポートを取り、表に入れる（supabase/apple_sales.sql）。1日ずつ確定するので、途中で落ちても次の回に続きから。
import { fetchDay, fetchRates, makeToken, type Keys, type Sale } from './report.ts';

const FIRST_DAY = '2026-11-27'; // App Store に最初の版を作った日。これより前に売上は無い
const KEEP_DAYS = 360; // Apple が日次レポートを残すのは1年
const SETTLED_DAYS = 3; // レポートが無いまま3日たったら「売上なし」と決める（それまでは遅れているだけかもしれない）
const PARALLEL = 4;
const DAY = 86400e3;

export type Db = {
  doneDays(): Promise<Set<string>>;
  store(day: string, rows: Sale[]): Promise<void>;
  finish(rates: Record<string, number>, ok: boolean, message: string): Promise<void>;
};

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** 取りに行く日（古い順）。今日の分はまだ出ないので、昨日（太平洋時間）まで */
export function missingDays(done: Set<string>, now = Date.now()) {
  const last = Date.parse(iso(now - 8 * 3600e3)) - DAY;
  const out: string[] = [];
  for (let t = Math.max(Date.parse(FIRST_DAY), last - KEEP_DAYS * DAY); t <= last; t += DAY) if (!done.has(iso(t))) out.push(iso(t));
  return out;
}

export async function syncSales(db: Db, keys: Keys, now = Date.now()) {
  let days = 0;
  let sales = 0;
  let waiting = 0;
  let error = '';
  try {
    const lack = Object.entries({ ASC_KEY_ID: keys.keyId, ASC_ISSUER_ID: keys.issuerId, ASC_PRIVATE_KEY: keys.privateKey, ASC_VENDOR_NUMBER: keys.vendor })
      .filter(([, v]) => !v).map(([k]) => k);
    if (lack.length) throw new Error(`Secrets に ${lack.join('・')} がありません`);
    const token = await makeToken(keys, now);
    const todo = missingDays(await db.doneDays(), now);
    for (let i = 0; i < todo.length; i += PARALLEL) {
      await Promise.all(todo.slice(i, i + PARALLEL).map(async (day) => {
        const rows = await fetchDay(token, keys.vendor, day);
        if (!rows && now - Date.parse(day) < SETTLED_DAYS * DAY) return void waiting++;
        await db.store(day, rows ?? []);
        days++;
        sales += rows?.length ?? 0;
      }));
    }
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const rates = error && !days ? {} : await fetchRates();
  const message = `${days}日ぶん・${sales}行を取り込み${waiting ? `（${waiting}日ぶんはレポート待ち）` : ''}${error ? `。途中で失敗：${error}` : ''}`;
  await db.finish(rates, !error, message);
  return { ok: !error, message };
}
