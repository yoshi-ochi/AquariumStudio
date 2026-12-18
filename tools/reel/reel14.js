/**
 * Day 13 のリール「サンゴ礁の派手な3種：モンハナシャコ・ハナイカ・ニシキテグリ」（台本は docs/sns/reel-14.md）のコマを作る。
 * 水槽は円形水槽の凸型（中央に島、まわりは砂）のサンゴ礁。カメラ・照明・字幕の出し方は Day 8〜12 と同じ。
 * 3種とも底の生き物：モンハナシャコは手前の砂の上を歩き、ハナイカは砂の上を腕で歩き、
 * ニシキテグリはサンゴのきわを底すれすれに進む（ゲームの泳ぎ方 behaviorData.js の walk・wander の高さ）。大きさは実物の比ではない。
 * 終わりの字幕は、生き物を追加する動画に共通の「ほしい生き物、コメントで募集中」（docs/areas/sns.md の決まりごと）。
 *
 * 使い方（開発サーバーで /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel14.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d13/');           // 全コマ（30コマ/秒 × 20秒）
 * 表紙用のコマ（3種が1枚に入る構図・文字なし）：
 *   await createReel({ cover: true }).still(16.0, 'cover/raw.jpg', []);
 */
import * as THREE from 'three';
import { createStage, orbitCam, smooth, FPS } from './reelStage.js';
import { createActor } from './reelActor.js';

export { FPS };
export const DURATION = 20;
const TH = 1.9; // レイアウトを組んだ向き
const S = Math.sin(TH);
const C = Math.cos(TH);

const CAPTIONS = [
  [0.3, 2.4, 'サンゴ礁の、派手な仲間'],
  [2.6, 4.2, 'モンハナシャコ'],
  [4.4, 6.8, 'パンチで、貝の殻を割る'],
  [7.4, 8.9, 'ハナイカ'],
  [9.1, 11.4, '泳ぐより、海底を歩くイカ'],
  [12.0, 13.4, 'ニシキテグリ'],
  [13.6, 16.0, '青い色素をもつ、めずらしい魚'],
  [16.4, 19.6, 'ほしい生き物、コメントで募集中'],
];

export function createReel({ cover = false } = {}) {
  // 手前の小さな岩とサンゴを抜いて、底を歩く2種の通り道を空ける
  const stage = createStage({ tank: 'round', layout: 'island', skip: ['rock10', 'tubastraea', 'discosoma', 'entacmaea'], duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // 底を歩く種は、生まれた所で揺らさない（ゆれがあると、歩き出すときに体の向きがふらつく）。3種とも右へ進む（生まれた向きと同じ）
  const base = { face: TH, sway: 0 };
  // モンハナシャコ：手前の砂の上を、右へ歩く
  const walk = (t) => at(-0.2 + 0.008 * Math.max(0, t - 2.6), 0.4, 0.02);
  const shako = createActor(stage, { ...base, id: 'monhanashako', sc: 1.9, born: 0.5, birth: 2.0, at: walk(0), path: walk, n: 300, spread: 0.9, seed: 7, join: 2.4 });
  // ハナイカ：右手前の砂の上を、右へゆっくり歩く
  const creep = (t) => at(0.2 + 0.006 * Math.max(0, t - 7.9), 0.27, 0.03);
  const ika = createActor(stage, { ...base, id: 'hanaika', sc: 3.2, born: 6.0, birth: 1.8, at: creep(0), path: creep, n: 220, spread: 0.7, seed: 23, join: 2.0 });
  // ニシキテグリ：島の左のきわを、底すれすれに進んでは止まる
  const hop = (t) => {
    const s = Math.max(0, t - 12.6);
    return at(-0.44 + 0.014 * (s - 0.35 * Math.sin(1.6 * s)), 0.2, 0.06 + 0.002 * Math.sin(1.6 * s));
  };
  const teguri = createActor(stage, { ...base, id: 'nishikiteguri', sc: 3.4, born: 10.6, birth: 1.8, at: hop(0), path: hop, n: 240, spread: 0.6, seed: 41, join: 2.0 });
  const actors = [shako, ika, teguri];

  const WIDE = new THREE.Vector3(0, 0.8, 0);
  // 全体 → モンハナシャコの誕生 → 追う → ハナイカ → ニシキテグリ → 全体
  const view = (t) => {
    if (cover) return orbitCam(shako.pos(t).add(ika.pos(t)).add(teguri.pos(t)).multiplyScalar(1 / 3).setY(0.66), TH - 0.16 + 0.018 * t, 0.3, 4.2);
    const shots = [
      [1 - smooth(2.8, 4.4, t), shako.at, 2.2],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), shako.pos(t), 3.7],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.2, 11.2, t)), ika.at.clone().lerp(ika.pos(t), 0.7), 3.7],
      [smooth(10.2, 11.2, t) * (1 - smooth(15.6, 17.4, t)), teguri.pos(t), 3.8],
    ];
    const target = WIDE.clone();
    let dist = 6.55;
    for (const [w, p, z] of shots) {
      target.add(p.clone().sub(WIDE).multiplyScalar(0.78 * w));
      dist -= z * w;
    }
    return orbitCam(target, TH - 0.16 + 0.018 * t, 0.3, dist);
  };
  const dip = (a, b, t) => smooth(a, a + 0.5, t) * (1 - smooth(b - 0.3, b + 0.7, t));
  const light = (t) => (0.28 + 0.72 * smooth(shako.done - 0.5, shako.done + 0.9, t)) * (1 - 0.35 * dip(ika.born, ika.done, t)) * (1 - 0.4 * dip(teguri.born, teguri.done, t));
  const update = (t) => {
    for (const a of actors) a.update(t);
  };
  return stage.run({ view, light, update });
}
