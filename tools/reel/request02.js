/**
 * コメントの要望のリール②「フサギンポとアブラボウズ」（台本は docs/sns/request-02.md）のコマを作る。
 * はじめの3秒はコメントのカード（文面だけの再現。名前とアイコンは出さない）、そのあと2種が光から生まれる。
 * 岩場の魚（フサギンポ）と深海魚（アブラボウズ）を1本の水槽に入れるのは演出。大きさは実物の比ではない。
 *
 * 撮り方：node tools/reel/capture.mjs request02.js <出力フォルダ> [--still 1.5,8,13] [--cover 17]
 */
import * as THREE from 'three';
import { createStage, orbitCam, smooth, FPS, W } from './reelStage.js';
import { createActor } from './reelActor.js';

export { FPS };
export const DURATION = 20;
const TH = 1.9; // レイアウトを組んだ向き
const S = Math.sin(TH);
const C = Math.cos(TH);
const CARD = '/docs/sns/request-02/card.png'; // python tools/reel/commentCard.py で作る（文面だけの再現）

const CAPTIONS = [
  [0.5, 2.6, 'リクエストが、届きました'],
  [3.2, 5.0, '2種とも、追加しました'],
  [5.2, 6.5, 'フサギンポ'],
  [6.7, 9.3, '頭に、枝分かれした\nふさが並ぶ'],
  [10.8, 12.1, 'アブラボウズ'],
  [12.3, 15.9, '大きいもので全長1.8m\n深い海にすむ魚'],
  [16.1, 19.4, '次のリクエストも、コメントで'],
];

export async function createReel({ cover = false } = {}) {
  const card = new Image();
  card.src = CARD;
  await card.decode();
  const stage = createStage({ tank: 'round', layout: 'kelp', skip: ['amamo'], near: 0.4, duration: DURATION, captions: CAPTIONS, tagline: [16.4, 19.4] });
  const { F } = stage;
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // フサギンポ：手前の砂の上を、少しずつ右へ
  const f0 = at(-0.12, 0.27, 0.055);
  const fusa = createActor(stage, { id: 'fusaginpo', sc: 0.9, born: 3.0, birth: 1.8, at: f0, face: TH, sway: 0, seed: 7, n: 300, spread: 0.6, size: 0.04,
    path: (t) => at(-0.12 + 0.008 * Math.max(0, t - 5.1), 0.27, 0.055), turn: (t) => -0.35 - 0.12 * Math.sin(0.5 * t) });
  // アブラボウズ：中ほどを、手前から右へゆっくり泳ぐ
  const oil = createActor(stage, { id: 'aburabouzu', sc: 0.32, born: 9.5, birth: 1.5, at: at(-0.16, 0.1, 0.5), face: TH, sway: 0, seed: 23, n: 300, spread: 0.7, size: 0.045,
    path: (t) => at(-0.16 + 0.03 * Math.max(0, t - 11.2), 0.1, (cover ? 0.42 : 0.5) + 0.012 * Math.sin(0.8 * t)), turn: (t) => -0.2 + 0.1 * Math.sin(0.4 * t) });

  // [秒, 見る点 u, v, y, カメラの向き（正面から）, 仰角, 距離, 画角]
  const CAMS = [
    [0, 0, 0, 0.55, -0.16, 0.26, 5.6, 22],
    [2.8, 0, 0, 0.5, -0.12, 0.26, 5.2, 22],
    [4.6, -0.12, 0.27, 0.1, -0.1, 0.2, 2.3, 16],
    [6.4, -0.06, 0.27, 0.1, 0.0, 0.2, 1.8, 15],
    [8.4, 0.03, 0.28, 0.1, 0.42, 0.22, 1.35, 11],
    [9.5, 0.03, 0.28, 0.1, 0.5, 0.22, 1.3, 11],
    [10.6, -0.12, 0.1, 0.48, 0.0, 0.1, 3.2, 17],
    [15.0, -0.02, 0.1, 0.5, 0.2, 0.08, 2.7, 16],
    [16.6, 0, 0.08, 0.42, 0.0, 0.18, 4.6, 19],
    [20, 0, 0.08, 0.42, 0.06, 0.18, 4.4, 19],
  ];
  const cam = (t) => {
    const n = CAMS.findIndex((k) => k[0] > t);
    const a = CAMS[n < 0 ? CAMS.length - 1 : Math.max(0, n - 1)];
    const b = CAMS[n < 0 ? CAMS.length - 1 : n];
    const k = b[0] > a[0] ? smooth(a[0], b[0], t) : 0;
    return a.map((x, i) => x + (b[i] - x) * k);
  };
  const view = (t) => {
    const [, u, v, y, th, el, dist, fov] = cover ? [0, 0, 0.12, 0.44, 0, 0.14, 3.9, 19] : cam(t);
    return { ...orbitCam(at(u, v, y), TH + th, el, dist), fov };
  };
  const dip = (a, t) => 1 - 0.35 * smooth(a.born, a.born + 0.5, t) * (1 - smooth(a.done - 0.3, a.done + 0.7, t));
  const light = (t) => (0.4 + 0.6 * smooth(fusa.done - 0.6, fusa.done + 0.6, t)) * dip(oil, t);
  const update = (t) => {
    fusa.update(t);
    oil.update(t);
  };
  const overlay = cover ? null : (ctx, t) => {
    const a = smooth(0.3, 0.7, t) * (1 - smooth(2.5, 3.0, t));
    if (a <= 0) return;
    ctx.globalAlpha = a;
    ctx.drawImage(card, 0, 40 - (1 - smooth(0.3, 0.7, t)) * 24, W, (card.height * W) / card.width);
    ctx.globalAlpha = 1;
  };
  return stage.run({ view, light, update, overlay });
}
