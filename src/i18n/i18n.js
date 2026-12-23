/**
 * 画面の言語（多言語化）。日本語の原文をそのまま目印にして訳を引く：t('水槽を買う')、数などは t('{0}匹', [n])。
 * 訳が無い文はそのまま日本語で出る。未訳の一覧は `npm run i18n:check`。決まりは docs/spec.md の「言語」。
 * 言語は読み込みのたびに1回だけ決める（切り替えは setLang で読み込み直す）。
 */
import { josa } from './josa.js';

/**
 * 対応する言語の表。言語を足すときは、ここに1行と訳のフォルダ（src/i18n/<言語>/）を1つ足す。
 * locale：数・日時の書式。gap：「2日 3時間」のように単位の間を空けるか。pack：訳（日本語の利用者は読み込まない）
 */
const TABLE = {
  ja: { name: '日本語', locale: 'ja-JP', gap: '' },
  en: { name: 'English', locale: 'en-US', gap: ' ', pack: () => import('./en/index.js') },
  ko: { name: '한국어', locale: 'ko-KR', gap: ' ', pack: () => import('./ko/index.js') },
  'zh-TW': { name: '繁體中文（台灣）', locale: 'zh-TW', gap: '', pack: () => import('./zh-TW/index.js') },
  'zh-HK': { name: '繁體中文（香港）', locale: 'zh-HK', gap: '', pack: () => import('./zh-HK/index.js') },
  'zh-CN': { name: '简体中文', locale: 'zh-CN', gap: '', pack: () => import('./zh-CN/index.js') },
  es: { name: 'Español', locale: 'es-419', gap: ' ', pack: () => import('./es/index.js') },
  th: { name: 'ไทย', locale: 'th-TH', gap: ' ', pack: () => import('./th/index.js') },
};
export const LANGS = Object.fromEntries(Object.entries(TABLE).map(([id, v]) => [id, v.name]));
const KEY = 'aq-lang';

/** 端末や URL の言語コード → 対応する言語（無ければ null）。中国語は字体（Hant・Hans）を先に見て、無ければ地域で分ける */
const pick = (code) => {
  const c = String(code ?? '').toLowerCase();
  if (c.startsWith('ja')) return 'ja';
  if (c.startsWith('en')) return 'en';
  if (/^zh\b/.test(c)) {
    const trad = c.includes('hant') || (!c.includes('hans') && /-(tw|hk|mo)\b/.test(c));
    if (!trad) return 'zh-CN';
    return /-(hk|mo)\b/.test(c) ? 'zh-HK' : 'zh-TW';
  }
  if (c.startsWith('ko')) return 'ko';
  if (c.startsWith('es')) return 'es';
  if (c.startsWith('th')) return 'th';
  return null;
};

/** 決める順：設定で選んだ言語 → URL の ?lang= → 端末の言語（対応していない言語だけなら英語） → 日本語 */
function detect() {
  // 管理者ツールは日本語だけ（admin/vite.config.js の define）
  if (typeof __AQ_FORCE_LANG__ !== 'undefined') return __AQ_FORCE_LANG__; // eslint-disable-line no-undef
  // Node の道具（配信コンテンツの書き出し・種の公開など）は日本語の原文のまま扱う。Node にも navigator があり、CI では英語になるため
  if (!globalThis.document) return 'ja';
  try {
    const saved = localStorage.getItem(KEY);
    if (saved in LANGS) return saved;
  } catch { /* 保存できない環境 */ }
  const url = pick(new URLSearchParams(globalThis.location?.search ?? '').get('lang'));
  if (url) return url;
  const list = (globalThis.navigator?.languages?.length ? navigator.languages : [globalThis.navigator?.language]).filter(Boolean);
  for (const l of list) {
    const p = pick(l);
    if (p) return p;
  }
  return list.length ? 'en' : 'ja';
}

export const lang = detect();
/** 言語の系統（zh-TW・zh-HK・zh-CN → zh）。管理者が書く文の欄と、数の単位はこれで分ける */
export const family = lang.split('-')[0];
/** 数・日時の書式（toLocaleString に渡す） */
export const LOCALE = TABLE[lang].locale;
/** 単位の間の空き（「2天3小時」は空けない・「2d 3h」は空ける） */
export const GAP = TABLE[lang].gap;
const pack = (await TABLE[lang].pack?.()) ?? null;
const dict = pack?.default ?? null;
/** 生き物・採取地・合同調査の訳（id で引く。src/i18n/dataLocale.js）。日本語では null */
export const DATA = pack?.species ? { species: pack.species, places: pack.places, joint: pack.joint } : null;
if (globalThis.document) document.documentElement.lang = lang;
// 韓国語は語の途中で折り返さない（ミニゲームや共有ページは theme.css を読まないので、ここで決める）
if (globalThis.document && lang === 'ko') Object.assign(document.documentElement.style, { wordBreak: 'keep-all', overflowWrap: 'break-word' });

/** 訳。vars は配列（{0}・{1}）か物（{name}） */
export function t(ja, vars) {
  let s = dict?.[ja] ?? ja;
  if (vars != null) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return lang === 'ko' ? josa(s) : s;
}

/** 管理者が書いた文を画面の字体に直す（中国語の欄は繁体字で書くので、簡体字の画面では変換する） */
export const adapt = pack?.adapt ?? ((s) => s);
/** 管理者が書く文（お知らせ・ガチャの名前）。byLang は { en, zh, … }。画面の言語 → 英語 → 日本語の順 */
export const pickText = (ja, byLang) => (lang === 'ja' ? ja : byLang?.[family] ? adapt(byLang[family]) : byLang?.en || ja);

/** 数の区切り（1,234）。言語に合わせる */
export const fmt = (n, opts) => Number(n).toLocaleString(LOCALE, opts);

/** 言語を選んで読み込み直す */
export function setLang(l) {
  if (!(l in LANGS) || l === lang) return;
  try { localStorage.setItem(KEY, l); } catch { /* 保存できない環境 */ }
  location.reload();
}

const ATTRS = ['aria-label', 'title', 'placeholder'];
/** HTML に直接書いた文（index.html）を訳す。文字だけの節と aria-label・title・placeholder */
export function translateDom(root) {
  if (!dict) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const s = n.nodeValue.trim();
    if (s && dict[s]) n.nodeValue = n.nodeValue.replace(s, dict[s]);
  }
  for (const el of root.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(','))) {
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v && dict[v]) el.setAttribute(a, dict[v]);
    }
  }
}

// HTML に直接書いた文（index.html・share.html）は、読み込んだときに1回訳す
if (dict && globalThis.document?.body) {
  translateDom(document.body);
  if (lang !== 'ja') document.title = 'Aquarium Studio';
}
