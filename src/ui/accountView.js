/** オンラインシート内のアカウント設定（表示名・メールアドレス・パスワード・ログイン方法の連携） */
import { ib } from './iconBtn.js';
import { providerButton, PROVIDER_NAME } from './socialButtons.js';
import { t } from '../i18n/i18n.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function accountHtml(online) {
  const hasPw = online.hasPassword;
  // ゲスト：メールアドレスが確認されるまでパスワードは設定できない（Supabase の匿名アカウントの決まり）
  const guest = online.isGuest;
  const email = guest
    ? `<h4>${t('メールアドレスを登録')}</h4>
    <div class="fp-me"><input id="fp-email-new" type="email" value="${esc(online.user.new_email ?? '')}" autocomplete="email" aria-label="${t('メールアドレス')}"><button data-act="email" class="primary">${t('登録')}</button></div>
    <p class="muted">${t('確認メールのリンクを開くと登録されます。そのあとここでパスワードを設定すると、メールアドレスでログインできます。')}</p>`
    : `<h4>${t('メールアドレス')}</h4>
    <div class="fp-me"><input id="fp-email-new" type="email" value="${esc(online.user.email ?? '')}" autocomplete="email" aria-label="${t('メールアドレス')}"><button data-act="email" class="primary">${t('変更')}</button></div>
    <p class="muted">${t('変更後、確認メールのリンクを開くと反映されます。')}</p>`;
  const password = guest && !online.user.email
    ? ''
    : `<h4>${t('パスワード')}</h4>
    ${hasPw ? `<input id="fp-pass-cur" type="password" placeholder="${t('現在のパスワード')}" autocomplete="current-password" aria-label="${t('現在のパスワード')}">` : `<p class="muted">${t('パスワードを設定すると、メールアドレスでもログインできます。')}</p>`}
    <input id="fp-pass-new" type="password" placeholder="${t('新しいパスワード（6文字以上）')}" autocomplete="new-password" aria-label="${t('新しいパスワード')}">
    <div class="fp-row end"><button data-act="password" class="primary">${hasPw ? t('変更') : t('設定')}</button></div>`;
  return `<button data-act="account-back">${ib('back', t('戻る'))}</button>
    <h4>${t('プレイヤー名')}</h4>
    <div class="fp-me"><input id="fp-rename" value="${esc(online.profile.name)}" maxlength="24" aria-label="${t('プレイヤー名')}"><button data-act="rename" class="primary">${t('変更')}</button></div>
    <p class="muted">${t('はじめはプレイヤーID（{0}）です。好きな名前に変えられます。', [esc(online.profile.friend_code)])}</p>
    ${email}${password}
    ${linksHtml(online)}
    <h4>${t('アカウント削除')}</h4>
    <p class="muted">${t('水族館のセーブデータ、フレンド、同盟の所属など、サーバー上のすべてのデータを削除します。元に戻せません。')}</p>
    <div class="fp-me"><input id="fp-delete-confirm" placeholder="${t('確認のため「削除」と入力')}" autocomplete="off" aria-label="${t('確認のため削除と入力')}"><button data-act="delete-account" class="danger">${t('アカウントを削除')}</button></div>`;
}

/** Google・Apple の連携。Supabase で有効なものだけ出す */
function linksHtml(online) {
  const list = online.providerList ?? [];
  if (!list.length) return '';
  const linked = online.linked;
  const rows = list.map((p) =>
    linked.includes(p)
      ? `<div class="fp-link-row"><span>${PROVIDER_NAME[p]}</span><span class="muted">${t('連携済み')}</span></div>`
      : providerButton(p, `data-act="link" data-id="${p}"`, t('{0} を連携', [PROVIDER_NAME[p]])),
  );
  return `<h4>${online.isGuest ? t('Apple・Google で登録') : t('ログイン方法')}</h4><div class="fp-links">${rows.join('')}</div>
    <p class="muted">${t('連携すると、そのアカウントでもこの水族館にログインできます。Apple で「メールを非公開」を選ぶと別のプレイヤーになるので、先にここで連携してください。')}</p>`;
}

/** 処理したら完了メッセージを返す。対象外の操作は null */
export async function accountAction(act, online, el, id) {
  const raw = (k) => el.querySelector(`#fp-${k}`)?.value ?? '';
  if (act === 'email') {
    await online.changeEmail(raw('email-new').trim());
    return t('確認メールを送りました。届かないときは、迷惑メールも確認してください');
  }
  if (act === 'password') {
    await online.changePassword(raw('pass-cur'), raw('pass-new'));
    return t('パスワードを変更しました');
  }
  if (act === 'link') {
    return (await online.link(id)) ? t('{0} を連携しました', [PROVIDER_NAME[id]]) : null; // Web は画面遷移する
  }
  return null;
}
