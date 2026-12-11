import { getCreature, getDestination } from '../expedition/creatureData.js';
import { countIds } from './catchBlocks.js';
import { icon } from './icons.js';

/**
 * 帰還報告のまとめ（メール画面の一覧の見せ方だけ。受け取りの仕組みは mailView.js・allianceView.js のまま）。
 *   ・受け取っていない帰還報告（調査隊 trip・合同調査 allyrun）が2通以上あれば、種類ごとに1件のまとめにする。
 *     開くと隊ごとの成果（調査隊は受け取る前の見込み、合同調査は件名）を一覧で出し、1回でまとめて受け取れる。隊ごとにも受け取れる。
 *   ・まとめて受け取った分（data.bundle が同じメール）は、受け取ったあとも1件のまとめのまま、隊ごとの成果を出す。
 */
export const BUNDLE_KINDS = ['trip', 'allyrun'];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pending = (m) => m.actionable && !m.done;

/** 受け取り待ちの帰還報告が2通以上あれば、その一覧（なければ null） */
export function pendingBundle(items, kind) {
  const list = items.filter((m) => m.kind === kind && pending(m));
  return list.length >= 2 ? list : null;
}

/** まとめて受け取るメールに、同じまとめの印を付ける（受け取ったあとも1件で見せる） */
export function tagBundle(mails) {
  if (mails.length < 2) return null;
  const id = Date.now();
  for (const m of mails) m.data.bundle = id;
  return id;
}

/**
 * タブの一覧を、メール1通（{ mail }）とまとめ（{ group }）の並びにする。まとめは中の最新のメールの位置に置く。
 * group = { key, kind, mails, pending }
 */
export function groupMails(list) {
  const out = [];
  const groups = new Map();
  const ready = Object.fromEntries(BUNDLE_KINDS.map((k) => [k, list.filter((m) => m.kind === k && pending(m)).length >= 2]));
  for (const m of list) {
    const key = !BUNDLE_KINDS.includes(m.kind) ? null : pending(m) ? (ready[m.kind] ? `pending:${m.kind}` : null) : m.data.bundle ? `done:${m.data.bundle}` : null;
    if (!key) {
      out.push({ mail: m });
      continue;
    }
    let g = groups.get(key);
    if (!g) {
      g = { key, kind: m.kind, mails: [], pending: key.startsWith('pending') };
      groups.set(key, g);
      out.push({ group: g });
    }
    g.mails.push(m);
  }
  // 受け取ったまとめのうち、ほかを削除して1通だけ残ったものは普通のメールに戻す
  return out.map((e) => (e.group && !e.group.pending && e.group.mails.length < 2 ? { mail: e.group.mails[0] } : e));
}

/** 生き物の数の一覧 → 「カクレクマノミ×2・ナンヨウハギ」（削除した種は数えない） */
function creatureList(counts) {
  const known = Object.entries(counts ?? {}).filter(([id]) => getCreature(id));
  if (!known.length) return '持ち帰れる生き物はいませんでした';
  const total = known.reduce((s, [, n]) => s + n, 0);
  const names = known.map(([id, n]) => `${getCreature(id).name}${n > 1 ? `×${n}` : ''}`).join('・');
  return `${known.length}種${total}匹：${names}`;
}

