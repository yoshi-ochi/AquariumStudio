/**
 * 多言語化の点検：npm run i18n:check
 *   言語ごと（src/i18n/<言語>/）に：
 *   - t('…') の文で、訳が無いもの
 *   - 訳で、どこからも使われていないもの
 *   - まだ t() で包んでいない日本語の文字列の数（ファイルごと。--files で一覧）
 *   --missing <出力.json>：訳の無い文を { "日本語": "" } の形で書き出す（<出力>.<言語>.json。訳を書いて移す下書き）
 *   - 生き物・採取地・合同調査で訳（species*.js・places.js）が無い id
 * 管理者ツール（src/admin）は日本語だけなので数えない。生き物のデータ（名前・解説・別名）は id で訳すので、包んでいない数に入れない。
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const JP = /[\u3040-\u30ff\u3400-\u9fff]/;
const SKIP = [/^src[\\/]admin[\\/]/];
/** 包んでいない数に入れないファイル（t() の文は点検する） */
const NO_COUNT = [
  // 生き物・採取地・合同調査の名前と解説は id で訳す（src/i18n/dataLocale.js）
  /^src[\\/]expedition[\\/](creatureData|creatureNotes|speciesRoster|speciesSci|speciesPlanned\w*)\.js$/,
  /^src[\\/]gacha[\\/]gachaSpecies\.js$/,
  // 隠しメニューの試作（群れの描き方）と、和名で引く表
  /^src[\\/]expedition[\\/]school[\\/]schoolLab\.js$/,
  /^src[\\/]expedition[\\/]speciesCategories\.js$/,
  // ライブアップデートの開発用の代わり（実機では使わない）
  /^src[\\/]app[\\/]liveUpdateMock\.js$/,
  // サーバーの文の表（日本語の原文を目印に持つ）
  /^src[\\/]i18n[\\/]serverText\.js$/,
];
const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i < 0 ? null : args[i + 1] ?? true;
};

/** 訳のファイル（src/i18n/<言語>/） */
const PACK_FILE = /i18n[\\/][^\\/]+[\\/]/;
const LANGS = fs.readdirSync('src/i18n', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js') && !SKIP.some((r) => r.test(p)) && !PACK_FILE.test(p)) files.push(p);
  }
})('src');

const unesc = (s) => s.replace(/\\n/g, '\n').replace(/\\(['"\\])/g, '$1');
const keys = new Map(); // 文 → 最初に出てくるファイル
const rest = {}; // ファイル → 包んでいない日本語の文字列の数
const CALL = /\b(?:t|tr)\(\s*'((?:\\.|[^'\\])*)'/g;
const STR = /(['"`])((?:\\.|(?!\1)[^\\])*?)\1/g;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(CALL)) if (!keys.has(unesc(m[1]))) keys.set(unesc(m[1]), f);
  let n = 0;
  if (!NO_COUNT.some((r) => r.test(f))) for (const line of src.split('\n')) {
    const s = line.trim();
    if (s.startsWith('//') || s.startsWith('*') || s.startsWith('/*') || /\bconsole\.\w+\(/.test(s)) continue; // 開発者向けのログは訳さない
    const bare = line.replace(CALL, '').replace(/\/\/.*$/, '');
    for (const m of bare.matchAll(STR)) if (JP.test(m[2])) n++;
  }
  if (n) rest[f.replace(/\\/g, '/')] = n;
}
// HTML に直接書いた文（translateDom で訳す）
for (const f of ['index.html', 'share.html', ...fs.readdirSync('minigames').map((f) => `minigames/${f}`)]) {
  const html = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const body = html.slice(html.indexOf('<body')).replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  for (const m of body.matchAll(/>([^<>]+)</g)) if (JP.test(m[1]) && !keys.has(m[1].trim())) keys.set(m[1].trim(), f);
  for (const m of body.matchAll(/(?:aria-label|title|placeholder)="([^"]+)"/g)) if (JP.test(m[1]) && !keys.has(m[1])) keys.set(m[1], f);
}
const NOT = new Set(['言語 / Language / 語言', '日本語']); // 訳さない文（どの言語でも同じに出す）

// 生き物（公開済み・予定種）と採取地・合同調査の id。訳が無いとその言語の画面で日本語のまま出る
const mod = (p) => import(pathToFileURL(path.resolve(p)).href);
const cd = await mod('src/expedition/creatureData.js');
const { PLANNED, NEW_PLACES } = await mod('src/expedition/speciesRoster.js');
let bad = 0;
for (const lang of LANGS) {
  const { default: DICT, species: SP, places: PL, joint: JO } = await mod(`src/i18n/${lang}/index.js`);
  const noId = [
    ...[...new Set([...cd.CREATURES, ...PLANNED].map((c) => c.id))].filter((id) => !SP[id]).map((id) => `生き物 ${id}`),
    ...[...new Set([...cd.DESTINATIONS, ...cd.HIDDEN_PLACES, ...NEW_PLACES].map((d) => d.id))].filter((id) => !PL[id]).map((id) => `採取地 ${id}`),
    ...cd.JOINT_PROJECTS.filter((p) => !JO[p.id]).map((p) => `合同調査 ${p.id}`),
  ];
  const missing = [...keys].filter(([k]) => !NOT.has(k) && !(k in DICT));
  const unused = Object.keys(DICT).filter((k) => !keys.has(k));
  bad += missing.length + unused.length + noId.length;

  console.log(`\n[${lang}] 訳 ${Object.keys(DICT).length} 件／使われている文 ${keys.size} 件`);
  if (missing.length) {
    console.log(`訳が無い文：${missing.length} 件`);
    for (const [k, f] of missing.slice(0, 40)) console.log(`  ${f.replace(/\\/g, '/')}：${k.slice(0, 70)}`);
    if (missing.length > 40) console.log(`  …ほか ${missing.length - 40} 件（--missing <file> で全部を書き出す）`);
  }
  if (unused.length) {
    console.log(`使われていない訳：${unused.length} 件`);
    for (const k of unused.slice(0, 20)) console.log(`  ${k.slice(0, 70)}`);
  }
  if (noId.length) {
    console.log(`名前・解説が無い生き物・採取地：${noId.length} 件（src/i18n/${lang}/species*.js・places.js に足す）`);
    for (const k of noId.slice(0, 40)) console.log(`  ${k}`);
  }
  const out = opt('--missing');
  if (typeof out === 'string' && missing.length) {
    const file = out.replace(/(\.json)?$/, `.${lang}.json`);
    fs.writeFileSync(file, JSON.stringify(Object.fromEntries(missing.map(([k]) => [k, ''])), null, 1));
    console.log(`${file} に ${missing.length} 件を書き出した`);
  }
}
const restTotal = Object.values(rest).reduce((a, b) => a + b, 0);
console.log(`\nまだ t() で包んでいない日本語の文字列：${restTotal} か所（${Object.keys(rest).length} ファイル）`);
if (args.includes('--files')) for (const [f, n] of Object.entries(rest).sort((a, b) => b[1] - a[1])) console.log(`  ${n}\t${f}`);

process.exitCode = bad ? 1 : 0;
