import { getItem } from '../management/walletData.js';
import { getDestination } from '../expedition/creatureData.js';
import { pickCatchMult } from './boostPicker.js';
import { catchLabel } from './catchBlocks.js';
import { choose } from './dialog.js';
import { t } from '../i18n/i18n.js';

/**
 * 採取倍のアイテムを調査隊に使う（合同調査は対象外）。使えるのは、調査隊の画面・メール（1隊ずつ・まとめて）・アイテムの画面。
 * 1隊につき1個使う。成果が無い隊と、成果が全部受取拒否の種の隊は、増やしても意味がないので数えない。
 */
const caughtOf = (ex, trip) => ex.preview(ex.trips.indexOf(trip));
const worth = (ex, trip) => caughtOf(ex, trip).some((id) => !ex.refuses(id));
const exists = (ex, seed) => ex.trips.some((x) => x.seed === seed);

/** 帰還した隊のうち、採取倍を使う意味がある隊 */
export const catchTargets = (ex) => ex.trips.filter((x) => ex.isDone(x) && worth(ex, x));

/**
 * 受け取る前に、採取倍を使うか聞く。{ 隊の seed: 倍数 }（使わない隊は入らない）を返す。やめたら null。
 * trips：これから受け取る隊
 */
export async function askCatchMults({ items, expeditions: ex, trips }) {
  const seeds = trips.filter((x) => worth(ex, x)).map((x) => x.seed);
  if (!items || !seeds.length) return {};
  const picked = await pickCatchMult({ items, caught: trips.flatMap((x) => caughtOf(ex, x)), teams: trips.length, need: seeds.length, released: (mult) => ex.releaseCount(trips, (x) => (seeds.includes(x.seed) ? mult : 1)) });
  if (!picked) return null;
  if (!picked.id) return {};
  // 支払いを待つ間にほかで受け取った隊の分は返す
  const left = seeds.filter((s) => exists(ex, s));
  items.add(picked.id, seeds.length - left.length);
  return Object.fromEntries(left.map((s) => [s, picked.mult]));
}

/** アイテムの画面から使う：帰還した隊を選んで、その場で受け取る。claim(seeds, mults) は mailView.claimTrips */
export async function useCatchItem({ id, items, expeditions: ex, toast, claim }) {
  const it = getItem(id);
  const trips = catchTargets(ex);
  if (!trips.length) return toast(t('使える調査隊がいません。成果を持った調査隊が帰還すると使えます'), { error: true });
  const lost = (x) => ex.releaseCount([x], () => it.mult);
  const seed = await choose({
    title: t('{0}を使う調査隊', [it.name]),
    text: t('選んだ調査隊の成果を{0}倍にして受け取ります（1個使います）。', [it.mult]),
    buttons: trips.map((x) => ({ key: x.seed, label: `${getDestination(x.dest).name}${x.mode === 'slug' ? t('（ウミウシ）') : ''}：${catchLabel(caughtOf(ex, x))}${lost(x) ? t('（保持枠が足りず{0}匹は放流）', [lost(x)]) : ''}` })),
  });
  const trip = seed && ex.trips.find((x) => String(x.seed) === seed);
  if (!trip || !(await items.use(id))) return;
  claim([trip.seed], { [trip.seed]: it.mult });
}
