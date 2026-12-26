import { ShotFeed } from './shotFeed.js';
import { ShotFeedView } from './shotFeedView.js';
import { ShotRewards } from './shotRewards.js';
import { ShotViewer } from './shotViewer.js';

const TIE_AGE = 300_000;

/** 投稿した人との間柄（フレンド・同盟の仲間・申請中）。5分は聞き直さない */
function createTies({ online, getAllies }) {
  let cache = null;
  const load = async () => {
    const [{ friends, outgoing }, allies] = await Promise.all([online.friends(), getAllies().catch(() => [])]);
    const map = new Map(outgoing.map((p) => [p.id, 'sent']));
    for (const a of allies) map.set(a.id, 'ally');
    for (const f of friends) map.set(f.id, 'friend');
    return map;
  };
  return {
    async of(id) {
      const uid = online.user.id;
      if (!cache || cache.uid !== uid || Date.now() - cache.at > TIE_AGE) cache = { uid, at: Date.now(), map: load() };
      const mine = cache;
      try {
        return (await mine.map).get(id) ?? null;
      } catch (err) {
        if (cache === mine) cache = null; // 次に開いたとき聞き直す
        throw err;
      }
    },
    forget: () => (cache = null),
  };
}

/**
 * イベント画面のタブ「ベストショット」を組み立てる。返り値はイベント画面に差し込む画面（ShotFeedView）。
 * getAllies()：同盟の仲間の一覧、onVisit(id, name, pose)、onChange()：イベント画面を描き直す。ほかは shotRewards.js と同じ
 */
export function createShotBoard({ api, toast, wallet, items, tokens, save, isVisiting, getAllies, onVisit, onChange }) {
  const { online } = api;
  const ties = createTies({ online, getAllies });
  const feed = new ShotFeed({
    api, toast,
    onChange: () => {
      viewer.sync();
      onChange();
    },
  });
  const viewer = new ShotViewer({
    feed, api, toast,
    getTie: (id) => ties.of(id),
    onVisit: (p) => onVisit(p.user_id, p.name, p.pose),
    onRequest: (p) => online.requestUser(p.user_id, p.name).finally(ties.forget),
  });
  const rewards = new ShotRewards({ api, wallet, items, tokens, save, isVisiting, toast });
  return new ShotFeedView({ feed, api, viewer, rewards });
}
