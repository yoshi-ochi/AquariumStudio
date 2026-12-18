/**
 * Day 7 のリール「新しい仲間：ニシキフウライウオ・カミソリウオ」（台本は docs/sns/reel-06.md）のコマを作る。
 * 水槽は1本目の完成形（凹型）。2種とも体の横を見せて生まれ、頭を下げて、サンゴたちのそばにただよう
 * （ゲームの泳ぎ方 behaviorData.js の vertical と同じ姿勢）。
 *
 * 使い方（開発サーバーで /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel08.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d7/');           // 全コマ（30コマ/秒 × 20秒）
 * 表紙用のコマ（2種が1枚に入る構図・文字なし）：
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

const CAPTIONS = [
  [0.3, 2.4, '新しい仲間'],
  [2.6, 4.3, 'ニシキフウライウオ'],
  [4.5, 7.6, '頭を下に、ただよう魚'],
  [8.8, 10.4, 'カミソリウオ'],
  [10.6, 13.0, '海草の切れはしに、そっくり'],
  [13.3, 16.0, 'タツノオトシゴに近い仲間'],
  [16.4, 19.6, 'かくれ上手も、あなたの水槽に。'],
];

export function createReel({ cover = false } = {}) {
  const stage = createStage({ tank: 'round', layout: 'valley', duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // その場でただよう道：ゆっくり小さく揺れる
  const hover = (u, v, y, ph) => (t) => at(u + 0.025 * Math.sin(0.5 * t + ph), v + 0.02 * Math.sin(0.37 * t + ph), y + 0.02 * Math.sin(0.6 * t + ph));

  // ニシキフウライウオ：アカヤギのそばで、頭を下に
  const N0 = [0.1, 0.16, 0.7];
  const nishiki = createActor(stage, {
    id: 'nishikifuuraiuo', sc: 3.0, born: 0.5, birth: 2.0, at: at(...N0), face: TH, n: 300, spread: 0.9, seed: 7, join: 2.4, sway: 0.02,
    path: hover(...N0, 0),
    pitch: (t) => -1.1 * smooth(3.0, 5.0, t) + 0.05 * Math.sin(0.9 * t),
    turn: (t) => 0.25 * Math.sin(0.3 * (t - 2.5)),
  });
  // カミソリウオ：手前の砂の上で、葉のようにゆらゆら（緑のイソギンチャクに重ねない）
  const K0 = [-0.02, 0.36, 0.42];
  const kamisori = createActor(stage, {
    id: 'kamisoriuo', sc: 2.6, born: 7.0, birth: 1.8, at: at(...K0), face: TH, n: 220, spread: 0.6, seed: 31, join: 2.2, sway: 0.03,
    path: hover(...K0, 2),
    pitch: (t) => -1.1 * smooth(9.4, 11.2, t) + 0.14 * Math.sin(1.25 * t) * smooth(10.6, 11.6, t),
    turn: (t) => -0.2 + 0.2 * Math.sin(0.4 * (t - 9)),
  });

  const WIDE = new THREE.Vector3(0, 0.8, 0);
  // 全体 → ニシキフウライウオの誕生 → 寄る → カミソリウオの誕生 → 寄る → 2匹 → 全体
  const view = (t) => {
    if (cover) return orbitCam(nishiki.pos(t).lerp(kamisori.pos(t), 0.5).setY(0.78), TH - 0.16 + 0.018 * t, 0.3, 4.6); // 題の下に2種が収まる
    const shots = [
      [1 - smooth(3.0, 4.6, t), nishiki.at, 2.2],
      [smooth(4.2, 5.4, t) * (1 - smooth(6.8, 7.8, t)), nishiki.pos(t), 3.7],
      [smooth(6.8, 7.8, t) * (1 - smooth(9.6, 10.4, t)), kamisori.at, 2.6],
      [smooth(9.8, 10.6, t) * (1 - smooth(12.8, 13.6, t)), kamisori.pos(t), 3.6],
      [smooth(12.8, 13.6, t) * (1 - smooth(15.6, 17.4, t)), nishiki.pos(t).lerp(kamisori.pos(t), 0.5), 2.6],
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
  const light = (t) => (0.28 + 0.72 * smooth(nishiki.done - 0.5, nishiki.done + 0.9, t)) * (1 - 0.4 * smooth(kamisori.born, kamisori.born + 0.5, t) * (1 - smooth(kamisori.done - 0.3, kamisori.done + 0.7, t)));
  const update = (t) => {
    nishiki.update(t);
    kamisori.update(t);
  };
  return stage.run({ view, light, update });
}
