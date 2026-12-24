/**
 * 多言語化の点検：npm run i18n:check
 *   - t('…') と HTML に直接書いた文で、各言語の訳（src/i18n/<言語>/）が無いもの
 *   - 訳で、どこからも使われていないもの
 *   - 訳の {0} などの目印や HTML タグが原文と違うもの
 *   - まだ t() で包んでいない日本語の文字列の数（ファイルごと。--files で一覧）
 *   --missing <出力.json>：訳の無い文を { "日本語": "" } の形で書き出す（訳を書いて各言語のフォルダに移す下書き）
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
  /^src[\\/]gacha[\\/]gacha(Species|Goldfish)\.js$/,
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

const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js') && !SKIP.some((r) => r.test(p)) && !/i18n[\\/][^\\/]+[\\/]/.test(p)) files.push(p);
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
const PAGES = ['index.html', 'share.html', ...fs.readdirSync('minigames').filter((f) => f.endsWith('.html')).map((f) => `minigames/${f}`)];
for (const f of PAGES) {
  const html = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
  const body = html.slice(html.indexOf('<body'));
  for (const m of body.matchAll(/>([^<>]+)</g)) if (JP.test(m[1]) && !keys.has(m[1].trim())) keys.set(m[1].trim(), f);
  for (const m of body.matchAll(/(?:aria-label|title|placeholder)="([^"]+)"/g)) if (JP.test(m[1]) && !keys.has(m[1])) keys.set(m[1], f);
}
/** 訳さない文（どの言語でも同じに出す。最後は投網の書体の先読み用の文字） */
const NOT = new Set(['言語 / Language / 語言', '日本語', '今ジャスト早遅少振浅すぎいがからっぽ+0123456789もう一度まずまず上々の漁大旗が上がるぼうず寸前']);

// 生き物（公開済み・予定種）と採取地・合同調査の id。訳が無いと日本語のまま出る
const mod = (p) => import(pathToFileURL(path.resolve(p)).href);
const cd = await mod('src/expedition/creatureData.js');
const { PLANNED, NEW_PLACES } = await mod('src/expedition/speciesRoster.js');
const creatureIds = [...new Set([...cd.CREATURES, ...PLANNED].map((c) => c.id))];
const placeIds = [...new Set([...cd.DESTINATIONS, ...cd.HIDDEN_PLACES, ...NEW_PLACES].map((d) => d.id))];
/** 目印（{0}・{name}）と HTML タグの並びをそろえて比べる */
const marks = (x) => (x.match(/\{\w+\}|<\/?\w+[^>]*>/g) ?? []).sort().join('');

let failed = false;
let missingAll = [];
/** 訳のある言語（src/i18n/<言語>/） */
const LABELS = { en: '英語', ko: '韓国語', 'zh-TW': '繁体字（台湾）', 'zh-HK': '繁体字（香港）', 'zh-CN': '簡体字', es: 'スペイン語', th: 'タイ語' };
const LANGS = fs.readdirSync('src/i18n', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
for (const code of LANGS) {
  const label = LABELS[code] ?? code;
  const { default: D, species: SP, places: PL, joint: JO } = await mod(`src/i18n/${code}/index.js`);
  const noId = [
    ...creatureIds.filter((id) => !SP[id]).map((id) => `生き物 ${id}`),
    ...placeIds.filter((id) => !PL[id]).map((id) => `採取地 ${id}`),
    ...cd.JOINT_PROJECTS.filter((p) => !JO[p.id]).map((p) => `合同調査 ${p.id}`),
  ];
  const missing = [...keys].filter(([k]) => !NOT.has(k) && !(k in D));
  const unused = Object.keys(D).filter((k) => !keys.has(k));
  const broken = Object.entries(D).filter(([k, v]) => marks(k) !== marks(v));
  missingAll = [...new Map([...missingAll, ...missing])];

  console.log(`${label}：訳 ${Object.keys(D).length} 件／使われている文 ${keys.size} 件`);
  if (missing.length) {
    console.log(`\n訳が無い文：${missing.length} 件`);
    for (const [k, f] of missing.slice(0, 40)) console.log(`  ${f.replace(/\\/g, '/')}：${k.slice(0, 70)}`);
    if (missing.length > 40) console.log(`  …ほか ${missing.length - 40} 件（--missing <file> で全部を書き出す）`);
  }
  if (unused.length) {
    console.log(`\n使われていない訳：${unused.length} 件`);
    for (const k of unused.slice(0, 20)) console.log(`  ${k.slice(0, 70)}`);
  }
  if (broken.length) {
    console.log(`\n目印かタグが原文と違う訳：${broken.length} 件`);
    for (const [k, v] of broken.slice(0, 20)) console.log(`  ${k.slice(0, 50)} → ${v.slice(0, 50)}`);
  }
  if (noId.length) {
    console.log(`\n${label}の名前・解説が無い生き物・採取地：${noId.length} 件（src/i18n/${code}/species*.js・places.js に足す）`);
    for (const k of noId.slice(0, 40)) console.log(`  ${k}`);
  }
  if (missing.length || unused.length || broken.length || noId.length) failed = true;
}
const restTotal = Object.values(rest).reduce((a, b) => a + b, 0);
console.log(`\nまだ t() で包んでいない日本語の文字列：${restTotal} か所（${Object.keys(rest).length} ファイル）`);
if (args.includes('--files')) for (const [f, n] of Object.entries(rest).sort((a, b) => b[1] - a[1])) console.log(`  ${n}\t${f}`);

const out = opt('--missing');
if (typeof out === 'string') {
  fs.writeFileSync(out, JSON.stringify(Object.fromEntries(missingAll.map(([k]) => [k, ''])), null, 1));
  console.log(`\n${out} に ${missingAll.length} 件を書き出した`);
}
process.exitCode = failed ? 1 : 0;
