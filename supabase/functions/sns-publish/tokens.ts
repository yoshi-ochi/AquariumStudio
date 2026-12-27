// Meta の鍵の管理。最初の鍵はユーザーが Secrets（IG_ACCESS_TOKEN・THREADS_ACCESS_TOKEN）に入れる。
// Instagram は統合ログインのシステムユーザーの鍵（期限は設定で「なし」を選ぶ。更新しない）。
// Threads は表 sns_tokens に置き、週1回の更新で書き戻す（60日で切れるため）。Secrets の鍵を入れ替えたら、指紋の違いで気づいて取り込み直す。
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { exchange, refresh, whoAmI, type Platform } from './meta.ts';

const SEED = { instagram: 'IG_ACCESS_TOKEN', threads: 'THREADS_ACCESS_TOKEN' };

export type Token = { platform: Platform; account: string; access_token: string; account_id: string; username: string; expires_at: string | null };

async function fingerprint(s: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
}
const expiry = (sec?: number) => (sec ? new Date(Date.now() + sec * 1000).toISOString() : null);

/** Secrets の鍵。<名前>_<アカウント>（例 IG_ACCESS_TOKEN_EN・IG_ACCESS_TOKEN_ZH_TW）があればそれを使う。
 * 無ければ共通の鍵：Instagram は1本で全アカウントに使える。Threads の鍵は1アカウント専用なので、日本語だけ */
function seedOf(p: Platform, account: string) {
  const own = Deno.env.get(`${SEED[p]}_${account.toUpperCase().replace(/-/g, '_')}`);
  return own ?? (p === 'instagram' || account === 'ja' ? Deno.env.get(SEED[p]) : undefined);
}

/** アカウントの鍵を返す。無ければ null（その SNS は未設定） */
export async function getToken(sb: SupabaseClient, p: Platform, account = 'ja'): Promise<Token | null> {
  const seed = seedOf(p, account);
  const [{ data: row }, { data: acc, error }] = await Promise.all([
    sb.from('sns_tokens').select('*').eq('platform', p).eq('account', account).maybeSingle(),
    sb.from('sns_accounts').select('username').eq('key', account).maybeSingle(),
  ]);
  if (error) throw new Error(`投稿先を読めませんでした：${error.message}`);
  if (!acc?.username) throw new Error(`投稿先（${account}）のユーザー名が入っていません`);
  const fp = seed ? await fingerprint(seed) : null;
  if (row && row.username === acc.username && (!fp || row.seed === fp)) return row as Token;
  if (!seed) return null;

  // Secrets に新しい鍵が入った：短期の鍵なら60日の鍵に替え（アプリの秘密鍵があるとき）、持ち主を調べて保存する
  let token = seed;
  let expires_at: string | null = null;
  const secret = p === 'threads' ? Deno.env.get('THREADS_APP_SECRET') : null;
  if (secret) {
    try {
      const r = await exchange(seed, secret);
      token = r.access_token;
      expires_at = expiry(r.expires_in);
    } catch {
      // すでに長期の鍵なら交換は失敗する。そのまま使う
    }
  }
  const me = await whoAmI(p, token, acc.username);
  const next = { platform: p, account, access_token: token, account_id: me.id, username: me.username, seed: fp, expires_at, refreshed_at: new Date().toISOString() };
  const res = await sb.from('sns_tokens').upsert(next);
  if (res.error) throw new Error(`鍵を保存できませんでした：${res.error.message}`);
  return next;
}

/** 週1回：Threads の鍵を更新して書き戻す。結果をアカウントごとに返す */
export async function refreshAll(sb: SupabaseClient) {
  const out: Record<string, string> = { instagram: 'システムユーザーの鍵なので更新しない' };
  const p: Platform = 'threads';
  const { data: rows } = await sb.from('sns_tokens').select('account').eq('platform', p);
  for (const account of new Set(['ja', ...(rows ?? []).map((r) => r.account as string)])) {
    const name = account === 'ja' ? p : `${p}:${account}`;
    try {
      const t = await getToken(sb, p, account);
      if (!t) {
        out[name] = '未設定';
        continue;
      }
      const r = await refresh(t.access_token);
      const res = await sb.from('sns_tokens').update({ access_token: r.access_token, expires_at: expiry(r.expires_in), refreshed_at: new Date().toISOString() }).eq('platform', p).eq('account', account);
      if (res.error) throw new Error(res.error.message);
      out[name] = `更新しました（期限 ${expiry(r.expires_in) ?? '不明'}）`;
    } catch (e) {
      out[name] = `更新できませんでした：${(e as Error).message}`;
    }
  }
  return out;
}
