/**
 * Day 6 のリール「新しい仲間：アカシュモクザメ・ジンベエザメ・コバンザメ」（台本は docs/sns/reel-06.md）のコマを作る。
 * 砂だけの大きな円形水槽（直径6m・高さ6m の建造水槽）。大きさは実物の比ではない（ジンベエザメを小さく、コバンザメを大きく見せる）。
 * コバンザメはジンベエザメの腹の下に寄りそって泳ぐ（動画のための演出。ゲームでは寄りそわない）。
 *
 * 使い方（開発サーバーで /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel07.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d6/');           // 全コマ（30コマ/秒 × 20秒）
 * 表紙用のコマ（3種が1枚に入る構図・文字なし）：
 *   await createReel({ cover: true }).still(15.0, 'cover/raw.jpg', []);
 */
import * as THREE from 'three';
import { createStage, orbitCam, smooth, FPS } from './reelStage.js';
import { createActor } from './reelActor.js';

export { FPS };
export const DURATION = 20;
const K = 5; // 円形水槽（1.2m）に対する大きさ
const TH = 1.9;
const S = Math.sin(TH);
const C = Math.cos(TH);

const CAPTIONS = [
  [0.3, 2.4, '新しい仲間'],
  [2.6, 4.2, 'アカシュモクザメ'],
  [4.4, 6.8, 'ハンマーのような頭'],
  [7.4, 8.9, 'ジンベエザメ'],
  [9.1, 11.4, '世界でいちばん大きな魚'],
  [12.0, 13.4, 'コバンザメ'],
  [13.6, 16.0, '名前はサメでも、サメじゃない'],
  [16.4, 19.6, 'この3種も、あなたの水槽に。'],
];

export function createReel({ cover = false } = {}) {
  const stage = createStage({ tank: { shape: 'cylinder', w: 600, h: 600, d: 600 }, layout: null, k: K, duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  const loop = (ru, rv, y, w, a0, bob) => (t) => {
    const a = a0 + w * t;
    return at(ru * Math.cos(a), rv * Math.sin(a), y + bob * Math.sin(0.8 * a));
  };
  const big = { face: TH, size: 0.2, sway: 0.15 };
  // アカシュモクザメ：上の層。字幕の間は右奥から手前へ曲がってきて、頭の張り出しが見える
  const hammer = createActor(stage, { ...big, id: 'hammer', sc: 0.62, roll: 0.5, born: 0.4, birth: 2.0, at: at(0.5, -0.2, 3.9), path: loop(1.7, 0.95, 4.0, 0.42, -2.35, 0.22), n: 340, spread: 3.6, seed: 7, join: 2.6 });
  // ジンベエザメ：中ほどをゆっくり大きく回る（左で生まれ、手前を右へ横切る間に体の横が見える）
  const whale = createActor(stage, { ...big, id: 'jinbei', sc: 0.3, born: 6.0, birth: 1.8, at: at(-1.0, 0.2, 2.3), path: loop(1.25, 0.6, 2.3, -0.2, 4.0, 0.12), n: 380, spread: 3.8, seed: 23, join: 2.8, sway: 0.08 });
  // コバンザメ：ジンベエザメの腹の下、少し後ろに付いていく
  const under = (t) => {
    const p = whale.pos(t);
    const d = whale.pos(t + 0.1).sub(p);
    d.y = 0;
    if (d.lengthSq() > 1e-8) d.normalize();
    return p.add(new THREE.Vector3(0, -0.42 + 0.03 * Math.sin(1.7 * t), 0)).addScaledVector(d, 0.25 + 0.06 * Math.sin(0.9 * t)).add(at(0, 0.18, 0).sub(at(0, 0, 0)));
  };
  const remora = createActor(stage, { ...big, id: 'kobanzame', sc: 1.0, born: 10.6, birth: 1.6, at: under(12.4).add(new THREE.Vector3(0, -0.25, 0)), path: under, n: 160, spread: 1.6, seed: 71, join: 1.6, sway: 0.04 });

  const WIDE = new THREE.Vector3(0, F + 2.75, 0);
  // 全体 → シュモクザメの誕生 → 追う → ジンベエザメ → コバンザメ（腹の下）→ 全体
  const view = (t) => {
    if (cover) {
      // 表紙：ジンベエザメを真ん中に、シュモクザメが題の下に収まる高さで見る
      const c = hammer.pos(t).lerp(whale.pos(t), 0.85);
      return orbitCam(new THREE.Vector3(c.x, F + 3.6, c.z), TH - 0.16 + 0.016 * t, 0.24, 3.4 * K);
    }
    const shots = [
      [1 - smooth(2.8, 4.4, t), hammer.at, 2.2],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), hammer.pos(t), 3.2],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.8, 11.8, t)), whale.at.clone().lerp(whale.pos(t), 0.7), 1.9],
      [smooth(10.8, 11.8, t) * (1 - smooth(15.6, 17.4, t)), remora.pos(t), 3.7],
    ];
    const target = WIDE.clone();
    let dist = 6.55;
    for (const [w, p, z] of shots) {
      target.add(p.clone().sub(WIDE).multiplyScalar(0.78 * w));
      dist -= z * w;
    }
    return orbitCam(target, TH - 0.16 + 0.016 * t, 0.26, dist * K);
  };
  const dip = (a, b, t) => smooth(a, a + 0.5, t) * (1 - smooth(b - 0.3, b + 0.7, t));
  const light = (t) => (0.28 + 0.72 * smooth(hammer.done - 0.5, hammer.done + 0.9, t)) * (1 - 0.38 * dip(whale.born, whale.done, t)) * (1 - 0.3 * dip(remora.born, remora.done, t));
  const update = (t) => {
    hammer.update(t);
    whale.update(t);
    remora.update(t);
  };
  return stage.run({ view, light, update });
}
