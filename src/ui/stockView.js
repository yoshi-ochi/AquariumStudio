import { ib } from './iconBtn.js';
import { getDef, INTERIOR_DEFS } from '../tanks/tankData.js';
import { objKey, byCount } from '../decor/decorData.js';
import { parseCustomId, registerCustomIds } from '../tanks/customTanks.js';
import { SHAPE_SPECS, shapeShortName } from '../tanks/shapeSpecs.js';
import { ITEMS } from '../management/walletData.js';
import { DECOR_POOL } from '../decor/decor.js';
import { picture } from './rewardBlocks.js';
import { fmtLeft } from '../management/buildTimes.js';
import { t } from '../i18n/i18n.js';

/**
 * アイテムの「所持品」：生き物以外の持ち物を4列のブロックで並べる。
 * 並びは 水槽 → カード（採取倍・加速・保育管理・イベント）→ 内装（館内オブジェ・水槽台などのデザイン）。区切りの見出しは付けない。
 * ブロックは絵の枠の中に名前、左上に個数。タップでその行の下に詳細（水槽は「設置」、採取倍は「使う」＝帰還した調査隊を選んで受け取る。catchUse.js）。
 */
const COLS = 4;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SHORT = { cube30: '30cm', tank45: '45cm', tank60: '60cm', tank120: '120cm', tank180: '180cm', round: t('円形'), tunnel: t('トンネル'), mammal: t('海獣用'), atriumTank: t('吹き抜け') };

/** 水槽の短い名前（ブロックの中に収める）。特注は寸法（cm） */
export function tankShortName(def) {
  const spec = def.id.startsWith('cx_') ? parseCustomId(def.id) : null;
  if (spec?.shape === 'box') return t('特注 {0}×{1}×{2}', [spec.w, spec.d, spec.h]);
  if (spec?.shape === 'cylinder') return t('特注 円形 {0}×{1}', [spec.w, spec.h]);
  if (SHAPE_SPECS[spec?.shape]) return shapeShortName(spec);
  if (spec) return spec.fine ? t('特注 組み合わせ {0}×{1}×{2}', [Math.round(def.size.w * 100), Math.round(def.size.d * 100), spec.h]) : t('特注 自由形 高さ{0}', [spec.h]);
  return SHORT[def.id] ?? def.name;
}

/** 定義の無い id（消えた物など）は飛ばす */
const defOrNull = (id) => {
  try {
    return getDef(id);
  } catch {
    return null;
  }
};

/** カードの短い名前（「加速 1時間」→「加速1時間」、イベントカードは種類名だけ） */
const cardName = (it) => it.name.replace(/^イベントカード：/, '').replace(/ /g, '');

export class StockView {
  constructor({ inventory, items, decor, previews, onUseCatch }) {
    Object.assign(this, { inventory, items, decor, previews, onUseCatch });
    this.sel = null; // 詳細を開いているブロックのキー
  }

