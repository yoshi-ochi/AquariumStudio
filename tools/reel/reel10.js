/**
 * Day 9 のリール「淡水魚がやってきた：ピラルク・ポルカドットスティングレイ・ピラニア」（台本は docs/sns/reel-09.md）のコマを作る。
 * 水槽は円形水槽のアマゾン川のレイアウト（流木と水草）。ピラルクは水面へ上がって空気を吸い（ゲームの行動 breathe と同じ）、\n * エイは砂の上を進み、ピラニアは5尾の群れ。大きさは実物の比ではない（ピラルクは小さく見せている）。
 *
 * 使い方（開発サーバー dev-reel で /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel10.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d9/');           // 全コマ（30コマ/秒 × 20秒）
 * 表紙用のコマ（3種が1枚に入る構図・文字なし）：
 *   await createReel({ cover: true }).still(15.0, 'cover/raw.jpg', []);
 */
import * as THREE from 'three';
import { createStage, orbitCam, smooth, FPS } from './reelStage.js';
import { createActor } from './reelActor.js';

export { FPS };
export const DURATION = 20;
const TH = 1.9; // レイアウトを組んだ向き
const S = Math.sin(TH);
const C = Math.cos(TH);
const PIRANHA = 5;

const CAPTIONS = [
  [0.3, 2.4, '淡水魚が、やってきた'],
  [2.6, 4.2, 'ピラルク'],
  [4.4, 6.8, '水面で、空気を吸う魚'],
  [7.4, 8.9, 'ポルカドットスティングレイ'],
  [9.1, 11.4, '川でくらす、水玉のエイ'],
  [12.0, 13.4, 'ピラニア'],
  [13.6, 16.0, 'じつは、用心ぶかい魚'],
  [16.4, 19.6, '大河の魚も、あなたの水槽に。'],
];

export function createReel({ cover = false } = {}) {
  const stage = createStage({ tank: 'round', layout: 'amazon', duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // だ円の道：w が負なら手前を右へ進む（生まれた向きと同じ）
  const loop = (ru, rv, y, w, a0, bob) => (t) => {
    const a = a0 + w * t;
    return at(ru * Math.cos(a), rv * Math.sin(a), y + bob * Math.sin(0.8 * a));
  };
  const TOP = stage.interior.waterTop - F; // 水面の高さ（砂から）
  // ピラルク：中ほどをゆっくり回り、5〜6.5秒に水面へ上がって空気を吸う
  const gulp = (t) => smooth(4.6, 5.5, t) * (1 - smooth(5.9, 6.9, t));
  const A0 = 0.62;
  const araLoop = loop(0.3, 0.14, A0, -0.34, 3.9, 0.02);
  const ara = createActor(stage, {
    id: 'arapaima', sc: 0.24, face: TH, sway: 0.03, born: 0.5, birth: 2.0, at: at(-0.08, 0.08, A0), n: 340, spread: 1.0, seed: 7, join: 2.4,
    path: (t) => araLoop(t).add(new THREE.Vector3(0, (TOP - 0.06 - A0) * gulp(t) - 0.12 * smooth(6.6, 8.2, t), 0)), // 吸ったあとは少し下の層へ（字幕に重ねない）
    pitch: (t) => 0.3 * (smooth(4.5, 5.2, t) - smooth(5.5, 6.0, t)) - 0.22 * (smooth(5.9, 6.3, t) - smooth(6.5, 7.0, t)),
  });
  // ポルカドットスティングレイ：流木のない右手前の砂の上を、背中の水玉を見せて進む
  const ray = createActor(stage, { id: 'polkadot', sc: 0.6, face: TH, sway: 0.02, roll: 0.75, born: 6.0, birth: 1.8, at: at(0.06, 0.3, 0.12), path: (t) => at(0.1 + 0.16 * Math.cos(6.0 - 0.3 * t), 0.2 + 0.09 * Math.sin(6.0 - 0.3 * t), 0.09 + 0.012 * Math.sin(0.7 * t)), n: 240, spread: 0.7, seed: 23, join: 2.4 });
  // ピラニア：5尾の群れ。中ほどの高さを、前後・内外・上下にずれて回る
  const school = Array.from({ length: PIRANHA }, (_, i) => {
    const lag = [0, 0.3, 0.55, 0.85, 1.1][i];
    const lat = [0, 0.05, -0.05, 0.03, -0.03][i];
    const up = [0, 0.09, -0.07, -0.02, 0.1][i];
    const path = (t) => {
      const a = 5.6 - 0.62 * t + lag + 0.06 * Math.sin(0.9 * t + i * 2.1);
      return at((0.34 + lat) * Math.cos(a), (0.17 + 0.6 * lat) * Math.sin(a), 0.38 + up + 0.03 * Math.sin(0.8 * a + i));
    };
    const born = 10.6 + 0.25 * i;
    return createActor(stage, { id: 'piranha', sc: 0.78 - 0.04 * (i % 3), face: TH, sway: 0.02, born, birth: 1.5, at: at(-0.26 + 0.13 * i, 0.26 - 0.03 * i, 0.38 + up), path, n: 120, spread: 0.5, seed: 60 + i * 5, join: 1.8 });
  });
  const pack = (t) => school.reduce((v, f) => v.add(f.pos(t)), new THREE.Vector3()).multiplyScalar(1 / PIRANHA);

  const WIDE = new THREE.Vector3(0, 0.8, 0);
  // 全体 → ピラルクの誕生 → 水面まで追う → エイ → ピラニアの群れ → 全体
  const view = (t) => {
    if (cover) return orbitCam(ara.pos(t).lerp(pack(t), 0.5).setY(0.72), TH - 0.16 + 0.018 * t, 0.3, 4.9);
    const shots = [
      [1 - smooth(2.8, 4.4, t), ara.at, 2.0],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.9, 6.9, t)), ara.pos(t), 2.6],
      [smooth(5.9, 6.9, t) * (1 - smooth(10.2, 11.2, t)), ray.at.clone().lerp(ray.pos(t), 0.7), 3.0],
      [smooth(10.2, 11.2, t) * (1 - smooth(15.6, 17.4, t)), pack(t), 3.0],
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
  const light = (t) => (0.28 + 0.72 * smooth(ara.done - 0.5, ara.done + 0.9, t)) * (1 - 0.35 * dip(ray.born, ray.done, t)) * (1 - 0.4 * dip(10.6, 12.6, t));
  const update = (t) => {
    ara.update(t);
    ray.update(t);
    for (const f of school) f.update(t);
  };
  return stage.run({ view, light, update });
}
