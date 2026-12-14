/**
 * Day 12 のリール「古いルーツの3種：カブトガニ・オウムガイ・ポリプテルス」（台本は docs/sns/reel-12.md）のコマを作る。
 * 水槽は円形水槽の凹型のサンゴ礁。カメラ・照明・字幕の出し方は Day 8〜10（reel09.js〜reel11.js）と同じ。
 * カブトガニは中央の砂の上をゆっくり歩き、オウムガイは岩の上の中ほどを漂い、ポリプテルスは底近くを泳ぐ
 * （ゲームの泳ぎ方 behaviorData.js の walk・wander の高さ）。大きさは実物の比ではない。
 *
 * 使い方（開発サーバー dev-reel で /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel13.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d12/');           // 全コマ（30コマ/秒 × 20秒）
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
  [0.3, 2.4, '恐竜より古い、ルーツの仲間'],
  [2.6, 4.2, 'カブトガニ'],
  [4.4, 6.8, 'カニより、クモやサソリに近い'],
  [7.4, 8.9, 'オウムガイ'],
  [9.1, 11.4, '殻の部屋で、浮力を調節'],
  [12.0, 13.4, 'ポリプテルス'],
  [13.6, 16.0, '肺で、空気も吸える古代魚'],
  [16.4, 19.6, '古い仲間も、あなたの水槽に。'],
];

export function createReel({ cover = false } = {}) {
  // 手前のサンゴ2つを抜いて、底をはう2種の通り道を空ける
  const stage = createStage({ tank: 'round', layout: 'valley', skip: ['tubastraea', 'entacmaea'], duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // だ円の道：w が負なら手前を右へ進む（生まれた向きと同じ）
  const loop = (cu, cv, ru, rv, y, w, a0, bob) => (t) => {
    const a = a0 + w * t;
    return at(cu + ru * Math.cos(a), cv + rv * Math.sin(a), y + bob * Math.sin(0.8 * a));
  };
  const base = { face: TH, sway: 0.03 };
  // カブトガニ：中央手前の砂の上を、右へゆっくり歩く
  const walk = (t) => at(-0.1 + 0.012 * Math.max(0, t - 3), 0.34, 0.012);
  const kabu = createActor(stage, { ...base, id: 'kabutogani', sc: 0.85, born: 0.5, birth: 2.0, at: walk(0), path: walk, n: 300, spread: 0.9, seed: 7, join: 2.4, sway: 0.01 });
  // オウムガイ：岩より上の中ほどを、ゆっくり回る
  const nau = createActor(stage, { ...base, id: 'oumugai', sc: 1.4, born: 6.0, birth: 1.8, at: at(0.06, 0.12, 0.56), path: loop(0, 0, 0.3, 0.15, 0.56, 0.3, 0.4, 0.05), n: 220, spread: 0.7, seed: 23, join: 2.0 });
  // ポリプテルス：中央の谷を、底近くで左へゆっくり進む
  const swim = (t) => at(0.14 - 0.02 * Math.max(0, t - 12.6), 0.04, 0.22 + 0.01 * Math.sin(1.1 * t));
  const poly = createActor(stage, { ...base, id: 'polypterus', sc: 0.5, born: 10.6, birth: 1.8, at: swim(0), path: swim, n: 240, spread: 0.6, seed: 41, join: 2.0 });
  const actors = [kabu, nau, poly];

  const WIDE = new THREE.Vector3(0, 0.8, 0);
  // 全体 → カブトガニの誕生 → 追う → オウムガイ → ポリプテルス → 全体
  const view = (t) => {
    if (cover) return orbitCam(kabu.pos(t).add(nau.pos(t)).add(poly.pos(t)).multiplyScalar(1 / 3).setY(0.72), TH - 0.16 + 0.018 * t, 0.3, 4.6);
    const shots = [
      [1 - smooth(2.8, 4.4, t), kabu.at, 2.2],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), kabu.pos(t), 3.4],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.2, 11.2, t)), nau.at.clone().lerp(nau.pos(t), 0.7), 3.4],
      [smooth(10.2, 11.2, t) * (1 - smooth(15.6, 17.4, t)), poly.pos(t), 3.1],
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
  const light = (t) => (0.28 + 0.72 * smooth(kabu.done - 0.5, kabu.done + 0.9, t)) * (1 - 0.35 * dip(nau.born, nau.done, t)) * (1 - 0.4 * dip(poly.born, poly.done, t));
  const update = (t) => {
    for (const a of actors) a.update(t);
  };
  return stage.run({ view, light, update });
}
