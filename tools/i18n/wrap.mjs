/**
 * 多言語化の下ごしらえ：ファイルの中の日本語の文字列を t('…') で包む（一度に全部ではなく、段階ごとにファイルを選んで使う）。
 *   node tools/i18n/wrap.mjs src/ui/hud.js src/ui/bottomNav.js …
 * - '…'・"…" → t('…')。`…${x}…` → t('…{0}…', [x])。
 * - HTML を含む文字列は、タグの間の文と属性の値だけを包む（`<h4>${t('見出し')}</h4>`）。
 * - 比較（=== '…'・case '…'）・console・物のキー・すでに t() の中の文字列は包まない（比較は一覧に出すので手で確かめる）。
 * 包んだあとは必ず差分を読み、`npm run i18n:check` で訳を足す。
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseAst } from 'rollup/parseAst';

const JP = /[぀-ヿ㐀-鿿]/;
const HTML = /<[a-zA-Z/!]/;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../..');
const I18N = path.join(ROOT, 'src/i18n/i18n.js');

const q = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
const tpl = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
const warn = [];

function children(node) {
  const out = [];
  for (const k of Object.keys(node)) {
    if (k === 'parent') continue;
    const v = node[k];
    if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && out.push(c));
    else if (v && typeof v.type === 'string') out.push(v);
  }
  return out;
}

const isJpNode = (n) =>
  (n.type === 'Literal' && typeof n.value === 'string' && JP.test(n.value)) ||
  (n.type === 'TemplateLiteral' && n.quasis.some((x) => JP.test(x.value.cooked ?? '')));

/** 包む対象（いちばん外側だけ）を集める */
function collect(node, parent, out, ctx) {
  if (node.type === 'CallExpression') {
    const c = node.callee;
    if (c.type === 'Identifier' && (c.name === ctx.fn || c.name === 't')) return; // すでに訳してある
    if (c.type === 'MemberExpression' && c.object.type === 'Identifier' && c.object.name === 'console') return;
  }
  if (node.type === 'TaggedTemplateExpression') return;
  if (node.type === 'ImportDeclaration' || node.type === 'ExportAllDeclaration' || node.type === 'ExportNamedDeclaration' && node.source) return;
  if (isJpNode(node)) {
    if (parent?.type === 'Property' && parent.key === node && !parent.computed) return;
    if (parent?.type === 'BinaryExpression' && /[=!]=/.test(parent.operator) || parent?.type === 'SwitchCase') {
      warn.push(`${ctx.file}:${lineOf(ctx.src, node.start)} 比較の文字列（包んでいない）：${ctx.src.slice(node.start, node.end).slice(0, 60)}`);
      return;
    }
    if (parent?.type === 'ExpressionStatement' && parent.directive) return;
    out.push(node);
    return;
  }
  for (const c of children(node)) collect(c, node, out, ctx);
}
const lineOf = (src, i) => src.slice(0, i).split('\n').length;

/** 断片（式の中）も同じように直す */
function transformSnippet(code, ctx) {
  let ast;
  try {
    ast = parseAst(`(${code}\n)`);
  } catch {
    return code;
  }
  const found = [];
  collect(ast, null, found, ctx);
  let s = `(${code}\n)`;
  for (const n of found.sort((a, b) => b.start - a.start)) s = s.slice(0, n.start) + convert(n, s, ctx) + s.slice(n.end);
  return s.slice(1, -2);
}

/** 文字と式の並び（[{text}|{expr}]） */
function parts(node, src, ctx) {
  if (node.type === 'Literal') return [{ text: node.value }];
  const out = [];
  node.quasis.forEach((qs, i) => {
    out.push({ text: qs.value.cooked ?? '' });
    if (i < node.expressions.length) {
      const e = node.expressions[i];
      out.push({ expr: transformSnippet(src.slice(e.start, e.end), ctx) });
    }
  });
  return out;
}

/** 文（文字と式の並び）を t() にする */
function wrapRun(run, ctx) {
  const exprs = [];
  let key = '';
  for (const p of run) {
    if (p.expr != null) {
      key += `{${exprs.length}}`;
      exprs.push(p.expr);
    } else key += p.text;
  }
  ctx.used = true;
  return exprs.length ? `${ctx.fn}(${q(key)}, [${exprs.join(', ')}])` : `${ctx.fn}(${q(key)})`;
}

