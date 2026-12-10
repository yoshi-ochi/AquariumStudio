/**
 * Day 5 のリール「新しい仲間：バショウカジキ・クロマグロ・シイラ」（台本は docs/sns/reel-06.md）のコマを作る。
 * 外洋を泳ぎつづける3種を、砂だけの大きな円形水槽（直径6m・高さ6m の建造水槽）で順に生まれさせる。
 *
 * 使い方（開発サーバーで /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel06.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d5/');           // 全コマ（30コマ/秒 × 20秒）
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
const TUNA = 3;

const CAPTIONS = [
  [0.3, 2.4, '新しい仲間'],
  [2.6, 4.2, 'バショウカジキ'],
  [4.4, 6.8, '帆のような、大きな背びれ'],
  [7.4, 8.9, 'クロマグロ'],
  [9.1, 11.4, '泳ぎつづけて、海を旅する'],
  [12.0, 13.4, 'シイラ'],
  [13.6, 16.0, 'オスは、おでこが張り出す'],
  [16.4, 19.6, '外洋の旅人も、あなたの水槽に。'],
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
  // 高さは上からカジキ・シイラ・マグロ。寄りの場面で体の横が見えるよう、手前を横切る時刻を合わせてある
  const sail = createActor(stage, { ...big, id: 'bashou', sc: 0.78, born: 0.4, birth: 2.0, at: at(-0.8, 0.1, 3.6), path: loop(1.75, 0.9, 3.7, -0.5, 4.37, 0.24), n: 340, spread: 3.6, seed: 7, join: 2.6 });
  // クロマグロは3尾の小さな群れ：先頭の少し後ろ・内外・上下にずれて同じ輪を回る
  const tuna = Array.from({ length: TUNA }, (_, i) => {
    const lag = 0.42 * i;
    const lat = [0, 0.34, -0.3][i];
    const up = [0, -0.42, 0.36][i];
    const path = (t) => {
      const a = 2.2 + 0.62 * t - lag + 0.05 * Math.sin(0.7 * t + i * 2.1);
      return at((1.85 + lat) * Math.cos(a), (1.05 + 0.6 * lat) * Math.sin(a), 1.75 + up + 0.18 * Math.sin(0.8 * a));
    };
    const born = 6.0 + 0.35 * i;
    return createActor(stage, { ...big, id: 'kuromaguro', sc: 0.82 - 0.06 * i, born, birth: 1.6, at: at(-0.2 + 0.75 * i - 0.6, 0.25 * (i - 1), 1.8 + up), path, n: 150, spread: 2.2, seed: 40 + i * 5, join: 2.0, sway: 0.08 });
  });
  const mahi = createActor(stage, { ...big, id: 'shiira', sc: 1.25, born: 10.6, birth: 1.7, at: at(-0.6, 0.3, 2.75), path: loop(1.3, 0.75, 2.8, -0.56, 9.69, 0.16), n: 220, spread: 2.4, seed: 90, join: 2.2 });

  const WIDE = new THREE.Vector3(0, F + 2.75, 0);
  const school = (t) => tuna.reduce((v, f) => v.add(f.pos(t)), new THREE.Vector3()).multiplyScalar(1 / TUNA);
  // 全体 → カジキの誕生 → 追う → マグロの群れ → シイラ → 全体
  const view = (t) => {
    if (cover) {
      // 表紙：3種の真ん中を、題の下に収まる高さで見る
      const c = sail.pos(t).add(school(t)).add(mahi.pos(t)).multiplyScalar(1 / 3);
      return orbitCam(new THREE.Vector3(c.x, F + 3.25, c.z), TH - 0.16 + 0.016 * t, 0.24, 3.3 * K);
    }
    const shots = [
      [1 - smooth(2.8, 4.4, t), sail.at, 2.2],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), sail.pos(t), 2.5],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.2, 11.2, t)), school(t), 2.6],
      [smooth(10.2, 11.2, t) * (1 - smooth(15.6, 17.4, t)), mahi.at.clone().lerp(mahi.pos(t), 0.7), 3.3],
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
  const light = (t) => (0.28 + 0.72 * smooth(sail.done - 0.5, sail.done + 0.9, t)) * (1 - 0.35 * dip(6.0, 7.8, t)) * (1 - 0.4 * dip(mahi.born, mahi.done, t));
  const update = (t) => {
    sail.update(t);
    for (const f of tuna) f.update(t);
    mahi.update(t);
  };
  return stage.run({ view, light, update });
}
