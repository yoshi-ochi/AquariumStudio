import { buildCreature } from '../../src/expedition/creatureBuilder.js';
import { EDITED } from '../../src/expedition/edited/index.js';

/** 動かして見る：編集中の形を、ゲームと同じ描き方で、泳ぐ→休むとくり返し動かす */
export function player({ $, model, view, ui, say, done, ring }) {
  let takes = 0; // 形は種の id ごとに覚えられるので、見るたびに別の id にする

  const stop = () => {
    ui.play = null;
    view.game.clear();
    for (const m of [view.solid, view.glass]) m.visible = true;
    view.wire.visible = $('me-wire').checked;
    view.draw();
    done();
  };

  const start = () => {
    const key = `preview${takes++}`;
    EDITED[key] = model.data();
    const obj = buildCreature({ ...model.def, id: key, len: 1 });
    delete EDITED[key];
    for (const m of [view.solid, view.glass, view.wire]) m.visible = false;
    ring(null);
    view.game.add(obj);
    ui.play = obj;
    say('泳ぐ姿と休む姿を、4秒ごとにくり返します。もう一度押すと編集に戻ります');
    const t0 = performance.now();
    const { uTime, uPose } = obj.userData.uni;
    const tick = (now) => {
      if (ui.play !== obj) return;
      const t = Math.max(0, now - t0) / 1000;
      const u = t % 8;
      uTime.value = t;
      uPose.value.x = Math.min(1, Math.max(0, u < 4 ? 1 - u * 2 : (u - 4) / 1.5));
      view.draw();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  $('me-play').addEventListener('click', () => {
    const on = !ui.play;
    $('me-play').setAttribute('aria-pressed', String(on));
    if (on) start();
    else stop();
  });
}
