import { ib, setIb } from '../ui/iconBtn.js';
import { t } from '../i18n/i18n.js';
import { privacyUrl } from '../online/appLinks.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** 投稿の決まり（docs/best-shot.md の「投稿」「安全」「サーバー」） */
const RULES = () => [
  t('性的・暴力的な内容、差別や嫌がらせ、個人情報が分かるものは投稿できません。館内の配置や表示名も対象です'),
  t('動画のほかに、表示名・館のレベル・いいねの数・投稿した日時が出ます'),
  t('投稿は1日1本です。公開範囲はあとから変えられません。消しても、その日はもう投稿できません'),
  t('投稿は翌々日の0時5分ごろに消えます。順位が3位までの投稿は、そこから30日残ります'),
  t('動画の URL を知っている人は、公開範囲の外でも見られます。消したあとも、最長1日見られることがあります'),
  t('通報が集まった投稿は自動で隠れます。決まりに反した投稿は運営が消し、投稿を止めることがあります'),
];

const option = (value, name, note, { checked = false, disabled = false } = {}) => `
  <label class="shot-scope${disabled ? ' off' : ''}">
    <input type="radio" name="shot-scope" value="${value}"${checked ? ' checked' : ''}${disabled ? ' disabled' : ''}>
    <span><b>${name}</b><small>${note}</small></span>
  </label>`;

/**
 * 投稿の画面（見直しの次）。view に描き、選んだ内容で onSend({ scope, agree }) を呼ぶ。
 * ally：いまの同盟の名前（無ければ null）、agreed：決まりに同意ずみか。
 * 返り値：{ sending(0〜1), failed(文) }
 */
export function renderPost(view, { thumbUrl, ally, agreed, onSend }) {
  view.innerHTML = `
    <form class="shot-post">
      <div class="shot-post-head"><img src="${thumbUrl}" alt=""><h3>${t('ベストショットに投稿')}</h3></div>
      <fieldset>
        <legend>${t('公開範囲')}</legend>
        ${option('world', t('ワールド'), t('ログインしている全員に見えます。順位の対象です'), { checked: true })}
        ${option('ally', t('同盟内'), ally ? t('「{0}」の人だけに見えます。順位の対象外です', [esc(ally)]) : t('同盟に入ると選べます'), { disabled: !ally })}
      </fieldset>
      <details class="shot-rules"${agreed ? '' : ' open'}>
        <summary>${t('投稿の決まり')}</summary>
        <ul>${RULES().map((r) => `<li>${r}</li>`).join('')}</ul>
        <a href="${privacyUrl()}" target="_blank" rel="noopener">${t('プライバシーポリシーとお問い合わせ先')}</a>
      </details>
      ${agreed ? '' : `<label class="shot-agree"><input type="checkbox"><span>${t('投稿の決まりに同意します')}</span></label>`}
      <p class="shot-err" role="alert" hidden></p>
      <div class="shot-bar" hidden><i></i></div>
      <div class="shot-acts">
        <button class="pill" type="button" data-act="back">${ib('back', t('戻る'))}</button>
        <button class="pill accent" type="submit"${agreed ? '' : ' disabled'}>${ib('send', t('投稿する'))}</button>
      </div>
    </form>`;
  const $ = (s) => view.querySelector(s);
  const form = $('form');
  const agree = $('.shot-agree input');
  const send = $('button[type="submit"]');
  agree?.addEventListener('change', () => (send.disabled = !agree.checked));
  const lock = (on) => {
    for (const el of form.querySelectorAll('input, button')) el.disabled = on || (el.value === 'ally' && !ally);
    if (!on) send.disabled = !!agree && !agree.checked;
    $('.shot-bar').hidden = !on;
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (send.disabled) return;
    const scope = form.querySelector('input[name="shot-scope"]:checked').value; // 押せなくする前に読む
    lock(true);
    $('.shot-err').hidden = true;
    setIb(send, 'send', t('送信しています'), '…');
    onSend({ scope, agree: true });
  });
  return {
    sending(k) {
      $('.shot-bar i').style.width = `${Math.round(k * 100)}%`;
    },
    failed(message) {
      lock(false);
      setIb(send, 'send', t('投稿する'));
      $('.shot-err').textContent = message;
      $('.shot-err').hidden = false;
    },
  };
}

/** 投稿が終わった画面 */
export function renderPosted(view, { thumbUrl, scope }) {
  view.innerHTML = `
    <div class="shot-review shot-posted">
      <img src="${thumbUrl}" alt="">
      <h3>${t('投稿しました')}</h3>
      <p>${scope === 'world' ? t('明日の24時までに集まったいいねで、日間の順位が決まります') : t('同盟の仲間に見えます')}</p>
      <div class="shot-acts"><button class="pill accent" type="button" data-act="close">${ib('check', t('閉じる'))}</button></div>
    </div>`;
}
