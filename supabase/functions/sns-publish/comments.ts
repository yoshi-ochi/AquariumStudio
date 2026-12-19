// 自分の Instagram の投稿に付いたコメントを読み、表 sns_comments に入れる（supabase/sns_comments.sql）。
// 読むだけ（GET だけ）。鍵には instagram_basic に加えて instagram_manage_comments の権限が要る。
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { call, IG } from './meta.ts';

const MAX_MEDIA = 300; // 見る投稿の数（新しい順）
const PARALLEL = 5;
const REPLY = 'id,text,timestamp,username,from,like_count';

type Api = Record<string, any>;
type Page = { data?: Api[]; paging?: { next?: string; cursors?: { after?: string } } };
export type Row = {
  id: string; media_id: string; permalink: string | null; media_caption: string; parent_id: string | null;
  username: string; body: string; like_count: number; is_own: boolean; commented_at: string;
};

/** ページを最後まで（または max 件まで）読む。first があれば1ページ目として使う */
async function readAll(url: string, token: string, params: Api, max: number, first?: Page) {
  const items: Api[] = [];
  let page: Page | undefined = first;
  let after: string | undefined;
  for (;;) {
    page ??= (await call('GET', url, token, { ...params, after })) as Page;
    items.push(...(page.data ?? []));
    // paging.next の URL には鍵が入っているので使わず、しおり（after）だけ使う
    after = page.paging?.next ? page.paging.cursors?.after : undefined;
    const more = Boolean(page.paging?.next);
    if (!more || !after || items.length >= max) return { items: items.slice(0, max), complete: !more && items.length <= max };
    page = undefined;
  }
}

const explain = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e);
  if (/\[(10|200)\]$/.test(m)) return `鍵にコメントを読む権限（instagram_manage_comments）がありません：${m}`;
  if (/\[190\]$/.test(m)) return `鍵が無効です。新しい鍵を Secrets に入れてください：${m}`;
  return m;
};

/** 1件の投稿のコメントと返信を全部読む */
async function ofMedia(m: Api, token: string, me: string) {
  const rows: Row[] = [];
  const add = (c: Api, parent: string | null) => {
    const username = String(c.username ?? c.from?.username ?? '');
    rows.push({
      id: String(c.id), media_id: String(m.id), permalink: m.permalink ?? null, media_caption: [...String(m.caption ?? '')].slice(0, 80).join(''),
      parent_id: parent, username, body: String(c.text ?? ''), like_count: Number(c.like_count ?? 0), is_own: username !== '' && username === me,
      commented_at: c.timestamp,
    });
  };
  const top = await readAll(`${IG}/${m.id}/comments`, token, { fields: `${REPLY},replies.limit(50){${REPLY}}`, limit: 50 }, 2000);
  let complete = top.complete;
  for (const c of top.items) {
    add(c, null);
    if (!c.replies) continue;
    const r = await readAll(`${IG}/${c.id}/replies`, token, { fields: REPLY, limit: 50 }, 1000, c.replies);
    complete &&= r.complete;
    for (const x of r.items) add(x, String(c.id));
  }
  return { rows, complete };
}

export async function syncComments(sb: SupabaseClient, tokenOf: () => Promise<{ access_token: string; account_id: string; username: string } | null>) {
  const save = async (ok: boolean, message: string, extra: Api = {}) => {
    await sb.from('sns_comment_sync').upsert({ id: 1, ran_at: new Date().toISOString(), ok, message: message.slice(0, 500) });
    return { ok, message, ...extra };
  };
  try {
    const t = await tokenOf();
    if (!t) return await save(false, 'Instagram の鍵がありません（Secrets の IG_ACCESS_TOKEN）');
    const list = await readAll(`${IG}/${t.account_id}/media`, t.access_token, { fields: 'id,permalink,caption,comments_count', limit: 50 }, MAX_MEDIA);
    const checked = list.items.filter((m) => m.comments_count === 0).map((m) => String(m.id));
    const queue = list.items.filter((m) => m.comments_count !== 0);
    const rows: Row[] = [];
    const errors: string[] = [];
    let empty = 0;
    let fatal = '';
    await Promise.all(Array.from({ length: PARALLEL }, async () => {
      for (let m = queue.shift(); m && !fatal; m = queue.shift()) {
        try {
          const r = await ofMedia(m, t.access_token, t.username);
          rows.push(...r.rows);
          // 件数があるのに1件も返らないのは、消えたのではなく読めていない（権限・年齢制限など）とみなす
          if (!r.rows.length) empty++;
          else if (r.complete) checked.push(String(m.id));
        } catch (e) {
          const why = explain(e);
          if (/\[(10|200|190)\]$/.test(why)) fatal = why; // 権限・鍵の問題は、ほかの投稿でも同じなので止める
          else errors.push(why);
        }
      }
    }));
    if (fatal) return await save(false, fatal);
    const all = list.complete && list.items.length ? list.items.map((m) => String(m.id)) : null;
    const res = await sb.rpc('sns_comments_sync', { p_rows: rows, p_checked: checked, p_all_media: all });
    if (res.error) throw new Error(`保存できませんでした：${res.error.message}`);
    const n = res.data as { found: number; added: number; gone: number };
    const notes = [
      `投稿 ${list.items.length}件・コメント ${n.found}件（新しいもの ${n.added}件${n.gone ? `・消えたもの ${n.gone}件` : ''}）`,
      empty ? `コメントがあるのに読めなかった投稿 ${empty}件（鍵の権限かアプリの公開状態を確認）` : '',
      errors.length ? `読み込みに失敗した投稿 ${errors.length}件：${errors[0]}` : '',
    ].filter(Boolean);
    return await save(!empty && !errors.length, notes.join('。'), n);
  } catch (e) {
    return await save(false, explain(e));
  }
}
