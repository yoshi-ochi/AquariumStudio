import { AudioCore } from './audioCore.js';
import { BgmPlayer } from './bgmPlayer.js';
import { TankSounds } from './tankSounds.js';
import { BGM, QUIET_FILE, VOLUMES, BGM_DUCK } from './audioData.js';
import { loadAudioPrefs, saveAudioPrefs } from './audioPrefs.js';

/**
 * ゲームの音のまとめ（#353）。main.js は毎コマ update() を呼ぶだけ。
 *   BGM：館内でいつも流す（ミニゲームの間は止める）。水槽の音が鳴っている間は下げる
 *   水槽の音：見ている水槽（流れ・鳴く生き物）だけ。3D が全部隠れている間（地図など）は鳴らさない
 * 音の出口：core.out（音量）← BGM ／ 水槽の音（fx）
 */
export function createSound() {
  const prefs = loadAudioPrefs();
  const core = new AudioCore({ quietUrl: `${import.meta.env.BASE_URL}${QUIET_FILE}` });
  const applySession = () => core.setAudible(prefs.bgm || prefs.tank);
  applySession();
  const bgm = new BgmPlayer(core, { url: `${import.meta.env.BASE_URL}${BGM.file}`, loop: BGM.loop });
  let fx = null;
  let tank = null;
  let paused = false;

  const ensureFx = () => {
    if (fx || !core.ctx) return fx;
    const bus = core.ctx.createGain();
    bus.gain.value = prefs.tank ? 1 : 0;
    bus.connect(core.out);
    fx = new TankSounds(core, bus);
    fx.bus = bus;
    return fx;
  };

  const applyBgm = () => bgm.setWanted(prefs.bgm && !paused);
  core.onWake = () => {
    core.setVolume(VOLUMES[prefs.vol]);
    ensureFx();
    applyBgm();
  };
  core.onSleep = () => bgm.sleep();

  return {
    prefs,
    core,
    bgm,
    get fx() {
      return fx;
    },
    /**
     * 毎コマ（描画を止めている間も）呼ぶ。
     * @param {number} dt 前のコマからの秒
     * @param {{ tank?: THREE.Object3D|null, paused?: boolean }} s tank：音を鳴らす水槽（見ている間だけ）、paused：ミニゲームなどで全部止める
     */
    update(dt, s) {
      if (!!s.paused !== paused) {
        paused = !!s.paused;
        applyBgm();
      }
      tank = paused ? null : s.tank ?? null;
      if (!core.ctx) return;
      bgm.tick();
      const f = ensureFx();
      f.setTank(prefs.tank ? tank : null);
      f.tick(dt);
      const duck = f.active ? BGM_DUCK : 1;
      if (duck !== bgm.level) bgm.setLevel(duck);
    },
    setPrefs(p) {
      Object.assign(prefs, p);
      saveAudioPrefs(prefs);
      applySession();
      core.setVolume(VOLUMES[prefs.vol]);
      if (fx) fx.bus.gain.setTargetAtTime(prefs.tank ? 1 : 0, core.ctx.currentTime, 0.2);
      applyBgm();
    },
  };
}
