/**
 * Day 8 のリール「新しい仲間：モンガラカワハギ・ムラサメモンガラ・ゴマモンガラ」（台本は docs/sns/reel-09.md）のコマを作る。
 * 水槽は円形水槽の凸型（中央に島）。3種が島のまわりを、高さを変えて回る。大きさは実物の比ではない。
 *
 * 使い方（開発サーバー dev-reel で /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel09.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d8/');           // 全コマ（30コマ/秒 × 20秒）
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

const CAPTIONS = [
  [0.3, 2.4, '新しい仲間'],
  [2.6, 4.2, 'モンガラカワハギ'],
  [4.4, 6.8, '水玉と網目の、派手な模様'],
  [7.4, 8.9, 'ムラサメモンガラ'],
  [9.1, 11.4, '英語の名前は「ピカソ」'],
  [12.0, 13.4, 'ゴマモンガラ'],
  [13.6, 16.0, '巣を守るときは、とても強気'],
  [16.4, 19.6, '個性派たちも、あなたの水槽に。'],
];

export function createReel({ cover = false } = {}) {
  const stage = createStage({ tank: 'round', layout: 'island', duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // だ円の道：w が負なら手前を右へ進む（生まれた向きと同じ）
  const loop = (ru, rv, y, w, a0, bob) => (t) => {
    const a = a0 + w * t;
    return at(ru * Math.cos(a), rv * Math.sin(a), y + bob * Math.sin(0.8 * a));
  };
  const base = { face: TH, sway: 0.03 };
  // 高さは上からモンガラカワハギ・ゴマモンガラ・ムラサメモンガラ。寄りの場面で体の横が見えるよう、手前を横切る時刻を合わせてある
  const mon = createActor(stage, { ...base, id: 'mongara', sc: 0.82, born: 0.5, birth: 2.0, at: at(-0.1, 0.1, 0.74), path: loop(0.33, 0.17, 0.74, -0.55, 4.4, 0.04), n: 320, spread: 0.95, seed: 7, join: 2.4 });
  const mura = createActor(stage, { ...base, id: 'murasame', sc: 0.95, born: 6.0, birth: 1.8, at: at(-0.14, 0.32, 0.34), path: loop(0.36, 0.2, 0.34, -0.6, 7.0, 0.03), n: 220, spread: 0.7, seed: 23, join: 2.0 });
  const goma = createActor(stage, { ...base, id: 'gomamongara', sc: 0.52, born: 10.6, birth: 1.7, at: at(-0.12, 0.22, 0.58), path: loop(0.36, 0.19, 0.58, -0.5, 9.2, 0.04), n: 260, spread: 0.85, seed: 90, join: 2.2 });

  const WIDE = new THREE.Vector3(0, 0.8, 0);
  // 全体 → モンガラカワハギの誕生 → 追う → ムラサメモンガラ → ゴマモンガラ → 全体
  const view = (t) => {
    if (cover) return orbitCam(mon.pos(t).add(mura.pos(t)).add(goma.pos(t)).multiplyScalar(1 / 3).setY(0.8), TH - 0.16 + 0.018 * t, 0.3, 4.6);
    const shots = [
      [1 - smooth(2.8, 4.4, t), mon.at, 2.2],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), mon.pos(t), 3.3],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.2, 11.2, t)), mura.at.clone().lerp(mura.pos(t), 0.7), 3.3],
      [smooth(10.2, 11.2, t) * (1 - smooth(15.6, 17.4, t)), goma.at.clone().lerp(goma.pos(t), 0.7), 3.2],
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
  const light = (t) => (0.28 + 0.72 * smooth(mon.done - 0.5, mon.done + 0.9, t)) * (1 - 0.35 * dip(mura.born, mura.done, t)) * (1 - 0.4 * dip(goma.born, goma.done, t));
  const update = (t) => {
    mon.update(t);
    mura.update(t);
    goma.update(t);
  };
  return stage.run({ view, light, update });
}
