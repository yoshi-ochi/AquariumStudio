import { createClient } from '@supabase/supabase-js';
import '@fontsource/m-plus-rounded-1c/500.css';
import '@fontsource/m-plus-rounded-1c/700.css';
import './admin.css';
import './home.css';
import { applyConfig, CONFIG_KEY } from '../expedition/creatureConfig.js';
import { pruneConfig, auditConfig } from './adminState.js';
import { SpeciesTab } from './adminSpecies.js';
import { PlacesTab } from './adminPlaces.js';
import { StampsTab } from './adminStamps.js';
import { GachaTab } from './adminGacha.js';
import { GrowthTab } from './adminGrowth.js';
import { ModelingTab } from './adminModeling.js';
import { ModelsTab } from './adminModels.js';
import { DecorTab } from './adminDecor.js';
import { SnsTab } from './adminSns.js';
import { CommentsTab } from './adminComments.js';
import { LoginsTab } from './adminLogins.js';
import { SalesTab } from './adminSales.js';
import { PromoTab } from './adminPromo.js';
import { NewsTab } from './adminNews.js';
import { ShotsTab } from './adminShots.js';
import logo from './img/logo.webp';
import { HomeView, navHtml } from './adminHome.js';
import { HOME, PAGES, pageFromHash } from './adminPages.js';
import { esc, toast } from './adminUi.js';

/**
 * 管理者ツール（ゲームとは別サイト：admin/。npm run admin で起動）。生物のレア度・季節・生息環境・採取地・成長を編集し、
 * Supabase の game_config に保存する。プレイヤーは次に起動したときに反映される。
 * 書き込みは管理者だけ（supabase/admin_config.sql の行レベルセキュリティ）。
 * 入口は総合案内（adminHome.js）。今の画面は URL の #/<id> に持ち、ブラウザの「戻る」と再読み込みで同じ画面に戻る。画面の名前と分類は adminPages.js。
 */
const $ = (id) => document.getElementById(id);
const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const sb = URL_ && KEY ? createClient(URL_, KEY) : null;

const state = {
  cfg: {}, // 編集中の設定（下書き）
  saved: '{}', // サーバーにある設定（変更の有無の判定用）
  tab: pageFromHash(location.hash),
  ready: false, // 管理者としてログインし、設定を読み込んだ
  dirty: false,
};

/** 下書きを組み込みのデータへ反映し、画面を描き直す */
function changed() {
  applyConfig(state.cfg);
  state.dirty = JSON.stringify(pruneConfig(state.cfg)) !== state.saved;
  render();
}

const home = new HomeView(sb, () => state.tab === HOME && render());
const tabs = {
  [HOME]: home,
  species: new SpeciesTab(state, changed),
  places: new PlacesTab(state, changed),
  stamps: new StampsTab(state, changed),
  gacha: new GachaTab(state, changed),
  growth: new GrowthTab(state, changed),
  modeling: new ModelingTab(sb, () => render()),
  models: new ModelsTab(sb, () => render()),
  decor: new DecorTab(() => render()),
  sns: new SnsTab(sb, () => render()),
  comments: new CommentsTab(sb, () => render()),
  shots: new ShotsTab(sb, () => render()),
  logins: new LoginsTab(sb, () => render()),
  sales: new SalesTab(sb, () => render()),
  promo: new PromoTab(sb, () => render()),
  news: new NewsTab(sb, () => render()),
  audit: { html: () => auditHtml(), bind() {} },
};

function auditHtml() {
  const list = auditConfig();
  return `<section class="ad-card"><h3>データの点検</h3><p class="ad-note">保存前に、捕れない魚種・漁法の無い魚種・空の採取地などを確認します。</p>
    ${list.length ? `<ul class="ad-issues">${list.map((x) => `<li class="${x.level}">${esc(x.text)}</li>`).join('')}</ul>` : '<p>問題は見つかりませんでした。</p>'}</section>`;
}

/** 中でスクロールする一覧。描き直しても位置を保つ */
const LISTS = '.ad-scroll, .ad-mlist, .am-list';

