import { segToggle } from './segToggle.js';

/**
 * メニューの音の設定（#353）：BGM［オン］［オフ］・水槽の音［オン］［オフ］・音量［小］［中］［大］。端末ごとに覚える。
 * @param {ReturnType<import('../audio/sound.js').createSound>} sound
 */
export function setupAudioSettings(sound, $) {
  const p = sound.prefs;
  segToggle([$('btn-bgm-on'), $('btn-bgm-off')], (i) => sound.setPrefs({ bgm: i === 0 }))(p.bgm ? 0 : 1);
  segToggle([$('btn-tanksnd-on'), $('btn-tanksnd-off')], (i) => sound.setPrefs({ tank: i === 0 }))(p.tank ? 0 : 1);
  segToggle([$('btn-vol-0'), $('btn-vol-1'), $('btn-vol-2')], (i) => sound.setPrefs({ vol: i }))(p.vol);
}
