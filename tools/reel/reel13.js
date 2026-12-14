/**
 * Day 12 のリール「古いルーツの3種：カブトガニ・オウムガイ・ポリプテルス」（台本は docs/sns/reel-12.md）のコマを作る。
 * 水槽は砂だけの円形水槽。カブトガニは砂の上を歩き、オウムガイは殻を前にして中ほどを漂い、
 * ポリプテルスは底近くを這うように泳ぐ（ゲームの泳ぎ方 behaviorData.js の walk・wander と同じ高さ）。大きさは実物の比ではない。
 *
 * 使い方（開発サーバー dev-reel で /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel13.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d12/');           // 全コマ（30コマ/秒 × 20秒）
 * 表紙用のコマ（3種が1枚に入る構図・文字なし）：
 *   await createReel({ cover: true }).still(15.0, 'cover/raw.jpg', []);
 */
import * as THREE from 'three';
import { createStage, orbitCam, smooth, FPS } from './reelStage.js';
import { createActor } from './reelActor.js';

export { FPS };
export const DURATION = 20;
const TH = 0.6; // カメラの向き
const S = Math.sin(TH);
const C = Math.cos(TH);

const CAPTIONS = [
  [0.3, 2.4, '恐竜より古い、ルーツをもつ仲間'],
  [2.6, 4.2, 'カブトガニ'],
  [4.4, 6.8, 'カニではなく、\nクモやサソリに近い'],
  [7.4, 8.9, 'オウムガイ'],
  [9.1, 11.4, '殻の部屋の水とガスで、\n浮力を調節する'],
  [12.0, 13.4, 'ポリプテルス'],
  [13.6, 16.0, '肺をもち、\n水面で空気を吸う'],
  [16.4, 19.6, '古い仲間も、あなたの水槽に。'],
];

export function createReel({ cover = false } = {}) {
  const stage = createStage({ tank: 'round', layout: null, duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // だ円の道：w が負なら手前を右へ進む
  const loop = (ru, rv, y, w, a0, bob) => (t) => {
    const a = a0 + w * t;
    return at(ru * Math.cos(a), rv * Math.sin(a), y + bob * Math.sin(0.8 * a));
  };
  const base = { face: TH, sway: 0.02 };
  // カブトガニ：砂の上を手前でゆっくり歩く（上下にゆれない）
  const kabu = createActor(stage, { ...base, id: 'kabutogani', sc: 0.95, born: 0.5, birth: 2.0, at: at(-0.08, 0.16, 0.03), path: loop(0.24, 0.18, 0.012, -0.2, 2.2, 0), n: 300, spread: 0.55, seed: 7, join: 2.4, sway: 0.01 });
  // オウムガイ：中ほどを、殻を前にしてゆっくり漂う
  const nau = createActor(stage, { ...base, id: 'oumugai', sc: 1.5, born: 6.0, birth: 1.8, at: at(0.1, 0.08, 0.46), path: loop(0.26, 0.14, 0.46, 0.24, 0.6, 0.06), n: 220, spread: 0.45, seed: 23, join: 2.0 });
  // ポリプテルス：奥の底近くを這うように泳ぐ
  const poly = createActor(stage, { ...base, id: 'polypterus', sc: 0.7, born: 10.6, birth: 1.8, at: at(-0.05, -0.1, 0.2), path: (t) => loop(0.36, 0.14, 0.2, -0.3, 4.2, 0.02)(t).add(new THREE.Vector3(-0.1 * S, 0, -0.1 * C)), n: 260, spread: 0.55, seed: 41, join: 2.0 });
  const actors = [kabu, nau, poly];

  const WIDE = new THREE.Vector3(0, F + 0.4, 0);
  // 全体 → カブトガニの誕生 → 寄り → オウムガイ → ポリプテルス → 全体
  const view = (t) => {
    if (cover) return orbitCam(WIDE.clone().setY(F + 0.3), TH - 0.1 + 0.012 * t, 0.3, 4.2);
    // [重み, 見る点, 寄る距離, 見下ろす角度]
    const shots = [
      [1 - smooth(2.8, 4.4, t), kabu.at, 2.0, 0.4],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), kabu.pos(t), 2.4, 0.5],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.2, 11.2, t)), nau.at.clone().lerp(nau.pos(t), 0.7), 2.3, 0.15],
      [smooth(10.2, 11.2, t) * (1 - smooth(15.6, 17.4, t)), poly.pos(t), 2.3, 0.3],
    ];
    const target = WIDE.clone();
    let dist = 4.6;
    let el = 0.28;
    for (const [w, p, z, e] of shots) {
      target.add(p.clone().sub(WIDE).multiplyScalar(0.85 * w));
      dist -= z * w;
      el += (e - 0.28) * w;
    }
    return orbitCam(target, TH - 0.1 + 0.012 * t, el, dist);
  };
  const dip = (a, b, t) => smooth(a, a + 0.5, t) * (1 - smooth(b - 0.3, b + 0.7, t));
  const light = (t) => (0.28 + 0.72 * smooth(kabu.done - 0.5, kabu.done + 0.9, t)) * (1 - 0.35 * dip(nau.born, nau.done, t)) * (1 - 0.35 * dip(poly.born, poly.done, t));
  const update = (t) => {
    for (const a of actors) a.update(t);
  };
  return stage.run({ view, light, update });
}
