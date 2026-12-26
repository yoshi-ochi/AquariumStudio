import { t } from '../i18n/i18n.js';
import { serverError } from '../i18n/serverText.js';

/** Worker（worker/src/shots.js）の URL。無いビルドでは、投稿も動画の表示もできない */
export const SHOT_BASE = (import.meta.env.VITE_SHARE_BASE ?? '').replace(/\/$/, '');
export const lostError = () => new Error(t('通信できませんでした。接続を確認してください'));

/** 動画・写真・一覧の小さい静止画の URL。post：{ id, kind } */
export const shotUrl = (post) => `${SHOT_BASE}/s/${post.id}.${post.kind === 'video' ? 'mp4' : 'jpg'}`;
export const shotThumbUrl = (id) => `${SHOT_BASE}/s/${id}_s.jpg`;

/** 本人の鍵（期限が切れていれば、ここで新しくなる） */
export async function shotToken(sb) {
  const { data, error } = await sb.auth.getSession();
  if (data.session) return data.session.access_token;
  throw error?.name === 'AuthRetryableFetchError' ? lostError() : serverError('ログインが必要です');
}

async function del(sb, path) {
  const headers = { Authorization: `Bearer ${await shotToken(sb)}` };
  let res;
  let body;
  try {
    res = await fetch(`${SHOT_BASE}${path}`, { method: 'DELETE', headers, signal: AbortSignal.timeout?.(20_000) });
    body = await res.json().catch(() => null);
  } catch {
    throw lostError();
  }
  if (!res.ok) throw serverError(body?.error ?? '混み合っています。少し待ってからお試しください');
}

/** 投稿を1つ消す（自分の投稿。管理者はだれの投稿でも）。記録と、動画・画像が消える */
export const deleteShot = (sb, id) => del(sb, `/shots/${id}`);

/** 自分の投稿を全部消す（アカウント削除の前） */
export const deleteAllShots = async (sb) => SHOT_BASE && del(sb, '/shots');
