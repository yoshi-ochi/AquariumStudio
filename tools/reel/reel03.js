/**
 * Day 2 のリール「新しい仲間：ナンヨウハギ・ツノダシ」（台本は docs/sns/reel-03.md）のコマを作る。
 * 光が集まってナンヨウハギが生まれ、続いてツノダシが生まれる。水槽は1本目の完成形（凹型）。
 *
 * 使い方（開発サーバーで http://localhost:5173/privacy.html を開き、コンソールから。受け取り側は1本目と同じ）：
 *   const { createReel } = await import('/tools/reel/reel03.js');
 *   const reel = createReel();
 *   await reel.still(2.4, 'birth');      // 確認用の1枚
 *   await reel.capture();                // 全コマ（30コマ/秒 × 18秒）
 */
import * as THREE from 'three';
import { createStage, orbitCam, smooth, FPS } from './reelStage.js';
import { createActor } from './reelActor.js';

export { FPS };
export const DURATION = 18;
const TH = 1.9; // レイアウトを組んだ向き
const S = Math.sin(TH);
const C = Math.cos(TH);

const CAPTIONS = [
  [0.3, 2.6, '新しい仲間'],
  [2.8, 4.6, 'ナンヨウハギ'],
  [4.8, 7.5, '尾の付け根に、するどいトゲ'],
  [7.9, 9.7, 'もう1種、ツノダシ'],
  [9.9, 12.4, '長くのびた背びれが、目じるし'],
  [12.6, 15.5, 'じつは、ナンヨウハギに近い仲間'],
  [15.9, 17.7, 'あなたの水槽にも、この2種を。'],
];

export function createReel() {
  const stage = createStage({ tank: 'round', layout: 'valley', duration: DURATION, captions: CAPTIONS, tagline: [16.2, 17.7] });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // 谷の上を横長の輪で回る（岩の山より上）
  const loop = (ru, rv, y, w, a0, bob) => (t) => {
    const a = a0 + w * t;
    return at(ru * Math.cos(a), rv * Math.sin(a), y + bob * Math.sin(0.8 * a));
  };
  const hagi = createActor(stage, { id: 'nanyouhagi', sc: 3.6, born: 0.5, at: at(0.02, 0, 0.74), path: loop(0.3, 0.13, 0.56, 0.85, 0.3, 0.07), face: TH, n: 320, spread: 0.95, seed: 7 });
  const tsuno = createActor(stage, { id: 'tsunodashi', sc: 2.7, born: 6.5, birth: 1.9, at: at(0.16, 0.05, 0.66), path: loop(0.27, 0.12, 0.44, -0.7, 5.0, 0.05), face: TH, n: 200, spread: 0.6, seed: 20, join: 1.8 });

  const WIDE = new THREE.Vector3(0, 0.8, 0);
  // 全体 → ナンヨウハギの誕生 → 追う → ツノダシの誕生 → 追う → 2匹 → 全体
  const view = (t) => {
    const shots = [
      [1 - smooth(3.0, 4.6, t), hagi.at, 1.75],
      [smooth(4.2, 5.4, t) * (1 - smooth(6.6, 7.4, t)), hagi.pos(t), 2.5],
      [smooth(6.6, 7.4, t) * (1 - smooth(9.3, 10.1, t)), tsuno.at, 2.3],
      [smooth(9.4, 10.2, t) * (1 - smooth(12.2, 13.2, t)), tsuno.pos(t), 2.5],
      [smooth(12.4, 13.4, t) * (1 - smooth(15.4, 17.2, t)), hagi.pos(t).lerp(tsuno.pos(t), 0.5), 1.5],
    ];
    const target = WIDE.clone();
    let dist = 6.55;
    for (const [w, p, z] of shots) {
      target.add(p.clone().sub(WIDE).multiplyScalar(0.78 * w));
      dist -= z * w;
    }
    return orbitCam(target, TH - 0.16 + 0.018 * t, 0.3, dist);
  };
  // 1匹目が生まれる間は暗く。2匹目のときは少しだけ落とす
  const light = (t) => (0.28 + 0.72 * smooth(hagi.done - 0.5, hagi.done + 0.9, t)) * (1 - 0.4 * smooth(tsuno.born, tsuno.born + 0.5, t) * (1 - smooth(tsuno.done - 0.3, tsuno.done + 0.7, t)));
  const update = (t) => {
    hagi.update(t);
    tsuno.update(t);
  };
  return stage.run({ view, light, update });
}
