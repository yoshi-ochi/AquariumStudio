/**
 * 多言語化の点検：npm run i18n:check
 *   - t('…') の文で、英語の訳（src/i18n/en/）が無いもの
 *   - 英語の訳で、どこからも使われていないもの
 *   - まだ t() で包んでいない日本語の文字列の数（ファイルごと。--files で一覧）
 *   --missing <出力.json>：訳の無い文を { "日本語": "" } の形で書き出す（訳を書いて en/ に移す下書き）
 * 管理者ツール（src/admin）は日本語だけなので数えない。
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const JP = /[\u3040-\u30ff\u3400-\u9fff]/;
const SKIP = [/^src[\\/]admin[\\/]/];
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
    else if (p.endsWith('.js') && !SKIP.some((r) => r.test(p)) && !p.includes(`i18n${path.sep}en`)) files.push(p);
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
  for (const line of src.split('\n')) {
    const s = line.trim();
    if (s.startsWith('//') || s.startsWith('*') || s.startsWith('/*') || /\bconsole\.\w+\(/.test(s)) continue; // 開発者向けのログは訳さない
    const bare = line.replace(CALL, '').replace(/\/\/.*$/, '');
    for (const m of bare.matchAll(STR)) if (JP.test(m[2])) n++;
  }
  if (n) rest[f.replace(/\\/g, '/')] = n;
}
// HTML に直接書いた文（translateDom で訳す）
for (const f of ['index.html']) {
  const html = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const body = html.slice(html.indexOf('<body'));
  for (const m of body.matchAll(/>([^<>]+)</g)) if (JP.test(m[1]) && !keys.has(m[1].trim())) keys.set(m[1].trim(), f);
  for (const m of body.matchAll(/(?:aria-label|title|placeholder)="([^"]+)"/g)) if (JP.test(m[1]) && !keys.has(m[1])) keys.set(m[1], f);
}
const NOT = new Set(['言語 / Language', '日本語']); // 訳さない文（どの言語でも同じに出す）

const { default: EN } = await import(pathToFileURL(path.resolve('src/i18n/en/index.js')).href);
const missing = [...keys].filter(([k]) => !NOT.has(k) && !(k in EN));
const unused = Object.keys(EN).filter((k) => !keys.has(k));

console.log(`英語：訳 ${Object.keys(EN).length} 件／使われている文 ${keys.size} 件`);
if (missing.length) {
  console.log(`\n訳が無い文：${missing.length} 件`);
  for (const [k, f] of missing.slice(0, 40)) console.log(`  ${f.replace(/\\/g, '/')}：${k.slice(0, 70)}`);
  if (missing.length > 40) console.log(`  …ほか ${missing.length - 40} 件（--missing <file> で全部を書き出す）`);
}
if (unused.length) {
  console.log(`\n使われていない訳：${unused.length} 件`);
  for (const k of unused.slice(0, 20)) console.log(`  ${k.slice(0, 70)}`);
}
const restTotal = Object.values(rest).reduce((a, b) => a + b, 0);
console.log(`\nまだ t() で包んでいない日本語の文字列：${restTotal} か所（${Object.keys(rest).length} ファイル）`);
if (args.includes('--files')) for (const [f, n] of Object.entries(rest).sort((a, b) => b[1] - a[1])) console.log(`  ${n}\t${f}`);

const out = opt('--missing');
if (typeof out === 'string') {
  fs.writeFileSync(out, JSON.stringify(Object.fromEntries(missing.map(([k]) => [k, ''])), null, 1));
  console.log(`\n${out} に ${missing.length} 件を書き出した`);
}
process.exitCode = missing.length || unused.length ? 1 : 0;
