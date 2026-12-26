import { confirmAttr } from './confirmClick.js';
import { ib } from './iconBtn.js';
import { getCreature, getDestination } from '../expedition/creatureData.js';
import { countIds } from './catchBlocks.js';
import { icon } from './icons.js';
import { t as tr } from '../i18n/i18n.js';

/**
 * 帰還報告のまとめ（メール画面の一覧の見せ方だけ。受け取りの仕組みは mailView.js・allianceView.js のまま）。
 *   ・受け取っていない調査隊の帰還報告（trip）が2通以上あれば、1件のまとめにする。
 *     開くと隊ごとの成果（受け取る前の見込み）を一覧で出し、1回でまとめて受け取れる。隊ごとにも受け取れる。
 *   ・合同調査は、受け取り待ちを1通だけにしている（kind: allyall。allianceClaims.js）。allyrun は前の版のメール。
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
  if (!known.length) return tr('持ち帰れる生き物はいませんでした');
  const total = known.reduce((s, [, n]) => s + n, 0);
  const names = known.map(([id, n]) => `${getCreature(id).name}${n > 1 ? `×${n}` : ''}`).join(tr('・'));
  return tr('{0}種{1}匹：{2}', [known.length, total, names]);
}

/** まとめの中の1隊分の行。受け取り待ちなら、その隊だけ受け取るボタンも出す */
function itemRow(m, { expeditions, previews }) {
  const d = m.data;
  let counts = d.got;
  // 受け取る前の調査隊は、seed で決まっている成果を見込みとして出す
  if (!counts && m.kind === 'trip') {
    const i = expeditions.trips.findIndex((t) => t.seed === d.seed);
    if (i >= 0) counts = countIds(expeditions.preview(i));
  }
  const name = m.kind === 'trip' ? d.dest ?? getDestination(expeditions.trips.find((t) => t.seed === d.seed)?.dest)?.name ?? tr('調査隊') : m.title.replace(/^合同調査「(.+)」.*$/, tr('合同調査「$1」'));
  const thumbs = Object.keys(counts ?? {})
    .filter((id) => getCreature(id))
    .slice(0, 4)
    .map((id) => {
      const url = previews?.get(`creature:${id}`);
      return url ? `<img src="${url}" alt="" loading="lazy">` : '';
    })
    .join('');
  const text = counts ? creatureList(counts) : m.kind === 'allyrun' ? tr('成果は受け取ると分かります') : '';
  const claim = pending(m) && m.kind === 'trip' ? `<button class="mb-claim primary" data-act="mail-claim" data-id="${m.id}">${ib('take', tr('受け取る'))}</button>` : '';
  return `<li class="mb-item"><span class="mb-name">${esc(name)}</span>${thumbs ? `<span class="mb-thumbs">${thumbs}</span>` : ''}${claim}<small>${esc(text)}</small></li>`;
}

/** 行の印：受け取っていない報酬があればギフトボックス、ほかの用事が残っていれば「要対応」 */
export const stateMark = (gift, todo = false) =>
  gift ? `<i class="ml-gift" role="img" aria-label="${tr('受け取り待ち')}" title="${tr('受け取り待ち')}">${icon('gift', 20)}</i>` : todo ? `<i class="ml-todo">${tr('要対応')}</i>` : '';

/** まとめの行（一覧の1件分）。open なら隊ごとの一覧と、まとめて受け取るボタン・削除を出す */
export function groupRow(g, { open, when, expeditions, previews }) {
  const n = g.mails.length;
  const unread = g.mails.some((m) => !m.read);
  const trip = g.kind === 'trip';
  const title = g.pending ? (trip ? tr('調査隊が{0}隊帰還しました', [n]) : tr('合同調査が{0}件完了しました', [n])) : trip ? tr('調査隊{0}隊の成果を受け取りました', [n]) : tr('合同調査{0}件の成果を受け取りました', [n]);
  const names = g.mails.map((m) => (trip ? m.data.dest : m.title.replace(/^合同調査「(.+)」.*$/, '$1'))).filter(Boolean);
  const snip = tr('{0}（{1}件をまとめています）', [names.join(tr('・')), n]);
  const at = Math.max(...g.mails.map((m) => m.at));
  const head = `<button class="ml-head ${unread ? 'unread' : ''}" data-act="mail-group" data-id="${g.key}"><span class="ml-ico">${icon(trip ? 'expedition' : 'ally', 20)}</span><span class="ml-text"><span class="ml-title">${esc(title)}</span><span class="ml-snip">${esc(snip)}</span></span>${stateMark(g.pending)}<small>${when(at)}</small></button>`;
  if (!open) return `<div class="ml-mail ml-bundle">${head}</div>`;
  const lead = g.pending ? tr('帰還した{0}件の報告をまとめています。隊ごとの成果は下のとおりです。まとめて受け取れます。', [n]) : tr('まとめて受け取った{0}件の成果です。', [n]);
  const list = `<ul class="mb-list">${g.mails.map((m) => itemRow(m, { expeditions, previews })).join('')}</ul>`;
  const claim = g.pending ? `<button data-act="mail-gift-all" class="primary">${ib('take', tr('{0}件をまとめて受け取る', [n]), n)}</button>` : '';
  const del = g.pending ? '' : `<button data-act="mail-group-del" data-id="${g.key}" ${confirmAttr({ title: tr('メールの削除'), text: tr('まとめた{0}件のメールを削除します。', [n]), ok: tr('削除') })}>${ib('trash', tr('削除'))}</button>`;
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
