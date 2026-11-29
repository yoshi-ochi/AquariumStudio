// Instagram（Instagram ログインの API）と Threads API の呼び出し。仕様は Meta の公式ページ（docs/sns/auto-post.md に一覧）。
// 投稿は「コンテナを作る → 処理が終わるのを待つ → 公開する」の3段階。カルーセルは子のコンテナが先。

const IG = `https://graph.instagram.com/${Deno.env.get('IG_API_VERSION') ?? 'v27.0'}`;
const TH = `https://graph.threads.net/${Deno.env.get('THREADS_API_VERSION') ?? 'v1.0'}`;
export const HOSTS = { instagram: 'https://graph.instagram.com', threads: 'https://graph.threads.net' };

export type Platform = 'instagram' | 'threads';
export type Media = { path: string; type: 'image' | 'video'; url?: string };
export type Post = {
  platform: Platform;
  kind: string;
  caption: string;
  media: Media[];
  cover_url?: string;
  options: Record<string, unknown>;
};
/** コンテナの状態（両方とも同じ値）：IN_PROGRESS / FINISHED / PUBLISHED / ERROR / EXPIRED */
export type Status = { status: string; message?: string };

const base = (p: Platform) => (p === 'instagram' ? IG : TH);

async function call(method: 'GET' | 'POST', url: string, token: string, params: Record<string, unknown> = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  q.set('access_token', token);
  const res = method === 'GET' ? await fetch(`${url}?${q}`) : await fetch(url, { method, body: q });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) {
    const e = body.error ?? {};
    throw new Error(`${e.message ?? res.statusText}${e.error_user_msg ? `（${e.error_user_msg}）` : ''} [${e.code ?? res.status}]`);
  }
  return body;
}

/** 鍵の持ち主（Instagram はプロアカウントの ID、Threads はユーザー ID） */
export async function whoAmI(p: Platform, token: string) {
  if (p === 'instagram') {
    const r = await call('GET', `${IG}/me`, token, { fields: 'user_id,username' });
    return { id: String(r.user_id ?? r.id), username: String(r.username ?? '') };
  }
  const r = await call('GET', `${TH}/me`, token, { fields: 'id,username' });
  return { id: String(r.id), username: String(r.username ?? '') };
}

/** 短期の鍵を60日の鍵に替える（アプリの秘密鍵が Secrets にあるときだけ。すでに長期なら失敗するので呼び出し側で無視する） */
export async function exchange(p: Platform, token: string, secret: string) {
  const url = p === 'instagram' ? `${HOSTS.instagram}/access_token` : `${HOSTS.threads}/access_token`;
  const grant = p === 'instagram' ? 'ig_exchange_token' : 'th_exchange_token';
  return await call('GET', url, token, { grant_type: grant, client_secret: secret }) as { access_token: string; expires_in?: number };
}

/** 60日の鍵を更新する（発行から24時間以上・期限前であること） */
export async function refresh(p: Platform, token: string) {
  const url = p === 'instagram' ? `${HOSTS.instagram}/refresh_access_token` : `${HOSTS.threads}/refresh_access_token`;
  const grant = p === 'instagram' ? 'ig_refresh_token' : 'th_refresh_token';
  return await call('GET', url, token, { grant_type: grant }) as { access_token: string; expires_in?: number };
}

/** Meta 側の24時間の投稿数（Instagram 100件・Threads 250件） */
export async function quota(p: Platform, token: string, id: string) {
  const path = p === 'instagram' ? 'content_publishing_limit' : 'threads_publishing_limit';
  const r = await call('GET', `${base(p)}/${id}/${path}`, token, { fields: 'quota_usage,config' });
  const d = r.data?.[0] ?? {};
  return { used: Number(d.quota_usage ?? 0), total: Number(d.config?.quota_total ?? (p === 'instagram' ? 100 : 250)) };
}

async function container(p: Platform, token: string, id: string, params: Record<string, unknown>) {
  const r = await call('POST', `${base(p)}/${id}/${p === 'instagram' ? 'media' : 'threads'}`, token, params);
  return String(r.id);
}

/** 1段目：コンテナを作る。カルーセルは子だけ作り、親は子の処理が終わってから（createParent） */
export async function createContainers(post: Post, token: string, id: string): Promise<{ container?: string; children?: string[] }> {
  const { platform: p, kind, caption, media, options: o } = post;
  const url = (m: Media) => (m.type === 'video' ? { video_url: m.url } : { image_url: m.url });
  if (p === 'instagram') {
    if (kind === 'reel') {
      return { container: await container(p, token, id, {
        media_type: 'REELS', video_url: media[0].url, caption,
        share_to_feed: o.share_to_feed ?? true, cover_url: post.cover_url, thumb_offset: o.thumb_offset,
      }) };
    }
    if (kind === 'image') return { container: await container(p, token, id, { image_url: media[0].url, caption }) };
    if (kind === 'story') return { container: await container(p, token, id, { media_type: 'STORIES', ...url(media[0]) }) };
    if (kind === 'carousel') {
      const children = [];
      for (const m of media) children.push(await container(p, token, id, { is_carousel_item: true, ...(m.type === 'video' ? { media_type: 'VIDEO' } : {}), ...url(m) }));
      return { children };
    }
  } else {
    const common = { text: caption, topic_tag: o.topic_tag };
    if (kind === 'text') return { container: await container(p, token, id, { media_type: 'TEXT', ...common, link_attachment: o.link_attachment }) };
    if (kind === 'image' || kind === 'video') {
      return { container: await container(p, token, id, { media_type: kind.toUpperCase(), ...url(media[0]), ...common }) };
    }
    if (kind === 'carousel') {
      const children = [];
      for (const m of media) children.push(await container(p, token, id, { media_type: m.type.toUpperCase(), is_carousel_item: true, ...url(m) }));
      return { children };
    }
  }
  throw new Error(`この種類には対応していません：${p} / ${kind}`);
}

export async function createParent(post: Post, token: string, id: string, children: string[]) {
  const params: Record<string, unknown> = { media_type: 'CAROUSEL', children: children.join(',') };
  if (post.platform === 'instagram') params.caption = post.caption;
  else Object.assign(params, { text: post.caption, topic_tag: post.options.topic_tag });
  return await container(post.platform, token, id, params);
}

export async function status(p: Platform, token: string, containerId: string): Promise<Status> {
  if (p === 'instagram') {
    const r = await call('GET', `${IG}/${containerId}`, token, { fields: 'status_code,status' });
    return { status: String(r.status_code), message: r.status };
  }
  const r = await call('GET', `${TH}/${containerId}`, token, { fields: 'status,error_message' });
  return { status: String(r.status), message: r.error_message };
}

/** 3段目：公開する。戻り値は投稿の ID */
export async function publish(p: Platform, token: string, id: string, containerId: string) {
  const r = await call('POST', `${base(p)}/${id}/${p === 'instagram' ? 'media_publish' : 'threads_publish'}`, token, { creation_id: containerId });
  return String(r.id);
}

export async function permalink(p: Platform, token: string, mediaId: string) {
  try {
    const r = await call('GET', `${base(p)}/${mediaId}`, token, { fields: 'permalink' });
    return r.permalink ? String(r.permalink) : null;
  } catch {
    return null;
  }
}
