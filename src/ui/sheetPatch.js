import { t as tr } from '../i18n/i18n.js';
/**
 * シートの一覧を、変わった部品だけ差し替える（生き物のマスが数百あっても、全部を作り直さない）。
 *   part(html)          単独で差し替えられる部品（一覧の1マス・操作カードなど）を包む。html はルートが1つの要素。入れ子にしない
 *   patchHtml(el, html) el の中身を html にする。前回と部品の外側（見出し・タブなど）が同じなら、
 *                       変わった部品だけ作り直し、増減・並べ替えは同じ並びの中で動かす。それ以外は全部を書き直す
 * 区切りは HTML のコメントなので、patchHtml を通さず innerHTML に入れても表示は変わらない。
 */
const SEP = '<!--p-->';
export const part = (html) => `${SEP}${html}${SEP}`;
export const hasParts = (html) => html.includes(SEP);

const state = new WeakMap(); // el → { tokens, nodes }。tokens は [外側, 部品, 外側, 部品, …, 外側]、nodes は部品の要素
const tpl = document.createElement('template');

function make(html) {
  tpl.innerHTML = html;
  const kids = tpl.content.childNodes;
  if (kids.length !== 1 || kids[0].nodeType !== 1) throw new Error(tr('part: ルートが1つの要素ではありません'));
  return kids[0];
}

/** 部品の外側：先頭・末尾と、空でない区切り。これが同じなら、部品の並び（run）の数と場所が同じ */
function shapeOf(tokens) {
  const glue = [];
  const runs = [];
  let run = [];
  for (let i = 1; i < tokens.length; i += 2) {
    run.push(i);
    if (tokens[i + 1] !== '' || i + 2 >= tokens.length) {
      glue.push(tokens[i + 1]);
      runs.push(run);
      run = [];
    }
  }
  return { head: tokens[0], glue, runs };
}

function full(el, tokens) {
  // 部品の要素をあとで拾えるよう、ルートのタグに印を付ける
  const html = tokens.map((t, i) => (i % 2 ? t.replace(/^<[\w-]+/, '$& data-part') : t)).join('');
  el.innerHTML = html;
  const nodes = [...el.querySelectorAll('[data-part]')];
  if (nodes.length === (tokens.length - 1) / 2) state.set(el, { tokens, nodes });
  else state.delete(el); // 入れ子など、数が合わないときは次も書き直す
}

/** 同じ親に並ぶ部品（run）を、新しい並びに合わせる。同じ html の要素は使い回す */
function reconcile(oldStrs, oldNodes, newStrs) {
  const parent = oldNodes[0].parentNode;
  const end = oldNodes[oldNodes.length - 1].nextSibling;
  const pool = new Map();
  oldStrs.forEach((s, i) => (pool.get(s) ?? pool.set(s, []).get(s)).push(oldNodes[i]));
  const nodes = newStrs.map((s) => pool.get(s)?.shift() ?? make(s));
  for (const rest of pool.values()) for (const n of rest) n.remove();
  let ref = end;
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    if (n.parentNode !== parent || n.nextSibling !== ref) parent.insertBefore(n, ref);
    ref = n;
  }
  return nodes;
}

function patch(prev, tokens) {
  const a = shapeOf(prev.tokens);
  const b = shapeOf(tokens);
  if (a.head !== b.head || a.glue.length !== b.glue.length || a.glue.some((g, i) => g !== b.glue[i])) return null;
  const nodes = [];
  b.runs.forEach((run, r) => {
    const old = a.runs[r];
    const same = old.length === run.length && run.every((t, k) => tokens[t] === prev.tokens[old[k]]);
    const oldNodes = old.map((t) => prev.nodes[(t - 1) / 2]);
    nodes.push(...(same ? oldNodes : reconcile(old.map((t) => prev.tokens[t]), oldNodes, run.map((t) => tokens[t]))));
  });
  return nodes;
}

export function patchHtml(el, html) {
  const tokens = html.split(SEP);
  const prev = state.get(el);
  if (tokens.length < 3 || !prev || prev.nodes.some((n) => !el.contains(n))) return full(el, tokens);
  try {
    const nodes = patch(prev, tokens);
    if (nodes) return void state.set(el, { tokens, nodes });
  } catch (err) {
    console.warn(err.message);
  }
  full(el, tokens);
}
