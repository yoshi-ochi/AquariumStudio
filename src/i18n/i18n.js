/**
 * 画面の言語（多言語化）。日本語の原文をそのまま目印にして訳を引く：t('水槽を買う')、数などは t('{0}匹', [n])。
 * 訳が無い文はそのまま日本語で出る。未訳の一覧は `npm run i18n:check`。決まりは docs/spec.md の「言語」。
 * 言語は読み込みのたびに1回だけ決める（切り替えは setLang で読み込み直す）。
 */
import { josa } from './josa.js';

export const LANGS = { ja: '日本語', en: 'English', ko: '한국어' };
const KEY = 'aq-lang';
/** 言語ごとの訳（日本語の利用者は読み込まない。別のファイルに分けて、必要なときだけ読む） */
const PACKS = { en: () => import('./en/index.js'), ko: () => import('./ko/index.js') };
/** 数・日時の書式 */
const LOCALES = { ja: 'ja-JP', en: 'en-US', ko: 'ko-KR' };

const pick = (code) => {
  const c = String(code ?? '').toLowerCase();
  if (c.startsWith('ja')) return 'ja';
  if (c.startsWith('en')) return 'en';
  if (c.startsWith('ko')) return 'ko';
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
/** 数・日時の書式（toLocaleString に渡す） */
export const LOCALE = LOCALES[lang];
const pack = lang === 'ja' ? null : await PACKS[lang]?.();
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