/** まとめの中の1隊分の行。受け取り待ちなら、その隊だけ受け取るボタンも出す */
function itemRow(m, { expeditions, previews, busy }) {
  const d = m.data;
  let counts = d.got;
  // 受け取る前の調査隊は、seed で決まっている成果を見込みとして出す
  if (!counts && m.kind === 'trip') {
    const i = expeditions.trips.findIndex((t) => t.seed === d.seed);
    if (i >= 0) counts = countIds(expeditions.preview(i));
  }
  const name = m.kind === 'trip' ? d.dest ?? getDestination(expeditions.trips.find((t) => t.seed === d.seed)?.dest)?.name ?? '調査隊' : m.title.replace(/^合同調査「(.+)」.*$/, '合同調査「$1」');
  const thumbs = Object.keys(counts ?? {})
    .filter((id) => getCreature(id))
    .slice(0, 4)
    .map((id) => {
      const url = previews?.get(`creature:${id}`);
      return url ? `<img src="${url}" alt="" loading="lazy">` : '';
    })
    .join('');
  const text = counts ? creatureList(counts) : m.kind === 'allyrun' ? '成果は受け取ると分かります' : '';
  const claim = pending(m) ? `<button class="mb-claim primary" data-act="${m.kind === 'trip' ? 'mail-claim' : 'mail-ally-claim'}" data-id="${m.id}" ${busy ? 'disabled' : ''}>受け取る</button>` : '';
  return `<li class="mb-item"><span class="mb-name">${esc(name)}</span>${thumbs ? `<span class="mb-thumbs">${thumbs}</span>` : ''}${claim}<small>${esc(text)}</small></li>`;
}

/** まとめの行（一覧の1件分）。open なら隊ごとの一覧と、まとめて受け取るボタン・削除を出す */
export function groupRow(g, { open, busy, when, expeditions, previews }) {
  const n = g.mails.length;
  const unread = g.mails.some((m) => !m.read);
  const trip = g.kind === 'trip';
  const title = g.pending ? (trip ? `調査隊が${n}隊帰還しました` : `合同調査が${n}件完了しました`) : trip ? `調査隊${n}隊の成果を受け取りました` : `合同調査${n}件の成果を受け取りました`;
  const names = g.mails.map((m) => (trip ? m.data.dest : m.title.replace(/^合同調査「(.+)」.*$/, '$1'))).filter(Boolean);
  const snip = `${names.join('・')}（${n}件をまとめています）`;
  const at = Math.max(...g.mails.map((m) => m.at));
  const head = `<button class="ml-head ${unread ? 'unread' : ''}" data-act="mail-group" data-id="${g.key}"><span class="ml-ico">${icon(trip ? 'expedition' : 'ally', 20)}</span><span class="ml-text"><span class="ml-title">${esc(title)}</span><span class="ml-snip">${esc(snip)}</span></span>${g.pending ? '<i class="ml-todo">要対応</i>' : ''}<small>${when(at)}</small></button>`;
  if (!open) return `<div class="ml-mail ml-bundle">${head}</div>`;
  const lead = g.pending ? `帰還した${n}件の報告をまとめています。隊ごとの成果は下のとおりです。まとめて受け取れます。` : `まとめて受け取った${n}件の成果です。`;
  const list = `<ul class="mb-list">${g.mails.map((m) => itemRow(m, { expeditions, previews, busy })).join('')}</ul>`;
  const claim = g.pending ? `<button data-act="${trip ? 'mail-gift-all' : 'mail-ally-all'}" class="primary" ${busy ? 'disabled' : ''}>${busy ? '受け取り中…' : `${n}件をまとめて受け取る`}</button>` : '';
  const del = g.pending ? '' : `<button data-act="mail-group-del" data-id="${g.key}">削除</button>`;
  return `<div class="ml-mail ml-bundle open">${head}<div class="ml-body"><p>${lead}</p>${list}<div class="gs-btns">${claim}${del}</div></div></div>`;
}

/** まとめの操作：mail-group（開く・閉じる。中のメールを既読にする）・mail-group-del（中のメールをすべて削除）。inTab：今のタブのメール */
export function groupAct(view, act, key, inTab) {
  const mb = view.mailbox;
  const g = groupMails(mb.items.filter(inTab)).find((e) => e.group?.key === key)?.group;
  if (!g) return;
  if (act === 'mail-group-del') return g.mails.forEach((m) => mb.remove(m.id));
  view.open = view.open === g.key ? null : g.key;
  g.mails.forEach((m) => mb.read(m.id));
}
