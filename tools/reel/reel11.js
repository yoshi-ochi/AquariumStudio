/**
 * Day 10 のリール「川の魚：ヤマメ・アマゴ・オイカワ」（台本は docs/sns/reel-09.md）のコマを作る。
 * 水槽は円形水槽の渓流のレイアウト（石組みと玉石）。ヤマメとアマゴは流れに向かうように中ほどを回り、\n * オイカワは4尾の群れで上の層を回る。大きさは実物の比ではない。
 *
 * 使い方（開発サーバー dev-reel で /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/reel11.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('d10/');           // 全コマ（30コマ/秒 × 20秒）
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
const OIKAWA = 4;

const CAPTIONS = [
  [0.3, 2.4, '日本の川の、新しい仲間'],
  [2.6, 4.2, 'ヤマメ'],
  [4.4, 6.8, '海へ下ると、サクラマスに'],
  [7.4, 8.9, 'アマゴ'],
  [9.1, 11.4, '朱色の点が、ヤマメとのちがい'],
  [12.0, 13.4, 'オイカワ'],
  [13.6, 16.0, 'オスは夏、青と赤に色づく'],
  [16.4, 19.6, '川の魚たちも、あなたの水槽に。'],
];

export function createReel({ cover = false } = {}) {
  const stage = createStage({ tank: 'round', layout: 'stream', duration: DURATION, captions: CAPTIONS, tagline: [16.8, 19.6] });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // だ円の道：w が負なら手前を右へ進む（生まれた向きと同じ）
  const loop = (ru, rv, y, w, a0, bob) => (t) => {
    const a = a0 + w * t;
    return at(ru * Math.cos(a), rv * Math.sin(a), y + bob * Math.sin(0.8 * a));
  };
  const base = { face: TH, sway: 0.03 };
  // ヤマメとアマゴは見分けやすいよう高さを分ける。寄りの場面で体の横が見えるよう、手前を横切る時刻を合わせてある
  const yama = createActor(stage, { ...base, id: 'yamame', sc: 1.25, born: 0.5, birth: 2.0, at: at(-0.1, 0.1, 0.56), path: loop(0.33, 0.17, 0.56, -0.55, 4.4, 0.03), n: 300, spread: 0.9, seed: 7, join: 2.4 });
  const ama = createActor(stage, { ...base, id: 'amago', sc: 1.25, born: 6.0, birth: 1.8, at: at(-0.14, 0.3, 0.36), path: loop(0.36, 0.2, 0.36, -0.6, 7.0, 0.03), n: 220, spread: 0.7, seed: 23, join: 2.0 });
  // オイカワ：4尾の群れ。上の層を、前後・内外・上下にずれて回る
  const school = Array.from({ length: OIKAWA }, (_, i) => {
    const lag = [0, 0.32, 0.6, 0.9][i];
    const lat = [0, 0.05, -0.05, 0.03][i];
    const up = [0, 0.08, -0.07, 0.05][i];
    const path = (t) => {
      const a = 5.6 - 0.62 * t + lag + 0.06 * Math.sin(0.9 * t + i * 2.1);
      return at((0.34 + lat) * Math.cos(a), (0.17 + 0.6 * lat) * Math.sin(a), 0.74 + up + 0.03 * Math.sin(0.8 * a + i));
    };
    const born = 10.6 + 0.25 * i;
    return createActor(stage, { ...base, id: 'oikawa', sc: 1.6 - 0.08 * (i % 3), born, birth: 1.5, at: at(-0.24 + 0.15 * i, 0.26 - 0.03 * i, 0.74 + up), path, n: 120, spread: 0.5, seed: 60 + i * 5, join: 1.8 });
  });
  const pack = (t) => school.reduce((v, f) => v.add(f.pos(t)), new THREE.Vector3()).multiplyScalar(1 / OIKAWA);

  const WIDE = new THREE.Vector3(0, 0.8, 0);
  // 全体 → ヤマメの誕生 → 追う → アマゴ → オイカワの群れ → 全体
  const view = (t) => {
    if (cover) return orbitCam(yama.pos(t).add(ama.pos(t)).add(pack(t)).multiplyScalar(1 / 3).setY(0.8), TH - 0.16 + 0.018 * t, 0.3, 4.6);
    const shots = [
      [1 - smooth(2.8, 4.4, t), yama.at, 2.2],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), yama.pos(t), 3.4],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.2, 11.2, t)), ama.at.clone().lerp(ama.pos(t), 0.7), 3.4],
      [smooth(10.2, 11.2, t) * (1 - smooth(15.6, 17.4, t)), pack(t), 3.1],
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
  const light = (t) => (0.28 + 0.72 * smooth(yama.done - 0.5, yama.done + 0.9, t)) * (1 - 0.35 * dip(ama.born, ama.done, t)) * (1 - 0.4 * dip(10.6, 12.6, t));
  const update = (t) => {
    yama.update(t);
    ama.update(t);
    for (const f of school) f.update(t);
  };
  return stage.run({ view, light, update });
}
