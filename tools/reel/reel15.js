/**
 * Day 14 のリール「オスが卵を守る、タツノオトシゴの仲間：リーフィーシードラゴン・ウィーディーシードラゴン・タツノオトシゴ」
 * （台本は docs/sns/reel-14.md）のコマを作る。
 * 水槽は円形水槽の「海藻の森」（reel01Layouts.js の kelp）。カメラ・照明・字幕の出し方は Day 8〜12 と同じ。
 * シードラゴンの2種は中ほどをゆっくり漂い、タツノオトシゴは手前のアマモのそばで立ったまま揺れる
 * （ゲームの泳ぎ方 behaviorData.js の wander・cling）。大きさは実物の比ではない。
 * 終わりの字幕は、生き物を追加する動画に共通の「ほしい生き物、コメントで募集中」（docs/areas/sns.md の決まりごと）。
 *
 * 使い方（開発サーバーで /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel15.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d14/');           // 全コマ（30コマ/秒 × 20秒）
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
  [0.3, 2.4, '海藻の森の、新しい仲間'],
  [2.6, 4.2, 'リーフィーシードラゴン'],
  [4.4, 6.8, '葉のかざりは、かくれるため'],
  [7.4, 8.9, 'ウィーディーシードラゴン'],
  [9.1, 11.4, 'オスが、尾に卵をつけて守る'],
  [12.0, 13.4, 'タツノオトシゴ'],
  [13.6, 16.0, 'オスが、おなかの袋で卵を守る'],
  [16.4, 19.6, 'ほしい生き物、コメントで募集中'],
];

export function createReel({ cover = false } = {}) {
  const stage = createStage({ tank: 'round', layout: 'kelp', duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // 漂う道：ゆっくり右へ流れながら、上下に小さく揺れる。体の向きは道から決めず、横を見せたまま少し振る（turn）
  const drift = (u0, v, y, speed, t0, ph) => (t) => at(u0 + speed * Math.max(0, t - t0), v + 0.01 * Math.sin(0.37 * t + ph), y + 0.02 * Math.sin(0.6 * t + ph));
  const float = (ph) => ({ turn: (t) => 0.16 * Math.sin(0.33 * t + ph), pitch: (t) => 0.07 * Math.sin(0.5 * t + ph) });
  const base = { face: TH, sway: 0.02 };
  // リーフィーシードラゴン：左の中ほどを、右へ漂う
  const leafy = createActor(stage, { ...base, ...float(0), id: 'leafysea', sc: 1.25, born: 0.5, birth: 2.0, at: at(-0.24, 0.14, 0.46), path: drift(-0.24, 0.14, 0.46, 0.008, 3, 0), n: 320, spread: 0.9, seed: 7, join: 2.4 });
  // ウィーディーシードラゴン：右の少し高い所を、右へ漂う（表紙では題と募集の札に重ならないよう、少し下げる）
  const WY = cover ? 0.57 : 0.68;
  const weedy = createActor(stage, { ...base, ...float(2), id: 'weedysea', sc: 1.05, born: 6.0, birth: 1.8, at: at(0.1, 0.08, WY), path: drift(0.1, 0.08, WY, 0.008, 8.4, 2), n: 240, spread: 0.7, seed: 23, join: 2.0 });
  // タツノオトシゴ：手前のアマモのそばで、立ったまま揺れる（向きは道から決めない）
  const T0 = [0.2, 0.35, 0.15];
  const tatsu = createActor(stage, {
    ...base, id: 'tatsu', sc: 2.6, born: 10.6, birth: 1.8, at: at(...T0), n: 220, spread: 0.6, seed: 41, join: 2.0, sway: 0.012,
    path: (t) => at(T0[0] + 0.012 * Math.sin(0.5 * t), T0[1], T0[2] + 0.012 * Math.sin(0.7 * t)),
    turn: (t) => 0.2 * Math.sin(0.4 * (t - 11)),
  });
  const actors = [leafy, weedy, tatsu];

  const WIDE = new THREE.Vector3(0, 0.8, 0);
  // 全体 → リーフィーの誕生 → 寄る → ウィーディー → タツノオトシゴ → 全体
  const view = (t) => {
    if (cover) return orbitCam(leafy.pos(t).add(weedy.pos(t)).add(tatsu.pos(t)).multiplyScalar(1 / 3).setY(0.7), TH - 0.16 + 0.018 * t, 0.3, 4.0);
    const shots = [
      [1 - smooth(2.8, 4.4, t), leafy.at, 2.2],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), leafy.pos(t), 3.4],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.2, 11.2, t)), weedy.at.clone().lerp(weedy.pos(t), 0.7), 3.3],
      [smooth(10.2, 11.2, t) * (1 - smooth(15.6, 17.4, t)), tatsu.pos(t), 3.7],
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
  const light = (t) => (0.28 + 0.72 * smooth(leafy.done - 0.5, leafy.done + 0.9, t)) * (1 - 0.35 * dip(weedy.born, weedy.done, t)) * (1 - 0.4 * dip(tatsu.born, tatsu.done, t));
  const update = (t) => {
    for (const a of actors) a.update(t);
  };
  return stage.run({ view, light, update });
}
