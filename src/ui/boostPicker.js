import { BOOSTS, NURSES, ITEMS } from '../management/walletData.js';
import { fmtLeft } from '../management/buildTimes.js';
import { choose } from './dialog.js';
import { LOCALE, t } from '../i18n/i18n.js';

const CATCH_ITEMS = ITEMS.filter((i) => i.kind === 'catch');

/**
 * 加速アイテムを選んで使う。持っていなければダイヤで買って使う。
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
  if (!items.use(id, { buy: true })) {
    toast(t('ダイヤが足りません'), { error: true });
    return 0;
  }
  return b.sec;
}

/**
 * 遠征の成果を見せて、採取倍のアイテムを使うか選ぶ。倍数（1・2・4）を返す。やめたら 0。
 * caught: 成果の生き物 id の一覧、label: 一覧を文字にする関数
 */
export async function pickCatchMult({ items, toast, caught, label }) {
  const opt = (id, mult) => {
    const it = CATCH_ITEMS.find((x) => x.id === id);
    const n = items.count(id);
    return { key: id, label: n ? t('{0}（×{1}）を使う（所持{2}）', [it.name, mult, n]) : t('{0}（×{1}）を{2}ダイヤで買って使う', [it.name, mult, it.price]) };
  };
  const key = await choose({
    title: t('調査隊の成果'),
    text: t('{0}\n採取倍を使うと、受け取る数が増えます。', [label(caught) || t('持ち帰れる生き物はいませんでした')]),
    buttons: [{ key: 'x1', label: t('そのまま受け取る'), kind: 'primary' }, ...(caught.length ? [opt('catchX2', 2), opt('catchX4', 4)] : [])],
    cancel: t('あとで'),
  });
  if (!key) return 0;
  if (key === 'x1') return 1;
  if (!items.use(key, { buy: true })) {
    toast(t('ダイヤが足りません'), { error: true });
    return 0;
  }
  return CATCH_ITEMS.find((x) => x.id === key).mult;
}

/** 保育管理アイテムを選んで使う。持っていなければダイヤで買って使う。使った秒数を返す（やめたら 0） */
export async function pickNurse({ items, wallet, toast, text = '' }) {
  const buttons = NURSES.map((b) => {
    const n = items.count(b.id);
    return { key: b.id, label: n ? t('{0}を使う（所持{1}）', [b.name, n]) : t('{0}を{1}ダイヤで買って使う', [b.name, b.price]), kind: n ? 'primary' : '' };
  });
  const id = await choose({ title: t('保育管理'), text: t('{0}その間の世話を自動で済ませます。ダイヤ {1}', [text, wallet.total.toLocaleString(LOCALE)]), buttons });
  if (!id) return 0;
  if (!items.use(id, { buy: true })) {
    toast(t('ダイヤが足りません'), { error: true });
    return 0;
  }
  return NURSES.find((x) => x.id === id).sec;
}