  /** 並べる物：{ key, img, label, n, zero, tone, title, text, button }。n は在庫の数で、0 は出さない（zero なら ×0 と出す：全部使っている内装） */
  _cells() {
    const inv = this.inventory;
    const ids = Object.keys(inv.stock ?? {}).filter((id) => inv.count(id) > 0);
    registerCustomIds(ids.filter((id) => id.startsWith('cx_'))); // 特注の水槽の定義（まだ無ければ作る）
    const tanks = ids.map(defOrNull).filter(Boolean).map((d) => ({
      key: `tank:${d.id}`, img: `<img src="${this.previews.get(d.id) ?? ''}" alt="">`, label: tankShortName(d), n: inv.count(d.id), tone: 'tank',
      title: d.name, text: t('館内に置けます。置く場所はレイアウトの画面でタップします。'), button: `<button data-act="place" data-id="${d.id}" class="primary">${ib('enter', t('設置'))}</button>`,
    }));
    const orders = inv.orders.map((o, i) => {
      const d = defOrNull(o.defId);
      return d && { key: `order:${i}`, img: `<img src="${this.previews.get(d.id) ?? ''}" alt="">`, label: tankShortName(d), n: 0, tone: 'tank wait', title: t('{0}（製作中）', [d.name]), text: `${t('前に頼んだ外注の水槽です。残り')} <span data-until="${o.doneAt}">${fmtLeft((o.doneAt - Date.now()) / 1000)}</span> ${t('で届きます。')}` };
    }).filter(Boolean);
    const cards = ITEMS.filter((it) => this.items?.count(it.id) > 0).map((it) => ({
      key: `item:${it.id}`, img: picture({ kind: 'item', id: it.id }, this.previews), label: cardName(it), n: this.items.count(it.id), tone: it.kind, title: it.name, text: it.text,
      button: it.kind === 'catch' ? `<button data-act="it-use" data-id="${it.id}" class="primary">${ib('survey', t('調査隊を選んで使う'), t('使う'))}</button>` : '',
    }));
    const owned = DECOR_POOL.filter((p) => this.decor?.owns(p.key));
    const objects = [...owned.filter((p) => p.key.startsWith('obj:')), ...owned.filter((p) => !p.key.startsWith('obj:'))].map((p) => ({
      key: `decor:${p.key}`, img: picture({ kind: 'decor', key: p.key, chip: p.chip }, this.previews), label: p.name.replace(/^.+?：/, '').replace(/（.+?）/, ''), n: byCount() ? this.decor.left(p.key) : 0, zero: byCount(), tone: `decor r${p.rarity}`, title: p.name,
      text: p.key.startsWith('obj:') ? (byCount() ? t('レイアウトのカタログから置けます（無料。撤去すると戻ります）。') : t('レイアウトのカタログから何個でも置けます（置くときはコイン）。')) : t('水槽台・説明プレート・天井照明の見た目として選べます。'),
    }));
    // ダイヤや大型流木セットで解放した物（ガチャの景品ではないので DECOR_POOL に無い）
    const unlocked = INTERIOR_DEFS.filter((d) => d.unlock === 'dia' && this.decor?.ownsDef(d)).map((d) => ({
      key: `decor:${objKey(d.id)}`, img: picture({ kind: 'decor', key: objKey(d.id) }, this.previews), label: d.name.replace(/^.+?：/, ''), n: 0, tone: 'tank', title: d.name,
      text: t('解放済み。レイアウトのカタログから何個でも置けます（置くときはコイン）。'),
    }));
    return [...tanks, ...orders, ...cards, ...unlocked, ...objects];
  }

  html() {
    const cells = this._cells();
    if (!cells.length) return `<p class="gs-empty">${t('まだ持ち物がありません。水槽は「ショップ」のタブで買うか建造できます。')}</p>`;
    const at = cells.findIndex((c) => c.key === this.sel);
    if (at < 0) this.sel = null;
    const rowEnd = at >= 0 ? Math.min(cells.length - 1, Math.floor(at / COLS) * COLS + COLS - 1) : -1;
    const out = cells.map((c, i) => {
      const cell = `<button class="it-cell${c.key === this.sel ? ' sel' : ''}" data-act="it-pick" data-id="${c.key}" aria-label="${esc(c.title)}${c.n || c.zero ? ` ×${c.n}` : ''}"><span class="it-frame t-${c.tone}"><span class="it-pic">${c.img}</span><b class="it-label">${esc(c.label)}</b></span>${c.n || c.zero ? `<i class="it-n">×${c.n}</i>` : ''}</button>`;
      if (i !== rowEnd) return cell;
      const s = cells[at];
      return `${cell}<div class="cg-pop" style="--tip:${(((at % COLS) + 0.5) / COLS) * 100}%"><div class="cg-head"><b>${esc(s.title)}</b><small>${s.text}</small></div>${s.button ? `<div class="cg-acts">${s.button}</div>` : ''}</div>`;
    });
    return `<div class="it-grid">${out.join('')}</div>`;
  }

  act(act, id) {
    if (act === 'it-use') return this.onUseCatch(id), true;
    if (act !== 'it-pick') return false;
    this.sel = this.sel === id ? null : id;
    return true;
  }
}
