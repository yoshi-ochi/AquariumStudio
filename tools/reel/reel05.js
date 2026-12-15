/**
 * Day 4 のリール「深海から仲間がやってきた：リュウグウノツカイ・シーラカンス」（台本は docs/sns/reel-05.md）のコマを作る。
 * 砂だけの大きな円形水槽（直径6m・高さ6m の建造水槽）。リュウグウノツカイは横向きに生まれてから頭を上げて立ち泳ぎ、
 * シーラカンスは底の近くをゆっくり回り、途中で頭を下げて逆立ちする（どちらもゲームの泳ぎ方 behaviorData.js と同じ姿勢）。
 *
 * 使い方（開発サーバーで /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel05.js');
 *   const reel = createReel();
 *   await reel.still(5.5, 'stand');      // 確認用の1枚
 *   await reel.capture('d4/');           // 全コマ（30コマ/秒 × 20秒）
 * 表紙用のコマ（2種が1枚に入る引きの構図・文字なし）：
 *   await createReel({ cover: true }).still(11.6, 'cover/raw.jpg', []);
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
const HEADSTAND = [13.3, 16.0]; // シーラカンスが逆立ちする秒

const CAPTIONS = [
  [0.3, 2.4, '新しい仲間'],
  [2.6, 4.3, 'リュウグウノツカイ'],
  [4.5, 7.6, '頭を上に、立って泳ぐ'],
  [8.8, 10.4, 'シーラカンス'],
  [10.6, 13.0, '「生きた化石」とよばれる魚'],
  [13.3, 16.0, 'ときどき、逆立ちをする'],
  [16.4, 19.6, '深海の2種も、あなたの水槽に。'],
];

export function createReel({ cover = false } = {}) {
  const stage = createStage({ tank: { shape: 'cylinder', w: 600, h: 600, d: 600 }, layout: null, k: K, duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  const big = { face: TH, size: 0.2 };

  // リュウグウノツカイ：体の横を見せて生まれ、頭を上げて立つ。その場でゆっくり漂い、少しずつ向きを変える
  const R0 = at(-0.5, 0, 3.0);
  const stand = (t) => 1.42 * smooth(3.0, 5.2, t);
  const ryugu = createActor(stage, {
    ...big, id: 'ryugu', sc: 1.05, born: 0.4, birth: 2.0, at: R0, n: 340, spread: 3.4, seed: 7, join: 3.0, sway: 0.12,
    // シーラカンスの場面の間に、左の奥へ下がる（寄りの画面と字幕にかからない）
    path: (t) => {
      if (cover) return at(-1.15, -0.3, 2.7); // 表紙ではシーラカンスの近くに寄せる
      const back = smooth(7.0, 9.8, t);
      return at(-0.5 - 1.45 * back + 0.1 * Math.sin(0.5 * t), -0.6 * back + 0.1 * Math.sin(0.37 * t), 3.0 + 0.25 * back + 0.16 * Math.sin(0.6 * t));
    },
    pitch: stand,
    turn: (t) => 0.1 * Math.sin(0.3 * (t - 2.4)),
  });

  // シーラカンス：底の近くを大きくゆっくり回る。逆立ちの間は進みをゆるめ、手前（体の横が見える所）で逆立ちする
  const slow = (t) => t - 1.3 * smooth(HEADSTAND[0] - 0.6, HEADSTAND[1] + 0.2, t);
  const coelPath = (t) => {
    const a = 5.53 - 0.3 * slow(t);
    return at(0.8 + 1.1 * Math.cos(a), 0.7 * Math.sin(a), 1.35 + 0.18 * Math.sin(0.8 * a));
  };
  const down = (t) => -1.05 * smooth(HEADSTAND[0] - 0.2, HEADSTAND[0] + 1.0, t) * (1 - smooth(HEADSTAND[1] - 0.6, HEADSTAND[1] + 0.6, t));
  const coel = createActor(stage, { ...big, id: 'seela', sc: 1.25, born: 7.0, birth: 1.8, at: at(0.0, 0.3, 1.45), path: coelPath, n: 260, spread: 2.6, seed: 61, join: 2.4, sway: 0.1, pitch: down });

  const WIDE = new THREE.Vector3(0, F + 2.75, 0);
  // 全体 → リュウグウノツカイの誕生 → 立ち泳ぎ → シーラカンスの誕生 → 追う（逆立ち）→ 全体
  const view = (t) => {
    if (cover) return orbitCam(at(0.1, 0, 3.05), TH + 0.02, 0.24, 3.4 * K); // 題の下に2種が収まる
    const shots = [
      [1 - smooth(2.8, 4.4, t), ryugu.at, 2.1],
      [smooth(4.0, 5.2, t) * (1 - smooth(7.0, 8.0, t)), ryugu.pos(t), 3.1],
      [smooth(7.0, 8.0, t) * (1 - smooth(9.8, 10.8, t)), coel.at, 3.0],
      [smooth(9.8, 10.8, t) * (1 - smooth(15.8, 17.4, t)), coel.pos(t), 3.2],
    ];
    const target = WIDE.clone();
    let dist = 6.55;
    for (const [w, p, z] of shots) {
      target.add(p.clone().sub(WIDE).multiplyScalar(0.78 * w));
      dist -= z * w;
    }
    return orbitCam(target, TH - 0.16 + 0.016 * t, 0.24, dist * K);
  };
  const dip = (a, b, t) => smooth(a, a + 0.5, t) * (1 - smooth(b - 0.3, b + 0.7, t));
  // 深海の2種なので、明るくなったあとも少し抑える
  const light = (t) => 0.88 * (0.28 + 0.72 * smooth(ryugu.done - 0.5, ryugu.done + 0.9, t)) * (1 - 0.42 * dip(coel.born, coel.done, t));
  const update = (t) => {
    ryugu.update(t);
    coel.update(t);
  };
  return stage.run({ view, light, update });
}
