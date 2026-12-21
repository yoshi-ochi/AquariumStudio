import { Cancelled } from '../online/socialAuth.js';
import { providerButton, PROVIDER_NAME } from './socialButtons.js';
import { privacyUrl, appStoreUrl, isIOSWeb } from '../online/appLinks.js';
import { t } from '../i18n/i18n.js';
/**
 * スプラッシュ上のログイン。ログインとセーブの読込が終わるまで resolve しない。
 * ログイン状態は端末に保持されるので、ログアウトするまで再入力は不要。
 */
// ログインせずに始められるのはアプリ版だけ（Web 版はこれまでどおりログインしてから）
const GUEST = import.meta.env.MODE === 'app';

function formHtml(providers) {
  const social = providers.map((p) => providerButton(p, `data-act="oauth" data-provider="${p}"`, t('{0} でログイン', [PROVIDER_NAME[p]]))).join('');
  return `<form id="login-form" onsubmit="return false">
    ${social}${social ? `<p class="lg-or">${t('または')}</p>` : ''}
    <input id="lg-email" type="email" placeholder="${t('メールアドレス')}" autocomplete="email" aria-label="${t('メールアドレス')}">
    <input id="lg-pass" type="password" placeholder="${t('パスワード（6文字以上）')}" autocomplete="current-password" aria-label="${t('パスワード')}">
    <div class="lg-row"><button type="button" data-act="signin" class="lg-main">${t('ログイン')}</button><button type="button" data-act="signup">${t('新規登録')}</button></div>
    <button type="button" data-act="reset" class="lg-link">${t('パスワードを忘れた場合')}</button>
    ${GUEST ? `<p class="lg-or">${t('または')}</p><button type="button" data-act="guest">${t('ログインせずに始める')}</button>` : ''}
    <p id="lg-msg" role="alert"></p>
    ${isIOSWeb() ? `<a class="lg-app" href="${appStoreUrl('web_login')}" target="_blank" rel="noopener">${t('iPhone アプリ版を App Store で入手')}</a>` : ''}
    <a class="lg-policy" href="${privacyUrl()}" target="_blank" rel="noopener">${t('プライバシーポリシー')}</a>
  </form>`;
}

/** 認証リダイレクトの失敗内容（URL に付いて戻る） */
function redirectError() {
  const params = new URLSearchParams(location.hash.slice(1) || location.search);
  return params.get('error_description');
}

export async function runLoginGate({ online, host, setLabel, onReady }) {
  const authError = redirectError();
  let user = null;
  try {
    user = await online.restore();
  } catch (err) {
    console.error(err);
  }

  let kind = user && !online.fromRedirect ? 'resume' : 'signin'; // 管理者ツールの「ログイン」の集計用
  for (;;) {
    if (!user) {
      setLabel(t('ログインしてください'));
      await askLogin(online, host, authError);
      user = online.user;
      kind = 'signin';
    }
    setLabel(t('アカウントのデータを読み込み中…'));
    try {
      await onReady();
      online.logLogin(kind).catch((err) => console.warn(err.message));
      return;
    } catch (err) {
      // 読込に失敗したまま始めると、保存で既存データを上書きしてしまうので先へ進ませない
      console.error(err);
      setLabel(t('データを読み込めませんでした'));
      await askRetry(online, host, err.message);
      user = online.user;
    }
  }
}

function askRetry(online, host, message) {
  return new Promise((resolve) => {
    host.innerHTML = `<form id="login-form" onsubmit="return false"><p id="lg-msg" role="alert"></p>
      <div class="lg-row"><button type="button" data-act="retry" class="lg-main">${t('再試行')}</button><button type="button" data-act="out">${t('ログアウト')}</button></div></form>`;
    host.querySelector('#lg-msg').textContent = message;
    host.onclick = async (e) => {
      const act = e.target.closest('button[data-act]')?.dataset.act;
      if (!act) return;
      host.onclick = null;
      if (act === 'out') await online.signOut().catch(console.error);
      host.innerHTML = '';
      resolve();
    };
  });
}

async function askLogin(online, host, initialError) {
  const providers = await online.providers();
  return new Promise((resolve) => {
    host.innerHTML = formHtml(providers);
    const msg = host.querySelector('#lg-msg');
    const val = (k) => host.querySelector(`#lg-${k}`).value.trim();
    if (initialError) msg.textContent = initialError;
    let busy = false;

    const run = async (btn) => {
      const act = btn.dataset.act;
      if (act === 'reset') {
        await online.resetPassword(val('email'));
        msg.textContent = t('再設定用のメールを送りました。届かないときは、迷惑メールも確認してください');
        return;
      }
      if (act === 'guest') await online.guest();
      else if (act === 'oauth') {
        if (!(await online.oauth(btn.dataset.provider))) return; // Web は画面遷移する
      } else if (act === 'signin') await online.signIn(val('email'), host.querySelector('#lg-pass').value);
      else if (!(await online.signUp(val('email'), host.querySelector('#lg-pass').value))) {
        msg.textContent = t('確認メールを送りました。メールのリンクを開くとログインできます。届かないときは、迷惑メールも確認してください');
        return;
      }
      host.innerHTML = '';
      host.onclick = null;
      resolve();
    };

    host.onclick = async (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn || busy) return;
      busy = true;
      msg.textContent = '';
      try {
        await run(btn);
      } catch (err) {
        if (!(err instanceof Cancelled)) msg.textContent = err.message;
      } finally {
        busy = false;
      }
    };
    host.onkeydown = (e) => {
      if (e.key === 'Enter' && e.target.matches('input')) host.querySelector('[data-act="signin"]')?.click();
    };
  });
}
