import { CELL } from '../room/floorPlan.js';
import { WalkMode } from './walkMode.js';
import { WalkUi } from './walkUi.js';
import { FloorMap } from './floorMap.js';
import './walk.css';

/**
 * 訪問中の「館内を歩く」をまとめる。訪問を始めたら start()、終えたら stop()。
 * 毎コマ update(dt, paused)（カメラ操作の更新のあと、描画の前）。
 * paused：水槽を見ている・全館や外観の表示中・部屋のプレビュー中など、歩く視点を止める間
 */
export function createVisitWalk({ sceneMgr, cameraCtl, room, manager, views, getUnlocked, getFloor, stairsTo }) {
  const goFloor = (floor) => views.goFloor(floor);
  const walk = new WalkMode({ sceneMgr, cameraCtl, room, manager, getFloor, goFloor });
  let walking = true; // false：俯瞰で見ている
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
  const ui = new WalkUi({ walk, onMap: () => map.open(), onToggle: setWalking, stairsTo, onStairs: goFloor });
  walk.onMove = () => map.isOpen && map._draw();

  return {
    walk,
    get walking() {
      return walk.active && walking && !walk.paused;
    },
    start() {
      if (walk.active) walk.exit();
      walking = true;
      ui.show(true);
      ui.setWalking(true);
      walk.enter();
    },
    stop() {
      map.close();
      ui.show(false);
      walk.exit();
    },
    update(dt, paused) {
      if (!walk.active) return;
      walk.update(dt, paused || !walking);
      ui.update();
    },
  };
}
