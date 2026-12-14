/**
 * Day 11 のリール「クラゲ：ミズクラゲ・サカサクラゲ・カツオノエボシ」（台本は docs/sns/reel-12.md）のコマを作る。
 * 水槽は砂だけの円形水槽。クラゲは体を立てたまま、傘の拍動（ゲームと同じシェーダー）でゆっくりただよう。
 * ミズクラゲは3匹、サカサクラゲは手前の砂の上、カツオノエボシは水面近く。大きさは実物の比ではない。
 *
 * 使い方（開発サーバー dev-reel で /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel12.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d11/');           // 全コマ（30コマ/秒 × 20秒）
 * 表紙用のコマ（3種が1枚に入る構図・文字なし）：
 *   await createReel({ cover: true }).still(15.0, 'cover/raw.jpg', []);
 */
import * as THREE from 'three';
import { createStage, orbitCam, smooth, FPS } from './reelStage.js';
import { createActor } from './reelActor.js';

export { FPS };
export const DURATION = 20;
const TH = 0.3; // カメラの向き
const S = Math.sin(TH);
const C = Math.cos(TH);

const CAPTIONS = [
  [0.3, 2.4, 'クラゲの、新しい仲間'],
  [2.6, 4.2, 'ミズクラゲ'],
  [4.4, 6.8, '傘を縮めて、ゆっくり進む'],
  [7.4, 8.9, 'サカサクラゲ'],
  [9.1, 11.4, 'さかさまに寝て、\n日の光をあびる'],
  [12.0, 13.4, 'カツオノエボシ'],
  [13.6, 16.0, '1匹に見えて、\nじつはたくさんの集まり'],
  [16.4, 19.6, 'ただよう仲間も、あなたの水槽に。'],
];

export function createReel({ cover = false } = {}) {
  const stage = createStage({ tank: 'round', layout: null, duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // ゆっくり漂う道：中心 (u, v, y) のまわりを小さく回り、上下にゆれる
  const drift = (u, v, y, ru, rv, ry, w, a0) => (t) => {
    const a = a0 + w * t;
    return at(u + ru * Math.cos(a), v + rv * Math.sin(a), y + ry * Math.sin(1.7 * a));
  };
  const upright = () => 0; // 体を立てたまま（進む向きに傾けない）
  const base = { face: TH, sway: 0.02, turn: upright };
  // ミズクラゲ：1匹目が主役。あとの2匹は奥で少し遅れて生まれる
  const jelly = [
    createActor(stage, { ...base, id: 'mizukurage', sc: 1.6, born: 0.5, birth: 2.0, at: at(-0.02, 0.1, 0.5), path: drift(-0.02, 0.1, 0.52, 0.1, 0.04, 0.04, 0.22, 3.2), n: 260, spread: 0.45, seed: 7, join: 2.4 }),
    createActor(stage, { ...base, id: 'mizukurage', sc: 1.25, born: 3.6, birth: 1.6, at: at(-0.3, -0.22, 0.66), path: drift(-0.3, -0.22, 0.66, 0.05, 0.03, 0.04, 0.25, 1.0), n: 120, spread: 0.3, seed: 11, join: 2.0 }),
    createActor(stage, { ...base, id: 'mizukurage', sc: 1.1, born: 4.1, birth: 1.6, at: at(0.3, -0.18, 0.38), path: drift(0.3, -0.18, 0.38, 0.04, 0.03, 0.04, 0.28, 2.2), n: 120, spread: 0.3, seed: 17, join: 2.0 }),
  ];
  // サカサクラゲ：右手前の砂の上でじっとする（拍動だけ）
  const SAKA = at(0.18, 0.28, 0.02);
  const saka = createActor(stage, { ...base, id: 'sakasakurage', sc: 2.2, born: 6.0, birth: 1.8, at: SAKA, path: () => SAKA.clone(), n: 200, spread: 0.35, seed: 23, join: 1.0, sway: 0 });
  // カツオノエボシ：浮き袋を水面から少し出し、風に流されるように右へゆっくり
  const EY = 0.74;
  const eboshi = createActor(stage, { ...base, id: 'katsuonoeboshi', sc: 1.3, born: 10.6, birth: 1.8, at: at(-0.14, 0.05, EY), path: (t) => at(-0.14 + 0.025 * Math.max(0, t - 12.4), 0.05 + 0.02 * Math.sin(0.5 * t), EY + 0.006 * Math.sin(1.3 * t)), n: 220, spread: 0.4, seed: 41, join: 2.0, sway: 0.01, turn: (t) => 0.15 * Math.sin(0.4 * t) });
  const actors = [...jelly, saka, eboshi];

  const WIDE = new THREE.Vector3(0, F + 0.5, 0);
  // 全体 → ミズクラゲの誕生 → 寄り → サカサクラゲ → カツオノエボシ → 全体
  const view = (t) => {
    if (cover) return orbitCam(WIDE.clone().setY(F + 0.72), TH + 0.012 * t, 0.12, 5.1);
    // [重み, 見る点, 寄る距離, 見下ろす角度]：ミズクラゲは傘の上の輪が見えるよう、サカサクラゲは上から見る
    const shots = [
      [1 - smooth(2.8, 4.4, t), jelly[0].at, 2.4, 0.3],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), jelly[0].pos(t), 2.7, 0.5],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.2, 11.2, t)), SAKA.clone().setY(F + 0.05), 2.9, 0.55],
      [smooth(10.2, 11.2, t) * (1 - smooth(15.6, 17.4, t)), eboshi.pos(t).setY(F + EY + 0.24), 2.4, 0.1],
    ];
    const target = WIDE.clone();
    let dist = 4.6;
    let el = 0.2;
    for (const [w, p, z, e] of shots) {
      target.add(p.clone().sub(WIDE).multiplyScalar(0.85 * w));
      dist -= z * w;
      el += (e - 0.2) * w;
    }
    return orbitCam(target, TH + 0.012 * t, el, dist);
  };
  const dip = (a, b, t) => smooth(a, a + 0.5, t) * (1 - smooth(b - 0.3, b + 0.7, t));
  // クラゲの展示らしく、ほかの回より少し暗くする
  const light = (t) => 0.85 * (0.28 + 0.72 * smooth(jelly[0].done - 0.5, jelly[0].done + 0.9, t)) * (1 - 0.35 * dip(saka.born, saka.done, t)) * (1 - 0.35 * dip(eboshi.born, eboshi.done, t));
  const update = (t) => {
    for (const a of actors) a.update(t);
  };
  return stage.run({ view, light, update });
}
