import { t } from '../i18n/i18n.js';
import { ShotUi } from './shotUi.js';
import { VIDEO, PHOTO, FRAMES, guideFov, resamplePath } from './shotPath.js';
import { videoConfig, createVideoWriter, makeThumb, copyCanvas, toJpeg, pause } from './shotEncode.js';

const q = typeof location === 'object' ? new URLSearchParams(location.search) : new URLSearchParams();
/** 試作の間は、開発サーバーか URL の ?shot でだけ入口を出す（?shot=photo は写真の端末のふりをする） */
export const shotEnabled = import.meta.env.DEV || q.has('shot');
const forcePhoto = q.get('shot') === 'photo';

/** 撮っている間に、これより長く（秒）記録が途切れたら撮り直す */
const GAP_SEC = 1.5;

/**
 * ベストショットの撮影（docs/best-shot.md）。自分の館を歩いている間だけ使う。
 *   1. 撮影中の5秒は、カメラの位置と向きだけを記録する（tick()。毎コマ、歩く視点の更新のあと）
 *   2. 終わったらふだんの描画を止め、その動きをなぞって1コマずつ描き直し、動画にする
 *   3. 見直しの画面で再生する。動画を作れない端末・失敗したときは写真にする
 * hold(true/false)：ふだんの毎コマの描画を止める・戻す、drawFrame(dt)：dt 秒進めて画面全体を1コマ描く
 */
export function createShot({ sceneMgr, visitWalk, hold, drawFrame, toast }) {
  const { walk } = visitWalk;
  let state = 'off'; // off → aim（構図を決める）→ rec（撮影中）→ export（書き出し中）→ review（見直し）
  let config = null; // 動画の設定（null なら写真）
  let ready = false; // config を調べ終えたか
  let samples = [];
  let startedAt = 0;
  let floor = null;
  let result = null; // { kind, main: Blob, thumb: Blob, pose, ms, fallback }

  const canShoot = () => visitWalk.own && visitWalk.walking;
  const pose = () => ({ x: walk.pos.x, z: walk.pos.z, yaw: walk.yaw, pitch: walk.pitch });
  const setPose = (p) => {
    walk.pos = { x: p.x, z: p.z };
    walk.yaw = p.yaw;
    walk.pitch = p.pitch;
  };

  async function open() {
    if ((state !== 'off' && state !== 'review') || !canShoot()) return;
    result = null;
    ready = false;
    state = 'aim';
    ui.aim(null); // 動画を作れるかの確認は初回に1秒以上かかることがあるので、構図の画面を先に出す
    config = forcePhoto ? null : await videoConfig();
    if (state !== 'aim') return;
    ready = true;
    ui.aim(!!config);
  }

  function close() {
    if (state === 'export') return;
    state = 'off';
    samples = [];
    result = null;
    ui.hide();
  }

  function shutter() {
    if (state !== 'aim' || !ready) return;
    floor = walk.floor;
    samples = [];
    startedAt = performance.now();
    if (config) state = 'rec';
    else run();
  }

  /** 毎コマ：歩くのをやめていたら閉じ、撮影中なら位置と向きを記録する */
  function tick() {
    if (state !== 'aim' && state !== 'rec') return;
    if (!canShoot() || (state === 'rec' && walk.floor !== floor)) return close();
    if (state !== 'rec') return;
    const s = (performance.now() - startedAt) / 1000;
    // 裏へ回すなどで記録が途切れたら、構図を決めるところからやり直す
    if (s - (samples.at(-1)?.t ?? 0) > GAP_SEC) {
      state = 'aim';
      return ui.aim(true);
    }
    samples.push({ t: s, ...pose() });
    ui.recording(Math.min(1, s / VIDEO.sec));
    if (s >= VIDEO.sec) run();
  }

  /** ふだんの描画を止めて w×h で描き、終わったら画面・立ち位置・画角を元に戻す */
  async function studio(w, h, job) {
    const cam = sceneMgr.camera;
    const back = pose();
    const size = sceneMgr.renderer.domElement.getBoundingClientRect();
    const fov = guideFov(cam.fov, size.width, size.height);
    hold(true);
    walk.fovLock = fov;
    sceneMgr.setOutput(w, h);
    try {
      return await job((p, dt) => {
        if (!canShoot() || sceneMgr.renderer.getContext().isContextLost()) throw new Error('interrupted');
        // 指やキーを押したままでも、記録した動きからずれないようにする
        walk.stick = { x: 0, y: 0 };
        walk.keys.clear();
        setPose(p);
        drawFrame(dt);
        return sceneMgr.renderer.domElement;
      }, fov);
    } finally {
      walk.fovLock = null;
      walk.stick = { x: 0, y: 0 }; // 書き出しの間に指を離していても歩き続けないように
      setPose(back);
      sceneMgr.setOutput(null);
      hold(false);
    }
  }

  const makeVideo = (path) => studio(VIDEO.w, VIDEO.h, async (draw, fov) => {
    const writer = await createVideoWriter(config);
    try {
      draw(path[0], 0); // 大きさを変えた直後の作り直しを済ませる
      let thumb = null;
      for (let i = 0; i < path.length; i++) {
        const canvas = draw(path[i], 1 / VIDEO.fps);
        if (!i) thumb = makeThumb(canvas); // 描いた直後に写し、JPEG にするのは裏で進める
        await writer.add(canvas);
        ui.exporting((i + 1) / path.length);
        await pause();
      }
      return { kind: 'video', main: await writer.finish(), thumb: await thumb, pose: { floor, fov, ...path[0] } };
    } finally {
      writer.cancel();
    }
  });

  const makePhoto = (p) => studio(PHOTO.w, PHOTO.h, async (draw, fov) => {
    draw(p, 0);
    const still = copyCanvas(draw(p, 0), PHOTO.w, PHOTO.h);
    return { kind: 'photo', main: await toJpeg(still, PHOTO.maxBytes), thumb: await makeThumb(still), pose: { floor, fov, ...p } };
  });

  async function run() {
    state = 'export';
    const path = config ? resamplePath(samples, FRAMES) : [pose()];
    const t0 = performance.now();
    ui.exporting(0);
    await pause();
    try {
      let fallback = false;
      let shot = null;
      if (config) {
        shot = await makeVideo(path).catch((err) => {
          console.warn('best shot video', err);
          fallback = true;
          return null;
        });
      }
      shot ??= await makePhoto(path[0]);
      result = { ...shot, fallback, ms: performance.now() - t0 };
      state = 'review';
      ui.review(result);
    } catch (err) {
      console.warn('best shot', err);
      state = 'off';
      close();
      toast(t('撮影できませんでした。もう一度お試しください'), { error: true });
    }
  }

  const ui = new ShotUi({ onOpen: open, onClose: close, onShutter: shutter, onRetake: open });
  return {
    tick,
    close,
    get state() {
      return state;
    },
    get result() {
      return result;
    },
  };
}