function render() {
  const main = $('ad-main');
  const nav = navHtml(state.tab);
  $('ad-here').innerHTML = nav.here;
  if (main.dataset.tab !== state.tab) $('ad-tabs').innerHTML = nav.tabs; // 横に送った位置を保つ
  document.title = `${state.tab === HOME ? '総合案内' : PAGES[state.tab].name}｜アクスタ 管理者ツール`;
  document.body.classList.toggle('has-tabs', !!nav.tabs);
  document.body.classList.toggle('dirty', state.dirty);
  const issues = state.dirty ? auditConfig().filter((x) => x.level === 'error').length : 0;
  $('ad-state').textContent = state.dirty ? '未保存' : '保存済み';
  $('ad-status').textContent = `未保存の変更あり${issues ? `・エラー${issues}件` : ''}`;
  $('ad-savebar').hidden = !state.dirty;
  $('ad-save').disabled = !state.dirty;
  const scroll = window.scrollY;
  const inner = main.dataset.tab === state.tab ? [...main.querySelectorAll(LISTS)].map((el) => el.scrollTop) : [];
  main.dataset.tab = state.tab;
  main.onclick = null;
  main.innerHTML = tabs[state.tab].html();
  tabs[state.tab].bind(main);
  main.querySelectorAll(LISTS).forEach((el, i) => (el.scrollTop = inner[i] ?? 0));
  window.scrollTo(0, scroll);
}

window.addEventListener('hashchange', () => {
  const tab = pageFromHash(location.hash);
  if (tab === state.tab) return;
  state.tab = tab;
  if (!state.ready) return; // ログインのあとに、その画面を開く
  render();
  window.scrollTo(0, 0);
  $('ad-tabs').querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'center' });
});

/** 1列に並ぶ幅（スマホ）では編集欄が一覧の下に回るので、一覧で選んだら編集欄まで送る */
$('ad-main').addEventListener('click', (e) => {
  if (!e.target.closest('.ad-split [data-id]') || e.target.closest('.ad-edit, .am-side, a, .sp-top, .zk-subs') || document.querySelector('.am-selbar') || !matchMedia('(max-width: 900px)').matches) return;
  setTimeout(() => document.querySelector('.ad-split :is(.ad-edit, .am-side)')?.scrollIntoView({ block: 'start' }));
});

$('ad-save').addEventListener('click', async () => {
  const errors = auditConfig().filter((x) => x.level === 'error');
  if (errors.length && !confirm(`エラーが${errors.length}件あります（点検タブ）。このまま保存しますか？`)) return;
  const data = pruneConfig(state.cfg);
  $('ad-save').disabled = true;
  const { data: { user } } = await sb.auth.getUser();
  const res = await sb.from('game_config').upsert({ key: CONFIG_KEY, data, updated_at: new Date().toISOString(), updated_by: user.id });
  if (res.error) {
    alert(`保存できませんでした：${res.error.message}`);
    $('ad-save').disabled = false;
    return;
  }
  state.saved = JSON.stringify(data);
  state.dirty = false;
  render();
  toast('保存しました。プレイヤーは次にゲームを起動したときに反映されます。');
});

window.addEventListener('beforeunload', (e) => {
  if (state.dirty) e.preventDefault();
});

function loginForm(message) {
  $('ad-main').innerHTML = `<section class="ad-card ad-login"><h3>管理者ログイン</h3><p class="ad-note">${esc(message)}</p>
    <input id="ad-email" type="email" placeholder="メールアドレス" autocomplete="email">
    <input id="ad-pass" type="password" placeholder="パスワード" autocomplete="current-password">
    <button id="ad-login" class="primary">ログイン</button>
    <p class="ad-note">管理者のアカウントにパスワードが無い場合は、ゲームのアカウント設定でパスワードを設定してください。</p></section>`;
  $('ad-login').onclick = async () => {
    const res = await sb.auth.signInWithPassword({ email: $('ad-email').value.trim(), password: $('ad-pass').value });
    if (res.error) return alert(res.error.message);
    start();
  };
}

async function start() {
  if (!sb) return ($('ad-main').innerHTML = '<p class="ad-note">オンライン設定（VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY）がありません。</p>');
  const { data } = await sb.auth.getSession();
  if (!data.session) return loginForm('管理者として登録したアカウントでログインしてください。');
  const admin = await sb.rpc('is_admin');
  if (admin.error) return loginForm(`管理者の設定が見つかりません（supabase/admin_config.sql を実行してください）：${admin.error.message}`);
  if (!admin.data) return loginForm('このアカウントは管理者として登録されていません。');
  const res = await sb.from('game_config').select('data').eq('key', CONFIG_KEY).maybeSingle();
  if (res.error) return loginForm(`設定を読み込めませんでした：${res.error.message}`);
  state.cfg = structuredClone(res.data?.data ?? {});
  state.saved = JSON.stringify(pruneConfig(state.cfg));
  state.ready = true;
  changed();
}

$('ad-logo').src = logo;
start();
