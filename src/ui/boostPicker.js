import { BOOSTS, NURSES, ITEMS } from '../management/walletData.js';
import { fmtLeft } from '../management/buildTimes.js';
import { choose } from './dialog.js';
import { catchLabel } from './catchBlocks.js';
import { LOCALE, t } from '../i18n/i18n.js';

const CATCH_ITEMS = ITEMS.filter((i) => i.kind === 'catch');

/**
 * 加速アイテムを選んで使う。持っていなければダイヤで買って使う（払えないときの知らせは wallet の payfail）。
 * 使ったら縮めた秒数を返す（やめたら 0）。left: 残り秒
 */
export async function pickBoost({ items, wallet, toast, left, title = t('加速') }) {
  const buttons = BOOSTS.map((b) => {
    const n = items.count(b.id);
    return { key: b.id, label: n ? t('{0}を使う（所持{1}）', [b.name, n]) : t('{0}を{1}ダイヤで買って使う', [b.name, b.price]), kind: n ? 'primary' : '' };
  });
  const id = await choose({ title, text: t('残り {0} ・ ダイヤ {1}', [fmtLeft(left), wallet.total.toLocaleString(LOCALE)]), buttons });
  if (!id) return 0;
  const b = BOOSTS.find((x) => x.id === id);
  if (!(await items.use(id, { buy: true }))) return 0;
  return b.sec;
}

/**
 * 遠征の成果を見せて、採取倍のアイテムを使うか選ぶ。使ったら { id, mult }、使わずに受け取るなら { mult: 1 }、やめたら null。
 * caught: 成果の生き物 id の一覧、teams: 受け取る隊の数、need: 使う個数（1隊に1個。足りない分は買う）、
 * released: 倍数 → 保持枠が足りずに放流になる数（1匹でもあれば知らせる）
 */
export async function pickCatchMult({ items, caught, teams = 1, need = 1, released = () => 0 }) {
  const opt = (it) => {
    const n = items.count(it.id);
    const lack = need - n;
    let label;
    if (need > 1 && lack > 0) label = t('{0}（×{1}）を{2}個使う（所持{3}。足りない{4}個を{5}ダイヤで買う）', [it.name, it.mult, need, n, lack, (lack * it.price).toLocaleString(LOCALE)]);
    else if (need > 1) label = t('{0}（×{1}）を{2}個使う（所持{3}）', [it.name, it.mult, need, n]);
    else label = n ? t('{0}（×{1}）を使う（所持{2}）', [it.name, it.mult, n]) : t('{0}（×{1}）を{2}ダイヤで買って使う', [it.name, it.mult, it.price]);
    return { key: it.id, label };
  };
  const lost = [1, ...CATCH_ITEMS.map((it) => it.mult)].map(released);
  const warn = lost.some((n) => n > 0) ? `\n${t('⚠ 保持枠が足りず放流になる数：そのまま {0}匹 ・ ×2 {1}匹 ・ ×4 {2}匹', lost)}` : '';
  const text = teams === 1
    ? t('{0}\n採取倍を使うと、受け取る数が増えます。', [catchLabel(caught)])
    : t('調査隊{0}隊 ・ 合計{1}種{2}匹\n採取倍は1隊に1個、合わせて{3}個使います。', [teams, new Set(caught).size, caught.length, need]);
  const key = await choose({
    title: t('調査隊の成果'),
    text: text + warn,
    buttons: [{ key: 'x1', label: t('そのまま受け取る'), kind: 'primary' }, ...CATCH_ITEMS.map(opt)],
    cancel: t('あとで'),
  });
  if (!key) return null;
  if (key === 'x1') return { mult: 1 };
  if (!(await items.use(key, { buy: true, n: need }))) return null;
  return { id: key, mult: CATCH_ITEMS.find((x) => x.id === key).mult };
}

/** 保育管理アイテムを選んで使う。持っていなければダイヤで買って使う。使った秒数を返す（やめたら 0） */
export async function pickNurse({ items, wallet, toast, text = '' }) {
  const buttons = NURSES.map((b) => {
    const n = items.count(b.id);
    return { key: b.id, label: n ? t('{0}を使う（所持{1}）', [b.name, n]) : t('{0}を{1}ダイヤで買って使う', [b.name, b.price]), kind: n ? 'primary' : '' };
  });
  const id = await choose({ title: t('保育管理'), text: t('{0}その間の世話を自動で済ませます。ダイヤ {1}', [text, wallet.total.toLocaleString(LOCALE)]), buttons });
  if (!id) return 0;
  if (!(await items.use(id, { buy: true }))) return 0;
  return NURSES.find((x) => x.id === id).sec;
}
