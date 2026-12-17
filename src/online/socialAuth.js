import { Capacitor } from '@capacitor/core';
import { createClient } from '@supabase/supabase-js';
import { t } from '../i18n/i18n.js';

/**
 * Google・Apple でのログインと連携。
 * - Web：Supabase の画面遷移（戻り先は今のページ）。
 * - iPhone アプリ：Apple は標準のシート（signInWithIdToken）、Google はアプリ内 Safari → APP_CALLBACK で戻る（PKCE）。
 *   PKCE は外部ログインの間だけ別のクライアントで使う（本体は今の方式のまま。メールのリンクは公開版で開くため）。
 * - Apple は、アカウント削除で連携を取り消せるよう、更新トークンをサーバー（Edge Function apple-auth）に預ける。
 */
export const APP_CALLBACK = 'com.aquariumstudio.akusuta://login';
const BUNDLE_ID = 'com.aquariumstudio.akusuta';
const PKCE_KEY = 'sb-aq-pkce';
const PENDING = 'aq-oauth-pending'; // Web で画面遷移した外部ログイン（戻ってきたときに Apple のトークンを預けるため）

/** 利用者が自分で閉じた（知らせは出さない） */
export class Cancelled extends Error {}

const isNative = () => Capacitor.isNativePlatform();

function randomString() {
  const a = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** iPhone の「Apple でサインイン」シート。nonce は生の値を Supabase へ、ハッシュを Apple へ渡す */
async function appleSheet() {
  const { SignInWithApple } = await import('@capacitor-community/apple-sign-in');
  const nonce = randomString();
  try {
    const { response } = await SignInWithApple.authorize({ clientId: BUNDLE_ID, redirectURI: APP_CALLBACK, scopes: 'email', nonce: await sha256hex(nonce) });
    return { token: response.identityToken, nonce, code: response.authorizationCode };
  } catch (err) {
    if (/cancel|1001/i.test(String(err?.message ?? err))) throw new Cancelled();
    throw err;
  }
}

let pkce = null;
const clearPkce = () => Object.keys(localStorage).filter((k) => k.startsWith(PKCE_KEY)).forEach((k) => localStorage.removeItem(k));

/** アプリ内 Safari で外部ログイン（session を渡すと連携）し、戻ってきたセッションを返す */
async function browserOAuth(online, provider, session) {
  const [{ Browser }, { App }] = await Promise.all([import('@capacitor/browser'), import('@capacitor/app')]);
  pkce ??= createClient(online.url, online.key, {
    auth: { flowType: 'pkce', storageKey: PKCE_KEY, autoRefreshToken: false, detectSessionInUrl: false },
  });
  clearPkce();
  const opts = { provider, options: { redirectTo: APP_CALLBACK, skipBrowserRedirect: true } };
  if (session) online._check(await pkce.auth.setSession(session));
  const { url } = online._check(await (session ? pkce.auth.linkIdentity(opts) : pkce.auth.signInWithOAuth(opts)));

  const handles = [];
  const back = new Promise((resolve, reject) => {
    handles.push(App.addListener('appUrlOpen', ({ url: u }) => u.startsWith(APP_CALLBACK) && resolve(u)));
    handles.push(Browser.addListener('browserFinished', () => reject(new Cancelled())));
  });
  try {
    await Browser.open({ url });
    const cb = new URL(await back);
    const params = new URLSearchParams(cb.search.slice(1) + '&' + cb.hash.slice(1));
    if (params.get('error_description')) throw new Error(params.get('error_description'));
    const data = online._check(await pkce.auth.exchangeCodeForSession(params.get('code') ?? ''));
    return data.session;
  } finally {
    (await Promise.all(handles)).forEach((h) => h.remove());
    Browser.close().catch(() => {});
    clearPkce();
  }
}

const apple = (online, body) => online.sb.functions.invoke('apple-auth', { body });

/** Apple の更新トークンを預ける。失敗してもログインは続ける */
async function storeApple(online, body) {
  const { error } = await apple(online, { action: 'store', ...body });
  if (error) console.warn('apple-auth store:', error.message);
}

/** ログイン（Web は画面遷移するので false、アプリはその場で終わって true） */
export async function socialSignIn(online, provider) {
  const sb = online.sb;
  if (!isNative()) {
    sessionStorage.setItem(PENDING, provider);
    online._check(await sb.auth.signInWithOAuth({ provider, options: { redirectTo: online.home() } }));
    return false;
  }
  if (provider === 'apple') {
    const a = await appleSheet();
    online._check(await sb.auth.signInWithIdToken({ provider: 'apple', token: a.token, nonce: a.nonce }));
    await storeApple(online, { client: 'native', code: a.code });
  } else {
    const s = await browserOAuth(online, provider, null);
    online._check(await sb.auth.setSession(s));
  }
  return true;
}

/** 今のアカウントに Google・Apple を足す（Web は画面遷移する） */
export async function socialLink(online, provider) {
  const sb = online.sb;
  if (!isNative()) {
    sessionStorage.setItem(PENDING, provider);
    online._check(await sb.auth.linkIdentity({ provider, options: { redirectTo: online.home() } }));
    return false;
  }
  if (provider === 'apple') {
    const a = await appleSheet();
    online._check(await sb.auth.linkIdentity({ provider: 'apple', token: a.token, nonce: a.nonce }));
    await storeApple(online, { client: 'native', code: a.code });
  } else {
    const { data } = await sb.auth.getSession();
    const s = await browserOAuth(online, provider, data.session);
    online._check(await sb.auth.setSession(s));
  }
  return true;
}

/** Web の画面遷移から戻ったとき：Apple なら更新トークンを預ける */
export async function afterRedirect(online, session) {
  const pending = sessionStorage.getItem(PENDING);
  sessionStorage.removeItem(PENDING);
  if (pending === 'apple' && session?.provider_refresh_token) await storeApple(online, { client: 'web', refresh_token: session.provider_refresh_token });
}

/** アカウント削除の前に Apple との連携を取り消す。預けたトークンが無いアプリでは、シートで取り直す */
export async function revokeApple(online) {
  if (!online.linked.includes('apple')) return;
  const { data, error } = await apple(online, { action: 'revoke' });
  if (error) throw new Error(t('Apple との連携を取り消せませんでした。時間をおいてお試しください'));
  if (data?.revoked || !isNative()) return;
  const a = await appleSheet();
  const res = await apple(online, { action: 'revoke', client: 'native', code: a.code });
  if (res.error) throw new Error(t('Apple との連携を取り消せませんでした。時間をおいてお試しください'));
}