function convert(node, src, ctx) {
  const ps = parts(node, src, ctx);
  const html = ps.some((p) => p.text != null && HTML.test(p.text));
  if (!html) return wrapRun(ps, ctx);
  // HTML：文字を1字ずつ見て、タグの間の文と、属性の引用符の中を「文」として切り出す
  const seq = [];
  for (const p of ps) {
    if (p.expr != null) seq.push(p);
    else for (const ch of p.text) seq.push({ ch });
  }
  let out = '';
  let run = [];
  let state = 'text'; // text | tag | attr
  let quote = '';
  const flush = () => {
    if (!run.length) return;
    const literal = run.filter((r) => r.ch != null).map((r) => r.ch).join('');
    if (!JP.test(literal)) {
      out += run.map((r) => (r.expr != null ? `\${${r.expr}}` : tpl(r.ch))).join('');
    } else {
      // 前後の空白は文の外に残す
      let a = 0;
      let b = run.length;
      while (a < b && run[a].ch != null && /\s/.test(run[a].ch)) a++;
      while (b > a && run[b - 1].ch != null && /\s/.test(run[b - 1].ch)) b--;
      const lead = run.slice(0, a).map((r) => r.ch).join('');
      const tail = run.slice(b).map((r) => r.ch).join('');
      const merged = [];
      for (const r of run.slice(a, b)) {
        if (r.expr != null) merged.push({ expr: r.expr });
        else if (merged.length && merged.at(-1).text != null) merged.at(-1).text += r.ch;
        else merged.push({ text: r.ch });
      }
      out += `${tpl(lead)}\${${wrapRun(merged, ctx)}}${tpl(tail)}`;
    }
    run = [];
  };
  for (const r of seq) {
    if (r.expr != null) {
      if (state === 'tag') out += `\${${r.expr}}`;
      else run.push(r);
      continue;
    }
    const c = r.ch;
    if (state === 'text') {
      if (c === '<') {
        flush();
        state = 'tag';
        out += c;
      } else run.push(r);
    } else if (state === 'tag') {
      out += tpl(c);
      if (c === '"' || c === "'") {
        state = 'attr';
        quote = c;
      } else if (c === '>') state = 'text';
    } else if (c === quote) {
      flush();
      out += c;
      state = 'tag';
    } else run.push(r);
  }
  flush();
  return `\`${out}\``;
}

/** ファイルの中で t という名前がすでに使われていたら tr にする */
function pickName(ast) {
  let used = false;
  const visit = (n) => {
    if (used) return;
    if (n.type === 'Identifier' && n.name === 't') used = true;
    for (const c of children(n)) visit(c);
  };
  visit(ast);
  return used ? 'tr' : 't';
}

function run(file) {
  const src = fs.readFileSync(file, 'utf8');
  const ast = parseAst(src);
  const already = src.match(/import \{ (?:t|t as tr)[ ,][^}]*\} from '[^']*i18n\/i18n\.js'/);
  const ctx = { file, src, fn: already ? (already[0].includes('t as tr') ? 'tr' : 't') : pickName(ast), used: false };
  const found = [];
  collect(ast, null, found, ctx);
  if (!found.length) return 0;
  let s = src;
  for (const n of found.sort((a, b) => b.start - a.start)) s = s.slice(0, n.start) + convert(n, src, ctx) + s.slice(n.end);
  if (ctx.used && !already) {
    let rel = path.relative(path.dirname(path.resolve(file)), I18N).replace(/\\/g, '/');
    if (!rel.startsWith('.')) rel = `./${rel}`;
    const imp = `import { ${ctx.fn === 't' ? 't' : 't as tr'} } from '${rel}';\n`;
    const lastImport = ast.body.filter((n) => n.type === 'ImportDeclaration').at(-1);
    if (lastImport) {
      // 差し込む位置は元の文の位置。置き換えで後ろがずれるので、元の文で探し直す
      const at = s.indexOf(src.slice(lastImport.start, lastImport.end));
      const end = at + (lastImport.end - lastImport.start);
      s = `${s.slice(0, end)}\n${imp.trimEnd()}${s.slice(end)}`;
    } else s = imp + s;
  }
  fs.writeFileSync(file, s);
  return found.length;
}

let total = 0;
for (const f of process.argv.slice(2)) {
  const n = run(f);
  total += n;
  console.log(`${n}\t${f}`);
}
console.log(`計 ${total} か所`);
if (warn.length) console.log(`\n確かめること：\n${warn.join('\n')}`);
