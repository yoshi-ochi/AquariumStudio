/**
 * Day 3 のリール「新しい仲間：オニイトマキエイ・サンマ・マンボウ」（台本は docs/sns/reel-03.md）のコマを作る。
 * 外洋の3種を、砂だけの大きな円形水槽（直径6m・高さ6m の建造水槽）で順に生まれさせる。
 *
 * 使い方（開発サーバーで http://localhost:5173/privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel04.js');
 *   const reel = createReel();
 *   await reel.still(2.4, 'birth');      // 確認用の1枚
 *   await reel.capture();                // 全コマ（30コマ/秒 × 20秒）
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
const SANMA = 16;

const CAPTIONS = [
  [0.3, 2.4, '新しい仲間'],
  [2.6, 4.2, 'オニイトマキエイ'],
  [4.4, 6.8, '世界最大級のエイ'],
  [7.4, 8.9, 'サンマ'],
  [9.1, 11.4, '群れで、北の海を旅する'],
  [12.0, 13.4, 'マンボウ'],
  [13.6, 16.0, '尾びれがなく、舵びれで泳ぐ'],
  [16.4, 19.6, '外洋の3種も、あなたの水槽に。'],
];

export function createReel() {
  const stage = createStage({ tank: { shape: 'cylinder', w: 600, h: 600, d: 600 }, layout: null, k: K, duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  const loop = (ru, rv, y, w, a0, bob) => (t) => {
    const a = a0 + w * t;
    return at(ru * Math.cos(a), rv * Math.sin(a), y + bob * Math.sin(0.8 * a));
  };
  const big = { face: TH, size: 0.2, sway: 0.2 };
  const manta = createActor(stage, { ...big, id: 'manta', roll: 0.8, sc: 0.7, born: 0.4, birth: 2.0, at: at(0, 0, 3.3), path: loop(1.5, 0.8, 3.2, 0.42, 0.2, 0.35), n: 340, spread: 3.6, seed: 7, join: 2.6 });
  // サンマは群れ：隊列にしない。群れの中心が速さを変えながら回り、1匹ずつ前後・内外・上下の位置がゆっくり入れ替わる
  let seed = 4321;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const lead = (t) => 1.1 + 0.6 * t + 0.22 * Math.sin(0.41 * t) + 0.1 * Math.sin(0.93 * t + 1); // 群れの先頭の角度
  const sanma = Array.from({ length: SANMA }, (_, i) => {
    const f = { lag: 0.05 + 0.5 * rnd(), lat: (rnd() - 0.5) * 0.9, up: (rnd() - 0.5) * 0.7, p1: rnd() * 6.3, p2: rnd() * 6.3, p3: rnd() * 6.3, w: 0.5 + 0.5 * rnd() };
    const path = (t) => {
      const a = lead(t) - f.lag - 0.09 * Math.sin(f.w * t + f.p1) - 0.04 * Math.sin(2.3 * f.w * t + f.p2);
      const lat = f.lat + 0.22 * Math.sin(0.6 * f.w * t + f.p2) + 0.08 * Math.sin(1.7 * t + f.p3);
      const up = f.up + 0.16 * Math.sin(0.5 * f.w * t + f.p3) + 0.06 * Math.sin(1.3 * t + f.p1);
      return at((1.95 + lat) * Math.cos(a), (1.15 + 0.6 * lat) * Math.sin(a), 4.35 + up + 0.2 * Math.sin(0.8 * a));
    };
    const born = 6.0 + 0.9 * rnd();
    return createActor(stage, { ...big, id: 'sanma', sc: 2.6, born, birth: 1.4, at: path(born + 1.4).add(new THREE.Vector3((rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.5)), path, n: 36, spread: 1.2, seed: 30 + i * 3, join: 1.3, sway: 0.05 });
  });
  const mola = createActor(stage, { ...big, id: 'mola', sc: 1.0, born: 10.4, birth: 1.7, at: at(-0.3, 0.2, 1.75), path: loop(1.1, 0.6, 1.7, -0.3, 2.9, 0.2), n: 240, spread: 2.6, seed: 90, join: 2.4 });

  const WIDE = new THREE.Vector3(0, F + 2.75, 0);
  const school = (t) => sanma.reduce((v, f) => v.add(f.pos(t)), new THREE.Vector3()).multiplyScalar(1 / SANMA);
  // 全体 → エイの誕生 → 追う → サンマ → マンボウ → 全体
  const view = (t) => {
    const shots = [
      [1 - smooth(2.8, 4.4, t), manta.at, 2.2],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), manta.pos(t), 2.6],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.0, 11.0, t)), school(t), 3.2],
      [smooth(10.0, 11.0, t) * (1 - smooth(15.6, 17.4, t)), mola.at.clone().lerp(mola.pos(t), 0.6), 3.0],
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
  const light = (t) => (0.28 + 0.72 * smooth(manta.done - 0.5, manta.done + 0.9, t)) * (1 - 0.35 * dip(6.0, 7.6, t)) * (1 - 0.4 * dip(mola.born, mola.done, t));
  const update = (t) => {
    manta.update(t);
    for (const s of sanma) s.update(t);
    mola.update(t);
  };
  return stage.run({ view, light, update });
}
