// Sign in with Apple のトークンを預かり、アカウント削除のときに Apple の連携を取り消す（App Store 審査ガイドライン 5.1.1(v)）。
// 公開：Supabase ダッシュボード → Edge Functions → 「apple-auth」という名前で作り、このファイルを貼り付けて Deploy。
//       「Verify JWT」はオン（ログイン中の利用者だけが呼べる）。
// 秘密の値（Edge Functions → Secrets）：
//   APPLE_TEAM_ID      … Apple Developer のチーム ID（10文字）
//   APPLE_KEY_ID       … Sign in with Apple の鍵の Key ID（10文字）
//   APPLE_PRIVATE_KEY  … その鍵の .p8 ファイルの中身（-----BEGIN PRIVATE KEY----- から全部）
//   APPLE_SERVICES_ID  … Web 用の Services ID（例 com.aquariumstudio.akusuta.web）
//   APPLE_BUNDLE_ID    … 省略時 com.aquariumstudio.akusuta
// SUPABASE_URL・SUPABASE_ANON_KEY・SUPABASE_SERVICE_ROLE_KEY は Supabase が自動で入れる。テーブルは supabase/apple_tokens.sql。
//
// 呼び方（本体は src/online/socialAuth.js）：
//   { action: 'store',  client: 'native', code }           … アプリでログインした直後（認可コードを更新トークンに換える）
//   { action: 'store',  client: 'web', refresh_token }     … Web で画面遷移から戻った直後
//   { action: 'revoke', client?: 'native', code? }         … 削除の前。預けたトークンを全部取り消す（code があればそれも）

const APPLE = 'https://appleid.apple.com';
const env = (k: string) => Deno.env.get(k) ?? '';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const clientId = (client: unknown) => (client === 'web' ? env('APPLE_SERVICES_ID') : env('APPLE_BUNDLE_ID') || 'com.aquariumstudio.akusuta');

// ---- Apple へのリクエスト ----------------------------------------------------

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlJson = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));

/** client_secret：.p8 の鍵で署名した5分だけ有効な JWT（ES256） */
async function clientSecret(sub: string) {
  const pem = env('APPLE_PRIVATE_KEY').replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const head = `${b64urlJson({ alg: 'ES256', kid: env('APPLE_KEY_ID') })}.${b64urlJson({ iss: env('APPLE_TEAM_ID'), iat: now, exp: now + 300, aud: APPLE, sub })}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head));
  return `${head}.${b64url(new Uint8Array(sig))}`;
}

async function applePost(path: string, client: string, params: Record<string, string>) {
  const body = new URLSearchParams({ client_id: client, client_secret: await clientSecret(client), ...params });
  const res = await fetch(`${APPLE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
  const text = await res.text();
  if (!res.ok) throw new Error(`apple ${path} ${res.status}: ${text}`);
  return text ? JSON.parse(text) : {};
}

/** 認可コードか更新トークンを Apple で確かめ、{ refresh_token, sub } を返す */
async function exchange(client: string, p: { code?: string; refresh_token?: string }) {
  const t = p.code
    ? await applePost('/auth/token', client, { grant_type: 'authorization_code', code: p.code })
    : await applePost('/auth/token', client, { grant_type: 'refresh_token', refresh_token: p.refresh_token ?? '' });
  const payload = JSON.parse(atob(String(t.id_token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
  return { refresh_token: (t.refresh_token as string) ?? p.refresh_token ?? '', sub: String(payload.sub) };
}

const revoke = (client: string, token: string) => applePost('/auth/revoke', client, { token, token_type_hint: 'refresh_token' });

// ---- データベース（サービスロール） ------------------------------------------

async function db(path: string, init: RequestInit = {}) {
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`db ${res.status}: ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ---- 本体 --------------------------------------------------------------------

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const auth = req.headers.get('Authorization') ?? '';
  const me = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, { headers: { apikey: env('SUPABASE_ANON_KEY'), Authorization: auth } });
  if (!me.ok) return json({ error: 'unauthorized' }, 401);
  const user = await me.json();
  // この利用者につながっている Apple のアカウント（sub）
  const subs = new Set<string>(
    (user.identities ?? []).filter((i: any) => i.provider === 'apple').flatMap((i: any) => [i.id, i.identity_data?.sub].filter(Boolean)),
  );

  let body: { action?: string; client?: string; code?: string; refresh_token?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad json' }, 400);
  }

  try {
    if (body.action === 'store') {
      const client = clientId(body.client);
      if (!client || !(body.code || body.refresh_token)) return json({ error: 'bad request' }, 400);
      const t = await exchange(client, body);
      if (!subs.has(t.sub)) return json({ error: 'not your apple account' }, 403);
      await db('apple_tokens?on_conflict=user_id,client_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({ user_id: user.id, client_id: client, refresh_token: t.refresh_token, updated_at: new Date().toISOString() }),
      });
      return json({ ok: true });
    }

    if (body.action === 'revoke') {
      const rows: { client_id: string; refresh_token: string }[] = await db(`apple_tokens?user_id=eq.${user.id}&select=client_id,refresh_token`);
      let revoked = 0;
      for (const r of rows) {
        // 利用者が iPhone の設定で先に外していると失敗する。ほかのトークンの取り消しは続ける
        await revoke(r.client_id, r.refresh_token).then(() => revoked++, (err) => console.warn(err.message));
      }
      if (body.code) {
        const client = clientId(body.client);
        const t = await exchange(client, { code: body.code });
        if (!subs.has(t.sub)) return json({ error: 'not your apple account' }, 403);
        await revoke(client, t.refresh_token);
        revoked++;
      }
      await db(`apple_tokens?user_id=eq.${user.id}`, { method: 'DELETE' });
      return json({ ok: true, revoked });
    }
    return json({ error: 'unknown action' }, 400);
  } catch (err) {
    console.error(err);
    return json({ error: String((err as Error).message ?? err) }, 500);
  }
});
