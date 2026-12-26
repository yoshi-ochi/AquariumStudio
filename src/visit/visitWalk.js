import { CELL } from '../room/floorPlan.js';
import { WalkMode } from './walkMode.js';
import { WalkUi } from './walkUi.js';
import { FloorMap } from './floorMap.js';
import './walk.css';

/**
 * 「館内を歩く」をまとめる。訪問を始めたら start()、終えたら stop()。
 * 自分の館では start({ own: true }) で始め、「俯瞰で見る」か endOwn() で終わる（俯瞰＝ふだんのホーム画面）。
 * 毎コマ update(dt, paused)（カメラ操作の更新のあと、描画の前）。
 * paused：水槽を見ている・全館や外観の表示中・部屋のプレビュー中など、歩く視点を止める間
 */
export function createVisitWalk({ sceneMgr, cameraCtl, room, manager, views, getUnlocked, getFloor, stairsTo }) {
  const goFloor = (floor) => views.goFloor(floor);
  const walk = new WalkMode({ sceneMgr, cameraCtl, room, manager, getFloor, goFloor });
  let walking = true; // false：俯瞰で見ている
  let own = false; // 自分の館を歩いている
  const setWalking = (on) => {
    walking = on;
    ui.setWalking(on);
    // 俯瞰に戻すときは、いまの階の全体が見える位置へ
    if (!on) {
      walk.update(0, true);
      cameraCtl.frameBounds(room.plan.bounds(CELL.FLOOR));
    }
  };
  const map = new FloorMap({
    walk, room, manager, getUnlocked, getFloor,
    onGo: (floor, x, z, zone) => {
      if (!walking) setWalking(true);
      walk.teleport(floor, x, z, zone);
    },
  });
  const ui = new WalkUi({ walk, onMap: () => map.open(), onToggle: (on) => (own ? endOwn() : setWalking(on)), stairsTo, onStairs: goFloor });
  walk.onMove = () => map.isOpen && map._draw();
  const stop = () => {
    own = false;
    map.close();
    ui.show(false);
    walk.exit();
  };
  /** 自分の館を歩くのをやめ、いまの階の全体が見える俯瞰に戻す（歩いていなければ何もしない） */
  const endOwn = () => {
    if (!own) return;
    stop();
    cameraCtl.frameBounds(room.plan.bounds(CELL.FLOOR));
  };

  return {
    walk,
    get walking() {
      return walk.active && walking && !walk.paused;
    },
    /** 歩く視点にしている間（水槽を見ている間なども含む。俯瞰は含まない） */
    get onFoot() {
      return walk.active && walking;
    },
    /** 自分の館を歩いているか（水槽を見ている間なども含む） */
    get own() {
      return own;
    },
    /** pose：[階, x, z, 向き, 上下の向き]。ベストショットを撮った場所から始める（立てなければエントランスから） */
    start({ own: mine = false, pose = null } = {}) {
      if (walk.active) walk.exit();
      own = mine;
      walking = true;
      ui.show(true, own);
      ui.setWalking(true);
      walk.enter({ here: own });
      if (pose && walk.teleport(...pose.slice(0, 3))) walk.look(pose[3], pose[4]);
    },
    stop,
    endOwn,
    update(dt, paused) {
      if (!walk.active) return;
      walk.update(dt, paused || !walking);
      ui.update();
    },
  };
}
